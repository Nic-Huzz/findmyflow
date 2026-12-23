// src/components/game/GameQuests.jsx
// Quests tab for the Ambition Game.
// L1: 4 milestone cards with gem circle, track list, lock badge, Next CTA.
// L2: Slide-in drill-down with Tools (checkboxes), Learning (placeholder), Locks (belief + Book Session).

import { useState, useEffect, useRef } from 'react'
import { useSearchParams } from 'react-router-dom'
import { MILESTONE_CONFIG, MILESTONE_STARTERS } from '../../data/ambitionStarters'
import { CHALLENGE_CATEGORIES } from '../../lib/challengeGenerator'
import TrackIcon from './trackIcons'
import LiveWellCheckin from './LiveWellCheckin'
import RegulateCheckin from './RegulateCheckin'
import MoveCreator from './MoveCreator'
import { supabase } from '../../lib/supabaseClient'
import { reinforceFromMove } from '../../lib/ambitionService'
import './GameQuests.css'
import './MoveCreator.css'

// Tracks the user picks manually (all others are auto-reinforced from move data)
const MANUAL_TRACKS = new Set([
  'Business model',
  'Revenue split',
  'Capital leverage',
  'Labor leverage',
  'Code leverage',
  'Inbound ratio',
  'Time there',
])

// Human-readable tier labels for manual tracks (index = tier_thresholds index)
const MANUAL_TIER_LABELS = {
  'Business model': ['Employed', 'Per Session', 'Group', 'Digital Product'],
  'Revenue split': ['0% leveraged', '25% leveraged', '50% leveraged', '75%+ leveraged'],
  'Capital leverage': ['Self-funded', 'Small investment ($1-5K)', 'Revenue-funded', 'Investor or partner money'],
  'Labor leverage': ['Solo', 'Contractors', 'Team with initiative', 'Runs without you'],
  'Code leverage': ['No code leverage', 'AI app supports me', "I've built custom tools", 'AI agents executing'],
  'Inbound ratio': ['You chase', '50/50', 'Opportunities find you'],
  'Time there': ['Trial week', '3 months', 'Based there'],
}

// Look up learning item metadata from MILESTONE_STARTERS (not DB)
function getLearningMeta(milestoneType, taskLabel) {
  const starters = MILESTONE_STARTERS[milestoneType]?.learning || []
  return starters.find(s => s.label === taskLabel) || null
}

// Find the equivalent learning task on a different quest's milestone
function findLearningTaskOnQuest(ambition, targetQuestId, milestoneType, taskLabel) {
  const milestone = ambition.milestones.find(
    m => m.quest_id === targetQuestId && m.milestone_type === milestoneType
  )
  if (!milestone) return null
  const tasks = ambition.getTasksForMilestone(milestone.id)
  return tasks.find(t => t.trunk_type === 'learning' && t.label === taskLabel) || null
}

// Map milestone_type (snake_case) → data-milestone attribute (kebab-case)
const TYPE_TO_ATTR = {
  be_it:      'be-it',
  master_it:  'master-it',
  get_paid:   'get-paid',
  live_there: 'live-there',
  live_well:  'live-well',
  regulate:   'regulate',
}

// Map milestone_type → swim card color class
const TYPE_TO_COLOR_CLASS = {
  be_it:      'pink',
  master_it:  'magenta',
  get_paid:   'gold',
  live_there: 'teal',
  live_well:  'cyan',
  regulate:   'purple',
}

// Circumference for gem ring (r=23 in a 54x54 SVG)
const GEM_RING_CIRCUMFERENCE = 2 * Math.PI * 23 // ≈ 144.51

// Circumference for drill gem ring (r=16 in a 40x40 SVG)
const DRILL_RING_CIRCUMFERENCE = 2 * Math.PI * 16 // ≈ 100.53

// Compute overall task progress for a milestone (0–100)
function computeProgress(milestoneId, getTasksForMilestone) {
  const all = getTasksForMilestone(milestoneId)
  if (all.length === 0) return 0
  const done = all.filter(t => {
    if (t.task_type === 'setup') return !!t.completed_at
    if (t.task_type === 'tier') return (t.current_tier || 0) > 0
    return false
  }).length
  return Math.round((done / all.length) * 100)
}

// Compute tier progress percent for a single tier task
function getTierProgressPct(task) {
  if (!task || task.task_type !== 'tier') return 0
  const thresholds = task.tier_thresholds || []
  if (thresholds.length === 0) return 0
  return Math.round(((task.current_tier || 0) / thresholds.length) * 100)
}

// Get the display value for a tier track
function getTierValueLabel(task) {
  if (!task) return ''
  if (task.task_type === 'tier') {
    const thresholds = task.tier_thresholds || []
    const tier = task.current_tier || 0
    const val = thresholds[tier - 1]
    if (val === undefined && tier === 0) {
      return `0/${thresholds.length}`
    }
    return val !== undefined ? String(val) : `${tier}/${thresholds.length}`
  }
  if (task.task_type === 'setup') return task.completed_at ? 'Done' : ''
  return ''
}

// Get the total gem count for a milestone from tasks
function getGemCount(tasks) {
  return tasks.reduce((sum, t) => {
    if (t.task_type === 'setup' && t.completed_at) return sum + (t.gem_value || 5)
    if (t.task_type === 'tier') {
      const tier = t.current_tier || 0
      return sum + tier * (t.gem_value || 10)
    }
    return sum
  }, 0)
}

// Get max gem count for a milestone from tasks
function getMaxGems(tasks) {
  return tasks.reduce((sum, t) => {
    if (t.task_type === 'setup') return sum + (t.gem_value || 5)
    if (t.task_type === 'tier') {
      const thresholds = t.tier_thresholds || []
      return sum + thresholds.length * (t.gem_value || 10)
    }
    return sum
  }, 0)
}

// Find the first incomplete setup task label for Next CTA
function getNextSetupLabel(setupTasks) {
  const next = setupTasks.find(t => !t.completed_at)
  return next ? next.label : null
}

// ——— Gem Circle SVG (L1 card, 54x54) ———
function GemCircle({ earned, total, pct, animated }) {
  const circumference = GEM_RING_CIRCUMFERENCE
  const offset = circumference * (1 - (animated ? pct / 100 : 0))
  return (
    <svg
      className="game-quests-gem-circle"
      width="54"
      height="54"
      viewBox="0 0 54 54"
    >
      <circle className="game-quests-gem-ring-bg" cx="27" cy="27" r="23" />
      <circle
        className="game-quests-gem-ring"
        cx="27"
        cy="27"
        r="23"
        style={{
          strokeDasharray: circumference,
          strokeDashoffset: offset,
        }}
      />
      <text className="game-quests-gem-ring-text" x="27" y="24">{earned}</text>
      <text className="game-quests-gem-ring-text-sub" x="27" y="35">/{total}</text>
    </svg>
  )
}

// ——— Drill Gem Circle (L2 header, 40x40) ———
function DrillGemCircle({ earned, pct, color, animated }) {
  const circumference = DRILL_RING_CIRCUMFERENCE
  const offset = circumference * (1 - (animated ? pct / 100 : 0))
  return (
    <div className="game-quests-drill-gem-circle">
      <svg width="40" height="40" viewBox="0 0 40 40">
        <circle className="game-quests-drill-gem-ring-bg" cx="20" cy="20" r="16" />
        <circle
          className="game-quests-drill-gem-ring"
          cx="20"
          cy="20"
          r="16"
          style={{
            stroke: color,
            strokeDasharray: circumference,
            strokeDashoffset: offset,
          }}
        />
        <text
          className="game-quests-drill-gem-text"
          x="20"
          y="20"
          style={{ fill: color }}
        >
          {earned}
        </text>
      </svg>
    </div>
  )
}

// ——— Loop Score Bar (3-loop progress display) ———
function LoopScoreBar({ loopScores }) {
  const scores = loopScores || {}
  const loops = [
    { key: 'position', label: 'Position', max: 27, color: 'var(--accent-primary)' },
    { key: 'offer', label: 'Offer', max: 10, color: 'var(--accent-gold)' },
    { key: 'flywheel', label: 'Flywheel', max: 100, color: 'var(--game-teal)' },
  ]

  const hasAnyScore = loops.some(l => scores[l.key] !== null && scores[l.key] !== undefined && scores[l.key] > 0)
  if (!hasAnyScore && !loops.some(l => scores[l.key] !== null && scores[l.key] !== undefined)) return null

  return (
    <div className="game-quests-loop-scores">
      <div className="game-quests-swim-header">
        <svg viewBox="0 0 24 24">
          <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-2 15l-5-5 1.41-1.41L10 14.17l7.59-7.59L19 8l-9 9z"/>
        </svg>
        <span className="game-quests-swim-label">3-Loop Progress</span>
      </div>
      <div className="game-quests-swim-card gold">
        {loops.map(loop => {
          const score = scores[loop.key]
          const pct = score !== null ? Math.round((score / loop.max) * 100) : 0
          return (
            <div key={loop.key} className="game-quests-loop-row">
              <div className="game-quests-loop-info">
                <span className="game-quests-loop-name">{loop.label}</span>
                <span className="game-quests-loop-score" style={{ color: loop.color }}>
                  {score !== null ? `${score}/${loop.max}` : 'Not scored'}
                </span>
              </div>
              <div className="game-quests-track-bar">
                <div
                  className="game-quests-track-bar-fill"
                  style={{ width: `${pct}%`, background: loop.color }}
                />
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}

// ——— Skill Badge (shows matched guru skill) ———
function SkillBadge({ skills }) {
  if (!skills || skills.length === 0) return null
  // Show first skill only, with a +N indicator if more
  const primary = skills[0].replace(/-/g, ' ')
  return (
    <span className="game-quests-skill-badge" title={skills.join(', ')}>
      /{skills[0]}
      {skills.length > 1 && <span className="game-quests-skill-more">+{skills.length - 1}</span>}
    </span>
  )
}

// ——— Courage Tags display ———
function CourageTags({ courage }) {
  if (!courage) return null
  const dims = []
  if (courage.people > 0) dims.push({ label: 'People', value: courage.people })
  if (courage.money > 0) dims.push({ label: 'Money', value: courage.money })
  if (courage.business_commitment > 0) dims.push({ label: 'Commitment', value: courage.business_commitment })
  if (dims.length === 0) return null

  return (
    <div className="game-quests-courage-tags">
      {dims.map(d => (
        <span key={d.label} className="game-quests-courage-tag" data-level={d.value}>
          {d.label}
        </span>
      ))}
    </div>
  )
}

// ——— Micro-Rating Modal (5-tap dimension rating) ———
const MICRO_DIMENSIONS = [
  { key: 'vulnerability', label: 'Vulnerability', description: 'How exposed did you feel?' },
  { key: 'stakes', label: 'Stakes', description: 'What could you lose?' },
  { key: 'rarity', label: 'Rarity', description: 'How unusual is this for you?' },
  { key: 'identity', label: 'Identity', description: 'Did this change how you see yourself?' },
  { key: 'context', label: 'Context', description: 'How unfamiliar was the setting?' },
]

function MicroRatingModal({ task, onSave, onClose }) {
  const [ratings, setRatings] = useState({})
  const allRated = MICRO_DIMENSIONS.every(d => ratings[d.key] > 0)

  return (
    <div className="mc-overlay centered" onClick={onClose}>
      <div className="game-quests-micro-modal" onClick={e => e.stopPropagation()}>
        <div className="game-quests-micro-title">Rate your courage</div>
        <div className="game-quests-micro-subtitle">
          How did completing this challenge feel?
        </div>
        {MICRO_DIMENSIONS.map(dim => (
          <div key={dim.key} className="game-quests-micro-dim">
            <div className="game-quests-micro-dim-label">{dim.label}</div>
            <div className="game-quests-micro-dim-desc">{dim.description}</div>
            <div className="game-quests-micro-taps">
              {[1, 2, 3, 4, 5].map(val => (
                <button
                  key={val}
                  className={`game-quests-micro-tap${ratings[dim.key] === val ? ' active' : ''}`}
                  onClick={() => setRatings(prev => ({ ...prev, [dim.key]: val }))}
                >
                  {val}
                </button>
              ))}
            </div>
          </div>
        ))}
        <div className="mc-nav" style={{ marginTop: 16 }}>
          <button className="mc-btn-back" onClick={onClose}>Skip</button>
          <button
            className="mc-btn-submit"
            disabled={!allRated}
            onClick={() => onSave(task.id, ratings)}
          >
            Save ratings
          </button>
        </div>
      </div>
    </div>
  )
}

// Category order for grouped display
const CATEGORY_ORDER = ['setup', 'build', 'test', 'system', 'measure']

// ——— Main component ———
export default function GameQuests({ ambition }) {
  const [expandedMilestoneId, setExpandedMilestoneId] = useState(null)
  const [expandedTrackId, setExpandedTrackId] = useState(null)
  const [animated, setAnimated] = useState(false)

  // Learning item interaction state
  const [learningChoice, setLearningChoice] = useState(null)       // { task, meta } when choice modal is open
  const [learningMoveOpen, setLearningMoveOpen] = useState(null)   // { task, meta } when MoveCreator is open
  const [quickComplete, setQuickComplete] = useState(null)          // { task, meta } when "I already have this" is open
  const [microRatingTask, setMicroRatingTask] = useState(null)     // task awaiting dimension micro-rating
  const [quickCompleteText, setQuickCompleteText] = useState('')
  const [quickCompleteScore, setQuickCompleteScore] = useState(null)
  const [quickCompleteRevenue, setQuickCompleteRevenue] = useState('')
  const [quickCompletePeople, setQuickCompletePeople] = useState('')
  const [quickSaving, setQuickSaving] = useState(false)
  const [questPickerItem, setQuestPickerItem] = useState(null)    // { task, meta } waiting for quest selection
  const [selectedQuestForItem, setSelectedQuestForItem] = useState(null)  // quest id chosen in picker
  const level2Ref = useRef(null)
  const [searchParams, setSearchParams] = useSearchParams()
  const [pathPickerOpen, setPathPickerOpen] = useState(false)
  const pathPickerRef = useRef(null)

  // Animate rings after mount
  useEffect(() => {
    const timer = setTimeout(() => setAnimated(true), 100)
    return () => clearTimeout(timer)
  }, [])

  // Close path picker on outside click
  useEffect(() => {
    if (!pathPickerOpen) return
    function handleClick(e) {
      if (pathPickerRef.current && !pathPickerRef.current.contains(e.target)) {
        setPathPickerOpen(false)
      }
    }
    document.addEventListener('mousedown', handleClick)
    return () => document.removeEventListener('mousedown', handleClick)
  }, [pathPickerOpen])

  // Auto-expand from ?open= deep link (runs once after loading completes)
  const openParam = searchParams.get('open')
  useEffect(() => {
    if (ambition.loading || !openParam) return
    if (openParam === 'live_well' && !expandedMilestoneId) {
      const ms = ambition.getActiveMilestones()
      const liveWellMs = ms.find(m => m.milestone_type === 'live_well' && !m.quest_id)
      if (liveWellMs) {
        setExpandedMilestoneId(liveWellMs.id)
        searchParams.delete('open')
        setSearchParams(searchParams, { replace: true })
      }
    }
  }, [openParam, ambition.loading, expandedMilestoneId, setSearchParams])

  const quickSavingRef = useRef(false)

  async function handleQuickComplete() {
    if (!quickComplete || quickSavingRef.current) return
    quickSavingRef.current = true
    setQuickSaving(true)

    const { task, _userId, _questId } = quickComplete
    const questId = _questId || selectedQuestForItem || expandedMilestone?.quest_id
    const userId = _userId || expandedMilestone?.user_id

    // Create a minimal monopoly_move (no groan_challenge — this is a backdated acknowledgment)
    const revNum = quickCompleteRevenue ? parseInt(quickCompleteRevenue) : null
    const pplNum = quickCompletePeople ? parseInt(quickCompletePeople) : null

    const { data: move, error: moveErr } = await supabase
      .from('monopoly_moves')
      .insert({
        user_id: userId,
        quest_id: questId,
        description: quickCompleteText || task.label,
        gem_name: task.label,
        experience_pre_score: quickCompleteScore,
        revenue_actual: revNum,
        people_actual: pplNum,
        source: 'user_created',
        is_ghost: false,
        trunk_tags: [],
      })
      .select()
      .single()

    if (moveErr || !move) {
      console.error('Quick-complete insert failed:', moveErr)
      quickSavingRef.current = false
      setQuickSaving(false)
      return
    }

    // Fire reinforcement (feeds Get Paid, Master It tracks from revenue/people)
    await reinforceFromMove(move, userId)

    // Mark learning task as completed
    await ambition.toggleTask(task.id)

    setQuickComplete(null)
    setSelectedQuestForItem(null)
    setQuickCompleteText('')
    setQuickCompleteScore(null)
    setQuickCompleteRevenue('')
    setQuickCompletePeople('')
    quickSavingRef.current = false
    setQuickSaving(false)
  }

  // Scroll L2 to top when collapsing
  function collapse() {
    if (level2Ref.current) {
      level2Ref.current.scrollTop = 0
    }
    setExpandedMilestoneId(null)
    setExpandedTrackId(null)
  }

  if (ambition.loading) {
    return (
      <div className="game-quests-skeleton">
        {[0, 1, 2, 3].map(i => (
          <div key={i} className="game-quests-skeleton-card" />
        ))}
      </div>
    )
  }

  // Get milestones for the selected quest
  const milestones = ambition.getActiveMilestones()

  // Per-path milestones (2 — per quest)
  const PRIMARY_TYPES = ['master_it', 'get_paid']
  const cards = PRIMARY_TYPES.map(type => {
    return milestones.find(m => m.milestone_type === type) || null
  }).filter(Boolean)

  // Global milestones (Live Well + Regulate + Be It + Live There)
  const GLOBAL_TYPES = ['live_well', 'regulate', 'be_it', 'live_there']
  const globalCards = GLOBAL_TYPES.map(type => {
    return milestones.find(m => m.milestone_type === type && !m.quest_id) || null
  }).filter(Boolean)

  // Find the expanded milestone record
  const expandedMilestone = expandedMilestoneId
    ? milestones.find(m => m.id === expandedMilestoneId)
    : null

  const expandedTasks   = expandedMilestone ? ambition.getTasksForMilestone(expandedMilestone.id) : []
  const expandedLocks   = expandedMilestone ? ambition.getLocksForMilestone(expandedMilestone.id) : []
  const expandedType    = expandedMilestone?.milestone_type
  const expandedCfg     = expandedType ? MILESTONE_CONFIG[expandedType] : null
  const expandedColor   = expandedCfg?.colorVar || 'var(--text-primary)'
  const expandedColorCls = TYPE_TO_COLOR_CLASS[expandedType] || 'pink'
  const expandedEarned  = getGemCount(expandedTasks)
  const expandedMax     = getMaxGems(expandedTasks)
  const expandedPct     = expandedMax > 0 ? Math.round((expandedEarned / expandedMax) * 100) : 0

  const expandedSetupTasks    = expandedTasks.filter(t => t.trunk_type === 'tools')
  const expandedCoreTasks     = expandedTasks.filter(t => t.trunk_type === 'core' && t.task_type === 'tier')
  const expandedLearningTasks = expandedTasks.filter(t => t.trunk_type === 'learning')
  const allDisplayedLocks     = expandedLocks // show all locks together

  return (
    <div className="game-quests">

      {/* ===== LEVEL 1 ===== */}
      <div className={`game-quests-level-1${expandedMilestoneId ? ' slide-out' : ''}`}>

        <div className="game-quests-header">
          <div className="game-quests-header-title">Quests</div>
        </div>

        {/* Global milestones (Live Well + Regulate) */}
        {globalCards.length > 0 && (
          <div className="game-quests-global-section">
            <div className="game-quests-global-label">Global</div>
            <div className="game-quests-card-list">
              {globalCards.map(milestone => {
                const type = milestone.milestone_type
                const cfg = MILESTONE_CONFIG[type]
                if (!cfg) return null

                const attrVal = TYPE_TO_ATTR[type] || type
                const allTasks = ambition.getTasksForMilestone(milestone.id)
                const coreTasks = allTasks.filter(t => t.trunk_type === 'core' || t.task_type === 'tier')
                const setupTasks = allTasks.filter(t => t.trunk_type === 'tools' || t.task_type === 'setup')
                const earned = getGemCount(allTasks)
                const maxGems = getMaxGems(allTasks)
                const pct = maxGems > 0 ? Math.round((earned / maxGems) * 100) : 0

                return (
                  <div
                    key={milestone.id}
                    className="game-quests-card"
                    data-milestone={attrVal}
                    onClick={() => setExpandedMilestoneId(milestone.id)}
                  >
                    <div className="game-quests-card-header-area">
                      <GemCircle earned={earned} total={maxGems} pct={pct} animated={animated} />
                      <div className="game-quests-card-header-info">
                        <div className="game-quests-card-title">{cfg.label}</div>
                        <div className="game-quests-card-subtitle">{cfg.description}</div>
                      </div>
                    </div>
                    {coreTasks.length > 0 && (
                      <div className="game-quests-track-list">
                        {coreTasks.map(task => {
                          const fillPct = getTierProgressPct(task)
                          const valueLabel = getTierValueLabel(task)
                          return (
                            <div key={task.id} className="game-quests-track-item">
                              <div className="game-quests-track-top-line">
                                <div className="game-quests-track-name-group">
                                  <TrackIcon label={task.label} color={cfg.colorVar} size={18} />
                                  <span className="game-quests-track-name">{task.label}</span>
                                </div>
                                <span className="game-quests-track-value">{valueLabel}</span>
                              </div>
                              <div className="game-quests-track-bar">
                                <div className="game-quests-track-bar-fill" style={{ width: animated ? `${fillPct}%` : '0%' }} />
                              </div>
                            </div>
                          )
                        })}
                      </div>
                    )}
                    {getNextSetupLabel(setupTasks) && (
                      <div className="game-quests-next-cta">
                        <span className="game-quests-next-cta-label">Next:</span>
                        {getNextSetupLabel(setupTasks)}
                        <span style={{ marginLeft: 2 }}>&#8594;</span>
                      </div>
                    )}
                  </div>
                )
              })}
            </div>
          </div>
        )}

        {/* Per-path milestones */}
        {ambition.quests.length > 0 && (
          <div className="game-quests-path-picker" ref={pathPickerRef}>
            <button
              className="game-quests-path-picker-btn"
              onClick={() => setPathPickerOpen(o => !o)}
            >
              <span>{ambition.quests.find(q => q.id === ambition.selectedQuestId)?.label || 'Select path'}</span>
              <span className="game-quests-path-chevron">{pathPickerOpen ? '▴' : '▾'}</span>
            </button>
            {pathPickerOpen && (
              <div className="game-quests-path-dropdown">
                {ambition.quests.map(q => (
                  <div
                    key={q.id}
                    className={`game-quests-path-option${q.id === ambition.selectedQuestId ? ' selected' : ''}`}
                    onClick={() => {
                      ambition.setSelectedQuestId(q.id)
                      setPathPickerOpen(false)
                    }}
                  >
                    {q.label}
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
        <div className="game-quests-card-list">
          {cards.map(milestone => {
            const type   = milestone.milestone_type
            const cfg    = MILESTONE_CONFIG[type]
            if (!cfg) return null

            const attrVal   = TYPE_TO_ATTR[type] || type
            const allTasks  = ambition.getTasksForMilestone(milestone.id)
            const coreTasks = allTasks.filter(t => t.trunk_type === 'core' || t.task_type === 'tier')
            const setupTasks = allTasks.filter(t => t.trunk_type === 'tools' || t.task_type === 'setup')
            const locks     = ambition.getLocksForMilestone(milestone.id)
            const uncleared = locks.filter(l => !l.cleared).length
            const clearedAll = locks.length > 0 && uncleared === 0

            const earned = getGemCount(allTasks)
            const maxGems = getMaxGems(allTasks)
            const pct = maxGems > 0 ? Math.round((earned / maxGems) * 100) : 0

            const nextLabel = getNextSetupLabel(setupTasks)

            return (
              <div
                key={milestone.id}
                className="game-quests-card"
                data-milestone={attrVal}
                onClick={() => setExpandedMilestoneId(milestone.id)}
              >
                {/* Header area */}
                <div className="game-quests-card-header-area">
                  <GemCircle
                    earned={earned}
                    total={maxGems}
                    pct={pct}
                    animated={animated}
                  />
                  <div className="game-quests-card-header-info">
                    <div className="game-quests-card-title">{cfg.label}</div>
                    <div className="game-quests-card-subtitle">{cfg.description}</div>
                  </div>
                  <div className="game-quests-card-badges">
                    {clearedAll ? (
                      <span className="game-quests-cleared-badge">
                        <svg width="12" height="12" viewBox="0 0 24 24" fill="currentColor"><path d="M9 16.17L4.83 12l-1.42 1.41L9 19 21 7l-1.41-1.41z"/></svg>
                      </span>
                    ) : uncleared > 0 ? (
                      <span className="game-quests-lock-badge">
                        <svg width="12" height="12" viewBox="0 0 24 24" fill="currentColor"><path d="M18 8h-1V6c0-2.76-2.24-5-5-5S7 3.24 7 6v2H6c-1.1 0-2 .9-2 2v10c0 1.1.9 2 2 2h12c1.1 0 2-.9 2-2V10c0-1.1-.9-2-2-2zm-6 9c-1.1 0-2-.9-2-2s.9-2 2-2 2 .9 2 2-.9 2-2 2zm3.1-9H8.9V6c0-1.71 1.39-3.1 3.1-3.1 1.71 0 3.1 1.39 3.1 3.1v2z"/></svg> {uncleared}
                      </span>
                    ) : null}
                  </div>
                </div>

                {/* Track list */}
                {coreTasks.length > 0 && (
                  <div className="game-quests-track-list">
                    {coreTasks.map(task => {
                      const fillPct = getTierProgressPct(task)
                      const valueLabel = getTierValueLabel(task)
                      return (
                        <div key={task.id} className="game-quests-track-item">
                          <div className="game-quests-track-top-line">
                            <div className="game-quests-track-name-group">
                              <TrackIcon
                                label={task.label}
                                color={cfg.colorVar}
                                size={18}
                              />
                              <span className="game-quests-track-name">{task.label}</span>
                            </div>
                            <span className="game-quests-track-value">{valueLabel}</span>
                          </div>
                          <div className="game-quests-track-bar">
                            <div
                              className="game-quests-track-bar-fill"
                              style={{ width: animated ? `${fillPct}%` : '0%' }}
                            />
                          </div>
                        </div>
                      )
                    })}
                  </div>
                )}

                {/* Next CTA */}
                {nextLabel && (
                  <div className="game-quests-next-cta">
                    <span className="game-quests-next-cta-label">Next:</span>
                    {nextLabel}
                    <span style={{ marginLeft: 2 }}>&#8594;</span>
                  </div>
                )}
              </div>
            )
          })}

          {cards.length === 0 && (
            <div className="game-quests-empty-state">
              No milestones yet. Complete onboarding to unlock your quests.
            </div>
          )}
        </div>
      </div>

      {/* ===== LEVEL 2 ===== */}
      <div
        className={`game-quests-level-2${expandedMilestoneId ? ' slide-in' : ''}`}
        ref={level2Ref}
      >
        {expandedMilestone && expandedCfg && (
          <>
            {/* Sticky drill header */}
            <div className="game-quests-drill-header">
              <div className="game-quests-drill-top-row">
                <button
                  className="game-quests-back-btn"
                  onClick={e => { e.stopPropagation(); collapse() }}
                  aria-label="Back"
                >
                  <svg viewBox="0 0 24 24">
                    <path d="M15.41 7.41L14 6l-6 6 6 6 1.41-1.41L10.83 12z"/>
                  </svg>
                </button>
                <div
                  className="game-quests-drill-title"
                  style={{ color: expandedColor }}
                >
                  {expandedCfg.label}
                </div>
                <DrillGemCircle
                  earned={expandedEarned}
                  pct={expandedPct}
                  color={expandedColor}
                  animated={animated}
                />
              </div>
            </div>

            {expandedType === 'live_well' ? (
              <LiveWellCheckin userId={expandedMilestone.user_id} />
            ) : expandedType === 'regulate' ? (
              <RegulateCheckin userId={expandedMilestone.user_id} />
            ) : (
              <>
                {/* Loop Scores (get_paid only) */}
                {expandedType === 'get_paid' && (
                  <div className="game-quests-swim-section">
                    <LoopScoreBar loopScores={ambition.loopScores} />
                  </div>
                )}

                {/* CORE tracks section */}
                {expandedCoreTasks.length > 0 && (
                  <div className="game-quests-swim-section">
                    <div className="game-quests-swim-header">
                      <svg viewBox="0 0 24 24">
                        <path d="M3 13h2v-2H3v2zm0 4h2v-2H3v2zm0-8h2V7H3v2zm4 4h14v-2H7v2zm0 4h14v-2H7v2zM7 7v2h14V7H7z"/>
                      </svg>
                      <span className="game-quests-swim-label">Core</span>
                    </div>
                    <div className={`game-quests-swim-card ${expandedColorCls}`}>
                      {expandedCoreTasks.map(task => {
                        const isManual = MANUAL_TRACKS.has(task.label)
                        const isExpanded = expandedTrackId === task.id
                        const fillPct = getTierProgressPct(task)
                        const valueLabel = getTierValueLabel(task)
                        const tierLabels = MANUAL_TIER_LABELS[task.label]
                        const thresholds = task.tier_thresholds || []

                        return (
                          <div key={task.id} className="game-quests-core-track">
                            <div
                              className={`game-quests-track-item${isManual ? ' tappable' : ''}`}
                              onClick={isManual ? () => setExpandedTrackId(isExpanded ? null : task.id) : undefined}
                            >
                              <div className="game-quests-track-top-line">
                                <div className="game-quests-track-name-group">
                                  <TrackIcon label={task.label} color={expandedCfg.colorVar} size={18} />
                                  <span className="game-quests-track-name">{task.label}</span>
                                </div>
                                <div className="game-quests-track-right">
                                  <span className="game-quests-track-value">{valueLabel}</span>
                                  {isManual && (
                                    <svg className={`game-quests-track-chevron${isExpanded ? ' open' : ''}`} width="14" height="14" viewBox="0 0 24 24">
                                      <path d="M7 10l5 5 5-5z" fill="currentColor"/>
                                    </svg>
                                  )}
                                  {!isManual && (
                                    <span className="game-quests-track-auto-badge">auto</span>
                                  )}
                                </div>
                              </div>
                              <div className="game-quests-track-bar">
                                <div className="game-quests-track-bar-fill" style={{ width: `${fillPct}%` }} />
                              </div>
                            </div>

                            {/* Tier picker (manual tracks only) */}
                            {isManual && isExpanded && tierLabels && (
                              <div className="game-quests-tier-picker">
                                {tierLabels.map((label, i) => {
                                  const tierValue = thresholds[i] !== undefined ? thresholds[i] : (i + 1)
                                  const isActive = (task.current_tier || 0) > i
                                  return (
                                    <button
                                      key={i}
                                      className={`game-quests-tier-btn${isActive ? ' active' : ''}`}
                                      onClick={e => {
                                        e.stopPropagation()
                                        ambition.setTierLevel(task.id, tierValue)
                                        setExpandedTrackId(null)
                                      }}
                                    >
                                      <span className="game-quests-tier-num">{i + 1}</span>
                                      <span className="game-quests-tier-label">{label}</span>
                                    </button>
                                  )
                                })}
                              </div>
                            )}
                          </div>
                        )
                      })}
                    </div>
                  </div>
                )}

                {/* TOOLS section */}
                <div className="game-quests-swim-section">
                  <div className="game-quests-swim-header">
                    {/* wrench icon */}
                    <svg viewBox="0 0 24 24">
                      <path d="M22.7 19l-9.1-9.1c.9-2.3.4-5-1.5-6.9-2-2-5-2.4-7.4-1.3L9 6 6 9 1.6 4.7C.4 7.1.9 10.1 2.9 12.1c1.9 1.9 4.6 2.4 6.9 1.5l9.1 9.1c.4.4 1 .4 1.4 0l2.3-2.3c.5-.4.5-1.1.1-1.4z"/>
                    </svg>
                    <span className="game-quests-swim-label">Tools</span>
                  </div>
                  {expandedSetupTasks.length > 0 ? (
                    <div className={`game-quests-swim-card ${expandedColorCls}`}>
                      {expandedSetupTasks.map(task => {
                        const isChecked = !!task.completed_at
                        return (
                          <div
                            key={task.id}
                            className="game-quests-check-item"
                            onClick={e => {
                              e.stopPropagation()
                              ambition.toggleTask(task.id)
                            }}
                          >
                            <div className={`game-quests-check-box${isChecked ? ' checked' : ''}`}>
                              <svg viewBox="0 0 24 24">
                                <path d="M20 6L9 17l-5-5"/>
                              </svg>
                            </div>
                            <span className={`game-quests-check-text${isChecked ? ' done' : ''}`}>
                              {task.label}
                            </span>
                          </div>
                        )
                      })}
                    </div>
                  ) : (
                    <div className="game-quests-placeholder-card">Tools unlock during your onboarding call</div>
                  )}
                </div>

                {/* CHALLENGES section — categorized for get_paid, flat for others */}
                {expandedType === 'get_paid' && expandedLearningTasks.some(t => t.challenge_category) ? (
                  /* Categorized challenge display for get_paid milestones */
                  [...CATEGORY_ORDER, '_uncategorized'].map(cat => {
                    const isUncategorized = cat === '_uncategorized'
                    const catConfig = isUncategorized
                      ? { label: 'Offer Architecture', icon: '🎯' }
                      : CHALLENGE_CATEGORIES[cat]
                    const catTasks = isUncategorized
                      ? expandedLearningTasks.filter(t => !t.challenge_category)
                      : expandedLearningTasks.filter(t => t.challenge_category === cat)
                    if (catTasks.length === 0) return null

                    return (
                      <div key={cat} className="game-quests-swim-section">
                        <div className="game-quests-swim-header">
                          <span className="game-quests-cat-icon">{catConfig?.icon || '📋'}</span>
                          <span className="game-quests-swim-label">{catConfig?.label || cat}</span>
                          <span className="game-quests-cat-count">{catTasks.filter(t => t.completed_at).length}/{catTasks.length}</span>
                        </div>
                        <div className={`game-quests-swim-card ${expandedColorCls}`}>
                          {catTasks.map(task => {
                            const isChecked = !!task.completed_at
                            const meta = getLearningMeta(expandedType, task.label)
                            const isMove = meta?.creates_move === true

                            return (
                              <div
                                key={task.id}
                                className={`game-quests-learning-item${isChecked ? ' done' : ''}`}
                                onClick={e => {
                                  e.stopPropagation()
                                  if (isChecked) return
                                  if (isMove) {
                                    setQuestPickerItem({ task, meta })
                                  } else {
                                    // For get_paid tasks: toggle then show micro-rating
                                    ambition.toggleTask(task.id).then(() => {
                                      setMicroRatingTask(task)
                                    })
                                  }
                                }}
                              >
                                <div className="game-quests-learning-icon">
                                  {isChecked ? (
                                    <svg viewBox="0 0 24 24" className="game-quests-learning-check"><path d="M20 6L9 17l-5-5"/></svg>
                                  ) : isMove ? (
                                    <svg viewBox="0 0 24 24" className="game-quests-learning-gem"><path d="M12 2L2 7l10 5 10-5-10-5zM2 17l10 5 10-5M2 12l10 5 10-5"/></svg>
                                  ) : (
                                    <div className="game-quests-check-box">
                                      <svg viewBox="0 0 24 24"><path d="M20 6L9 17l-5-5"/></svg>
                                    </div>
                                  )}
                                </div>
                                <div className="game-quests-learning-text">
                                  <span className="game-quests-learning-label">{task.label}</span>
                                  <div className="game-quests-challenge-meta">
                                    <CourageTags courage={task.courage_tags} />
                                    <SkillBadge skills={task.suggested_skills} />
                                  </div>
                                  {task.dimension_ratings && (
                                    <span className="game-quests-learning-subtitle">
                                      Rated: {Object.entries(task.dimension_ratings).map(([k,v]) => `${k[0].toUpperCase()}${v}`).join(' ')}
                                    </span>
                                  )}
                                </div>
                                {isMove && !isChecked && (
                                  <span className="game-quests-move-arrow">+</span>
                                )}
                                {task.source && (
                                  <span className={`game-quests-source-dot ${task.source}`} title={task.source} />
                                )}
                              </div>
                            )
                          })}
                        </div>
                      </div>
                    )
                  })
                ) : (
                  /* Default flat learning section (non-get_paid milestones + legacy tasks) */
                  <div className="game-quests-swim-section">
                    <div className="game-quests-swim-header">
                      <svg viewBox="0 0 24 24">
                        <path d="M18 2H6c-1.1 0-2 .9-2 2v16c0 1.1.9 2 2 2h12c1.1 0 2-.9 2-2V4c0-1.1-.9-2-2-2zM6 4h5v8l-2.5-1.5L6 12V4z"/>
                      </svg>
                      <span className="game-quests-swim-label">Learning</span>
                    </div>
                    {expandedLearningTasks.length > 0 ? (
                      <div className={`game-quests-swim-card ${expandedColorCls}`}>
                        {expandedLearningTasks.map(task => {
                          const isChecked = !!task.completed_at
                          const meta = getLearningMeta(expandedType, task.label)
                          const isMove = meta?.creates_move === true

                          return (
                            <div
                              key={task.id}
                              className={`game-quests-learning-item${isChecked ? ' done' : ''}`}
                              onClick={e => {
                                e.stopPropagation()
                                if (isChecked) return
                                if (isMove) {
                                  setQuestPickerItem({ task, meta })
                                } else {
                                  ambition.toggleTask(task.id)
                                }
                              }}
                            >
                              <div className="game-quests-learning-icon">
                                {isChecked ? (
                                  <svg viewBox="0 0 24 24" className="game-quests-learning-check"><path d="M20 6L9 17l-5-5"/></svg>
                                ) : isMove ? (
                                  <svg viewBox="0 0 24 24" className="game-quests-learning-gem"><path d="M12 2L2 7l10 5 10-5-10-5zM2 17l10 5 10-5M2 12l10 5 10-5"/></svg>
                                ) : (
                                  <div className="game-quests-check-box">
                                    <svg viewBox="0 0 24 24"><path d="M20 6L9 17l-5-5"/></svg>
                                  </div>
                                )}
                              </div>
                              <div className="game-quests-learning-text">
                                <span className="game-quests-learning-label">{task.label}</span>
                                {meta?.subtitle && (
                                  <span className="game-quests-learning-subtitle">{meta.subtitle}</span>
                                )}
                              </div>
                              {isMove && !isChecked && (
                                <span className="game-quests-move-arrow">+</span>
                              )}
                            </div>
                          )
                        })}
                      </div>
                    ) : (
                      <div className="game-quests-placeholder-card">
                        Added during your onboarding call
                      </div>
                    )}
                  </div>
                )}

                {/* LOCKS section */}
                <div className="game-quests-swim-section">
                  <div className="game-quests-swim-header">
                    {/* lock icon */}
                    <svg viewBox="0 0 24 24">
                      <path d="M18 8h-1V6c0-2.76-2.24-5-5-5S7 3.24 7 6v2H6c-1.1 0-2 .9-2 2v10c0 1.1.9 2 2 2h12c1.1 0 2-.9 2-2V10c0-1.1-.9-2-2-2zm-6 9c-1.1 0-2-.9-2-2s.9-2 2-2 2 .9 2 2-.9 2-2 2zm3.1-9H8.9V6c0-1.71 1.39-3.1 3.1-3.1 1.71 0 3.1 1.39 3.1 3.1v2z"/>
                    </svg>
                    <span className="game-quests-swim-label">Locks</span>
                  </div>
                  {allDisplayedLocks.length > 0 ? (
                    <div className={`game-quests-swim-card ${expandedColorCls}`}>
                      {allDisplayedLocks.map(lock => (
                        <div key={lock.id} className="game-quests-lock-item">
                          {lock.cleared ? (
                            <>
                              <span className="game-quests-lock-icon game-quests-cleared-mark">
                                <svg width="12" height="12" viewBox="0 0 24 24" fill="currentColor"><path d="M9 16.17L4.83 12l-1.42 1.41L9 19 21 7l-1.41-1.41z"/></svg>
                              </span>
                              <span className="game-quests-lock-cleared-text game-quests-cleared-mark">
                                Cleared
                              </span>
                            </>
                          ) : (
                            <>
                              <span className="game-quests-lock-icon">
                                <svg width="12" height="12" viewBox="0 0 24 24" fill="currentColor"><path d="M18 8h-1V6c0-2.76-2.24-5-5-5S7 3.24 7 6v2H6c-1.1 0-2 .9-2 2v10c0 1.1.9 2 2 2h12c1.1 0 2-.9 2-2V10c0-1.1-.9-2-2-2zm-6 9c-1.1 0-2-.9-2-2s.9-2 2-2 2 .9 2 2-.9 2-2 2zm3.1-9H8.9V6c0-1.71 1.39-3.1 3.1-3.1 1.71 0 3.1 1.39 3.1 3.1v2z"/></svg>
                              </span>
                              <span className="game-quests-lock-belief">
                                {lock.belief_text || '"Limiting belief"'}
                              </span>
                              <button
                                className={`game-quests-book-btn ${expandedColorCls}`}
                                onClick={(e) => { e.stopPropagation(); window.open('https://cal.com/nichuzz/onboarding', '_blank') }}
                              >
                                Book Session
                              </button>
                            </>
                          )}
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="game-quests-placeholder-card">
                      No limiting beliefs identified yet
                    </div>
                  )}
                </div>

                {/* Quest picker: which quest is this for? */}
                {questPickerItem && (
                  <div className="mc-overlay centered" onClick={() => setQuestPickerItem(null)}>
                    <div className="game-quests-choice-modal" onClick={e => e.stopPropagation()}>
                      <div className="game-quests-choice-title">{questPickerItem.task.label}</div>
                      {questPickerItem.meta?.subtitle && (
                        <div className="game-quests-choice-subtitle">{questPickerItem.meta.subtitle}</div>
                      )}
                      <div className="game-quests-quest-picker-label">Which quest is this for?</div>
                      <div className="game-quests-quest-picker-list">
                        {ambition.quests.map(q => (
                          <button
                            key={q.id}
                            className="game-quests-quest-picker-btn"
                            onClick={() => {
                              const targetTask = findLearningTaskOnQuest(ambition, q.id, expandedType, questPickerItem.task.label)
                              if (!targetTask) return
                              setSelectedQuestForItem(q.id)
                              setLearningChoice({
                                task: targetTask,
                                meta: questPickerItem.meta,
                              })
                              setQuestPickerItem(null)
                            }}
                          >
                            {q.label}
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>
                )}

                {/* Choice modal: Build this now vs I already have this */}
                {learningChoice && (
                  <div className="mc-overlay centered" onClick={() => { setLearningChoice(null); setSelectedQuestForItem(null) }}>
                    <div className="game-quests-choice-modal" onClick={e => e.stopPropagation()}>
                      <div className="game-quests-choice-title">{learningChoice.task.label}</div>
                      {learningChoice.meta?.subtitle && (
                        <div className="game-quests-choice-subtitle">{learningChoice.meta.subtitle}</div>
                      )}
                      <button
                        className="game-quests-choice-btn primary"
                        onClick={() => {
                          setLearningMoveOpen(learningChoice)
                          setLearningChoice(null)
                        }}
                      >
                        Build this now
                      </button>
                      <button
                        className="game-quests-choice-btn secondary"
                        onClick={() => {
                          setQuickComplete({
                            ...learningChoice,
                            _userId: expandedMilestone?.user_id,
                            _questId: selectedQuestForItem || expandedMilestone?.quest_id,
                          })
                          setLearningChoice(null)
                        }}
                      >
                        I already have this
                      </button>
                    </div>
                  </div>
                )}

                {/* MoveCreator triggered by learning item */}
                {learningMoveOpen && (
                  <MoveCreator
                    userId={expandedMilestone?.user_id}
                    questId={selectedQuestForItem || expandedMilestone?.quest_id}
                    initialDescription={learningMoveOpen.meta?.prefill?.description || learningMoveOpen.task.label}
                    prefill={learningMoveOpen.meta?.prefill || null}
                    onMoveCreated={async () => {
                      await ambition.toggleTask(learningMoveOpen.task.id)
                      setLearningMoveOpen(null)
                      setSelectedQuestForItem(null)
                    }}
                    onClose={() => { setLearningMoveOpen(null); setSelectedQuestForItem(null) }}
                  />
                )}

                {/* Quick complete: "I already have this" */}
                {quickComplete && (
                  <div className="mc-overlay" onClick={() => { setQuickComplete(null); setSelectedQuestForItem(null) }}>
                    <div className="mc-modal" onClick={e => e.stopPropagation()}>
                      <div className="mc-question">Tell me about your {quickComplete.task.label.toLowerCase()}</div>
                      <textarea
                        className="mc-textarea"
                        placeholder="What is it? How's it going?"
                        value={quickCompleteText}
                        onChange={e => setQuickCompleteText(e.target.value)}
                        rows={3}
                        autoFocus
                      />
                      <div className="mc-question" style={{ marginTop: 12 }}>How's it going?</div>
                      <div className="mc-options">
                        {[
                          { score: 1, label: 'Just started. Early days.' },
                          { score: 2, label: 'Working. Getting some results.' },
                          { score: 3, label: 'Flying. This one is dialled in.' },
                        ].map(lvl => (
                          <button
                            key={lvl.score}
                            className={`mc-option${quickCompleteScore === lvl.score ? ' selected' : ''}`}
                            onClick={() => setQuickCompleteScore(lvl.score)}
                          >
                            <span className="mc-option-score">{lvl.score}</span>
                            <span className="mc-option-label">{lvl.label}</span>
                          </button>
                        ))}
                      </div>
                      <div className="mc-input-row" style={{ marginTop: 12 }}>
                        <div className="mc-input-group">
                          <label className="mc-label">Any revenue?</label>
                          <input
                            className="mc-input"
                            type="number"
                            placeholder="$0"
                            value={quickCompleteRevenue}
                            onChange={e => setQuickCompleteRevenue(e.target.value)}
                          />
                        </div>
                        <div className="mc-input-group">
                          <label className="mc-label">How many people?</label>
                          <input
                            className="mc-input"
                            type="number"
                            placeholder="0"
                            value={quickCompletePeople}
                            onChange={e => setQuickCompletePeople(e.target.value)}
                          />
                        </div>
                      </div>
                      <div className="mc-nav" style={{ marginTop: 16 }}>
                        <button className="mc-btn-back" onClick={() => { setQuickComplete(null); setSelectedQuestForItem(null); setQuickCompleteText(''); setQuickCompleteScore(null); setQuickCompleteRevenue(''); setQuickCompletePeople('') }}>Cancel</button>
                        <button
                          className="mc-btn-submit"
                          disabled={!quickCompleteScore || quickSaving}
                          onClick={handleQuickComplete}
                        >
                          {quickSaving ? 'Saving...' : 'Mark complete'}
                        </button>
                      </div>
                    </div>
                  </div>
                )}

                {/* Micro-rating modal (get_paid track only) */}
                {microRatingTask && expandedType === 'get_paid' && (
                  <MicroRatingModal
                    task={microRatingTask}
                    onSave={(taskId, ratings) => {
                      ambition.saveDimensionRatings(taskId, ratings)
                      setMicroRatingTask(null)
                    }}
                    onClose={() => setMicroRatingTask(null)}
                  />
                )}
              </>
            )}
          </>
        )}
      </div>

    </div>
  )
}

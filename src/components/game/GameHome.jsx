// src/components/game/GameHome.jsx
// Home tab for the Ambition Game — avatar, gauges, ambition text, equalizer, detail panel
import React, { useState, useEffect, useRef } from 'react'
import { supabase } from '../../lib/supabaseClient'
import { MILESTONE_CONFIG } from '../../data/ambitionStarters'
import { fetchTodayCheckins } from '../../lib/branchCheckinService'
import { getChapterForStage } from '../../data/journeyChapters'
import './GameHome.css'

// Equalizer segment colours per column (darkest at bottom, lightest at top)
const SEGMENT_COLOURS = {
  'be-it':     ['#FF3CAC', '#E8349A', '#D12C88', '#BA2476'],
  'master-it': ['#E040FB', '#CC38E0', '#B830C5', '#A428AA', '#9020A0'],
  'get-paid':  ['#FFB800', '#E8A800', '#D19800', '#BA8800', '#A37800', '#8C6800'],
  'live-there':['#00D4AA', '#00BC96', '#00A482'],
}

// Map milestone_type keys → column IDs used in the equalizer
const TYPE_TO_COL = {
  be_it:      'be-it',
  master_it:  'master-it',
  get_paid:   'get-paid',
  live_there: 'live-there',
}

// Column render order — all 4 milestone types as equalizer bars
const COLUMNS = ['be_it', 'master_it', 'get_paid', 'live_there']

function computeProgress(milestoneId, getTasksForMilestone) {
  const mTasks = getTasksForMilestone(milestoneId)
  if (mTasks.length === 0) return 0
  const done = mTasks.filter(t => {
    if (t.task_type === 'setup') return !!t.completed_at
    if (t.task_type === 'tier') return t.current_tier > 0
    return false
  }).length
  return Math.round((done / mTasks.length) * 100)
}

function getTierProgressPct(task) {
  if (!task || task.task_type !== 'tier') return 0
  const thresholds = task.tier_thresholds || []
  if (thresholds.length === 0) return 0
  const tier = task.current_tier || 0
  return Math.round((tier / thresholds.length) * 100)
}

function getTierValueLabel(task) {
  if (!task) return ''
  if (task.task_type === 'setup') {
    return task.completed_at ? 'Done' : 'Pending'
  }
  if (task.task_type === 'tier') {
    const thresholds = task.tier_thresholds || []
    const tier = task.current_tier || 0
    const val = thresholds[tier - 1]
    return `Level ${tier}/${thresholds.length}${val !== undefined ? ', ' + val : ''}`
  }
  return ''
}

// Map milestone type to fill CSS class (primary/dim alternating per track index)
function getFillClass(type, index) {
  const map = {
    be_it:      ['game-home-fill-pink', 'game-home-fill-pink-dim'],
    master_it:  ['game-home-fill-magenta', 'game-home-fill-magenta-dim'],
    get_paid:   ['game-home-fill-gold', 'game-home-fill-gold-dim'],
    live_there: ['game-home-fill-teal', 'game-home-fill-teal-dim'],
  }
  const pair = map[type] || ['game-home-fill-pink', 'game-home-fill-pink-dim']
  return pair[index % 2]
}

const PIPELINE_PHASES = [
  { id: 'position', label: 'Position', short: 'Pos' },
  { id: 'offer', label: 'Offer', short: 'Offer' },
  { id: 'revenue', label: 'Revenue', short: 'Rev' },
  { id: 'lead_gen', label: 'Leads', short: 'Leads' },
  { id: 'copy', label: 'Copy', short: 'Copy' },
]

function BusinessPipeline({ launchOutputs, questId }) {
  const questOutputs = (launchOutputs || []).filter(lo => lo.quest_id === questId)

  const phaseMap = {}
  for (const lo of questOutputs) {
    phaseMap[lo.phase] = lo
  }

  // Build summary from most advanced phase data
  const offer = phaseMap.offer?.output
  const revenue = phaseMap.revenue?.output
  const leadGen = phaseMap.lead_gen?.output

  const summaryLines = []
  if (offer?.grand_slam_name) summaryLines.push(offer.grand_slam_name)
  if (offer?.pricing) summaryLines.push(`$${offer.pricing}`)
  if (offer?.guarantee) summaryLines.push(offer.guarantee)
  if (revenue?.attraction?.type) summaryLines.push(`Attraction: ${revenue.attraction.type}`)
  if (leadGen?.channel) summaryLines.push(`Channel: ${leadGen.channel}`)

  return (
    <div className="game-home-pipeline">
      <div className="game-home-pipeline-title">Your Business Pipeline</div>
      <div className="game-home-pipeline-track">
        {PIPELINE_PHASES.map((phase, i) => {
          const data = phaseMap[phase.id]
          const status = data?.status || 'not_started'
          return (
            <React.Fragment key={phase.id}>
              {i > 0 && <div className="game-home-pipeline-connector" />}
              <div className={`game-home-pipeline-dot ${status}`} title={phase.label} />
            </React.Fragment>
          )
        })}
      </div>
      <div className="game-home-pipeline-labels">
        {PIPELINE_PHASES.map(phase => (
          <span key={phase.id} className="game-home-pipeline-label">{phase.short}</span>
        ))}
      </div>
      {summaryLines.length > 0 ? (
        <div className="game-home-pipeline-summary">
          {summaryLines.map((line, i) => (
            <span key={i} className="game-home-pipeline-summary-item">
              {i > 0 && ' \u00B7 '}{line}
            </span>
          ))}
        </div>
      ) : (
        <div className="game-home-pipeline-empty">
          Start your business pipeline in Claude
        </div>
      )}
    </div>
  )
}

export default function GameHome({ ambition, userId }) {
  const [stageData, setStageData] = useState(null)
  const [profile, setProfile] = useState(null)
  const [activePanel, setActivePanel] = useState(null)
  const [pathDropdownOpen, setPathDropdownOpen] = useState(false)
  const [animated, setAnimated] = useState(false)
  const [regulatePct, setRegulatePct] = useState(null)
  const [streakDays, setStreakDays] = useState(null)
  const [liveWellBars, setLiveWellBars] = useState([
    { label: 'M', height: 4, good: false },
    { label: 'N', height: 4, good: false },
    { label: 'S', height: 4, good: false },
    { label: 'B', height: 4, good: false },
    { label: 'L', height: 4, good: false },
  ])
  const dropdownRef = useRef(null)

  // Fetch user stage + profile data
  useEffect(() => {
    if (!userId) return
    async function fetchUserData() {
      const [{ data: stage }, { data: prof }] = await Promise.all([
        supabase
          .from('user_stage_progress')
          .select('hero_avatar_url, current_journey_level')
          .eq('user_id', userId)
          .maybeSingle(),
        supabase
          .from('lead_flow_profiles')
          .select('essence_archetype, custom_essence_name')
          .eq('user_id', userId)
          .maybeSingle(),
      ])
      setStageData(stage)
      setProfile(prof)

      // Regulate %: ventral/vibe_rise rate over last 7 days
      const weekAgo = new Date()
      weekAgo.setDate(weekAgo.getDate() - 7)
      const { data: nsCheckins } = await supabase
        .from('nervous_system_checkins')
        .select('after_state')
        .eq('user_id', userId)
        .gte('created_at', weekAgo.toISOString())
      if (nsCheckins && nsCheckins.length > 0) {
        const ventral = nsCheckins.filter(c => c.after_state === 'vibe_rise' || c.after_state === 'ventral').length
        setRegulatePct(Math.round((ventral / nsCheckins.length) * 100))
      }

      // Streak: consecutive days with quest completions (same logic as useChallengeData)
      const { data: completions } = await supabase
        .from('quest_completions')
        .select('completed_at')
        .eq('user_id', userId)
        .not('completed_at', 'is', null)
        .order('completed_at', { ascending: false })
        .limit(200)
      if (completions && completions.length > 0) {
        const fmtDate = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
        const dates = new Set(completions.map(c => fmtDate(new Date(c.completed_at))))
        let streak = 0
        let missesUsed = 0
        const checkDate = new Date()
        for (let i = 0; i < 200; i++) {
          const dateKey = fmtDate(checkDate)
          if (dates.has(dateKey)) {
            streak++
            missesUsed = 0
            checkDate.setDate(checkDate.getDate() - 1)
          } else if (i === 0) {
            checkDate.setDate(checkDate.getDate() - 1)
          } else if (missesUsed < 1) {
            missesUsed++
            checkDate.setDate(checkDate.getDate() - 1)
          } else {
            break
          }
        }
        setStreakDays(streak)
      }
    }
    fetchUserData()
  }, [userId])

  // Animate bars in after mount
  useEffect(() => {
    const timer = setTimeout(() => setAnimated(true), 100)
    return () => clearTimeout(timer)
  }, [])

  // Fetch today's Live Well check-ins and map to bar format
  useEffect(() => {
    if (!userId) return
    fetchTodayCheckins(userId).then(checkins => {
      const BRANCH_MAP = [
        { key: 'movement', label: 'M' },
        { key: 'nourishment', label: 'N' },
        { key: 'sleep', label: 'S' },
        { key: 'bonds', label: 'B' },
        { key: 'leisure', label: 'L' },
      ]
      const bars = BRANCH_MAP.map(b => {
        const c = checkins.find(ci => ci.branch === b.key)
        if (!c || c.value === null) return { label: b.label, height: 4, good: false }
        let height, good
        if (b.key === 'movement') {
          height = Math.max(4, Math.round((c.value / 100) * 28))
          good = false // no researched threshold
        } else if (b.key === 'sleep') {
          height = Math.max(4, Math.round((c.value / 100) * 28))
          good = c.raw_data?.rested === true
        } else if (b.key === 'bonds') {
          height = Math.max(4, Math.round((c.value / 8) * 28))
          good = false // no researched threshold
        } else if (b.key === 'leisure') {
          height = Math.max(4, Math.round((c.value / 100) * 28))
          good = c.value > 50 // play > consumption
        } else if (b.key === 'nourishment') {
          height = Math.max(4, Math.round((c.value / 100) * 28))
          good = c.value >= 70
        } else {
          height = 4
          good = false
        }
        return { label: b.label, height, good }
      })
      setLiveWellBars(bars)
    })
  }, [userId])

  // Close dropdown on outside click
  useEffect(() => {
    function handleClick(e) {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target)) {
        setPathDropdownOpen(false)
      }
    }
    document.addEventListener('mousedown', handleClick)
    return () => document.removeEventListener('mousedown', handleClick)
  }, [])

  const selectedQuest = ambition.quests.find(q => q.id === ambition.selectedQuestId)

  function togglePanel(type) {
    setActivePanel(prev => prev === type ? null : type)
  }

  // For each per-path milestone type, find the relevant milestone
  function getMilestoneByType(type) {
    return ambition.getActiveMilestones().find(m => m.milestone_type === type)
  }

  if (ambition.loading) {
    return (
      <div className="game-home-skeleton">
        <div className="game-home-skeleton-circle" />
        <div className="game-home-skeleton-bar" style={{ width: '40%', margin: '0 auto 8px' }} />
        <div className="game-home-skeleton-bar" style={{ width: '60%', margin: '0 auto 24px' }} />
        <div className="game-home-skeleton-bar" style={{ width: '100%', height: 56, borderRadius: 14 }} />
        <div className="game-home-skeleton-eq">
          <div className="game-home-skeleton-col" />
          <div className="game-home-skeleton-col" />
          <div className="game-home-skeleton-col" />
          <div className="game-home-skeleton-col" />
        </div>
      </div>
    )
  }

  return (
    <div className="game-home">

      {/* ——— Header ——— */}
      <div className="game-home-header">
        <div className="game-home-title">Your Game</div>

        <div className="game-home-path-picker" ref={dropdownRef} onClick={() => setPathDropdownOpen(o => !o)}>
          <span>{selectedQuest?.label || 'Select path'}</span>
          <span className="game-home-chevron">&#9662;</span>
          {pathDropdownOpen && ambition.quests.length > 0 && (
            <div className="game-home-path-dropdown">
              {ambition.quests.map(q => (
                <div
                  key={q.id}
                  className={`game-home-path-option ${q.id === ambition.selectedQuestId ? 'selected' : ''}`}
                  onClick={e => {
                    e.stopPropagation()
                    ambition.setSelectedQuestId(q.id)
                    setPathDropdownOpen(false)
                  }}
                >
                  {q.label}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* ——— Character Card ——— */}
      <div className="game-home-character-card">
        {stageData?.hero_avatar_url ? (
          <img
            className="game-home-character-avatar"
            src={stageData.hero_avatar_url}
            alt="Your hero"
          />
        ) : (
          <div className="game-home-character-avatar game-home-character-avatar-placeholder">
            <svg width="36" height="36" viewBox="0 0 24 24" fill="currentColor" style={{ opacity: 0.5 }}>
              <path d="M12 12c2.76 0 5-2.24 5-5s-2.24-5-5-5-5 2.24-5 5 2.24 5 5 5zm0 2c-3.33 0-10 1.67-10 5v2h20v-2c0-3.33-6.67-5-10-5z"/>
            </svg>
          </div>
        )}
        {(profile?.custom_essence_name || profile?.essence_archetype) && (
          <div className="game-home-character-name">
            {profile.custom_essence_name || profile.essence_archetype}
          </div>
        )}
        <div className="game-home-character-chapter">
          {(() => {
            const level = stageData?.current_journey_level || 4
            const { chapter } = getChapterForStage(level)
            return `Chapter ${chapter.circleStage}: ${chapter.name}`
          })()}
        </div>
      </div>

      {/* ——— Global Health Strip ——— */}
      <div className="game-home-health-strip">

        {/* Live Well */}
        <div className="game-home-health-section">
          <div className="game-home-live-well-bars">
            {liveWellBars.map(b => (
              <div key={b.label} className="game-home-lw-bar-wrap">
                <div
                  className={`game-home-lw-bar ${b.good ? 'good' : 'bad'}`}
                  style={{ height: animated ? `${b.height}px` : '0px' }}
                />
                <div className="game-home-lw-bar-label">{b.label}</div>
              </div>
            ))}
          </div>
          <div className="game-home-health-label">Live Well</div>
        </div>

        {/* Regulate */}
        <div className="game-home-health-section">
          <div className="game-home-regulate-row">
            <div className="game-home-pulse-icon">
              <div className="game-home-pulse-ring" />
              <div className="game-home-pulse-dot" />
            </div>
            <span className="game-home-regulate-val">{regulatePct !== null ? `${regulatePct}%` : '--'}</span>
          </div>
          <div className="game-home-health-label">Regulate</div>
        </div>

        {/* Streak */}
        <div className="game-home-health-section">
          <div className="game-home-streak-badge">
            <span className="game-home-streak-flame">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="var(--accent-gold)"><path d="M13.5.67s.74 2.65.74 4.8c0 2.06-1.35 3.73-3.41 3.73-2.07 0-3.63-1.67-3.63-3.73l.03-.36C5.21 7.51 4 10.62 4 14c0 4.42 3.58 8 8 8s8-3.58 8-8C20 8.61 17.41 3.8 13.5.67zM11.71 19c-1.78 0-3.22-1.4-3.22-3.14 0-1.62 1.05-2.76 2.81-3.12 1.77-.36 3.6-1.21 4.62-2.58.39 1.29.59 2.65.59 4.04 0 2.65-2.15 4.8-4.8 4.8z"/></svg>
            </span>
            <span className="game-home-streak-val">{streakDays !== null ? `${streakDays} day${streakDays !== 1 ? 's' : ''}` : '--'}</span>
          </div>
          <div className="game-home-health-label">Streak</div>
        </div>

      </div>

      {/* ——— Big Ambition Text ——— */}
      <div className="game-home-ambition">
        {selectedQuest?.big_ambition ? (
          <>
            <p>&ldquo;{selectedQuest.big_ambition}&rdquo;</p>
            {!selectedQuest.big_ambition_unlocked && (
              <span className="game-home-lock-icon">
                <svg width="12" height="12" viewBox="0 0 24 24" fill="currentColor"><path d="M18 8h-1V6c0-2.76-2.24-5-5-5S7 3.24 7 6v2H6c-1.1 0-2 .9-2 2v10c0 1.1.9 2 2 2h12c1.1 0 2-.9 2-2V10c0-1.1-.9-2-2-2zm-6 9c-1.1 0-2-.9-2-2s.9-2 2-2 2 .9 2 2-.9 2-2 2zm3.1-9H8.9V6c0-1.71 1.39-3.1 3.1-3.1 1.71 0 3.1 1.39 3.1 3.1v2z"/></svg>
              </span>
            )}
          </>
        ) : (
          <span className="game-home-ambition-empty">
            {selectedQuest
              ? 'Set your ambition in your second call'
              : 'Select a path to see your ambition'}
          </span>
        )}
      </div>

      {/* ——— Business Pipeline ——— */}
      <BusinessPipeline
        launchOutputs={ambition.launchOutputs}
        questId={ambition.selectedQuestId}
      />

      {/* ——— Equalizer ——— */}
      <div className="game-home-equalizer-wrapper">
        <div className="game-home-equalizer">
          {COLUMNS.map(type => {
            const cfg = MILESTONE_CONFIG[type]
            const colId = TYPE_TO_COL[type]
            const milestone = getMilestoneByType(type)
            const progress = milestone
              ? computeProgress(milestone.id, ambition.getTasksForMilestone)
              : 0
            const segments = SEGMENT_COLOURS[colId] || []
            const segmentHeightPct = progress / segments.length
            const isActive = activePanel === type

            return (
              <div
                key={type}
                className={`game-home-eq-column${isActive ? ' active' : ''}`}
                data-col={colId}
                onClick={() => togglePanel(type)}
              >
                <div className="game-home-eq-bar-container">
                  <div className="game-home-eq-pct" style={progress === 0 ? { opacity: 0.4 } : undefined}>{progress}%</div>
                  {segments.map((color, i) => {
                    // Stack segments from bottom: each segment is segmentHeightPct tall
                    const heightPct = animated ? segmentHeightPct : 0
                    const bottomPct = animated ? i * segmentHeightPct : 0
                    return (
                      <div
                        key={i}
                        className="game-home-eq-segment"
                        style={{
                          background: color,
                          bottom: `${bottomPct}%`,
                          height: `${heightPct}%`,
                        }}
                      />
                    )
                  })}
                </div>
              </div>
            )
          })}
        </div>

        {/* Labels */}
        <div className="game-home-eq-labels">
          {COLUMNS.map(type => {
            const cfg = MILESTONE_CONFIG[type]
            const colId = TYPE_TO_COL[type]
            const milestone = getMilestoneByType(type)
            const locks = milestone
              ? ambition.getLocksForMilestone(milestone.id)
              : []
            const clearedAll = locks.length > 0 && locks.every(l => l.cleared)
            const isActive = activePanel === type

            return (
              <div
                key={type}
                className={`game-home-eq-label${isActive ? ' active' : ''}`}
                data-col={colId}
                onClick={() => togglePanel(type)}
              >
                <span className="game-home-eq-label-name">{cfg.label}</span>
                <span
                  className="game-home-eq-label-lock"
                  style={clearedAll ? { color: 'var(--accent-gold)' } : {}}
                >
                  {clearedAll ? (
                    <svg width="12" height="12" viewBox="0 0 24 24" fill="currentColor"><path d="M9 16.17L4.83 12l-1.42 1.41L9 19 21 7l-1.41-1.41z"/></svg>
                  ) : (
                    <svg width="12" height="12" viewBox="0 0 24 24" fill="currentColor"><path d="M18 8h-1V6c0-2.76-2.24-5-5-5S7 3.24 7 6v2H6c-1.1 0-2 .9-2 2v10c0 1.1.9 2 2 2h12c1.1 0 2-.9 2-2V10c0-1.1-.9-2-2-2zm-6 9c-1.1 0-2-.9-2-2s.9-2 2-2 2 .9 2 2-.9 2-2 2zm3.1-9H8.9V6c0-1.71 1.39-3.1 3.1-3.1 1.71 0 3.1 1.39 3.1 3.1v2z"/></svg>
                  )}
                </span>
              </div>
            )
          })}
        </div>
      </div>

      {/* ——— Detail Panels — per-quest + global identity/location ——— */}
      {COLUMNS.map(type => {
        const cfg = MILESTONE_CONFIG[type]
        const milestone = getMilestoneByType(type)
        const isOpen = activePanel === type
        const progress = milestone
          ? computeProgress(milestone.id, ambition.getTasksForMilestone)
          : 0
        const locks = milestone
          ? ambition.getLocksForMilestone(milestone.id)
          : []
        const uncleared = locks.filter(l => !l.cleared).length
        const clearedAll = locks.length > 0 && uncleared === 0
        const coreTasks = milestone
          ? ambition.getTasksForMilestone(milestone.id).filter(t => t.trunk_type === 'core' || t.task_type === 'tier')
          : []

        return (
          <div
            key={type}
            className={`game-home-detail-panel${isOpen ? ' open' : ''}`}
          >
            <div className="game-home-detail-inner">
              <div className="game-home-detail-header">
                <span className="game-home-detail-title" style={{ color: cfg.colorVar }}>
                  {cfg.label}
                </span>
                <span className="game-home-detail-overall">{progress}% overall</span>
              </div>

              <div className={`game-home-detail-locks${clearedAll ? ' cleared' : ''}`}>
                {clearedAll ? (
                  <>
                    <svg width="12" height="12" viewBox="0 0 24 24" fill="currentColor"><path d="M9 16.17L4.83 12l-1.42 1.41L9 19 21 7l-1.41-1.41z"/></svg>
                    {' '}All locks cleared
                  </>
                ) : (
                  <>
                    <svg width="12" height="12" viewBox="0 0 24 24" fill="currentColor"><path d="M18 8h-1V6c0-2.76-2.24-5-5-5S7 3.24 7 6v2H6c-1.1 0-2 .9-2 2v10c0 1.1.9 2 2 2h12c1.1 0 2-.9 2-2V10c0-1.1-.9-2-2-2zm-6 9c-1.1 0-2-.9-2-2s.9-2 2-2 2 .9 2 2-.9 2-2 2zm3.1-9H8.9V6c0-1.71 1.39-3.1 3.1-3.1 1.71 0 3.1 1.39 3.1 3.1v2z"/></svg>
                    {' '}{uncleared} lock{uncleared !== 1 ? 's' : ''} remaining
                  </>
                )}
              </div>

              {coreTasks.length > 0 ? (
                coreTasks.map((task, i) => {
                  const hasLock = locks.some(l => l.task_id === task.id && !l.cleared)
                  const fillPct = isOpen ? getTierProgressPct(task) : 0
                  const fillClass = getFillClass(type, i)

                  return (
                    <div key={task.id} className="game-home-tier-track">
                      <div className="game-home-tier-label-row">
                        <span className="game-home-tier-name">
                          {task.label}
                          {hasLock && <span className="game-home-lock-sm"><svg width="10" height="10" viewBox="0 0 24 24" fill="currentColor"><path d="M18 8h-1V6c0-2.76-2.24-5-5-5S7 3.24 7 6v2H6c-1.1 0-2 .9-2 2v10c0 1.1.9 2 2 2h12c1.1 0 2-.9 2-2V10c0-1.1-.9-2-2-2zm-6 9c-1.1 0-2-.9-2-2s.9-2 2-2 2 .9 2 2-.9 2-2 2zm3.1-9H8.9V6c0-1.71 1.39-3.1 3.1-3.1 1.71 0 3.1 1.39 3.1 3.1v2z"/></svg></span>}
                        </span>
                        <span className="game-home-tier-value">
                          {getTierValueLabel(task)}
                        </span>
                      </div>
                      <div className="game-home-tier-bar-bg">
                        <div
                          className={`game-home-tier-bar-fill ${fillClass}`}
                          style={{ width: `${fillPct}%` }}
                        />
                      </div>
                    </div>
                  )
                })
              ) : (
                <div style={{ color: 'var(--text-faint)', fontSize: 12, fontStyle: 'italic' }}>
                  No tracks yet
                </div>
              )}
            </div>
          </div>
        )
      })}

    </div>
  )
}

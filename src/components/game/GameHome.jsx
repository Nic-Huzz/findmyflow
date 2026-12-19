// src/components/game/GameHome.jsx
// Home tab for the Ambition Game — avatar, gauges, ambition text, equalizer, detail panel
import { useState, useEffect, useRef } from 'react'
import { supabase } from '../../lib/supabaseClient'
import { MILESTONE_CONFIG } from '../../data/ambitionStarters'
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

// Column render order
const COLUMNS = ['be_it', 'master_it', 'get_paid', 'live_there']

// Placeholder Live Well bar data
const LIVE_WELL_BARS = [
  { label: 'M', height: 22, good: true },
  { label: 'E', height: 14, good: false },
  { label: 'S', height: 26, good: true },
  { label: 'B', height: 18, good: true },
  { label: 'L', height: 10, good: false },
]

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
    return `Level ${tier}/${thresholds.length}${val !== undefined ? ' — ' + val : ''}`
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

export default function GameHome({ ambition, userId }) {
  const [stageData, setStageData] = useState(null)
  const [profile, setProfile] = useState(null)
  const [activePanel, setActivePanel] = useState(null)
  const [pathDropdownOpen, setPathDropdownOpen] = useState(false)
  const [animated, setAnimated] = useState(false)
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
    }
    fetchUserData()
  }, [userId])

  // Animate bars in after mount
  useEffect(() => {
    const timer = setTimeout(() => setAnimated(true), 100)
    return () => clearTimeout(timer)
  }, [])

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
    return <div className="game-home-loading">Loading...</div>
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

      {/* ——— Global Health Strip ——— */}
      <div className="game-home-health-strip">

        {/* Live Well */}
        <div className="game-home-health-section">
          <div className="game-home-live-well-bars">
            {LIVE_WELL_BARS.map(b => (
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
            <span className="game-home-regulate-val">72%</span>
          </div>
          <div className="game-home-health-label">Regulate</div>
        </div>

        {/* Streak */}
        <div className="game-home-health-section">
          <div className="game-home-streak-badge">
            <span className="game-home-streak-flame">&#128293;</span>
            <span className="game-home-streak-val">12 days</span>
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
              <span className="game-home-lock-icon">&#128274;</span>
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
                  <div className="game-home-eq-pct">{progress}%</div>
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
                  {clearedAll ? '✓' : '🔒'}
                </span>
              </div>
            )
          })}
        </div>
      </div>

      {/* ——— Detail Panels ——— */}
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
                  <>&#10003; All locks cleared</>
                ) : (
                  <>&#128274; {uncleared} lock{uncleared !== 1 ? 's' : ''} remaining</>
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
                          {hasLock && <span className="game-home-lock-sm">&#128274;</span>}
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

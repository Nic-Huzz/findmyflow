/**
 * QuestBoardCard — Collapsible quest card for the Quests tab.
 * Shows a life path being actively pursued with its tasks.
 * Option A visual design: progressive disclosure, collapsible experiences.
 */

import { useState, useEffect, useRef } from 'react'
import { useNavigate } from 'react-router-dom'
import { STATE_META } from './LifePathMap/lifePaths'
import { supabase } from '../lib/supabaseClient'
import { getDimensionById, DOME_DIMENSIONS } from '../data/domeDimensions'
import { LIFE_FUEL_CHANNELS, CHANNEL_IDS } from '../data/channelMapping'
import MiniQuestRadar from './MiniQuestRadar'
import { QuestRadarCard } from './PerQuestRadar'
import HealingFlowModal from './HealingFlowModal'
import GroanCompletionModal from './GroanCompletionModal'
import DomeGrowthOverlay from './DomeGrowthOverlay'
import WahooCreator from './WahooCreator'
import {
  BoltIcon,
  HeartIcon,
  CheckCircleIcon,
  PauseCircleIcon,
  ClockIcon,
  FireIcon,
  MinusCircleIcon,
  MoonIcon,
  FaceSmileIcon,
  ExclamationTriangleIcon,
} from '@heroicons/react/24/solid'
import { getCached, generate, markAccepted, markDismissed, STRIKE_TYPES, getGapDimensions } from '../lib/passionChallengeEngine'
import './QuestBoardCard.css'

const STATE_LABELS = {
  vibe_rise: 'Vibe Rise',
  fun: 'Fun',
  pressure: 'Stressful',
  uninterested: 'Bored',
}

const STATE_ICONS = {
  vibe_rise: <FireIcon style={{ width: 16, height: 16, color: 'var(--accent-gold)' }} />,
  fun: <FaceSmileIcon style={{ width: 16, height: 16, color: 'var(--color-success)' }} />,
  pressure: <ExclamationTriangleIcon style={{ width: 16, height: 16, color: 'var(--color-danger)' }} />,
  uninterested: <MinusCircleIcon style={{ width: 16, height: 16, color: 'var(--text-muted)' }} />,
}

export default function QuestBoardCard({ quest, tasks, experiences = [], userId, onUpdate, alwaysExpanded = false, weeklyFocusId = null, onPickWeeklyFocus = null, radarProgress = null, radarAliveness = null }) {
  const navigate = useNavigate()
  const [expanded, setExpanded] = useState(alwaysExpanded)
  const [showAllTasks, setShowAllTasks] = useState(false)
  const [taskInput, setTaskInput] = useState('')
  const [showTaskInput, setShowTaskInput] = useState(false)
  const [showWahooCreator, setShowWahooCreator] = useState(false)
  const [wahooCreatorText, setWahooCreatorText] = useState('')
  const [saving, setSaving] = useState(false)
  const [showClose, setShowClose] = useState(false)
  const [showMenu, setShowMenu] = useState(false)
  const [showRenameProject, setShowRenameProject] = useState(false)
  const [renaming, setRenaming] = useState(null) // null | 'quest' | expId
  const [renameText, setRenameText] = useState('')
  const renameRef = useRef(null)
  const renameSavingRef = useRef(false)
  const [healingTaskId, setHealingTaskId] = useState(null)
  const [healingTaskText, setHealingTaskText] = useState('')
  const [healingExistingData, setHealingExistingData] = useState(null)
  const [healingIntentions, setHealingIntentions] = useState({})
  const [outcomeTaskId, setOutcomeTaskId] = useState(null)
  const [groanModalChallenge, setGroanModalChallenge] = useState(null)
  const [domeGrowthData, setDomeGrowthData] = useState(null)
  const [signalTaskId, setSignalTaskId] = useState(null)
  const [expandedTaskId, setExpandedTaskId] = useState(null)
  const [collapsedExps, setCollapsedExps] = useState(new Set())
  const [addingProject, setAddingProject] = useState(false)
  const [newProjectName, setNewProjectName] = useState('')
  const addProjectRef = useRef(null)
  const [challengeDims, setChallengeDims] = useState({})
  const [challengeDimValues, setChallengeDimValues] = useState({})
  const [reRatingExpId, setReRatingExpId] = useState(null)
  const inputRef = useRef(null)

  // Next Move (passion challenge recommendation)
  const [nextMoveExpanded, setNextMoveExpanded] = useState(false)
  const [nextMoveLoading, setNextMoveLoading] = useState(false)
  const [nextMoveRec, setNextMoveRec] = useState(null)
  const [manualMode, setManualMode] = useState(false)
  const [manualStrikeType, setManualStrikeType] = useState(null)
  const [manualDims, setManualDims] = useState([])
  const [gapDimIds, setGapDimIds] = useState([])

  const stateMeta = STATE_META[quest.predicted_state]
  const courageCount = tasks.filter(t => t.is_courage_challenge).length
  const courageDoneCount = tasks.filter(t => t.is_courage_challenge && t.done).length
  const taskIdKey = tasks.map(t => t.id).join(',')

  // Read passion challenge rec from localStorage cache
  useEffect(() => {
    setNextMoveRec(getCached(quest.id))
    setNextMoveExpanded(false)
    setManualMode(false)
  }, [quest.id])

  // Load gap dimensions for manual mode (accounts for actual progress).
  // Dep is quest.id only — current_dimensions is an object ref that would
  // re-trigger on every parent re-render. Dims only change when quest changes.
  useEffect(() => {
    if (!quest.current_dimensions || !Object.keys(quest.current_dimensions).length) return
    getGapDimensions(quest.id).then(setGapDimIds).catch(() => setGapDimIds([]))
  }, [quest.id]) // eslint-disable-line react-hooks/exhaustive-deps

  // Load healing intentions for all tasks
  useEffect(() => {
    if (!tasks.length) return
    const taskIds = tasks.map(t => t.id)
    supabase
      .from('healing_intentions')
      .select('quest_task_id, pattern, healing_stage, expectation_text, outcome')
      .in('quest_task_id', taskIds)
      .then(({ data }) => {
        if (data) {
          const byTask = {}
          data.forEach(h => { byTask[h.quest_task_id] = h })
          setHealingIntentions(byTask)
        }
      })
  }, [taskIdKey])

  // Load expansion dimensions for courage challenges
  useEffect(() => {
    const groanIds = tasks.filter(t => t.groan_challenge_id).map(t => t.groan_challenge_id)
    if (!groanIds.length) return
    supabase
      .from('groan_challenges')
      .select('id, expansion_dimensions, dimension_values')
      .in('id', groanIds)
      .then(({ data }) => {
        if (data) {
          const dims = {}
          const vals = {}
          data.forEach(g => {
            dims[g.id] = g.expansion_dimensions || []
            vals[g.id] = g.dimension_values || {}
          })
          setChallengeDims(dims)
          setChallengeDimValues(vals)
        }
      })
  }, [taskIdKey])

  const addTask = async () => {
    if (!taskInput.trim() || saving) return
    setSaving(true)
    try {
      const { error } = await supabase.from('quest_tasks').insert({
        quest_id: quest.id,
        user_id: userId,
        text: taskInput.trim(),
        is_courage_challenge: false,
        sort_order: tasks.length,
        timeframe: 'week',
      }).select('id').single()

      if (error) console.error('Add task error:', error)
      else {
        setTaskInput('')
        await supabase.rpc('increment_scores', {
          p_user_id: userId, p_project_id: null, p_category: 'courage', p_points: 2,
        }).catch(() => {})
        onUpdate?.()
      }
    } catch (e) { console.error('Add task error:', e) }
    setSaving(false)
  }

  const toggleTask = async (task) => {
    const newDone = !task.done

    if (newDone && task.is_courage_challenge) {
      if (!task.groan_challenge_id) return
      if (groanModalChallenge) return
      try {
        const { data: gc } = await supabase
          .from('groan_challenges').select('*')
          .eq('id', task.groan_challenge_id).single()
        if (gc && gc.status !== 'completed') {
          setGroanModalChallenge(gc)
          return
        }
      } catch (e) {
        console.warn('Error fetching groan challenge:', e)
        return
      }
    }

    const { error } = await supabase.from('quest_tasks')
      .update({
        done: newDone,
        completed_at: newDone ? new Date().toISOString() : null,
        ...((!newDone && task.is_courage_challenge) ? { safety_status: null } : {}),
      })
      .eq('id', task.id)
    if (error) console.error('Toggle task error:', error)

    if (task.groan_challenge_id) {
      await supabase.from('groan_challenges')
        .update({ status: newDone ? 'completed' : 'accepted', completed_at: newDone ? new Date().toISOString() : null })
        .eq('id', task.groan_challenge_id)
    }

    if (newDone && !task.is_courage_challenge) {
      supabase.rpc('increment_scores', {
        p_user_id: userId, p_project_id: null, p_category: 'courage', p_points: 3,
      }).catch(() => {})
    }
    if (!newDone && !task.is_courage_challenge) {
      supabase.rpc('increment_scores', {
        p_user_id: userId, p_project_id: null, p_category: 'courage', p_points: -3,
      }).catch(() => {})
    }

    const hi = healingIntentions[task.id]
    if (newDone && hi?.expectation_text && !hi?.outcome) {
      setOutcomeTaskId(task.id)
    }

    if (newDone && !task.is_courage_challenge && !task.task_signal) {
      setSignalTaskId(task.id)
      return
    }

    onUpdate?.()
  }

  const handleOutcome = async (taskId, outcome) => {
    await supabase.from('healing_intentions')
      .update({ outcome, updated_at: new Date().toISOString() })
      .eq('quest_task_id', taskId)
    supabase.rpc('increment_scores', {
      p_user_id: userId, p_project_id: null, p_category: 'healing', p_points: 2,
    }).catch(() => {})
    setOutcomeTaskId(null)
    onUpdate?.()
  }

  const handleTaskSignal = async (taskId, signal) => {
    setSignalTaskId(null)
    await supabase.from('quest_tasks').update({ task_signal: signal }).eq('id', taskId)
    onUpdate?.()
  }

  const closeQuest = async (reason) => {
    const status = reason === 'achieved' ? 'completed' : 'closed'
    const { error } = await supabase.from('quests')
      .update({ status, close_reason: reason, updated_at: new Date().toISOString() })
      .eq('id', quest.id)
    if (error) console.error('Close quest error:', error)
    else {
      if (reason === 'achieved') {
        supabase.rpc('increment_scores', {
          p_user_id: userId, p_project_id: null, p_category: 'courage', p_points: 10,
        }).catch(() => {})

        supabase.from('quests')
          .select('id', { count: 'exact', head: true })
          .eq('user_id', userId)
          .eq('close_reason', 'achieved')
          .then(({ count }) => {
            if (count === 1) import('../lib/mysteryBoxes').then(m => m.earnMysteryBox(userId, 'first_quest_achieved', 'silver'))
          }).then(() => {}).catch(() => {})
      }
      setShowClose(false)
      setShowMenu(false)
      onUpdate?.()
    }
  }

  const saveRename = async () => {
    if (renameSavingRef.current || !renameText.trim()) return
    renameSavingRef.current = true
    if (renaming === 'quest') {
      await supabase.from('quests').update({ label: renameText.trim() }).eq('id', quest.id)
    } else if (renaming) {
      await supabase.from('quest_experiences').update({ label: renameText.trim() }).eq('id', renaming)
    }
    setRenaming(null)
    setRenameText('')
    renameSavingRef.current = false
    onUpdate?.()
  }

  const startRename = (type, currentName) => {
    setRenaming(type)
    setRenameText(currentName)
    setShowMenu(false)
    setTimeout(() => renameRef.current?.focus(), 50)
  }

  const reRateExperience = async (expId, newState) => {
    const { error } = await supabase.from('quest_experiences')
      .update({ capacity_state: newState, updated_at: new Date().toISOString() })
      .eq('id', expId)
    if (error) console.error('Re-rate experience error:', error)
    setReRatingExpId(null)
    onUpdate?.()
  }

  const addProject = async () => {
    if (!newProjectName.trim()) return
    const { error } = await supabase.from('quest_experiences').insert({
      quest_id: quest.id,
      user_id: userId,
      label: newProjectName.trim(),
      capacity_state: null,
    })
    if (error) console.error('Add project error:', error)
    setAddingProject(false)
    setNewProjectName('')
    onUpdate?.()
  }

  const toggleExp = (expId) => {
    setReRatingExpId(null)
    setCollapsedExps(prev => {
      const next = new Set(prev)
      if (next.has(expId)) next.delete(expId)
      else next.add(expId)
      return next
    })
  }

  // ── Next Move helpers ──
  const isPassionPath = quest.status === 'active'
    && !quest.is_current_job && !quest.is_bridge_job
    && quest.current_dimensions && Object.keys(quest.current_dimensions).length > 0

  const [preselectedExpId, setPreselectedExpId] = useState(null)

  const handleAcceptChallenge = async () => {
    if (!nextMoveRec) return
    await markAccepted(quest.id, userId)
    setWahooCreatorText(nextMoveRec.challenge)
    // Pre-select the project if AI identified one
    if (nextMoveRec.experience_label) {
      const match = activeExperiences.find(e => e.label === nextMoveRec.experience_label)
      if (match) setPreselectedExpId(match.id)
    }
    setShowWahooCreator(true)
    setNextMoveRec(null)
    setNextMoveExpanded(false)
  }

  const handleRefreshChallenge = async () => {
    setNextMoveLoading(true)
    try {
      await markDismissed(quest.id, userId)
      const rec = await generate(quest.id, userId)
      setNextMoveRec(rec)
    } catch (e) {
      console.warn('Error generating challenge:', e)
    } finally {
      setNextMoveLoading(false)
    }
  }

  const handleManualGenerate = async () => {
    if (!manualStrikeType || !manualDims.length) return
    setNextMoveLoading(true)
    try {
      setManualMode(false)
      const rec = await generate(quest.id, userId, {
        strikeType: manualStrikeType,
        dimensions: manualDims,
      })
      setNextMoveRec(rec)
      setManualStrikeType(null)
      setManualDims([])
    } catch (e) {
      console.warn('Error generating challenge:', e)
    } finally {
      setNextMoveLoading(false)
    }
  }

  const activeExperiences = experiences.filter(e => e.status === 'active')
  const hasExperiences = activeExperiences.length > 0
  const incomplete = tasks.filter(t => !t.done)
  const completed = tasks.filter(t => t.done)

  const getDims = (task) => {
    if (!task.groan_challenge_id) return []
    return challengeDims[task.groan_challenge_id] || []
  }
  const getDimVals = (task) => {
    if (!task.groan_challenge_id) return {}
    return challengeDimValues[task.groan_challenge_id] || {}
  }

  const renderNextMove = () => {
    if (!isPassionPath || !nextMoveRec) return null

    return (
      <div
        className={`qbc-next-move ${nextMoveExpanded ? 'qbc-next-move--expanded' : ''}`}
        onClick={() => !nextMoveExpanded && setNextMoveExpanded(true)}
      >
        <div className="qbc-next-move-header">
          <span className="qbc-next-move-icon">✦</span>
          <span className="qbc-next-move-title">Your next move</span>
        </div>

        <div className="qbc-next-move-challenge">
          "{nextMoveRec.challenge}"
        </div>

        {nextMoveExpanded && (
          <div className="qbc-next-move-detail">
            {nextMoveRec.stretches?.length > 0 && (
              <div className="qbc-next-move-dims">
                {nextMoveRec.stretches.map(dimId => {
                  const dim = getDimensionById(dimId)
                  if (!dim) return null
                  return <span key={dimId} className="qbc-next-move-dim">{dim.icon} {dim.label}</span>
                })}
              </div>
            )}

            <div className="qbc-next-move-permission">{nextMoveRec.permission}</div>
            <div className="qbc-next-move-closer">{nextMoveRec.closer}</div>

            <div className="qbc-next-move-actions">
              <button className="qbc-next-move-accept" onClick={(e) => { e.stopPropagation(); handleAcceptChallenge() }}>
                Let's do it
              </button>
              <button
                className="qbc-next-move-refresh"
                onClick={(e) => { e.stopPropagation(); handleRefreshChallenge() }}
                disabled={nextMoveLoading}
              >
                {nextMoveLoading ? 'Thinking...' : 'Show me another'}
              </button>
            </div>

            {!manualMode && (
              <button
                className="qbc-next-move-manual-link"
                onClick={(e) => { e.stopPropagation(); setManualMode(true) }}
              >
                Choose my own
              </button>
            )}

            {manualMode && (
              <div className="qbc-next-move-manual" onClick={(e) => e.stopPropagation()}>
                <div className="qbc-manual-label">Pick a challenge type</div>
                <div className="qbc-manual-types">
                  {STRIKE_TYPES.map(t => (
                    <button
                      key={t.id}
                      className={`qbc-manual-type ${manualStrikeType === t.id ? 'qbc-manual-type--selected' : ''}`}
                      onClick={() => setManualStrikeType(t.id)}
                    >
                      {t.label}
                    </button>
                  ))}
                </div>
                <div className="qbc-manual-label">Push which edges?</div>
                <div className="qbc-manual-dims">
                  {gapDimIds.map(dimId => {
                    const dim = getDimensionById(dimId)
                    if (!dim) return null
                    const selected = manualDims.includes(dimId)
                    return (
                      <button
                        key={dimId}
                        className={`qbc-manual-dim ${selected ? 'qbc-manual-dim--selected' : ''}`}
                        onClick={() => setManualDims(prev =>
                          selected ? prev.filter(d => d !== dimId) : [...prev, dimId].slice(0, 3)
                        )}
                      >
                        {dim.icon} {dim.label}
                      </button>
                    )
                  })}
                </div>
                <button
                  className="qbc-next-move-accept"
                  disabled={!manualStrikeType || !manualDims.length || nextMoveLoading}
                  onClick={handleManualGenerate}
                >
                  {nextMoveLoading ? 'Thinking...' : 'Generate'}
                </button>
              </div>
            )}
          </div>
        )}
      </div>
    )
  }

  const renderTaskRow = (task) => {
    const dims = getDims(task)
    const hasDims = dims.length > 0
    const isTaskExpanded = expandedTaskId === task.id
    const isFocused = weeklyFocusId === task.id
    const canPickFocus = task.is_courage_challenge && !task.done && onPickWeeklyFocus
    return (
    <div key={task.id}>
      <div
        className={`qbc-task-row ${isTaskExpanded ? 'qbc-task-row--expanded' : ''} ${isFocused ? 'qbc-task-row--focused' : ''}`}
        onClick={hasDims ? () => setExpandedTaskId(isTaskExpanded ? null : task.id) : undefined}
      >
        {canPickFocus ? (
          <button className={`qbc-focus-radio ${isFocused ? 'qbc-focus-radio--active' : ''}`} onClick={(e) => { e.stopPropagation(); onPickWeeklyFocus(task.id) }}>
            {isFocused ? '●' : '○'}
          </button>
        ) : (
          <button className="qbc-check" onClick={(e) => { e.stopPropagation(); toggleTask(task) }} />
        )}
        <div className="qbc-task-content">
          <div className="qbc-task-text">{task.text}</div>
        </div>
        <div className="qbc-task-icons">
          {task.is_courage_challenge && (
            <button className="qbc-icon-btn" onClick={(e) => {
              e.stopPropagation()
              if (task.done) return
              setHealingTaskId(task.id)
              setHealingTaskText(task.text || '')
              setHealingExistingData(healingIntentions[task.id] || null)
            }} title={!task.done ? 'Feeling stuck?' : undefined}>
              <span className="qbc-icon-courage"><BoltIcon style={{ width: 14, height: 14 }} /></span>
            </button>
          )}
          {healingIntentions[task.id] && <span className="qbc-icon-heal"><HeartIcon style={{ width: 14, height: 14, color: 'var(--color-success)' }} /></span>}
          {hasDims && <span className="qbc-dim-hint">{isTaskExpanded ? '▴' : '▾'}</span>}
        </div>
      </div>
      {isTaskExpanded && hasDims && (
        <div className="qbc-dims">
          {dims.map(d => {
            const dim = getDimensionById(d)
            if (!dim) return null
            const val = getDimVals(task)[d]
            let tierLabel = null
            if (val != null) {
              if (dim.type === 'numeric') {
                tierLabel = val
              } else {
                const tier = dim.levels?.find(l => l.level === val)
                tierLabel = tier?.label || `Level ${val}`
              }
            }
            return (
              <div key={d} className="qbc-dim-row">
                <span className="qbc-dim-name">{dim.icon} {dim.label}:</span>
                <span className="qbc-dim-value">{tierLabel || 'Not set'}</span>
              </div>
            )
          })}
        </div>
      )}
      {signalTaskId === task.id && (
        <div className="qbc-signal-row">
          <button className="qbc-signal-btn" onClick={() => handleTaskSignal(task.id, 'lit_me_up')}><FireIcon style={{ width: 14, height: 14, marginRight: 4, verticalAlign: 'text-bottom' }} /> Lit me up</button>
          <button className="qbc-signal-btn" onClick={() => handleTaskSignal(task.id, 'was_okay')}><MinusCircleIcon style={{ width: 14, height: 14, marginRight: 4, verticalAlign: 'text-bottom' }} /> Was okay</button>
          <button className="qbc-signal-btn" onClick={() => handleTaskSignal(task.id, 'bored')}><MoonIcon style={{ width: 14, height: 14, marginRight: 4, verticalAlign: 'text-bottom' }} /> Bored</button>
        </div>
      )}
    </div>
  )}

  const renderCompletedRow = (task) => (
    <div key={task.id} className="qbc-task-row qbc-task-row--done">
      <button className="qbc-check qbc-check--done" onClick={() => toggleTask(task)}>✓</button>
      <div className="qbc-task-content">
        <div className="qbc-task-text">{task.text}</div>
      </div>
      <div className="qbc-task-icons">
        {task.is_courage_challenge && <span className="qbc-icon-courage"><BoltIcon style={{ width: 14, height: 14 }} /></span>}
        {healingIntentions[task.id] && <span className="qbc-icon-heal"><HeartIcon style={{ width: 14, height: 14, color: 'var(--color-success)' }} /></span>}
      </div>
    </div>
  )

  const totalTasks = tasks.length
  const completedTasks = tasks.filter(t => t.done).length
  const progressPct = totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : 0
  const hasRadarData = quest.current_dimensions && Object.keys(quest.current_dimensions).length > 0

  return (
    <div className={`qbc ${!alwaysExpanded ? 'qbc--tile' : ''}`}>
      {/* Header */}
      <div className="qbc-header">
        <div className="qbc-header-main" onClick={() => { if (!alwaysExpanded) { setExpanded(!expanded); setShowMenu(false) } }}>
          {/* Mini radar thumbnail (tile mode only) */}
          {!alwaysExpanded && hasRadarData && (
            <MiniQuestRadar quest={quest} actualProgress={radarProgress} />
          )}
          {renaming === 'quest' ? (
            <input ref={renameRef} className="qbc-rename-input" value={renameText}
              onChange={e => setRenameText(e.target.value)}
              onKeyDown={e => { if (e.key === 'Enter') saveRename(); if (e.key === 'Escape') setRenaming(null) }}
              onBlur={saveRename}
              onClick={e => e.stopPropagation()} />
          ) : (
            <div className="qbc-title-group">
              <div className="qbc-title">{quest.label}</div>
              {quest.flow_statement && <div className="qbc-flow-subtitle">{quest.flow_statement}</div>}
              <div className="qbc-meta">
                {totalTasks > 0 && completedTasks === totalTasks ? (
                  <span className="qbc-badge qbc-badge--done">All done</span>
                ) : courageCount > 0 ? (
                  <span className="qbc-badge qbc-badge--courage">{courageDoneCount}/{courageCount} courage</span>
                ) : totalTasks > 0 ? (
                  <span className="qbc-badge qbc-badge--tasks">{completedTasks}/{totalTasks}</span>
                ) : null}
              </div>
              {/* Progress bar (tile mode only) */}
              {!alwaysExpanded && totalTasks > 0 && (
                <div className="qbc-progress">
                  <div className="qbc-progress-bar" style={{ width: `${progressPct}%` }} />
                </div>
              )}
            </div>
          )}
          {!alwaysExpanded && <div className="qbc-chevron">{expanded ? '▴' : '▾'}</div>}
        </div>
        <button className="qbc-menu-trigger" onClick={(e) => { e.stopPropagation(); setShowMenu(!showMenu); setShowClose(false); setShowRenameProject(false) }}>···</button>
        {showMenu && (
          <div className="qbc-menu-dropdown">
            {!showClose && !showRenameProject ? (
              <>
                <button className="qbc-menu-item" onClick={() => startRename('quest', quest.label)}>Rename path</button>
                <button className="qbc-menu-item" disabled={!hasExperiences} onClick={() => hasExperiences && setShowRenameProject(true)}>Rename project</button>
                <button className="qbc-menu-item" onClick={() => { setAddingProject(true); setShowMenu(false); setExpanded(true); setTimeout(() => addProjectRef.current?.focus(), 50) }}>Add project</button>
                <button className="qbc-menu-item" onClick={() => setShowClose(true)}>Close path</button>
              </>
            ) : showRenameProject ? (
              <div className="qbc-close-options">
                <div className="qbc-close-title">Which project?</div>
                {activeExperiences.map(exp => (
                  <button key={exp.id} className="qbc-close-btn" onClick={() => { startRename(exp.id, exp.label); setShowRenameProject(false) }}>{exp.label}</button>
                ))}
                <button className="qbc-close-cancel" onClick={() => { setShowRenameProject(false); setShowMenu(false) }}>Cancel</button>
              </div>
            ) : (
              <div className="qbc-close-options">
                <div className="qbc-close-title">Close "{quest.label}"?</div>
                <button className="qbc-close-btn achieved" onClick={() => closeQuest('achieved')}><CheckCircleIcon style={{ width: 16, height: 16, marginRight: 4, verticalAlign: 'text-bottom' }} /> I achieved it!</button>
                <button className="qbc-close-btn lost" onClick={() => closeQuest('lost_interest')}><PauseCircleIcon style={{ width: 16, height: 16, marginRight: 4, verticalAlign: 'text-bottom' }} /> Lost interest</button>
                <button className="qbc-close-btn paused" onClick={() => closeQuest('not_right_time')}><ClockIcon style={{ width: 16, height: 16, marginRight: 4, verticalAlign: 'text-bottom' }} /> Not the right time</button>
                <button className="qbc-close-cancel" onClick={() => { setShowClose(false); setShowMenu(false) }}>Cancel</button>
              </div>
            )}
          </div>
        )}
      </div>

      {expanded && (
        <div className="qbc-body">

          {/* Full per-quest radar (tile mode only, when path is defined) */}
          {!alwaysExpanded && hasRadarData && (
            <div className="qbc-radar-section">
              <QuestRadarCard quest={{ ...quest, _courageCount: courageCount }} actualProgress={radarProgress} aliveness={radarAliveness} />
            </div>
          )}

          {/* Path definition banner — shown when quest has no dimensions set */}
          {(!quest.current_dimensions || Object.keys(quest.current_dimensions).length === 0) && !(quest.is_current_job && quest.status === 'reference') && (
            <div className="qbc-define-banner" onClick={() => navigate(`/path-definition/${quest.id}`)}>
              <div className="qbc-define-banner-text">
                <strong>Define your path</strong>
                <span>Set your dimensions, identity, and first step</span>
              </div>
              <span className="qbc-define-banner-arrow">→</span>
            </div>
          )}

          {/* Current job reference — show life fuels instead of define CTA */}
          {quest.is_current_job && quest.life_fuel_baseline && (
            <div className="qbc-fuel-summary">
              {CHANNEL_IDS.map(id => {
                const ch = LIFE_FUEL_CHANNELS[id]
                const has = quest.life_fuel_baseline[id]
                return (
                  <div key={id} className={`qbc-fuel-row ${has ? 'has' : 'missing'}`}>
                    <span>{ch.emoji}</span>
                    <span className="qbc-fuel-name">{ch.name}</span>
                    <span className="qbc-fuel-status">{has ? '✓' : 'missing'}</span>
                  </div>
                )
              })}
            </div>
          )}

          {/* Project cards */}
          {hasExperiences && (
            <div className="qbc-projects-label">Projects</div>
          )}
          {hasExperiences && activeExperiences.map(exp => {
            const expTasks = incomplete.filter(t => t.experience_id === exp.id)
            const expCompleted = completed.filter(t => t.experience_id === exp.id)
            const expTotal = expTasks.length + expCompleted.length
            const allExpDone = expTasks.length === 0 && expTotal > 0
            const isCollapsed = collapsedExps.has(exp.id)
            return (
              <div key={exp.id} className="qbc-project-card">
                <div className="qbc-project-header" onClick={() => toggleExp(exp.id)}>
                  {renaming === exp.id ? (
                    <input ref={renameRef} className="qbc-rename-input qbc-rename-exp" value={renameText}
                      onChange={e => setRenameText(e.target.value)}
                      onKeyDown={e => { if (e.key === 'Enter') saveRename(); if (e.key === 'Escape') setRenaming(null) }}
                      onBlur={saveRename}
                      onClick={e => e.stopPropagation()} />
                  ) : (
                    <span className="qbc-project-name" onDoubleClick={(e) => { e.stopPropagation(); startRename(exp.id, exp.label) }}>{exp.label}</span>
                  )}
                  <span className={`qbc-project-count ${allExpDone ? 'qbc-project-count--done' : ''}`}>
                    {allExpDone ? '✓ Done' : `${expCompleted.length}/${expTotal}`}
                  </span>
                  <span className="qbc-project-chevron">{isCollapsed ? '▸' : '▾'}</span>
                </div>
                {!isCollapsed && (
                  <div className="qbc-project-tasks">
                    {expTasks.length > 0
                      ? expTasks.map(renderTaskRow)
                      : <div className="qbc-exp-empty">All tasks done</div>
                    }
                  </div>
                )}
              </div>
            )
          })}

          {/* One-off challenges (ungrouped tasks) */}
          {(() => {
            const ungrouped = incomplete.filter(t => !t.experience_id)
            if (ungrouped.length === 0) return null
            const ungroupedCompleted = completed.filter(t => !t.experience_id)
            const ungroupedTotal = ungrouped.length + ungroupedCompleted.length
            return (
              <div className="qbc-project-card">
                <div className="qbc-project-header" onClick={() => toggleExp('__oneoff')}>
                  <span className="qbc-project-name">One-off Challenges</span>
                  <span className="qbc-project-count">{ungroupedCompleted.length}/{ungroupedTotal}</span>
                  <span className="qbc-project-chevron">{collapsedExps.has('__oneoff') ? '▸' : '▾'}</span>
                </div>
                {!collapsedExps.has('__oneoff') && (
                  <div className="qbc-project-tasks">
                    {ungrouped.map(renderTaskRow)}
                  </div>
                )}
              </div>
            )
          })()}

          {/* Completed tasks */}
          {completed.length > 0 && (
            <button className="qbc-completed-toggle" onClick={() => setShowAllTasks(!showAllTasks)}>
              <span className="qbc-completed-count">{completed.length}</span>
              {showAllTasks ? 'Hide completed' : 'completed'}
            </button>
          )}
          {showAllTasks && (
            <div className="qbc-completed-list">
              {completed.map(renderCompletedRow)}
            </div>
          )}

          {/* Outcome prompt */}
          {outcomeTaskId && (
            <div className="qbc-outcome-prompt">
              <div className="qbc-outcome-text">Did the positive outcome happen?</div>
              <div className="qbc-outcome-actions">
                <button className="qbc-outcome-btn qbc-outcome-yes" onClick={() => handleOutcome(outcomeTaskId, 'yes')}>Yes</button>
                <button className="qbc-outcome-btn qbc-outcome-no" onClick={() => handleOutcome(outcomeTaskId, 'no')}>No</button>
                <button className="qbc-outcome-btn qbc-outcome-better" onClick={() => handleOutcome(outcomeTaskId, 'something_better')}>Something better</button>
              </div>
            </div>
          )}

          {/* Add project inline input */}
          {addingProject && (
            <div className="qbc-add-project">
              <input
                ref={addProjectRef}
                className="qbc-input"
                type="text"
                value={newProjectName}
                onChange={e => setNewProjectName(e.target.value)}
                onKeyDown={e => { if (e.key === 'Enter') addProject(); if (e.key === 'Escape') { setAddingProject(false); setNewProjectName('') } }}
                placeholder="Project name..."
              />
              <div className="qbc-add-project-actions">
                <button className="qbc-add-project-save" onClick={addProject} disabled={!newProjectName.trim()}>Add</button>
                <button className="qbc-add-project-cancel" onClick={() => { setAddingProject(false); setNewProjectName('') }}>Cancel</button>
              </div>
            </div>
          )}

          {/* Add buttons */}
          <div className="qbc-add-actions">
            <button className="qbc-add-courage-btn" onClick={() => {
              setWahooCreatorText('')
              setShowWahooCreator(true)
            }}>
              <BoltIcon style={{ width: 14, height: 14, marginRight: 4, verticalAlign: 'middle' }} /> Add challenge
            </button>
            <button className="qbc-add-project-btn" onClick={() => { setAddingProject(true); setTimeout(() => addProjectRef.current?.focus(), 50) }}>
              + Add project
            </button>
          </div>

          {/* Inline task input */}
          {showTaskInput && (
            <div className="qbc-add-row">
              <input
                ref={inputRef}
                className="qbc-input"
                type="text"
                value={taskInput}
                onChange={e => setTaskInput(e.target.value)}
                onKeyDown={e => { if (e.key === 'Enter') addTask(); if (e.key === 'Escape') { setShowTaskInput(false); setTaskInput('') } }}
                placeholder="What needs doing?"
              />
              <button className="qbc-add-btn" onClick={addTask} disabled={!taskInput.trim() || saving}>
                Add
              </button>
            </div>
          )}

        </div>
      )}

      {/* Healing Flow Modal */}
      {healingTaskId && (
        <HealingFlowModal
          taskText={healingTaskText}
          userId={userId}
          questTaskId={healingTaskId}
          existingData={healingExistingData}
          onComplete={() => { setHealingTaskId(null); setHealingTaskText(''); setHealingExistingData(null); onUpdate?.() }}
          onClose={() => { setHealingTaskId(null); setHealingTaskText(''); setHealingExistingData(null) }}
        />
      )}

      {/* Courage Completion Modal */}
      {groanModalChallenge && (
        <GroanCompletionModal
          challenge={groanModalChallenge}
          userId={userId}
          onComplete={(data) => { setGroanModalChallenge(null); setDomeGrowthData(data); onUpdate?.() }}
          onClose={() => setGroanModalChallenge(null)}
        />
      )}
      {domeGrowthData && (
        <DomeGrowthOverlay {...domeGrowthData} onDismiss={() => setDomeGrowthData(null)} />
      )}

      {/* WahooCreator popup */}
      {showWahooCreator && (
        <div className="wc-modal-overlay" onClick={() => setShowWahooCreator(false)}>
          <div className="wc-modal" onClick={e => e.stopPropagation()}>
            <button className="wc-modal-close" onClick={() => setShowWahooCreator(false)}>&times;</button>
            <WahooCreator
              userId={userId}
              initialText={wahooCreatorText}
              initialQuestId={quest.id}
              initialSourceLabel={quest.label}
              initialExpId={preselectedExpId}
              onWahooAccepted={() => {
                setShowWahooCreator(false)
                setPreselectedExpId(null)
                setTaskInput('')
                onUpdate?.()
              }}
              onClose={() => { setShowWahooCreator(false); setPreselectedExpId(null); setTaskInput('') }}
            />
          </div>
        </div>
      )}
    </div>
  )
}

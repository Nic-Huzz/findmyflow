/**
 * OnboardingSidebar.jsx
 * Slide-out progress sidebar for the VoiceStemFlow onboarding.
 * Shows "you are here" across 9 stages, lets users redo or review completed stages.
 */

import { useState, useCallback, useEffect } from 'react'
import './OnboardingSidebar.css'

// ── Stage definitions ──────────────────────────────────────────────────────

const STAGES = [
  { num: 1, label: 'Childhood Essence',        startScreen: null, summaryScreen: 'results_1',         hasRedo: true,  hasSummary: true  },
  { num: 2, label: 'What Stops You',            startScreen: null, summaryScreen: 'results_2',         hasRedo: true,  hasSummary: true  },
  { num: 3, label: 'Your Aliveness',            startScreen: null, summaryScreen: 'results_3',         hasRedo: true,  hasSummary: true  },
  { num: 4, label: 'Things You Love',           startScreen: 'experience_intro', summaryScreen: 'experience_results', hasRedo: true, hasSummary: true },
  { num: 5, label: 'Sign Up',                   startScreen: 'signup_gate',      summaryScreen: null,  hasRedo: false, hasSummary: false },
  { num: 6, label: 'Pick Your Paths',           startScreen: 'choose_quests',    summaryScreen: null,  hasRedo: false, hasSummary: false },
  { num: 7, label: 'What Makes You Different',  startScreen: 'category_intro',   summaryScreen: 'category_reveal', hasRedo: true, hasSummary: true },
  { num: 8, label: 'Set Up Your Path',          startScreen: 'path_definition',  summaryScreen: 'path_definition', hasRedo: false, hasSummary: false },
  { num: 9, label: 'Create Your Character',     startScreen: 'avatar',           summaryScreen: 'avatar',         hasRedo: false, hasSummary: false },
]

// ── Screen-to-stage mapping ───────────────────────────────────────────────

function getCurrentStageIndex(screen, position) {
  // Voice recording screens — mapped by position.stageIndex
  const voiceScreens = ['countdown', 'stem', 'transition', 'processing', 'selection_1', 'selection_2']
  if (voiceScreens.includes(screen)) {
    if (position.stageIndex === 0) return 0
    if (position.stageIndex === 1) return 1
    if (position.stageIndex === 2) return 2
    if (position.stageIndex === 3) return 6
  }

  // Explicit screen-to-stage
  const screenMap = {
    results_1: 0,
    archetype_reveal: 0,
    results_2: 1,
    results_3: 2,
    experience_intro: 3,
    exp_live: 3,
    experience_results: 3,
    signup_gate: 4,
    choose_quests: 5,
    category_intro: 6,
    category_reveal: 6,
    path_definition: 7,
    avatar: 8,
  }

  if (screen in screenMap) return screenMap[screen]
  return -1 // unknown / landing / download_app
}

// ── Icons (inline SVG, no deps) ───────────────────────────────────────────

function CheckIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
      <polyline points="20 6 9 17 4 12" />
    </svg>
  )
}

function ChevronRight({ expanded }) {
  return (
    <svg className={`os-chevron ${expanded ? 'os-chevron--expanded' : ''}`} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <polyline points="9 18 15 12 9 6" />
    </svg>
  )
}

function CloseIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <line x1="18" y1="6" x2="6" y2="18" />
      <line x1="6" y1="6" x2="18" y2="18" />
    </svg>
  )
}

function MenuIcon() {
  return (
    <svg className="os-pill-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <line x1="3" y1="6" x2="21" y2="6" />
      <line x1="3" y1="12" x2="21" y2="12" />
      <line x1="3" y1="18" x2="21" y2="18" />
    </svg>
  )
}

// ── Component ─────────────────────────────────────────────────────────────

export default function OnboardingSidebar({
  currentScreen,
  position,
  stageResults,
  user,
  quest,
  onNavigate,
  onBeginStage,
}) {
  const [open, setOpen] = useState(false)
  const [expandedStage, setExpandedStage] = useState(null)
  const [confirmingRedo, setConfirmingRedo] = useState(null)

  const {
    stage1Results, stage2Results, stage3Results,
    blendResult, stage5Results, categoryResults,
    pathDefQuests, avatar_generated, pathDefDone,
  } = stageResults || {}

  // ── Hidden screens ────────────────────────────────────────────
  if (currentScreen === 'landing' || currentScreen === 'download_app') {
    return null
  }

  // ── Completion checks ─────────────────────────────────────────
  const isComplete = [
    !!stage1Results,                                        // Stage 1
    !!stage2Results,                                        // Stage 2
    !!stage3Results,                                        // Stage 3
    !!stage5Results,                                        // Stage 4 (experience game)
    !!user,                                                 // Stage 5 (signed up)
    !!(pathDefQuests && pathDefQuests.length > 0),          // Stage 6
    !!categoryResults,                                      // Stage 7
    !!pathDefDone,                                          // Stage 8
    !!avatar_generated,                                     // Stage 9
  ]

  // ── Current stage index ───────────────────────────────────────
  const currentStageIdx = getCurrentStageIndex(currentScreen, position)

  // ── Progress count ────────────────────────────────────────────
  // Current stage for display: first incomplete, or if all done, total
  const displayStage = isComplete.every(Boolean) ? 9 : (isComplete.findIndex(c => !c) + 1)

  // ── Handlers ──────────────────────────────────────────────────

  const handleToggle = useCallback(() => {
    setOpen(prev => !prev)
    setExpandedStage(null)
    setConfirmingRedo(null)
  }, [])

  const handleStageClick = useCallback((idx) => {
    if (!isComplete[idx]) return
    const stage = STAGES[idx]
    if (!stage.hasSummary && !stage.hasRedo) return
    setExpandedStage(prev => prev === idx ? null : idx)
  }, [isComplete])

  const handleSeeResults = useCallback((idx) => {
    const stage = STAGES[idx]
    if (!stage.summaryScreen) return
    onNavigate(stage.summaryScreen)
    setOpen(false)
    setExpandedStage(null)
  }, [onNavigate])

  const handleRedoRequest = useCallback((idx) => {
    setConfirmingRedo(idx)
  }, [])

  const handleRedoConfirm = useCallback(() => {
    if (confirmingRedo === null) return
    const idx = confirmingRedo

    // Voice stem stages: use onBeginStage
    if (idx === 0) {
      onBeginStage({ stageIndex: 0 })
    } else if (idx === 1) {
      onBeginStage({ stageIndex: 1, layerIndex: 0 })
    } else if (idx === 2) {
      onBeginStage({ stageIndex: 2 })
    } else if (idx === 3) {
      // Experience game
      onNavigate('experience_intro')
    } else if (idx === 6) {
      // Category stems
      onNavigate('category_intro')
    }

    setConfirmingRedo(null)
    setOpen(false)
    setExpandedStage(null)
  }, [confirmingRedo, onBeginStage, onNavigate])

  const handleRedoCancel = useCallback(() => {
    setConfirmingRedo(null)
  }, [])

  // Close on Escape
  useEffect(() => {
    if (!open) return
    const handleKey = (e) => {
      if (e.key === 'Escape') {
        setOpen(false)
        setExpandedStage(null)
      }
    }
    window.addEventListener('keydown', handleKey)
    return () => window.removeEventListener('keydown', handleKey)
  }, [open])

  return (
    <div className="onboarding-sidebar">
      {/* Floating pill */}
      <button className="os-pill" onClick={handleToggle} aria-label="Open progress menu">
        <span className="os-pill-dot" />
        <span>{displayStage}/9</span>
        <MenuIcon />
      </button>

      {/* Backdrop */}
      <div
        className={`os-backdrop ${open ? 'os-backdrop--open' : ''}`}
        onClick={handleToggle}
      />

      {/* Panel */}
      <div className={`os-panel ${open ? 'os-panel--open' : ''}`}>
        <div className="os-header">
          <h3 className="os-header-title">Your progress</h3>
          <button className="os-close-btn" onClick={handleToggle} aria-label="Close">
            <CloseIcon />
          </button>
        </div>

        <div className="os-stage-list">
          {STAGES.map((stage, idx) => {
            const completed = isComplete[idx]
            const isCurrent = idx === currentStageIdx
            const isFuture = !completed && !isCurrent
            const isExpanded = expandedStage === idx
            const canExpand = completed && (stage.hasSummary || stage.hasRedo)

            let statusClass = 'os-status--future'
            if (completed) statusClass = 'os-status--completed'
            else if (isCurrent) statusClass = 'os-status--current'

            let triggerClass = 'os-stage-trigger'
            if (completed) triggerClass += ' os-stage-trigger--completed'
            if (isCurrent) triggerClass += ' os-stage-trigger--current'
            if (isFuture) triggerClass += ' os-stage-trigger--future'

            return (
              <div key={stage.num} className="os-stage-row">
                <button
                  className={triggerClass}
                  onClick={() => canExpand && handleStageClick(idx)}
                >
                  <div className={`os-status ${statusClass}`}>
                    {completed && <CheckIcon />}
                  </div>
                  <div className="os-stage-label">
                    <div className="os-stage-num">Stage {stage.num}</div>
                    <div className="os-stage-name">{stage.label}</div>
                  </div>
                  {canExpand && (
                    <ChevronRight expanded={isExpanded} />
                  )}
                </button>

                {/* Expanded actions */}
                <div className={`os-actions ${isExpanded ? 'os-actions--open' : ''}`}>
                  {stage.hasRedo && (
                    <button className="os-action-btn os-action-btn--redo" onClick={() => handleRedoRequest(idx)}>
                      Do again
                    </button>
                  )}
                  {stage.hasSummary && stage.summaryScreen && (
                    <button className="os-action-btn" onClick={() => handleSeeResults(idx)}>
                      See results
                    </button>
                  )}
                </div>
              </div>
            )
          })}
        </div>
      </div>

      {/* Redo confirmation */}
      {confirmingRedo !== null && (
        <div className="os-confirm-overlay" onClick={handleRedoCancel}>
          <div className="os-confirm-card" onClick={e => e.stopPropagation()}>
            <h4 className="os-confirm-title">Do this stage again?</h4>
            <p className="os-confirm-desc">
              This will start a new session for this stage. Your previous answers are saved.
            </p>
            <div className="os-confirm-actions">
              <button className="os-confirm-cancel" onClick={handleRedoCancel}>
                Cancel
              </button>
              <button className="os-confirm-go" onClick={handleRedoConfirm}>
                Start again
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

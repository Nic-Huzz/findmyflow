// PostMoveScorer.jsx — Post-completion remarkable scoring
// Shown when user taps a completed gem that has no post-scores yet
// CSS reuses .mc- prefix from MoveCreator

import { useState, useCallback } from 'react'
import { supabase } from '../../lib/supabaseClient'
import { reinforceFromMove } from '../../lib/ambitionService'
import { hapticLight, hapticSuccess } from '../../lib/haptics'
import './MoveCreator.css' // Reuses .mc- styles from MoveCreator

const POST_STEPS = ['actuals', 'experience', 'kpi', 'distribution', 'results']

const EXP_POST_LEVELS = [
  { score: 1, label: 'Flat. The experience didn\'t land the way you hoped.' },
  { score: 2, label: 'Turned heads. You got a reaction that surprised you.' },
  { score: 3, label: 'Legendary. People who weren\'t there wish they were.' },
]

const KPI_POST_LEVELS = [
  { score: 1, label: 'Missed. Didn\'t hit the number.' },
  { score: 2, label: 'Hit. Achieved what you set out to.' },
  { score: 3, label: 'Smashed. Blew past it and the number speaks for itself.' },
]

const DIST_POST_LEVELS = [
  { score: 1, label: 'Room only. Nobody mentioned it outside the room.' },
  { score: 2, label: 'Spreading. People are sharing their own content from it.' },
  { score: 3, label: 'Earned media. People who weren\'t there are creating content about it.' },
]

const RESULTS_POST_LEVELS = [
  { score: 1, label: 'No ask. No follow-on sell at the event.' },
  { score: 2, label: 'Asked. Had an offer but no or limited buyers.' },
  { score: 3, label: 'Ringing. Lots of sales, cash register singing.' },
]

export default function PostMoveScorer({ move, userId, onScored, onClose }) {
  const [step, setStep] = useState(0)
  const [saving, setSaving] = useState(false)

  // Actuals
  const [peopleActual, setPeopleActual] = useState(move.people_actual || '')
  const [revenueActual, setRevenueActual] = useState(move.revenue_actual || '')
  const [kpiActual, setKpiActual] = useState(move.kpi_actual || '')

  // Post scores
  const [expPost, setExpPost] = useState(null)
  const [kpiPost, setKpiPost] = useState(null)
  const [distPost, setDistPost] = useState(null)
  const [resultsPost, setResultsPost] = useState(null)

  const currentStep = POST_STEPS[step]

  const canNext = (() => {
    switch (currentStep) {
      case 'actuals': return true  // All optional
      case 'experience': return expPost !== null
      case 'kpi': return kpiPost !== null
      case 'distribution': return distPost !== null
      case 'results': return resultsPost !== null
      default: return false
    }
  })()

  const handleSubmit = useCallback(async () => {
    if (saving) return
    setSaving(true)
    hapticSuccess()

    const updates = {
      experience_post_score: expPost,
      kpi_post_score: kpiPost,
      distribution_post_score: distPost,
      results_post_score: resultsPost,
      updated_at: new Date().toISOString(),
    }

    if (peopleActual) updates.people_actual = parseInt(peopleActual)
    if (revenueActual) updates.revenue_actual = parseInt(revenueActual)
    if (kpiActual) updates.kpi_actual = parseInt(kpiActual)

    const { data, error } = await supabase
      .from('monopoly_moves')
      .update(updates)
      .eq('id', move.id)
      .select()
      .single()

    if (error) {
      console.error('PostMoveScorer save error:', error)
      setSaving(false)
      return
    }

    // Re-run reinforcement with actuals
    if (data) await reinforceFromMove(data, userId)

    if (onScored) onScored(data)
    onClose()
  }, [saving, move.id, userId, expPost, kpiPost, distPost, resultsPost, peopleActual, revenueActual, kpiActual, onScored, onClose])

  function renderActuals() {
    return (
      <div className="mc-step">
        <div className="mc-question">How did it actually go?</div>
        <div className="mc-input-group">
          <label className="mc-label">How many people were there?</label>
          <input className="mc-input" type="number" value={peopleActual} onChange={e => setPeopleActual(e.target.value)} placeholder={move.people_target ? `Target was ${move.people_target}` : '0'} />
        </div>
        <div className="mc-input-group">
          <label className="mc-label">How much revenue?</label>
          <input className="mc-input" type="number" value={revenueActual} onChange={e => setRevenueActual(e.target.value)} placeholder={move.revenue_target ? `Target was $${move.revenue_target}` : '$0'} />
        </div>
        {move.kpi_label && (
          <div className="mc-input-group">
            <label className="mc-label">{move.kpi_label} (actual)</label>
            <input className="mc-input" type="number" value={kpiActual} onChange={e => setKpiActual(e.target.value)} placeholder={move.kpi_target ? `Target was ${move.kpi_target}` : '0'} />
          </div>
        )}
      </div>
    )
  }

  function renderScoreStep(title, levels, value, setter) {
    return (
      <div className="mc-step">
        <div className="mc-question">{title}</div>
        <div className="mc-options">
          {levels.map(lvl => (
            <button
              key={lvl.score}
              className={`mc-option${value === lvl.score ? ' selected' : ''}`}
              onClick={() => { setter(lvl.score); hapticLight() }}
            >
              <span className="mc-option-score">{lvl.score}</span>
              <span className="mc-option-label">{lvl.label}</span>
            </button>
          ))}
        </div>
      </div>
    )
  }

  const stepContent = {
    actuals: renderActuals,
    experience: () => renderScoreStep('How did people react?', EXP_POST_LEVELS, expPost, setExpPost),
    kpi: () => renderScoreStep('Did you hit the number you promised?', KPI_POST_LEVELS, kpiPost, setKpiPost),
    distribution: () => renderScoreStep('How far did it travel?', DIST_POST_LEVELS, distPost, setDistPost),
    results: () => renderScoreStep('Did you make a follow-on offer?', RESULTS_POST_LEVELS, resultsPost, setResultsPost),
  }

  const isLastStep = step === POST_STEPS.length - 1

  return (
    <div className="mc-overlay" onClick={onClose}>
      <div className="mc-modal" onClick={e => e.stopPropagation()}>
        <div className="mc-progress">
          {POST_STEPS.map((_, i) => (
            <div key={i} className={`mc-progress-dot${i <= step ? ' active' : ''}`} />
          ))}
        </div>
        <div className="mc-content">
          {stepContent[currentStep]?.()}
        </div>
        <div className="mc-nav">
          <button className="mc-btn-back" onClick={step === 0 ? onClose : () => setStep(step - 1)}>
            {step === 0 ? 'Cancel' : 'Back'}
          </button>
          {isLastStep ? (
            <button className="mc-btn-submit" disabled={!canNext || saving} onClick={handleSubmit}>
              {saving ? 'Saving...' : 'Save Scores'}
            </button>
          ) : (
            <button className="mc-btn-next" disabled={!canNext} onClick={() => { hapticLight(); setStep(step + 1) }}>
              Next
            </button>
          )}
        </div>
      </div>
    </div>
  )
}

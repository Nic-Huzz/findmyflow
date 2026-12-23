// MoveCreator.jsx — 7-step Monopoly Move creation flow
// Creates a groan_challenge (courage/dome) + monopoly_move (game board gem)
// CSS prefix: mc-

import { useState, useCallback } from 'react'
import { supabase } from '../../lib/supabaseClient'
import { createGroanChallenge } from '../../lib/crm/groanChallengeService'
import { reinforceFromMove } from '../../lib/ambitionService'
import { DOME_DIMENSIONS, getDimensionById } from '../../data/domeDimensions'
import { hapticLight, hapticSuccess } from '../../lib/haptics' // verified: src/lib/haptics.js exports both
import './MoveCreator.css'

// ── Step config ───────────────────────────────────────────────────────────

const EXPERIENCE_LEVELS = [
  { score: 1, label: 'Anyone could do this' },
  { score: 2, label: 'A few people in your city could do this' },
  { score: 3, label: 'Only a handful of people in the world do this' },
  { score: 4, label: 'Nobody else on earth would do it this way' },
]

const REMARKABLE_LEVELS = [
  { score: 1, label: 'Normal. Most people doing this would have a similar plan.' },
  { score: 2, label: 'Different. You\'re doing something most people in your space wouldn\'t think of.' },
  { score: 3, label: 'Only you. Nobody else could say this or do it this way.' },
]

const BODY_LEVELS = [
  { score: 1, label: 'Relaxed' },
  { score: 2, label: 'Butterflies' },
  { score: 3, label: 'Racing heart' },
  { score: 4, label: 'Frozen' },
]

const KPI_EXPLAINER = `Every great experience has a number people can't stop repeating.

The number comes from why people showed up.

People came to connect? "10 strangers showed up. By the end they were hugging."
People came to dance? "200 people danced in silence at the Opera House."
People came to learn? "Every single person learnt how to do a headstand."
People came to heal? "3 people released something they'd been holding for years."

Think about why people are coming to yours. What number would prove it worked?`

const DISTRIBUTION_EXPLAINER = `The best experiences spread without you asking.

Salt Bae's restaurant has a move so iconic every guest films it. Nobody asks them to, they just do.
A balloon arch at a party entrance. A neon sign that says something funny. A moment designed to be photographed.

What's the moment in your experience that makes someone pull out their phone, not because you asked, but because they can't help it?`

// 6 manually-scored dome dimensions (People + Money auto-filled from steps 3+5)
const MANUAL_DIMS = ['vulnerability', 'identity', 'context', 'stakes', 'rarity', 'business_commitment']

const STEPS = ['describe', 'experience', 'kpi', 'distribution', 'results', 'dimensions', 'body']

export default function MoveCreator({ userId, questId, initialDescription, prefill, onMoveCreated, onClose }) {
  const [step, setStep] = useState((initialDescription || prefill?.description) ? 1 : 0)
  const [saving, setSaving] = useState(false)

  // Step 1: Description
  const [description, setDescription] = useState(initialDescription || prefill?.description || '')

  // Step 2: Experience
  const [experienceScore, setExperienceScore] = useState(null)

  // Step 3: KPI — pre-fill from learning item if available
  const [audienceSize, setAudienceSize] = useState('')
  const [kpiReason, setKpiReason] = useState(prefill?.kpiReason || '')
  const [kpiLabel, setKpiLabel] = useState(prefill?.kpiLabel || '')
  const [kpiTarget, setKpiTarget] = useState(prefill?.kpiTarget || '')
  const [kpiScore, setKpiScore] = useState(null)

  // Step 4: Distribution
  const [shareableMoment, setShareableMoment] = useState('')
  const [reachEstimate, setReachEstimate] = useState('')
  const [distributionScore, setDistributionScore] = useState(null)

  // Step 5: Results
  const [revenueType, setRevenueType] = useState('')
  const [price, setPrice] = useState('')
  const [buyers, setBuyers] = useState('')
  const [resultsScore, setResultsScore] = useState(null)

  // Step 6: Dimensions
  const [dimValues, setDimValues] = useState({})
  const [drilledDim, setDrilledDim] = useState(null)

  // Step 7: Body
  const [bodyScore, setBodyScore] = useState(null)

  const currentStep = STEPS[step]

  const canNext = (() => {
    switch (currentStep) {
      case 'describe': return description.trim().length > 5
      case 'experience': return experienceScore !== null
      case 'kpi': return !!(audienceSize && kpiLabel && kpiTarget && kpiScore !== null)
      case 'distribution': return !!(shareableMoment.trim() && distributionScore !== null)
      case 'results': return resultsScore !== null
      case 'dimensions': return Object.keys(dimValues).length >= 1
      case 'body': return bodyScore !== null
      default: return false
    }
  })()

  const goNext = () => {
    if (step < STEPS.length - 1) {
      hapticLight()
      setStep(step + 1)
    }
  }

  const goBack = () => {
    if (step > 0) setStep(step - 1)
    else onClose()
  }

  const handleSubmit = useCallback(async () => {
    if (saving) return
    setSaving(true)
    hapticSuccess()

    try {
      // 1. Build dimension_values — merge auto-filled People+Money with manual dims
      const allDimValues = { ...dimValues }
      if (audienceSize) allDimValues.people = parseInt(audienceSize)
      const revenueNum = price && buyers ? parseInt(price) * parseInt(buyers) : (price ? parseInt(price) : 0)
      if (revenueNum > 0) allDimValues.money = revenueNum

      // 2. Create groan_challenge (courage/dome system)
      const { data: challenge, error: challengeErr } = await createGroanChallenge({
        userId,
        title: description.trim(),
        description: description.trim(),
        visibilityLayer: 'courage',
        sourceType: 'monopoly_move',
        questId,
        dimensionValues: allDimValues,
        predictedDifficulty: bodyScore,
      })

      if (challengeErr || !challenge) {
        console.error('Failed to create groan_challenge:', challengeErr)
        setSaving(false)
        return
      }

      // 3. Create monopoly_move (game board gem)
      const revenueTarget = price && buyers
        ? parseInt(price) * parseInt(buyers)
        : (price ? parseInt(price) : 0)

      const { data: move, error: moveErr } = await supabase
        .from('monopoly_moves')
        .insert({
          user_id: userId,
          groan_challenge_id: challenge.id,
          quest_id: questId,
          description: description.trim(),
          gem_name: description.trim(),
          experience_pre_score: experienceScore,
          kpi_pre_score: kpiScore,
          distribution_pre_score: distributionScore,
          results_pre_score: resultsScore,
          kpi_label: kpiLabel || null,
          kpi_target: kpiTarget ? parseInt(kpiTarget) : null,
          kpi_reason: kpiReason || null,
          audience_size: audienceSize ? parseInt(audienceSize) : null,
          people_target: audienceSize ? parseInt(audienceSize) : null,
          shareable_moment: shareableMoment || null,
          // distribution_platforms: collected if/when platform picker step is added
          reach_estimate: reachEstimate ? parseInt(reachEstimate) : null,
          revenue_target: revenueTarget || null,
          revenue_type: revenueType || null,
          source: 'user_created',
          trunk_tags: (() => {
            const tags = []
            if (revenueTarget) tags.push('get_paid')
            if (audienceSize) tags.push('master_it')
            if (distributionScore >= 2 || shareableMoment) tags.push('be_it')
            return tags.length > 0 ? tags : ['master_it']
          })(),
          is_ghost: false,
        })
        .select()
        .single()

      if (moveErr) {
        console.error('Failed to create monopoly_move:', moveErr)
        setSaving(false)
        return
      }

      // 4. Fire reinforcement engine
      await reinforceFromMove(move, userId)

      // 5. Notify parent — attach dimension_values so GameMap can position gem immediately
      if (onMoveCreated) onMoveCreated({ ...move, dimension_values: allDimValues })
      onClose()
    } catch (err) {
      console.error('MoveCreator submit error:', err)
      setSaving(false)
    }
  }, [
    saving, userId, questId, description, experienceScore, kpiScore,
    distributionScore, resultsScore, audienceSize, kpiReason, kpiLabel,
    kpiTarget, shareableMoment, reachEstimate, price, buyers,
    dimValues, bodyScore, onMoveCreated, onClose,
  ])

  // ── Step renderers ──────────────────────────────────────────────────

  function renderDescribe() {
    return (
      <div className="mc-step">
        <div className="mc-question">What are you going to do?</div>
        <textarea
          className="mc-textarea"
          placeholder="Describe your next move..."
          value={description}
          onChange={e => setDescription(e.target.value)}
          rows={4}
          autoFocus
        />
      </div>
    )
  }

  function renderExperience() {
    return (
      <div className="mc-step">
        <div className="mc-question">How many other people could say this?</div>
        <div className="mc-options">
          {EXPERIENCE_LEVELS.map(lvl => (
            <button
              key={lvl.score}
              className={`mc-option${experienceScore === lvl.score ? ' selected' : ''}`}
              onClick={() => { setExperienceScore(lvl.score); hapticLight() }}
            >
              <span className="mc-option-score">{lvl.score}</span>
              <span className="mc-option-label">{lvl.label}</span>
            </button>
          ))}
        </div>
      </div>
    )
  }

  function renderKpi() {
    return (
      <div className="mc-step">
        <div className="mc-explainer">{KPI_EXPLAINER}</div>
        <div className="mc-input-group">
          <label className="mc-label">How many people will be there?</label>
          <input
            className="mc-input"
            type="number"
            placeholder="e.g. 30"
            value={audienceSize}
            onChange={e => setAudienceSize(e.target.value)}
          />
        </div>
        <div className="mc-input-group">
          <label className="mc-label">Why are they coming?</label>
          <input
            className="mc-input"
            type="text"
            placeholder="e.g. to try breathwork for the first time"
            value={kpiReason}
            onChange={e => setKpiReason(e.target.value)}
          />
        </div>
        <div className="mc-input-group">
          <label className="mc-label">What number will prove it worked?</label>
          <div className="mc-input-row">
            <input
              className="mc-input"
              type="text"
              placeholder="e.g. people who cried"
              value={kpiLabel}
              onChange={e => setKpiLabel(e.target.value)}
            />
            <input
              className="mc-input mc-input-short"
              type="number"
              placeholder="target"
              value={kpiTarget}
              onChange={e => setKpiTarget(e.target.value)}
            />
          </div>
        </div>
        <div className="mc-question">How remarkable is this?</div>
        <div className="mc-options">
          {REMARKABLE_LEVELS.map(lvl => (
            <button
              key={lvl.score}
              className={`mc-option${kpiScore === lvl.score ? ' selected' : ''}`}
              onClick={() => { setKpiScore(lvl.score); hapticLight() }}
            >
              <span className="mc-option-score">{lvl.score}</span>
              <span className="mc-option-label">{lvl.label}</span>
            </button>
          ))}
        </div>
      </div>
    )
  }

  function renderDistribution() {
    return (
      <div className="mc-step">
        <div className="mc-explainer">{DISTRIBUTION_EXPLAINER}</div>
        <div className="mc-input-group">
          <label className="mc-label">What's the shareable moment?</label>
          <textarea
            className="mc-textarea"
            placeholder="The moment someone pulls out their phone..."
            value={shareableMoment}
            onChange={e => setShareableMoment(e.target.value)}
            rows={3}
          />
        </div>
        <div className="mc-input-group">
          <label className="mc-label">How many people do you think will see or hear about this afterwards?</label>
          <input
            className="mc-input"
            type="number"
            placeholder="e.g. 500"
            value={reachEstimate}
            onChange={e => setReachEstimate(e.target.value)}
          />
        </div>
        <div className="mc-question">How remarkable is this?</div>
        <div className="mc-options">
          {REMARKABLE_LEVELS.map(lvl => (
            <button
              key={lvl.score}
              className={`mc-option${distributionScore === lvl.score ? ' selected' : ''}`}
              onClick={() => { setDistributionScore(lvl.score); hapticLight() }}
            >
              <span className="mc-option-score">{lvl.score}</span>
              <span className="mc-option-label">{lvl.label}</span>
            </button>
          ))}
        </div>
      </div>
    )
  }

  function renderResults() {
    return (
      <div className="mc-step">
        <div className="mc-question">What will you sell?</div>
        <div className="mc-input-group">
          <input
            className="mc-input"
            type="text"
            placeholder="e.g. Tickets, Workshop spots, Nothing (free)"
            value={revenueType}
            onChange={e => setRevenueType(e.target.value)}
          />
        </div>
        <div className="mc-input-row">
          <div className="mc-input-group">
            <label className="mc-label">Price</label>
            <input
              className="mc-input"
              type="number"
              placeholder="$0"
              value={price}
              onChange={e => setPrice(e.target.value)}
            />
          </div>
          <div className="mc-input-group">
            <label className="mc-label">Expected buyers</label>
            <input
              className="mc-input"
              type="number"
              placeholder="0"
              value={buyers}
              onChange={e => setBuyers(e.target.value)}
            />
          </div>
        </div>
        <div className="mc-question">How remarkable is this?</div>
        <div className="mc-options">
          {REMARKABLE_LEVELS.map(lvl => (
            <button
              key={lvl.score}
              className={`mc-option${resultsScore === lvl.score ? ' selected' : ''}`}
              onClick={() => { setResultsScore(lvl.score); hapticLight() }}
            >
              <span className="mc-option-score">{lvl.score}</span>
              <span className="mc-option-label">{lvl.label}</span>
            </button>
          ))}
        </div>
      </div>
    )
  }

  function renderDimensions() {
    // If drilling into a dimension, show level picker
    if (drilledDim) {
      const dim = getDimensionById(drilledDim)
      if (!dim) { setDrilledDim(null); return null }

      const isNumeric = dim.type === 'numeric'
      const currentVal = dimValues[drilledDim]

      if (isNumeric) {
        return (
          <div className="mc-step">
            <div className="mc-question">{dim.question}</div>
            <input
              className="mc-input"
              type="number"
              placeholder={dim.placeholder}
              value={currentVal || ''}
              onChange={e => {
                setDimValues(prev => ({ ...prev, [drilledDim]: parseInt(e.target.value) || 0 }))
              }}
              autoFocus
            />
            <button className="mc-btn-secondary" onClick={() => setDrilledDim(null)}>Done</button>
          </div>
        )
      }

      // Cap business_commitment at level 4 (spec: level 5 "Team/scale" removed)
      const levels = drilledDim === 'business_commitment'
        ? (dim.levels || []).filter(l => l.level <= 4)
        : (dim.levels || [])

      return (
        <div className="mc-step">
          <div className="mc-question">{dim.question}</div>
          <div className="mc-options">
            {levels.map(lvl => (
              <button
                key={lvl.level}
                className={`mc-option${currentVal === lvl.level ? ' selected' : ''}`}
                onClick={() => {
                  setDimValues(prev => ({ ...prev, [drilledDim]: lvl.level }))
                  hapticLight()
                  setDrilledDim(null)
                }}
              >
                <span className="mc-option-score">{lvl.level}</span>
                <span className="mc-option-label">{lvl.label}</span>
              </button>
            ))}
          </div>
          <button className="mc-btn-secondary" onClick={() => setDrilledDim(null)}>Back</button>
        </div>
      )
    }

    // Show dimension grid (only the 6 manual dims)
    return (
      <div className="mc-step">
        <div className="mc-question">Which edges of your comfort zone does this push?</div>
        <div className="mc-dim-grid">
          {MANUAL_DIMS.map(dimId => {
            const dim = getDimensionById(dimId)
            if (!dim) return null
            const val = dimValues[dimId]
            return (
              <button
                key={dimId}
                className={`mc-dim-pill${val ? ' selected' : ''}`}
                onClick={() => setDrilledDim(dimId)}
              >
                <span>{dim.icon} {dim.label}</span>
                {val && <span className="mc-dim-value">{val}</span>}
              </button>
            )
          })}
        </div>
      </div>
    )
  }

  function renderBody() {
    return (
      <div className="mc-step">
        <div className="mc-question">How does your body feel thinking about this?</div>
        <div className="mc-options">
          {BODY_LEVELS.map(lvl => (
            <button
              key={lvl.score}
              className={`mc-option${bodyScore === lvl.score ? ' selected' : ''}`}
              onClick={() => { setBodyScore(lvl.score); hapticLight() }}
            >
              <span className="mc-option-score">{lvl.score}</span>
              <span className="mc-option-label">{lvl.label}</span>
            </button>
          ))}
        </div>
      </div>
    )
  }

  const stepRenderers = {
    describe: renderDescribe,
    experience: renderExperience,
    kpi: renderKpi,
    distribution: renderDistribution,
    results: renderResults,
    dimensions: renderDimensions,
    body: renderBody,
  }

  const isLastStep = step === STEPS.length - 1

  return (
    <div className="mc-overlay" onClick={onClose}>
      <div className="mc-modal" onClick={e => e.stopPropagation()}>
        {/* Progress bar */}
        <div className="mc-progress">
          {STEPS.map((_, i) => (
            <div key={i} className={`mc-progress-dot${i <= step ? ' active' : ''}`} />
          ))}
        </div>

        {/* Step content */}
        <div className="mc-content">
          {stepRenderers[currentStep]?.()}
        </div>

        {/* Navigation */}
        <div className="mc-nav">
          <button className="mc-btn-back" onClick={goBack}>
            {step === 0 ? 'Cancel' : 'Back'}
          </button>
          {isLastStep ? (
            <button
              className="mc-btn-submit"
              disabled={!canNext || saving}
              onClick={handleSubmit}
            >
              {saving ? 'Creating...' : 'Create Move'}
            </button>
          ) : (
            <button
              className="mc-btn-next"
              disabled={!canNext}
              onClick={goNext}
            >
              Next
            </button>
          )}
        </div>
      </div>
    </div>
  )
}

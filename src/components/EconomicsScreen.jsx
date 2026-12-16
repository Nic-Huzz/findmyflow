import { useState, useMemo } from 'react'
import { getLadderForExperience, computePersonalisedEstimate, convertToLocal, formatLocalAmount } from '../lib/earningBandEngine'
import './EconomicsScreen.css'

const FREQUENCY_OPTIONS = {
  employed: { label: 'How many days per week?', options: ['1', '2', '3', '4', '5'] },
  per_session: { label: 'How many sessions per week?', options: ['1x', '2-3x', '4-5x', 'full_time'] },
  group_program: { label: 'How many sessions per week?', options: ['1x', '2-3x', '4-5x', 'full_time'] },
  content: { label: "What's your audience size?", options: ['1K', '10K', '100K'] },
  digital_product: { label: 'How many sales per month?', options: ['10', '50', '100', '500'] },
  membership: { label: 'How many members?', options: ['10', '50', '100', '500'] },
  live_events: { label: 'How many per year?', options: ['2', '4', '6', '12'] },
  retreat: { label: 'How many per year?', options: ['2', '4', '6', '12'] },
  certification: { label: 'How many trainees per year?', options: ['5', '10', '20', '50'] },
}

export default function EconomicsScreen({
  questLabel,
  domeId,
  locationKey,
  locationLabel,
  crosswalkNode,
  onComplete,
}) {
  const [step, setStep] = useState(0) // 0=Q1, 1=Q2, 2=Q3, 3=Q4, 4=result
  const [pathType, setPathType] = useState(null)
  const [credentialStatus, setCredentialStatus] = useState(null)
  const [businessModel, setBusinessModel] = useState(null)
  const [frequency, setFrequency] = useState(null)

  // Check if Q2 (credential) needs to show
  const needsCredentialCheck = crosswalkNode?.easiest_entry?.gate && crosswalkNode.easiest_entry.gate !== 'none'

  // Get ladder rungs — show default ladder even without a specific domeId
  const ladderRungs = useMemo(
    () => getLadderForExperience(domeId || '__default__'),
    [domeId]
  )

  // Compute estimate when all answers are in
  const estimate = useMemo(() => {
    if (!businessModel || !frequency) return null
    return computePersonalisedEstimate({
      pathType,
      businessModel,
      frequency,
      locationKey,
      pricingLabel: crosswalkNode?.pricing_label,
      selectedNaics: crosswalkNode?.primary_naics,
    })
  }, [pathType, businessModel, frequency, locationKey, crosswalkNode])

  const freqOptions = FREQUENCY_OPTIONS[businessModel] || FREQUENCY_OPTIONS.per_session

  // Q1: Path Type
  if (step === 0) {
    return (
      <div className="vs-econ">
        <div className="vs-econ-container">
          <div className="vs-econ-label">About {questLabel}</div>
          <h2 className="vs-econ-title">Is this your main income, or a passion project?</h2>
          <div className="vs-econ-options">
            <button className="vs-econ-option" onClick={() => { setPathType('financial_security'); setStep(needsCredentialCheck ? 1 : 2) }}>
              <strong>Main income</strong>
              <span>I need this to pay the bills</span>
            </button>
            <button className="vs-econ-option" onClick={() => { setPathType('passion_project'); setStep(needsCredentialCheck ? 1 : 2) }}>
              <strong>Passion project</strong>
              <span>Building this on the side</span>
            </button>
            <button className="vs-econ-option vs-econ-option-muted" onClick={() => { setPathType('unsure'); setStep(needsCredentialCheck ? 1 : 2) }}>
              I don't know yet
            </button>
          </div>
        </div>
      </div>
    )
  }

  // Q2: Credential Check (conditional)
  if (step === 1) {
    if (!crosswalkNode?.easiest_entry) { setStep(2); return null }
    const entry = crosswalkNode.easiest_entry
    return (
      <div className="vs-econ">
        <div className="vs-econ-container">
          <div className="vs-econ-label">About {questLabel}</div>
          <h2 className="vs-econ-title">Some roles in this space need a qualification</h2>
          <p className="vs-econ-desc">
            {entry.title}: typically needs {entry.education}.
            {entry.license ? ' License required.' : ''}
          </p>
          <div className="vs-econ-options">
            <button className="vs-econ-option" onClick={() => { setCredentialStatus('has_it'); setStep(2) }}>
              <strong>Yes, I have it</strong>
            </button>
            <button className="vs-econ-option" onClick={() => { setCredentialStatus('working_on_it'); setStep(2) }}>
              <strong>I'm working on it</strong>
            </button>
            <button className="vs-econ-option" onClick={() => { setCredentialStatus('unlicensed_route'); setStep(2) }}>
              <strong>I'd go the unlicensed route</strong>
              <span>No formal qualification needed to start</span>
            </button>
          </div>
        </div>
      </div>
    )
  }

  // Q3: Ladder Position
  if (step === 2) {
    return (
      <div className="vs-econ">
        <div className="vs-econ-container">
          <div className="vs-econ-label">About {questLabel}</div>
          <h2 className="vs-econ-title">Where are you on the ladder?</h2>
          <p className="vs-econ-desc">Each rung builds on the one below. You climb it, you don't skip it.</p>
          <div className="vs-econ-ladder">
            {ladderRungs.map((rung, i) => (
              <button
                key={rung.id}
                className={`vs-econ-rung ${businessModel === rung.id ? 'vs-econ-rung-selected' : ''}`}
                onClick={() => { setBusinessModel(rung.id); setStep(3) }}
              >
                <span className="vs-econ-rung-num">{i}</span>
                <div className="vs-econ-rung-info">
                  <strong>{rung.label}</strong>
                  <span className="vs-econ-rung-deal">{rung.dealSize}</span>
                  <span className="vs-econ-rung-desc">{rung.description}</span>
                </div>
              </button>
            ))}
          </div>
        </div>
      </div>
    )
  }

  // Q4: Frequency
  if (step === 3) {
    return (
      <div className="vs-econ">
        <div className="vs-econ-container">
          <div className="vs-econ-label">About {questLabel}</div>
          <h2 className="vs-econ-title">{freqOptions.label}</h2>
          <p className="vs-econ-desc">Be realistic. You can always adjust this later.</p>
          <div className="vs-econ-options">
            {freqOptions.options.map(opt => (
              <button
                key={opt}
                className="vs-econ-option vs-econ-option-compact"
                onClick={() => {
                  setFrequency(opt)
                  setStep(4)
                }}
              >
                {opt === 'full_time' ? 'Full time' : opt}
              </button>
            ))}
          </div>
        </div>
      </div>
    )
  }

  // Result — fallback to skip if estimate fails
  if (step === 4 && !estimate) {
    onComplete({ pathType, credentialStatus, businessModel, deliveryFrequency: frequency, earningEstimateLow: 0, earningEstimateHigh: 0 })
    return null
  }

  if (step === 4 && estimate) {
    const localLow = convertToLocal(estimate.annualLow, locationKey)
    const localHigh = convertToLocal(estimate.annualHigh, locationKey)
    const localThreshold = estimate.coversLocation
      ? convertToLocal(estimate.coversLocation.threshold, locationKey)
      : null

    return (
      <div className="vs-econ">
        <div className="vs-econ-container">
          <div className="vs-econ-label">{questLabel}</div>
          <h2 className="vs-econ-title">Your earning estimate</h2>

          <div className="vs-econ-result">
            <div className="vs-econ-result-main">
              ${estimate.annualLow.toLocaleString()} - ${estimate.annualHigh.toLocaleString()}/yr
            </div>
            {localLow && localHigh && localLow.amount > 0 && (
              <div className="vs-econ-result-local">
                {formatLocalAmount(localLow.amount, localLow.currency)} - {formatLocalAmount(localHigh.amount, localHigh.currency)}/yr
              </div>
            )}
            <div className="vs-econ-result-formula">{estimate.formula}</div>

            {estimate.coversLocation && (
              <div className={`vs-econ-covers ${estimate.coversLocation.covered ? 'vs-econ-covers-yes' : 'vs-econ-covers-no'}`}>
                {locationLabel}: ${estimate.coversLocation.threshold.toLocaleString()}/yr
                {localThreshold && ` (${formatLocalAmount(localThreshold.amount, localThreshold.currency)})`}
                {estimate.coversLocation.covered ? ' covered' : ' below threshold'}
              </div>
            )}

            {estimate.ladderPosition && (
              <div className="vs-econ-ladder-pos">
                You are here: {estimate.ladderPosition.label}
                {estimate.nextRung && (
                  <span className="vs-econ-next-rung"> heading to {estimate.nextRung.label}</span>
                )}
              </div>
            )}
          </div>

          <div className="vs-econ-bottom-action">
            <button
              className="vs-econ-btn-primary"
              onClick={() => onComplete({
                pathType,
                credentialStatus,
                businessModel,
                deliveryFrequency: frequency,
                earningEstimateLow: estimate.annualLow,
                earningEstimateHigh: estimate.annualHigh,
              })}
            >
              Continue
            </button>
          </div>
        </div>
      </div>
    )
  }

  return null
}

import { useState, useMemo } from 'react'
import { getLadderForExperience, computePersonalisedEstimate, convertToLocal, formatLocalAmount } from '../lib/earningBandEngine'
import { getCareerMatches, getSoiByNaics } from '../lib/careerMatchEngine'
import { getLadderForCareer } from '../data/careerLadders'
import { getPlaybook } from '../data/rungPlaybooks/index'
import './EconomicsScreen.css'

const FREQUENCY_OPTIONS = {
  // === Shared across ladders ===
  employed:           { label: 'How many days per week?', options: ['1', '2', '3', '4', '5'] },
  content:            { label: "What's your audience size?", options: ['1K', '10K', '100K'] },
  digital_product:    { label: 'How many sales per month?', options: ['10', '50', '100', '500'] },
  membership:         { label: 'How many members?', options: ['10', '50', '100', '500'] },
  certification:      { label: 'How many trainees per year?', options: ['5', '10', '20', '50'] },

  // === Experience ladder ===
  per_session:        { label: 'How many sessions per week?', options: ['1x', '2-3x', '4-5x', 'full_time'] },
  coaching_package:   { label: 'How many clients at a time?', options: ['1-2', '3-5', '6-10', '10+'] },
  group_program:      { label: 'How many groups per week?', options: ['1x', '2-3x', '4-5x', 'full_time'] },

  // === Service ladder ===
  freelance_project:  { label: 'How many projects per month?', options: ['1', '2-3', '4-5', '6+'] },
  retainer:           { label: 'How many retainer clients?', options: ['1', '2-3', '4-5', '6+'] },
  productized:        { label: 'How many clients per month?', options: ['5', '10', '20', '50'] },
  agency:             { label: 'Monthly revenue target?', options: ['$5K', '$10K', '$20K', '$50K'] },

  // === Event ladder ===
  ticket_event:       { label: 'How many events per year?', options: ['2', '4', '6', '12'] },
  venue_series:       { label: 'How many events per year?', options: ['6', '12', '24', '48'] },

  // === Ecommerce ladder ===
  marketplace_seller:    { label: 'How many sales per month?', options: ['5', '20', '50', '100'] },
  own_store:             { label: 'How many orders per month?', options: ['10', '30', '50', '100'] },
  wholesale:             { label: 'How many wholesale accounts?', options: ['1-2', '3-5', '6-10', '10+'] },
  production_systemised: { label: 'Monthly revenue?', options: ['$5K', '$10K', '$15K', '$20K+'] },
  multi_channel:         { label: 'Monthly revenue?', options: ['$15K', '$25K', '$35K', '$50K+'] },
  brand_owner:           { label: 'Monthly revenue?', options: ['$50K', '$75K', '$100K', '$150K+'] },

  // === Operator ladder ===
  research:           { label: 'How many months of research?', options: ['1-3', '3-6', '6-12', '12+'] },
  first_unit:         { label: 'Monthly revenue?', options: ['$20K', '$40K', '$60K', '$80K'] },
  manager_hired:      { label: 'Monthly revenue?', options: ['$30K', '$50K', '$70K', '$90K'] },
  second_unit:        { label: 'Combined monthly revenue?', options: ['$60K', '$80K', '$100K', '$130K'] },
  multi_unit:         { label: 'Combined monthly revenue?', options: ['$100K', '$200K', '$300K', '$400K'] },
  regional:           { label: 'Combined monthly revenue?', options: ['$300K', '$500K', '$700K', '$1M'] },
  portfolio:          { label: 'Combined monthly revenue?', options: ['$800K', '$1M', '$2M', '$5M'] },

  // === Legacy aliases (keep for backward compat with existing DB values) ===
  live_events:        { label: 'How many per year?', options: ['2', '4', '6', '12'] },
  retreat:            { label: 'How many per year?', options: ['2', '4', '6', '12'] },
}

const INCOME_QUICK_PICKS = {
  // === Shared ===
  employed:              [0, 500, 2000, 5000],
  content:               [0, 100, 500, 2000],
  digital_product:       [0, 200, 1000, 5000],
  membership:            [0, 300, 1000, 5000],
  certification:         [0, 1000, 3000, 10000],

  // === Experience ladder ===
  per_session:           [0, 300, 1000, 3000],
  coaching_package:      [0, 500, 2000, 5000],
  group_program:         [0, 500, 2000, 5000],

  // === Service ladder ===
  freelance_project:     [0, 500, 2000, 8000],
  retainer:              [0, 1000, 3000, 10000],
  productized:           [0, 1000, 5000, 15000],
  agency:                [0, 5000, 10000, 30000],

  // === Event ladder ===
  ticket_event:          [0, 300, 1000, 3000],
  venue_series:          [0, 1000, 3000, 8000],

  // === Ecommerce ladder ===
  marketplace_seller:    [0, 200, 500, 1500],
  own_store:             [0, 500, 2000, 5000],
  wholesale:             [0, 1000, 3000, 8000],
  production_systemised: [0, 3000, 8000, 15000],
  multi_channel:         [0, 5000, 15000, 30000],
  brand_owner:           [0, 10000, 30000, 60000],

  // === Operator ladder ===
  research:              [0, 0, 0, 0],
  first_unit:            [0, 3000, 6000, 12000],
  manager_hired:         [0, 3000, 8000, 15000],
  second_unit:           [0, 5000, 12000, 25000],
  multi_unit:            [0, 10000, 25000, 50000],
  regional:              [0, 25000, 50000, 100000],
  portfolio:             [0, 50000, 100000, 250000],
}

const CURRENCIES = [
  { code: 'USD', symbol: '$', label: 'USD' },
  { code: 'AUD', symbol: 'A$', label: 'AUD' },
  { code: 'GBP', symbol: '£', label: 'GBP' },
  { code: 'EUR', symbol: '€', label: 'EUR' },
  { code: 'IDR', symbol: 'Rp', label: 'IDR' },
]

const BARRIER_LABELS = {
  none: 'No qualification needed',
  soft: 'Degree preferred, not required',
  hard: 'License required',
}

export default function EconomicsScreen({
  questLabel,
  domeId,
  domeIds,
  locationKey,
  locationLabel,
  crosswalkNode,
  suggestedNaics,
  careerId,
  onComplete,
}) {
  const [step, setStep] = useState(0) // 0=Q1, 1=Q2, 2=Q3, 3=Q4, 4=Q5(income), 5=result
  const [pathType, setPathType] = useState(null)
  const [credentialStatus, setCredentialStatus] = useState(null)
  const [businessModel, setBusinessModel] = useState(null)
  const [frequency, setFrequency] = useState(null)
  const [currentIncome, setCurrentIncome] = useState(null)
  const [incomeCurrency, setIncomeCurrency] = useState('USD')
  const [expandedCareer, setExpandedCareer] = useState(null)

  // Career matches from bridge data
  const allDomeIds = useMemo(
    () => domeIds?.length ? domeIds : (domeId ? [domeId] : []),
    [domeIds, domeId]
  )
  const careerMatches = useMemo(() => getCareerMatches(allDomeIds), [allDomeIds])

  // Check if Q2 (credential) needs to show
  const needsCredentialCheck = crosswalkNode?.easiest_entry?.gate && crosswalkNode.easiest_entry.gate !== 'none'

  // Career-specific ladder metadata (cheap lookup, no memo needed)
  const careerLadder = careerId ? getLadderForCareer(careerId) : null

  // Get ladder rungs — prefer career-specific ladder when careerId is set
  const ladderRungs = useMemo(() => {
    if (careerId) {
      const cl = getLadderForCareer(careerId)
      if (cl) {
        return cl.rungs.map((rung, i) => ({
          ...rung,
          description: rung.note || '',
          level: i,
        }))
      }
    }
    return getLadderForExperience(domeId || '__default__')
  }, [careerId, domeId])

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

  if (import.meta.env.DEV && businessModel && !FREQUENCY_OPTIONS[businessModel]) {
    console.warn(`EconomicsScreen: no FREQUENCY_OPTIONS for businessModel "${businessModel}"`)
  }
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
          <h2 className="vs-econ-title">{careerLadder?.label || 'Where are you on the ladder?'}</h2>
          <p className="vs-econ-desc">{careerLadder?.tagline || 'Each rung builds on the one below. You climb it, you don\'t skip it.'}</p>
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
          {careerLadder?.breakpoint && (
            <div className="vs-econ-breakpoint">
              Key shift: {careerLadder.breakpoint.insight}
            </div>
          )}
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

  // Q5: Current Income
  if (step === 4) {
    const picks = INCOME_QUICK_PICKS[businessModel] || [0, 500, 2000, 5000]
    const selectedCurrency = CURRENCIES.find(c => c.code === incomeCurrency) || CURRENCIES[0]

    return (
      <div className="vs-econ">
        <div className="vs-econ-container">
          <div className="vs-econ-label">About {questLabel}</div>
          <h2 className="vs-econ-title">What are you earning from this right now?</h2>
          <p className="vs-econ-desc">Your real number, not your goal. $0 is a valid answer.</p>

          <div className="vs-econ-income-input">
            <span className="vs-econ-income-symbol">{selectedCurrency.symbol}</span>
            <input
              type="number"
              inputMode="numeric"
              className="vs-econ-income-field"
              placeholder="0"
              value={currentIncome === null ? '' : currentIncome}
              onChange={e => {
                const val = e.target.value === '' ? null : Math.max(0, parseInt(e.target.value) || 0)
                setCurrentIncome(val)
              }}
              autoFocus
            />
            <span className="vs-econ-income-period">per month</span>
            <select
              className="vs-econ-income-currency"
              value={incomeCurrency}
              onChange={e => setIncomeCurrency(e.target.value)}
            >
              {CURRENCIES.map(c => (
                <option key={c.code} value={c.code}>{c.label}</option>
              ))}
            </select>
          </div>

          <div className="vs-econ-income-picks">
            {picks.map((amount, i) => (
              <button
                key={i}
                className={`vs-econ-option vs-econ-option-compact ${currentIncome === amount ? 'vs-econ-option-selected' : ''}`}
                onClick={() => setCurrentIncome(amount)}
              >
                ${amount.toLocaleString()}
              </button>
            ))}
          </div>

          <button
            className="vs-econ-btn-primary"
            disabled={currentIncome === null}
            onClick={() => setStep(5)}
          >
            Continue
          </button>
        </div>
      </div>
    )
  }

  // Result — fallback to skip if estimate fails
  if (step === 5 && !estimate) {
    onComplete({ pathType, credentialStatus, businessModel, deliveryFrequency: frequency, earningEstimateLow: 0, earningEstimateHigh: 0, careerMatches, currentIncome, incomeCurrency })
    return null
  }

  if (step === 5 && estimate) {
    const localLow = convertToLocal(estimate.annualLow, locationKey)
    const localHigh = convertToLocal(estimate.annualHigh, locationKey)
    const localThreshold = estimate.coversLocation
      ? convertToLocal(estimate.coversLocation.threshold, locationKey)
      : null

    const hasCareerData = careerMatches.length > 0

    return (
      <div className="vs-econ">
        <div className="vs-econ-container">
          <div className="vs-econ-label">{questLabel}</div>

          {/* Career ranking headline (new) — shown when career match data exists */}
          {hasCareerData && (
            <>
              <h2 className="vs-econ-title">How you could get paid</h2>
              <p className="vs-econ-desc">Ranked by how quickly you can start earning</p>
              <div className="vs-econ-career-list">
                {careerMatches.slice(0, 6).map((career, i) => {
                  const isExpanded = expandedCareer === career.id
                  return (
                    <button
                      key={career.id}
                      className={`vs-econ-career ${isExpanded ? 'vs-econ-career-expanded' : ''}`}
                      onClick={() => setExpandedCareer(isExpanded ? null : career.id)}
                    >
                      <div className="vs-econ-career-row">
                        <span className="vs-econ-career-rank">{i + 1}</span>
                        <div className="vs-econ-career-info">
                          <strong>{career.label}</strong>
                          <span
                            className="vs-econ-career-quadrant"
                            style={{ color: career.quadrant_meta.color }}
                          >
                            {career.quadrant_meta.tag}
                          </span>
                        </div>
                      </div>

                      {isExpanded && (
                        <div className="vs-econ-career-detail">
                          <div className="vs-econ-career-stats">
                            <div className="vs-econ-career-stat">
                              <span className="vs-econ-career-stat-label">AI helps you</span>
                              <span className="vs-econ-career-stat-value">
                                {career.augmentation_pct
                                  ? (career.augmentation_pct > 0.6 ? 'Learn faster' : career.augmentation_pct > 0.4 ? 'Do more' : 'Some tasks')
                                  : `${Math.round(career.ai_exposure * 100)}%`}
                              </span>
                            </div>
                            <div className="vs-econ-career-stat">
                              <span className="vs-econ-career-stat-label">Remote</span>
                              <span className="vs-econ-career-stat-value">{career.remote_deliverable ? 'Yes' : 'No'}</span>
                            </div>
                            <div className="vs-econ-career-stat">
                              <span className="vs-econ-career-stat-label">Barrier</span>
                              <span className="vs-econ-career-stat-value">{BARRIER_LABELS[career.barrier_gate] || career.barrier_gate}</span>
                            </div>
                            <div className="vs-econ-career-stat">
                              <span className="vs-econ-career-stat-label">First dollar</span>
                              <span className="vs-econ-career-stat-value">{career.time_to_first_dollar}</span>
                            </div>
                          </div>

                          {/* Pricing: show playbook benchmarks when available */}
                          {(() => {
                            const bestSource = career.data_confidence?.best_source
                            const playbook = (bestSource === 'playbook' || bestSource === 'both') ? getPlaybook(career.id) : null
                            const benchmarks = playbook?.pricing_benchmarks
                            const showGovt = bestSource !== 'playbook' || !benchmarks

                            return (
                              <>
                                {benchmarks && (
                                  <div className="vs-econ-career-pricing">
                                    {Object.entries(benchmarks).slice(0, 4).map(([key, value]) => (
                                      <div key={key} className="vs-econ-career-price-row">
                                        <span>{key.replace(/_/g, ' ')}</span>
                                        <span>{value}</span>
                                      </div>
                                    ))}
                                  </div>
                                )}
                                {!benchmarks && career.pricing && (
                                  <div className="vs-econ-career-pricing">
                                    {career.pricing.per_session && (
                                      <div className="vs-econ-career-price-row">
                                        <span>Per session</span>
                                        <span>{career.pricing.per_session}</span>
                                      </div>
                                    )}
                                    {career.pricing.group_program && career.pricing.group_program !== 'N/A' && (
                                      <div className="vs-econ-career-price-row">
                                        <span>Program</span>
                                        <span>{career.pricing.group_program}</span>
                                      </div>
                                    )}
                                  </div>
                                )}
                                {showGovt && career.bls_median_wage && (
                                  <div className={`vs-econ-career-wage ${benchmarks ? 'vs-econ-career-wage-secondary' : ''}`}>
                                    {benchmarks ? 'Government estimate: ' : 'Median employed: '}${career.bls_median_wage?.toLocaleString()}/yr
                                  </div>
                                )}
                                {showGovt && (() => {
                                  const naics = suggestedNaics?.[0] || career.naics_code
                                  const soi = getSoiByNaics(naics)
                                  if (!soi) return null
                                  return (
                                    <div className={`vs-econ-career-soi ${benchmarks ? 'vs-econ-career-soi-secondary' : ''}`}>
                                      Self-employed in {soi.name.toLowerCase()}: ${soi.avg_net?.toLocaleString()}/yr avg
                                      {soi.pct_profitable && <span> ({Math.round(soi.pct_profitable)}% profitable)</span>}
                                    </div>
                                  )
                                })()}
                              </>
                            )
                          })()}
                        </div>
                      )}
                    </button>
                  )
                })}
              </div>

              {/* Divider before legacy estimate */}
              <div className="vs-econ-divider">
                <span>Your personalised estimate</span>
              </div>
            </>
          )}

          {/* Legacy dollar estimate (kept as supporting evidence) */}
          {!hasCareerData && <h2 className="vs-econ-title">Your earning estimate</h2>}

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
                careerMatches,
                currentIncome,
                incomeCurrency,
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

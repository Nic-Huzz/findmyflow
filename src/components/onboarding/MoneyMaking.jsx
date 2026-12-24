/**
 * MoneyMaking.jsx — Stage 22: 4-screen money flow
 *
 * Q1: Runway (amount willing to invest)
 * Q2: Ladder Position (career-specific rungs)
 * Q3: Path Type (main income / passion / don't know)
 * Result: Earning estimate, covers location check, runway in months
 *
 * Saves: amount_willing_to_lose, runway_months, business_model, path_type,
 *        earning_estimate_low, earning_estimate_high to quests table
 */
import { useState, useMemo, useEffect } from 'react'
import { LIVING_COSTS } from '../../data/livingCosts'
import { MONEY_MODEL_LADDER } from '../../data/moneyModelLadder'
import {
  computePersonalisedEstimate,
  convertToLocal,
  formatLocalAmount,
  getLocationCurrency,
} from '../../lib/earningBandEngine'
import { supabase } from '../../lib/supabaseClient'
import './MoneyMaking.css'

export default function MoneyMaking({
  questId,
  questLabel,
  dreamLocation,
  _ladderType,
  _careerMatches,
  _precursorLevel,
  deliveryFrequency,
  suggestedNaics,
  _domeIds,
  onComplete,
}) {
  const [step, setStep] = useState(0) // 0=runway, 1=ladder, 2=path type, 3=result
  const [amountStr, setAmountStr] = useState('')
  const [businessModel, setBusinessModel] = useState(null)
  const [pathType, setPathType] = useState(null)
  const [saving, setSaving] = useState(false)

  const currency = useMemo(() => getLocationCurrency(dreamLocation), [dreamLocation])
  const locationCost = LIVING_COSTS[dreamLocation]?.tiers?.comfortable?.total || 2000
  const locationLabel = LIVING_COSTS[dreamLocation]?.label || 'your dream location'

  const amount = parseInt(amountStr.replace(/[^0-9]/g, ''), 10) || 0
  const runwayMonths = amount > 0 ? Math.round((amount / locationCost) * 10) / 10 : 0

  // Get ladder rungs (Plan A: use career-specific, fallback to universal)
  const ladderRungs = useMemo(() => {
    // Try to import career-specific ladder from careerLadders.js (Plan A)
    // Fallback to MONEY_MODEL_LADDER if not available
    return MONEY_MODEL_LADDER
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  // Compute earning estimate
  const estimate = useMemo(() => {
    if (!businessModel || !deliveryFrequency) return null
    return computePersonalisedEstimate({
      pathType,
      businessModel,
      frequency: deliveryFrequency,
      locationKey: dreamLocation,
      pricingLabel: null,
      selectedNaics: suggestedNaics?.[0] || null,
    })
  }, [pathType, businessModel, deliveryFrequency, dreamLocation, suggestedNaics])

  const handleSave = async () => {
    setSaving(true)
    const data = {
      amountWillingToLose: amount,
      runwayMonths,
      businessModel,
      pathType,
      earningEstimateLow: estimate?.annualLow || 0,
      earningEstimateHigh: estimate?.annualHigh || 0,
    }

    if (questId) {
      await supabase.from('quests').update({
        amount_willing_to_lose: amount * 100, // cents
        runway_months: runwayMonths,
        business_model: businessModel,
        path_type: pathType,
        earning_estimate_low: estimate?.annualLow || 0,
        earning_estimate_high: estimate?.annualHigh || 0,
      }).eq('id', questId)
    }

    setSaving(false)
    onComplete(data)
  }

  // Auto-save when step=3 and no estimate (must be before early returns for Rules of Hooks)
  const shouldAutoSave = step === 3 && !estimate && !saving
  useEffect(() => {
    if (shouldAutoSave) handleSave()
  }, [shouldAutoSave]) // eslint-disable-line react-hooks/exhaustive-deps

  // Q1: Runway
  if (step === 0) {
    return (
      <div className="vs-money">
        <div className="vs-money-label">About {questLabel}</div>
        <h2 className="vs-money-title">How much are you willing to invest to make this path work?</h2>
        <p className="vs-money-desc">
          This could be savings, a loan, or money you are okay losing while you get started. Be honest.
        </p>

        <div className="vs-money-input-row">
          <span className="vs-money-currency">{currency === 'USD' ? '$' : currency}</span>
          <input
            type="text"
            inputMode="numeric"
            className="vs-money-input"
            placeholder="0"
            value={amountStr}
            onChange={(e) => setAmountStr(e.target.value.replace(/[^0-9]/g, ''))}
            autoFocus
          />
        </div>

        {amount > 0 && (
          <p className="vs-money-runway-hint">
            That is roughly <span className="vs-money-runway-months">{runwayMonths} months</span> of
            living in {locationLabel}
          </p>
        )}

        <button
          className="vs-btn-primary"
          onClick={() => setStep(1)}
          disabled={amount <= 0}
          style={{ marginTop: 16 }}
        >
          Continue
        </button>
      </div>
    )
  }

  // Q2: Ladder Position
  if (step === 1) {
    return (
      <div className="vs-money">
        <div className="vs-money-label">About {questLabel}</div>
        <h2 className="vs-money-title">Where are you on the ladder?</h2>
        <p className="vs-money-desc">Each rung builds on the one below. You climb it, you do not skip it.</p>

        <div className="vs-money-ladder">
          {ladderRungs.map((rung, i) => (
            <button
              key={rung.id}
              className={`vs-money-rung${businessModel === rung.id ? ' vs-money-rung-selected' : ''}`}
              onClick={() => { setBusinessModel(rung.id); setStep(2) }}
            >
              <span className="vs-money-rung-num">{i}</span>
              <div className="vs-money-rung-info">
                <strong>{rung.label}</strong>
                <span className="vs-money-rung-deal">{rung.dealSize}</span>
                <span className="vs-money-rung-desc">{rung.description}</span>
              </div>
            </button>
          ))}
        </div>
      </div>
    )
  }

  // Q3: Path Type
  if (step === 2) {
    return (
      <div className="vs-money">
        <div className="vs-money-label">About {questLabel}</div>
        <h2 className="vs-money-title">Is this your main income or a passion project?</h2>
        <p className="vs-money-desc">This helps us give you the right numbers.</p>

        <div className="vs-money-options">
          <button
            className="vs-money-option"
            onClick={() => { setPathType('financial_security'); setStep(3) }}
          >
            <strong>Main income</strong>
            <span>I need this to pay the bills</span>
          </button>
          <button
            className="vs-money-option"
            onClick={() => { setPathType('passion_project'); setStep(3) }}
          >
            <strong>Passion project</strong>
            <span>Building this on the side</span>
          </button>
          <button
            className="vs-money-option vs-money-option-muted"
            onClick={() => { setPathType('unsure'); setStep(3) }}
          >
            <strong>I do not know yet</strong>
          </button>
        </div>
      </div>
    )
  }

  if (step === 3 && !estimate) {
    return null
  }

  if (step === 3 && estimate) {
    const localLow = convertToLocal(estimate.annualLow, dreamLocation)
    const localHigh = convertToLocal(estimate.annualHigh, dreamLocation)
    const threshold = estimate.coversLocation?.threshold || 0

    return (
      <div className="vs-money">
        <div className="vs-money-label">{questLabel}</div>
        <h2 className="vs-money-title">Your earning estimate</h2>

        <div className="vs-money-result">
          <div className="vs-money-result-main">
            ${estimate.annualLow.toLocaleString()} - ${estimate.annualHigh.toLocaleString()}/yr
          </div>
          {localLow && localHigh && localLow.amount > 0 && (
            <div className="vs-money-result-local">
              {formatLocalAmount(localLow.amount, localLow.currency)} - {formatLocalAmount(localHigh.amount, localHigh.currency)}/yr
            </div>
          )}
          <div className="vs-money-result-formula">{estimate.formula}</div>

          {estimate.coversLocation && (
            <div className={`vs-money-covers ${estimate.coversLocation.covered ? 'vs-money-covers-yes' : 'vs-money-covers-no'}`}>
              {locationLabel}: ${threshold.toLocaleString()}/yr
              {estimate.coversLocation.covered ? ' covered' : ' below threshold'}
            </div>
          )}
        </div>

        {runwayMonths > 0 && (
          <p className="vs-money-runway">
            Your runway: <strong>{runwayMonths} months</strong>
          </p>
        )}

        <button
          className="vs-btn-primary"
          onClick={handleSave}
          disabled={saving}
          style={{ marginTop: 16 }}
        >
          {saving ? 'Saving...' : 'Continue'}
        </button>
      </div>
    )
  }

  return null
}

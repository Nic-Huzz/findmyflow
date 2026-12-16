import { useMemo, useState } from 'react'
import { computePersonalisedEstimate, convertToLocal, formatLocalAmount } from '../lib/earningBandEngine'
import { LIVING_COSTS } from '../data/livingCosts'
import './EarningBand.css'

export default function EarningBand({ quest, onEditEconomics }) {
  const [expanded, setExpanded] = useState(false)

  const hasEconomics = quest.business_model && quest.delivery_frequency

  const estimate = useMemo(() => {
    if (!hasEconomics) return null
    return computePersonalisedEstimate({
      pathType: quest.path_type,
      businessModel: quest.business_model,
      frequency: quest.delivery_frequency,
      locationKey: quest.dream_location,
      pricingLabel: null,
      selectedNaics: quest.selected_naics,
    })
  }, [quest.business_model, quest.delivery_frequency, quest.dream_location, quest.path_type, quest.selected_naics, hasEconomics])

  if (!hasEconomics) {
    return (
      <div className="eb eb-empty" onClick={onEditEconomics} style={onEditEconomics ? { cursor: 'pointer' } : undefined}>
        <span className="eb-empty-text">
          {onEditEconomics ? 'Tap to set up economics' : 'Set up economics to see your earning estimate'}
        </span>
      </div>
    )
  }

  if (!estimate) return null

  const location = quest.dream_location ? LIVING_COSTS[quest.dream_location] : null
  const localLow = quest.dream_location ? convertToLocal(estimate.annualLow, quest.dream_location) : null
  const localHigh = quest.dream_location ? convertToLocal(estimate.annualHigh, quest.dream_location) : null

  return (
    <div className="eb" onClick={() => setExpanded(!expanded)}>
      <div className="eb-header">
        <div className="eb-headline-wrap">
          <span className="eb-headline">
            ${estimate.annualLow.toLocaleString()} - ${estimate.annualHigh.toLocaleString()}/yr
          </span>
          {localLow && localHigh && localLow.amount > 0 && (
            <span className="eb-local">
              {formatLocalAmount(localLow.amount, localLow.currency)} - {formatLocalAmount(localHigh.amount, localHigh.currency)}/yr
            </span>
          )}
        </div>
        <span className="eb-toggle">{expanded ? '\u25BE' : '\u25B8'}</span>
      </div>

      {expanded && (
        <div className="eb-detail">
          <div className="eb-formula">{estimate.formula}</div>

          {estimate.coversLocation && location && (
            <div className={`eb-covers ${estimate.coversLocation.covered ? 'eb-yes' : 'eb-no'}`}>
              {location.label}: ${estimate.coversLocation.threshold.toLocaleString()}/yr
              {estimate.coversLocation.covered ? ' covered' : ' below threshold'}
            </div>
          )}

          {estimate.ladderPosition && (
            <div className="eb-ladder">
              {estimate.ladderPosition.label}
              {estimate.nextRung && <span className="eb-next"> heading to {estimate.nextRung.label}</span>}
            </div>
          )}

          {onEditEconomics && (
            <button className="eb-edit" onClick={(e) => { e.stopPropagation(); onEditEconomics() }}>
              Recalculate
            </button>
          )}
        </div>
      )}
    </div>
  )
}

import './EarningPreviewCard.css'

/**
 * Compact earning preview shown on each AI-suggested path in Choose Quests.
 * Shows ranges (not point estimates) because industry hasn't been refined yet.
 */
export default function EarningPreviewCard({ preview, locationLabel }) {
  if (!preview) return null

  const { soiRange, employedRange, profitablePctRange, gate, startup, businessType, coversLocation, hasBlended } = preview

  const gateLabel = gate === 'none'
    ? 'No degree needed'
    : gate === 'soft'
      ? 'Degree helpful, not required'
      : 'Qualification required'

  const typeLabel = businessType === 'service'
    ? 'Service business'
    : businessType === 'asset'
      ? 'Asset business (needs capital)'
      : 'Hybrid business'

  const formatK = (n) => {
    if (n == null) return '?'
    return n >= 1000 ? `$${Math.round(n / 1000)}K` : `$${n}`
  }

  return (
    <div className="epc">
      {soiRange && (
        <div className="epc-row">
          <span className="epc-label">Self-starter:</span>
          <span className="epc-value">{formatK(soiRange.low)} - {formatK(soiRange.high)} net/yr</span>
        </div>
      )}
      {employedRange && (
        <div className="epc-row">
          <span className="epc-label">Or get hired:</span>
          <span className="epc-value">{formatK(employedRange.low)} - {formatK(employedRange.high)}/yr</span>
        </div>
      )}
      {profitablePctRange && (
        <div className="epc-row epc-row-muted">
          {profitablePctRange.low === profitablePctRange.high
            ? `${profitablePctRange.high}% of sole props are profitable`
            : `${profitablePctRange.low}-${profitablePctRange.high}% profitable`
          }
        </div>
      )}
      <div className="epc-tags">
        <span className="epc-tag">{typeLabel}</span>
        <span className={`epc-tag epc-gate-${gate}`}>{gateLabel}</span>
        {startup && <span className="epc-tag">${startup.cost.toLocaleString()} startup</span>}
      </div>
      {coversLocation && locationLabel && (
        <div className={`epc-covers ${coversLocation.coveredBySoiHigh ? 'epc-covers-yes' : 'epc-covers-no'}`}>
          {locationLabel}: {coversLocation.coveredBySoiHigh
            ? 'looks doable, we\'ll refine after your angle'
            : coversLocation.coveredByEmployed
              ? 'tight as self-starter, yes if employed'
              : 'challenging at this range'
          }
        </div>
      )}
      {hasBlended && (
        <div className="epc-caveat">Range depends on how you position it</div>
      )}
    </div>
  )
}

import { convertToLocal, formatLocalAmount } from '../lib/earningBandEngine'
import './EarningPreviewCard.css'

/**
 * Compact earning preview shown on each AI-suggested path in Choose Quests.
 * Shows ranges (not point estimates) because industry hasn't been refined yet.
 */
export default function EarningPreviewCard({ preview, locationLabel, locationKey, timeToFirstDollar, ladderType }) {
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

  const formatLocalK = (n, currency) => {
    if (n == null) return '?'
    if (n >= 1_000_000_000) return `${currency} ${(n / 1_000_000_000).toFixed(1)}B`
    if (n >= 1_000_000) return `${currency} ${(n / 1_000_000).toFixed(1)}M`
    if (n >= 1_000) return `${currency} ${Math.round(n / 1000)}K`
    return `${currency} ${Math.round(n)}`
  }

  // Convert ranges to local currency
  const soiLocalLow = soiRange ? convertToLocal(soiRange.low, locationKey) : null
  const soiLocalHigh = soiRange ? convertToLocal(soiRange.high, locationKey) : null
  const empLocalLow = employedRange ? convertToLocal(employedRange.low, locationKey) : null
  const empLocalHigh = employedRange ? convertToLocal(employedRange.high, locationKey) : null
  const startupLocal = startup ? convertToLocal(startup.cost, locationKey) : null

  return (
    <div className="epc">
      {soiRange && (
        <>
          <div className="epc-row">
            <span className="epc-label">Self-starter:</span>
            <span className="epc-value">{formatK(soiRange.low)} - {formatK(soiRange.high)} net/yr</span>
          </div>
          {soiLocalLow && soiLocalHigh && soiLocalLow.amount > 0 && (
            <div className="epc-local-row">
              {formatLocalK(soiLocalLow.amount, soiLocalLow.currency)} - {formatLocalK(soiLocalHigh.amount, soiLocalHigh.currency)}/yr
            </div>
          )}
        </>
      )}
      {employedRange && (
        <>
          <div className="epc-row">
            <span className="epc-label">Or get hired:</span>
            <span className="epc-value">{formatK(employedRange.low)} - {formatK(employedRange.high)}/yr</span>
          </div>
          {empLocalLow && empLocalHigh && empLocalLow.amount > 0 && (
            <div className="epc-local-row">
              {formatLocalK(empLocalLow.amount, empLocalLow.currency)} - {formatLocalK(empLocalHigh.amount, empLocalHigh.currency)}/yr
            </div>
          )}
        </>
      )}
      {profitablePctRange && (
        <div className="epc-row epc-row-muted">
          {profitablePctRange.low === profitablePctRange.high
            ? `${profitablePctRange.high}% of sole props are profitable`
            : `${profitablePctRange.low}-${profitablePctRange.high}% profitable`
          }
        </div>
      )}
      {timeToFirstDollar && (
        <div className="epc-row epc-row-ttfd">
          <span className="epc-label">Time to first dollar:</span>
          <span className="epc-value epc-value-ttfd">{timeToFirstDollar}</span>
        </div>
      )}
      <div className="epc-tags">
        <span className="epc-tag">{typeLabel}</span>
        <span className={`epc-tag epc-gate-${gate}`}>{gateLabel}</span>
        {startup && (
          <span className="epc-tag">
            ${startup.cost.toLocaleString()} startup
            {startupLocal && ` (${formatLocalAmount(startupLocal.amount, startupLocal.currency)})`}
          </span>
        )}
        {ladderType && (
          <span className="epc-tag epc-tag-ladder">{ladderType}</span>
        )}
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

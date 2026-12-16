// src/lib/earningBandEngine.js
/**
 * Earning Band Engine — shared computation for all economic UI.
 * Pure functions. No side effects.
 *
 * Uses earningLookup.json (111KB) — pre-parsed prices, slim SOI + crosswalk.
 * BLS data imported separately (already in bundle via other features).
 */

import lookupData from '../data/earningLookup.json'
import blsData from '../data/blsWageData.json'
import pppData from '../data/pppConversionFactors.json'
import { DIRECT_ENTRY_BUDGETS } from '../data/directEntryBudgets'
import { LIVING_COSTS } from '../data/livingCosts'
import { MONEY_MODEL_LADDER } from '../data/moneyModelLadder'

// Pre-indexed — no runtime loops needed
const crosswalkByDomeId = lookupData.crosswalk   // keyed by dome_id
const soiByName = lookupData.soi                   // keyed by lowercase subsector name
const pricingByLabel = lookupData.pricing           // keyed by experience label, prices pre-parsed to {low, high}

// ── Main Exports ──────────────────────────────────────────────────────────────

/**
 * Compute an earning preview for a set of dome nodes.
 * Returns a RANGE because industry hasn't been refined by category stems yet.
 *
 * @param {string[]} domeNodeIds - e.g. ['sub-breathwork-2015', 'exp-nature-stillness']
 * @param {string} locationKey - e.g. 'bali' from livingCosts.js
 * @returns {{ soiRange, employedRange, profitablePctRange, gate, startup, businessType, coversLocation, hasBlended } | null}
 */
export function getEarningPreview(domeNodeIds, locationKey) {
  // Collect all crosswalk nodes for the given dome IDs
  const nodes = domeNodeIds
    .map(id => crosswalkByDomeId[id])
    .filter(Boolean)

  if (!nodes.length) return null

  // Collect all unique SOI subsectors these nodes map to
  const soiSubsectors = new Set()
  const soiEntries = []
  for (const node of nodes) {
    const sub = node.soi_subsector
    if (sub && !soiSubsectors.has(sub)) {
      soiSubsectors.add(sub)
      const entry = soiByName[sub.toLowerCase()]
      if (entry) soiEntries.push(entry)
    }
  }

  // SOI range: min to max avg_net across matching subsectors
  const soiNets = soiEntries.map(e => e.avg_net).filter(n => n != null)
  const soiRange = soiNets.length
    ? { low: Math.min(...soiNets), high: Math.max(...soiNets) }
    : null

  // Profitability range
  const profPcts = soiEntries.map(e => e.pct_profitable).filter(n => n != null)
  const profitablePctRange = profPcts.length
    ? { low: Math.min(...profPcts), high: Math.max(...profPcts) }
    : null

  // Employed range: BLS wages for all matched SOC codes
  const allSocs = new Set()
  for (const node of nodes) {
    for (const soc of (node.soc_codes || [])) allSocs.add(soc)
  }
  const wages = []
  for (const soc of allSocs) {
    const occ = blsData.occupations[soc]
    if (occ) wages.push(occ.median_annual)
  }
  const employedRange = wages.length
    ? { low: Math.min(...wages), high: Math.max(...wages) }
    : null

  // Gate: easiest entry across all nodes
  const gates = nodes.map(n => n.easiest_entry?.gate).filter(Boolean)
  const gateOrder = { none: 0, soft: 1, hard: 2 }
  gates.sort((a, b) => (gateOrder[a] ?? 3) - (gateOrder[b] ?? 3))
  const gate = gates[0] || 'none'

  // Startup: first matching budget slug
  let startup = null
  for (const node of nodes) {
    if (node.budget_slug && DIRECT_ENTRY_BUDGETS[node.budget_slug]) {
      const budget = DIRECT_ENTRY_BUDGETS[node.budget_slug]
      const totalEssential = (budget.equipment || [])
        .filter(e => e.essential)
        .reduce((sum, e) => sum + e.cost, 0)
      const certCost = (budget.certifications || [])
        .filter(c => c.required)
        .reduce((sum, c) => sum + c.cost, 0)
      startup = {
        cost: totalEssential + certCost,
        monthsToFirstGig: budget.months_to_first_gig,
        title: budget.title,
      }
      break
    }
  }

  // Business type: service > hybrid > asset (best case across nodes)
  const types = nodes.map(n => n.business_type).filter(Boolean)
  const typeOrder = { service: 0, hybrid: 1, asset: 2 }
  types.sort((a, b) => (typeOrder[a] ?? 3) - (typeOrder[b] ?? 3))
  const businessType = types[0] || 'service'

  // Location check
  const location = LIVING_COSTS[locationKey]
  const threshold = location?.tiers?.comfortable?.total
    ? location.tiers.comfortable.total * 12
    : null
  const coversLocation = threshold && soiRange
    ? {
        threshold,
        coveredBySoiHigh: soiRange.high >= threshold,
        coveredByEmployed: employedRange ? employedRange.high >= threshold : false,
      }
    : null

  // Blended caveat
  const hasBlended = nodes.some(n => n.soi_blended)

  return {
    soiRange,
    employedRange,
    profitablePctRange,
    gate,
    startup,
    businessType,
    coversLocation,
    hasBlended,
  }
}

/**
 * Compute a personalised earning estimate from Economics Screen answers.
 *
 * @param {{ pathType, businessModel, frequency, locationKey, pricingLabel, selectedNaics }} questEconomics
 * @returns {{ annualLow, annualHigh, formula, coversLocation, ladderPosition, nextRung }}
 */
export function computePersonalisedEstimate(questEconomics) {
  const { businessModel, frequency, locationKey, pricingLabel } = questEconomics

  // Get ladder rung data
  const rung = MONEY_MODEL_LADDER.find(r => r.id === businessModel)
  const rungIndex = MONEY_MODEL_LADDER.findIndex(r => r.id === businessModel)
  const nextRung = rungIndex >= 0 && rungIndex < MONEY_MODEL_LADDER.length - 1
    ? MONEY_MODEL_LADDER[rungIndex + 1]
    : null

  // Compute estimate based on model type
  let annualLow = 0
  let annualHigh = 0
  let formula = ''

  if (businessModel === 'employed') {
    // Days per week x hourly rate x hours per day x 52 weeks
    const daysPerWeek = parseInt(frequency) || 3
    annualLow = daysPerWeek * 8 * 20 * 52  // $20/hr low
    annualHigh = daysPerWeek * 8 * 50 * 52 // $50/hr high
    formula = `${daysPerWeek} days/week x 8hrs x $20-50/hr x 52 weeks`
  } else if (['per_session', 'group_program'].includes(businessModel)) {
    // Sessions per week x people x price x 50 weeks
    const sessionsPerWeek = parseFrequency(frequency)
    const peoplePerSession = businessModel === 'per_session' ? 10 : 12
    const priceLow = getPriceLow(pricingLabel, businessModel) || 30
    const priceHigh = getPriceHigh(pricingLabel, businessModel) || 90
    annualLow = sessionsPerWeek * peoplePerSession * priceLow * 50
    annualHigh = sessionsPerWeek * peoplePerSession * priceHigh * 50
    formula = `${sessionsPerWeek}x/week x ${peoplePerSession} people x $${priceLow}-${priceHigh} x 50 weeks`
  } else if (businessModel === 'retreat' || businessModel === 'live_events') {
    // Events per year x people x price
    const eventsPerYear = parseInt(frequency) || 4
    const peoplePerEvent = 12
    const priceLow = getPriceLow(pricingLabel, 'workshop_retreat') || 500
    const priceHigh = getPriceHigh(pricingLabel, 'workshop_retreat') || 2000
    annualLow = eventsPerYear * peoplePerEvent * priceLow
    annualHigh = eventsPerYear * peoplePerEvent * priceHigh
    formula = `${eventsPerYear} retreats/year x ${peoplePerEvent} people x $${priceLow}-${priceHigh}`
  } else if (businessModel === 'digital_product') {
    const salesPerMonth = parseInt(frequency) || 50
    annualLow = salesPerMonth * 27 * 12
    annualHigh = salesPerMonth * 197 * 12
    formula = `${salesPerMonth} sales/month x $27-197 x 12 months`
  } else if (businessModel === 'membership') {
    const members = parseInt(frequency) || 50
    annualLow = members * 27 * 12
    annualHigh = members * 97 * 12
    formula = `${members} members x $27-97/month x 12 months`
  } else if (businessModel === 'content') {
    // Content is hard to estimate, use SOI broadcasting data
    annualLow = 0
    annualHigh = 9095 // SOI broadcasting avg net
    formula = 'Content revenue is highly variable (85% earn near $0)'
  } else if (businessModel === 'certification') {
    const traineesPerYear = parseInt(frequency) || 10
    annualLow = traineesPerYear * 2000
    annualHigh = traineesPerYear * 5000
    formula = `${traineesPerYear} trainees/year x $2,000-5,000`
  }

  // Location threshold
  const location = LIVING_COSTS[locationKey]
  const threshold = location?.tiers?.comfortable?.total
    ? location.tiers.comfortable.total * 12
    : null

  return {
    annualLow,
    annualHigh,
    formula,
    coversLocation: threshold ? {
      threshold,
      covered: annualHigh >= threshold,
      ratio: threshold > 0 ? Math.round(annualHigh / threshold * 10) / 10 : null,
    } : null,
    ladderPosition: rung ? { id: rung.id, label: rung.label, dealSize: rung.dealSize } : null,
    nextRung: nextRung ? { id: nextRung.id, label: nextRung.label, dealSize: nextRung.dealSize } : null,
  }
}

/**
 * Get grouped location options for the dream location picker.
 * @returns {{ nomadHubs: Array, homeCountries: Array }}
 */
export function getLocationOptions() {
  const nomadHubs = []
  const homeCountries = []
  for (const [key, loc] of Object.entries(LIVING_COSTS)) {
    if (typeof loc !== 'object' || !loc.label) continue
    const item = {
      key,
      label: loc.label,
      monthlyComfortable: loc.tiers?.comfortable?.total || 0,
      annualComfortable: (loc.tiers?.comfortable?.total || 0) * 12,
      region: loc.region,
    }
    if (loc.region === 'nomad_hub') nomadHubs.push(item)
    else homeCountries.push(item)
  }
  nomadHubs.sort((a, b) => a.monthlyComfortable - b.monthlyComfortable)
  homeCountries.sort((a, b) => a.monthlyComfortable - b.monthlyComfortable)
  return { nomadHubs, homeCountries }
}

/**
 * Get relevant ladder rungs for a dome node's experience, filtered to current + next 2-3.
 * @param {string} domeId
 * @param {string} [currentRungId] - where the user is now (default: null = show from bottom)
 * @returns {Array<{ id, label, dealSize, description }>}
 */
export function getLadderForExperience(domeId, currentRungId = null) {
  const node = crosswalkByDomeId[domeId]

  const currentIdx = currentRungId
    ? MONEY_MODEL_LADDER.findIndex(r => r.id === currentRungId)
    : 0

  // Show current rung + next 3 rungs (capped)
  const startIdx = Math.max(0, currentIdx)
  const endIdx = Math.min(MONEY_MODEL_LADDER.length, startIdx + 4)

  return MONEY_MODEL_LADDER.slice(startIdx, endIdx).map(rung => {
    // Personalise deal size using pre-parsed pricing from earningLookup.json
    let dealSize = rung.dealSize
    if (node?.pricing_label) {
      const entry = pricingByLabel[node.pricing_label]
      if (entry && entry[rung.id]) {
        const tier = entry[rung.id]
        if (tier?.low != null && tier?.high != null) {
          dealSize = `$${tier.low.toLocaleString()}-${tier.high.toLocaleString()}`
        }
      }
    }
    return {
      id: rung.id,
      label: rung.label,
      dealSize,
      description: rung.description,
    }
  })
}

/**
 * Get the crosswalk node for a dome ID.
 * Used by EconomicsScreen when opened from a quest card.
 */
export function getCrosswalkNode(domeId) {
  return crosswalkByDomeId[domeId] || null
}

// ── Currency Conversion ──────────────────────────────────────────────────────

/**
 * Convert a USD amount to the local currency of a dream location.
 * Returns null if location is USD or unknown.
 *
 * @param {number} usdAmount
 * @param {string} locationKey - key from LIVING_COSTS (e.g. 'bali', 'australia')
 * @returns {{ amount: number, currency: string, label: string } | null}
 */
export function convertToLocal(usdAmount, locationKey) {
  const location = LIVING_COSTS[locationKey]
  if (!location?.country) return null
  const entry = pppData.countries[location.country]
  if (!entry || entry.currency === 'USD') return null
  return {
    amount: usdAmount * entry.fx,
    currency: entry.currency,
    label: entry.label,
  }
}

/**
 * Format a local currency amount for display.
 * Handles high-denomination currencies (IDR, VND, KRW, COP, etc.) gracefully.
 *
 * @param {number} amount - in local currency units
 * @param {string} currencyCode - e.g. 'AUD', 'IDR', 'THB'
 * @returns {string} e.g. 'AUD 46,200' or 'IDR 474M' or 'VND 762M'
 */
export function formatLocalAmount(amount, currencyCode) {
  if (amount >= 1_000_000_000) return `${currencyCode} ${(amount / 1_000_000_000).toFixed(1)}B`
  if (amount >= 1_000_000) return `${currencyCode} ${(amount / 1_000_000).toFixed(1)}M`
  return `${currencyCode} ${Math.round(amount).toLocaleString()}`
}

/**
 * Format a USD amount with optional local currency equivalent.
 * Returns { usd: '$30,000', local: 'AUD 46,200' | null }
 */
export function formatWithLocal(usdAmount, locationKey) {
  const usd = `$${usdAmount.toLocaleString()}`
  const local = convertToLocal(usdAmount, locationKey)
  return {
    usd,
    local: local ? formatLocalAmount(local.amount, local.currency) : null,
  }
}

/**
 * Get the local currency code for a location, or 'USD' as fallback.
 */
export function getLocationCurrency(locationKey) {
  const location = LIVING_COSTS[locationKey]
  if (!location?.country) return 'USD'
  const entry = pppData.countries[location.country]
  return entry?.currency || 'USD'
}

// ── Helpers ───────────────────────────────────────────────────────────────────

function parseFrequency(freq) {
  if (freq === '1x') return 1
  if (freq === '2-3x') return 2.5
  if (freq === '4-5x') return 4.5
  if (freq === 'full_time') return 6
  return parseFloat(freq) || 2
}

function getPriceLow(pricingLabel, tier) {
  // Uses pre-parsed pricing from earningLookup.json — no regex needed
  const entry = pricingByLabel[pricingLabel]
  if (!entry) return null
  const tierData = entry[tier] || entry.per_session || entry.employed
  return tierData?.low ?? null
}

function getPriceHigh(pricingLabel, tier) {
  const entry = pricingByLabel[pricingLabel]
  if (!entry) return null
  const tierData = entry[tier] || entry.per_session || entry.employed
  return tierData?.high ?? null
}

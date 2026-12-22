/**
 * timeToFirstDollar.js — Personalised time-to-first-dollar estimate
 *
 * Pure function. Caller passes career data + precursor level.
 * Formula: base_weeks = revenue_speed × barrier_mult × remote_mult × career_type_mult
 *          adjusted_weeks = base_weeks × precursor_divisor
 *
 * Spec: docs/superpowers/specs/2026-12-22-merged-onboarding-spec.md section 8.1
 */

// Revenue model → speed weight (weeks to first dollar from that model)
// All 11 models from career_paths.json covered. venue_revenue maps to ticket_sales speed.
const REVENUE_SPEED = {
  session_fees: 1,
  project_fees: 2,
  retainer: 2,
  coaching_packages: 3,
  ticket_sales: 4,
  venue_revenue: 4,
  wage: 4,
  commission: 4,
  membership: 6,
  product_sales: 8,
  ad_sponsorship: 12,
  returns_capital: 20,
}

// Barrier gate + education → multiplier
// Keys match actual career_paths.json values: barrier_education is always a string
const BARRIER_MULT = {
  'none|none': 1.0,
  'soft|certificate': 1.5,
  'soft|bachelors': 3.0,
  'soft|masters': 6.0,
  'hard|bachelors': 12.0,
  'hard|masters': 12.0,
  'hard|doctoral': 20.0,
}

// Precursor level → divisor (how much faster you are based on experience)
const PRECURSOR_DIVISOR = {
  not_yet: 1.0,
  tried_it: 0.8,
  do_it_for_fun: 0.6,
  been_paid: 0.3,
  its_my_job: 0.1,
}

// Adjusted weeks → human-readable label
const WEEK_LABELS = [
  [2, '1-2 weeks'],
  [4, '2-4 weeks'],
  [8, '1-2 months'],
  [13, '2-3 months'],
  [26, '3-6 months'],
  [52, '6-12 months'],
  [104, '1-2 years'],
  [Infinity, '2+ years'],
]

/**
 * Get the fastest revenue speed from a career's revenue_models array.
 * @param {string[]} revenueModels
 * @returns {number} Weeks
 */
function getFastestRevenueSpeed(revenueModels) {
  if (!revenueModels?.length) return 8 // fallback: product_sales speed
  let fastest = Infinity
  for (const model of revenueModels) {
    const speed = REVENUE_SPEED[model]
    if (speed != null && speed < fastest) fastest = speed
  }
  return fastest === Infinity ? 8 : fastest
}

/**
 * Get barrier multiplier from career's barrier_gate + barrier_education.
 * @param {string} barrierGate - 'none' | 'soft' | 'hard'
 * @param {string} barrierEducation - 'none' | 'certificate' | 'bachelors' | 'masters' | 'doctoral'
 * @param {boolean} barrierLicense
 * @returns {number}
 */
function getBarrierMult(barrierGate, barrierEducation, barrierLicense) {
  // Try exact match first
  const key = `${barrierGate || 'none'}|${barrierEducation || 'none'}`
  if (BARRIER_MULT[key] != null) return BARRIER_MULT[key]
  // Fallback: if hard + license, use highest matching
  if (barrierGate === 'hard' && barrierLicense) return 12.0
  if (barrierGate === 'hard') return 12.0
  if (barrierGate === 'soft') return 1.5
  return 1.0
}

/**
 * Convert adjusted weeks to a human-readable label.
 * @param {number} weeks
 * @returns {string}
 */
function weeksToLabel(weeks) {
  for (const [threshold, label] of WEEK_LABELS) {
    if (weeks <= threshold) return label
  }
  return '2+ years'
}

/**
 * Compute personalised time-to-first-dollar for a career + precursor level.
 *
 * @param {object} career - Career object from career_paths.json
 * @param {string} career.career_type - 'direct' | 'content'
 * @param {string[]} career.revenue_models - e.g. ['session_fees', 'coaching_packages']
 * @param {string} career.barrier_gate - 'none' | 'soft' | 'hard'
 * @param {string} career.barrier_education - 'none' | 'certificate' | 'bachelors' | etc.
 * @param {boolean} career.barrier_license
 * @param {boolean} career.remote_deliverable
 * @param {string} [precursorLevel='not_yet'] - User's starting point
 * @returns {{ weeks: number, label: string }}
 */
export function computeTimeToFirstDollar(career, precursorLevel = 'not_yet') {
  if (!career) return { weeks: 52, label: '6-12 months' }

  const revenueSpeed = getFastestRevenueSpeed(career.revenue_models)
  const barrierMult = getBarrierMult(career.barrier_gate, career.barrier_education, career.barrier_license)
  const remoteMult = career.remote_deliverable ? 1.0 : 1.5
  const careerTypeMult = career.career_type === 'content' ? 2.0 : 1.0

  const baseWeeks = revenueSpeed * barrierMult * remoteMult * careerTypeMult
  const divisor = PRECURSOR_DIVISOR[precursorLevel] ?? 1.0
  const adjustedWeeks = Math.round(baseWeeks * divisor)

  return {
    weeks: adjustedWeeks,
    label: weeksToLabel(adjustedWeeks),
  }
}

// Re-export for tests
export { REVENUE_SPEED, BARRIER_MULT, PRECURSOR_DIVISOR, WEEK_LABELS }

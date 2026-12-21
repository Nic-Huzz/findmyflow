/**
 * careerMatchEngine.js — Look up career paths from dome experience IDs
 *
 * Uses career_paths.json + experience_career_bridge.json to find
 * matching careers for a user's dome experiences.
 */

import careerPathsData from '../data/career_paths.json'
import bridgeData from '../data/experience_career_bridge.json'
import { CAREER_PATH_PRICING } from '../data/careerPathPricing'

const careersById = {}
careerPathsData.careers.forEach(c => { careersById[c.id] = c })

const QUADRANT_META = {
  gold:             { label: 'Gold', tag: 'Start here', color: 'var(--accent-gold)', desc: 'Digital, remote, AI-accelerated. Earnable this month.' },
  gold_local:       { label: 'Gold (local)', tag: 'Build when settled', color: 'var(--accent-gold)', desc: 'High demand but needs physical presence.' },
  worth_investing:  { label: 'Worth investing in', tag: 'Long game', color: 'var(--accent-primary)', desc: 'High reward but needs degree, license, or years.' },
  quick_but_limited:{ label: 'Quick but limited', tag: 'Low ceiling', color: 'var(--text-muted)', desc: 'Accessible but hard to earn above a certain point.' },
  avoid:            { label: 'Avoid', tag: 'Not recommended', color: 'var(--color-danger)', desc: 'Low demand AND high barrier.' },
}

/**
 * Get career matches for a set of dome IDs.
 * Returns careers sorted by monetisation ease (gold first).
 */
export function getCareerMatches(domeIds) {
  if (!domeIds?.length) return []

  const seen = new Set()
  const matches = []

  for (const domeId of domeIds) {
    const bridgeEntries = bridgeData[domeId]
    if (!bridgeEntries) continue
    for (const entry of bridgeEntries) {
      if (seen.has(entry.career_id)) continue
      seen.add(entry.career_id)
      const career = careersById[entry.career_id]
      if (!career) continue
      matches.push({
        ...career,
        bridge_strength: entry.strength,
        bridge_career_type: entry.career_type,
        pricing: CAREER_PATH_PRICING[career.id] || null,
        quadrant_meta: QUADRANT_META[career.monetisation_quadrant] || QUADRANT_META.avoid,
      })
    }
  }

  // Sort: gold > gold_local > worth_investing > quick_but_limited > avoid
  // Within same quadrant: primary > secondary, then by BLS wage desc
  const quadrantOrder = { gold: 0, gold_local: 1, worth_investing: 2, quick_but_limited: 3, avoid: 4 }
  const strengthOrder = { primary: 0, secondary: 1 }

  matches.sort((a, b) => {
    const qa = quadrantOrder[a.monetisation_quadrant] ?? 4
    const qb = quadrantOrder[b.monetisation_quadrant] ?? 4
    if (qa !== qb) return qa - qb
    const sa = strengthOrder[a.bridge_strength] ?? 1
    const sb = strengthOrder[b.bridge_strength] ?? 1
    if (sa !== sb) return sa - sb
    return (b.bls_median_wage || 0) - (a.bls_median_wage || 0)
  })

  return matches
}

/**
 * Get a single career by ID
 */
export function getCareerById(id) {
  const career = careersById[id]
  if (!career) return null
  return {
    ...career,
    pricing: CAREER_PATH_PRICING[career.id] || null,
    quadrant_meta: QUADRANT_META[career.monetisation_quadrant] || QUADRANT_META.avoid,
  }
}

export { QUADRANT_META }

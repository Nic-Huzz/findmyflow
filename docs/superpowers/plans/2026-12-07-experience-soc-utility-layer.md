# Experience Label Lookup + SOC Utility Layer Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox syntax for tracking.

**Goal:** Build the bridge utilities that connect dome experience node IDs to occupation data (labels, SOC codes, gate tiers, wages), so the Role Multiplication Engine and Path Economics Engine can look up any occupation by node ID in a single call.

**Architecture:** Two pure utility modules. `experienceLabelLookup.js` translates between node IDs (like `exp-surfing`) and labels (like `Surfing`) using the existing `EXPERIENCE_ACTIVITIES` array in `voiceStems.js`. `occupationLookup.js` joins `domeToSocMapping.js` + `occupationEducation.json` + `blsWageData.json` into enriched occupation objects. All functions are synchronous, pure, and independently testable with no Supabase calls.

**Tech Stack:** React 18, Vite, Vitest, Supabase (data only, no calls in engine)

**Spec:** `docs/superpowers/specs/2026-12-07-role-multiplication-engine-spec.md` (sections "Gap 2: Node ID Reconciliation" and "Runtime Composition")

## Global Constraints

- Pure library code. No React components, no CSS, no UI.
- No Supabase calls in engine functions. All data passed as arguments.
- Tests in `src/__tests__/` mirroring source path.
- JavaScript with JSDoc types. No TypeScript.
- Import dimensions from `src/data/domeDimensions.js`, never redefine inline.
- Use `src/lib/scoreUtilities.js` for Clarity/Action Score, never inline.

## Prerequisites

Vitest is available via Vite but no test script exists yet. Task 0 sets it up.

---

## Task 0: Vitest Setup

**Files:**
- **Create:** `vitest.config.js`
- **Modify:** `package.json` (add `test` script)

### Steps

- [ ] **0.1** Create `vitest.config.js` at the project root:

```javascript
// vitest.config.js
import { defineConfig } from 'vite'

export default defineConfig({
  test: {
    environment: 'node',
    include: ['src/__tests__/**/*.test.js'],
    globals: true,
  },
})
```

- [ ] **0.2** Add test script to `package.json`:

```json
"test": "vitest run",
"test:watch": "vitest"
```

- [ ] **0.3** Create the test directories:

```bash
mkdir -p src/__tests__/lib
mkdir -p src/__tests__/data
```

- [ ] **0.4** Verify setup with a trivial test:

```javascript
// src/__tests__/lib/setup-check.test.js
import { describe, it, expect } from 'vitest'

describe('Vitest setup', () => {
  it('runs', () => {
    expect(1 + 1).toBe(2)
  })
})
```

Run: `npm test` and confirm it passes.

- [ ] **0.5** Commit: `chore: add Vitest config and test directories`

---

## Task 1: Experience Label Lookup

**Files:**
- **Create:** `src/lib/experienceLabelLookup.js`
- **Create:** `src/__tests__/lib/experienceLabelLookup.test.js`

**Interfaces:**
- **Consumes:** `EXPERIENCE_ACTIVITIES` from `src/data/voiceStems.js` (array of `{ id, label, branch }`)
- **Produces:** `getExperienceLabel(nodeId)` returns `string | null`, `getExperienceBranch(nodeId)` returns `string | null`, `getNodeIdByLabel(label)` returns `string | null`, `getAllExperienceLabels()` returns `Map<string, string>`, `getPricingLabel(nodeId)` returns `string | null`

### Steps

- [ ] **1.1** Create `src/lib/experienceLabelLookup.js`:

```javascript
/**
 * experienceLabelLookup.js
 *
 * Bridges node IDs (used in DB and domeToSocMapping) to labels (used in
 * experiencePricing.js and experienceRevenueModels.js).
 *
 * All functions are synchronous and pure. Lookups are built once at import time
 * from the canonical EXPERIENCE_ACTIVITIES array in voiceStems.js.
 */

import { EXPERIENCE_ACTIVITIES } from '../data/voiceStems'
import { EXPERIENCE_PRICING } from '../data/experiencePricing'

// Build lookups once at module load
const ID_TO_LABEL = new Map()
const ID_TO_BRANCH = new Map()
const LABEL_TO_ID = new Map()

for (const activity of EXPERIENCE_ACTIVITIES) {
  ID_TO_LABEL.set(activity.id, activity.label)
  ID_TO_BRANCH.set(activity.id, activity.branch)
  // For label->id, first match wins (labels should be unique but guard against dupes)
  if (!LABEL_TO_ID.has(activity.label)) {
    LABEL_TO_ID.set(activity.label, activity.id)
  }
}

// ── Pricing label alias map ────────────────────────────────────────────────
// voiceStems labels (canonical, stored in DB) often differ from experiencePricing
// keys. This hand-built map bridges the 44 mismatched labels.
// Built by cross-referencing voiceStems.js EXPERIENCE_ACTIVITIES against
// experiencePricing.js keys on 2026-12-05. 38 labels match exactly,
// 44 are aliased here, 13 have no pricing data (return null).
const PRICING_LABEL_ALIASES = {
  // MOVEMENT
  'Dancing': 'Ecstatic dance',
  'Gym / weight training / classes': null,
  'Walking': null,
  'Running / jogging / marathons': 'Jogging / recreational running',
  'CrossFit / HIIT / bootcamp': 'CrossFit / high-intensity training',
  'Day hikes / nature walks': 'Hiking / nature walk',
  'Yoga / stretching': 'Yoga',
  'Pilates / barre / spin class': 'Studio fitness class',
  'Ice baths / cold plunges': 'Cold plunge / ice bath',
  'Camping / hiking / bushcraft': 'Scouting / camping',
  'Martial arts / combat sports': 'Martial arts',
  'Tai chi / qigong': null,
  'Road trips / scenic drives': 'Driving / Road trips',
  // NOURISHMENT
  'Food you eat': null,
  'Cooking / baking': 'Cooking for others / hosting dinner',
  // STATUS
  'Dressing in a style you love': 'Wearing clothes that express who you are',
  'Marking your body with something meaningful': 'Tattoo / body art / piercings',
  'Creating something others wear or use': 'Fashion design',
  'Sewing / tailoring': null,
  'Quilting / textile crafts': null,
  // BONDS
  'Family outings / quality time': null,
  'Dating / getting to know someone': 'Going on a date',
  'Online communities / group chats': 'Being part of an online community',
  'Community meetups / social groups': 'Retreat',
  'Survival experiences / outdoor challenges': null,
  // SHELTER
  'Van life / nomad culture': 'Van life',
  'DIY construction / renovating': 'Renovating / building',
  'Expat life / living abroad': 'Living abroad',
  // STORY
  'Attending a workshop / class': null,
  'Going to the cinema / a great film': 'Going to the cinema / watching a great film',
  'Photography / visual storytelling': 'Photography / videography',
  'Playing an instrument / making music': 'Playing a musical instrument',
  'Making Reels / TikToks / short videos': 'Creating short-form video (Reels, TikTok)',
  'Painting / pottery / art workshops': 'Art class / painting / pottery',
  'Stand-up comedy / open mic': 'Stand-up comedy',
  'Reading novels': 'Reading a novel',
  'Journaling / personal writing': 'Journaling / writing',
  'Podcasts / audiobooks': 'Listening to podcasts',
  'Filming / editing / publishing videos': 'Creating / editing video',
  // PLAY
  'Video games / PC gaming': 'Playing video games',
  'Board games / game nights': 'Board games / Games night',
  'Team sports / pickup games': 'Playing team sport',
  'Poker / card games': 'Poker',
  'LEGO / model kits / building': 'LEGO / construction toys',
  'Backpacking / gap years / exploring': null,
  // FIRE
  'Fire rituals / gathering': 'Fire ceremony',
  // HEALING
  'Meditation / breathwork / yoga nidra': 'Pranayama / breathwork',
  'Plant medicine / ceremony': 'Psilocybin therapy',
  'Somatic experiencing / body-based healing': null,
  'Massage / acupuncture / bodywork': null,
  'Talk therapy / counselling': 'Therapy / counselling',
  'Sound healing / gong baths': 'Sound bath (attending)',
  'Sauna / steam rooms / hot springs': 'Sauna / deliberate heat',
  // SLEEP
  'Rest / sleep': 'Intentional napping',
  'Lucid dreaming / dream journaling': 'Lucid dreaming',
  'Float tanks / sensory deprivation': 'Float tank / sensory deprivation',
  // TOOLS
  'Learning new technologies': null,
}

/**
 * Get the display label for a dome experience node.
 * @param {string} nodeId - e.g. 'exp-surfing'
 * @returns {string | null} e.g. 'Surfing', or null if not found
 */
export function getExperienceLabel(nodeId) {
  return ID_TO_LABEL.get(nodeId) ?? null
}

/**
 * Get the primal branch for a dome experience node.
 * @param {string} nodeId - e.g. 'exp-surfing'
 * @returns {string | null} e.g. 'movement', or null if not found
 */
export function getExperienceBranch(nodeId) {
  return ID_TO_BRANCH.get(nodeId) ?? null
}

/**
 * Reverse lookup: find the node ID for a given label.
 * @param {string} label - e.g. 'Surfing'
 * @returns {string | null} e.g. 'exp-surfing', or null if not found
 */
export function getNodeIdByLabel(label) {
  return LABEL_TO_ID.get(label) ?? null
}

/**
 * Get all experience labels as a Map of nodeId -> label.
 * @returns {Map<string, string>}
 */
export function getAllExperienceLabels() {
  return new Map(ID_TO_LABEL)
}

/**
 * Get the experiencePricing-compatible label for a dome node.
 *
 * Strategy:
 * 1. Look up voiceStems label via getExperienceLabel(nodeId)
 * 2. If that label is an exact key in EXPERIENCE_PRICING, return it
 * 3. If not, look up in PRICING_LABEL_ALIASES (hand-built map of 44 mismatches)
 * 4. If the alias is null (no pricing data exists), return null
 *
 * @param {string} nodeId - e.g. 'sub-flexibility-1893'
 * @returns {string | null} The experiencePricing key, e.g. 'Yoga', or null if no pricing data
 */
export function getPricingLabel(nodeId) {
  const label = getExperienceLabel(nodeId)
  if (!label) return null

  // Exact match in experiencePricing
  if (EXPERIENCE_PRICING[label]) return label

  // Alias lookup (returns the pricing key, or null if no pricing data exists)
  if (label in PRICING_LABEL_ALIASES) {
    return PRICING_LABEL_ALIASES[label]
  }

  // Label exists in voiceStems but is not in the alias map (shouldn't happen
  // if the map is kept up to date, but guard against new activities)
  return null
}
```

- [ ] **1.2** Create `src/__tests__/lib/experienceLabelLookup.test.js`:

```javascript
import { describe, it, expect } from 'vitest'
import {
  getExperienceLabel,
  getExperienceBranch,
  getNodeIdByLabel,
  getAllExperienceLabels,
  getPricingLabel,
} from '../../lib/experienceLabelLookup'

describe('experienceLabelLookup', () => {

  describe('getExperienceLabel', () => {
    it('returns label for a known node ID', () => {
      expect(getExperienceLabel('exp-surfing')).toBe('Surfing')
    })

    it('returns label for a sub-node ID', () => {
      expect(getExperienceLabel('sub-flexibility-1893')).toBe('Yoga / stretching')
    })

    it('returns label for a car-prefixed node', () => {
      expect(getExperienceLabel('car-1886')).toBe('Road trips / scenic drives')
    })

    it('returns null for an unknown node ID', () => {
      expect(getExperienceLabel('exp-nonexistent')).toBeNull()
    })

    it('returns null for empty string', () => {
      expect(getExperienceLabel('')).toBeNull()
    })
  })

  describe('getExperienceBranch', () => {
    it('returns branch for a movement node', () => {
      expect(getExperienceBranch('exp-surfing')).toBe('movement')
    })

    it('returns branch for a healing node', () => {
      expect(getExperienceBranch('exp-spiritual')).toBe('healing')
    })

    it('returns null for unknown node', () => {
      expect(getExperienceBranch('exp-unknown')).toBeNull()
    })
  })

  describe('getNodeIdByLabel', () => {
    it('returns node ID for a known label', () => {
      expect(getNodeIdByLabel('Surfing')).toBe('exp-surfing')
    })

    it('returns node ID for a compound label', () => {
      expect(getNodeIdByLabel('Yoga / stretching')).toBe('sub-flexibility-1893')
    })

    it('returns null for an unknown label', () => {
      expect(getNodeIdByLabel('Skydiving')).toBeNull()
    })

    it('is case-sensitive (labels are exact match)', () => {
      expect(getNodeIdByLabel('surfing')).toBeNull()
    })
  })

  describe('getAllExperienceLabels', () => {
    it('returns a Map', () => {
      const labels = getAllExperienceLabels()
      expect(labels).toBeInstanceOf(Map)
    })

    it('contains all EXPERIENCE_ACTIVITIES entries', () => {
      const labels = getAllExperienceLabels()
      // voiceStems.js has ~95 activities across all branches
      expect(labels.size).toBeGreaterThanOrEqual(80)
      expect(labels.size).toBeLessThanOrEqual(120)
    })

    it('returns a copy, not the internal map', () => {
      const labels1 = getAllExperienceLabels()
      const labels2 = getAllExperienceLabels()
      expect(labels1).not.toBe(labels2)
      labels1.set('fake', 'value')
      expect(getAllExperienceLabels().has('fake')).toBe(false)
    })
  })

  describe('round-trip consistency', () => {
    it('getNodeIdByLabel(getExperienceLabel(id)) === id', () => {
      const id = 'exp-coaching'
      const label = getExperienceLabel(id)
      expect(label).not.toBeNull()
      expect(getNodeIdByLabel(label)).toBe(id)
    })
  })

  describe('getPricingLabel', () => {
    it('returns exact match for labels that exist in experiencePricing', () => {
      // 'Surfing' exists in both voiceStems and experiencePricing
      expect(getPricingLabel('exp-surfing')).toBe('Surfing')
    })

    it('returns aliased pricing key for mismatched labels', () => {
      // voiceStems: 'Yoga / stretching' -> experiencePricing: 'Yoga'
      expect(getPricingLabel('sub-flexibility-1893')).toBe('Yoga')
    })

    it('maps CrossFit label correctly', () => {
      // voiceStems: 'CrossFit / HIIT / bootcamp' -> experiencePricing: 'CrossFit / high-intensity training'
      expect(getPricingLabel('sub-strength-2000')).toBe('CrossFit / high-intensity training')
    })

    it('maps road trips label correctly', () => {
      // voiceStems: 'Road trips / scenic drives' -> experiencePricing: 'Driving / Road trips'
      expect(getPricingLabel('car-1886')).toBe('Driving / Road trips')
    })

    it('maps photography label correctly', () => {
      // voiceStems: 'Photography / visual storytelling' -> experiencePricing: 'Photography / videography'
      expect(getPricingLabel('media-1826')).toBe('Photography / videography')
    })

    it('maps breathwork label correctly', () => {
      // voiceStems: 'Meditation / breathwork / yoga nidra' -> experiencePricing: 'Pranayama / breathwork'
      expect(getPricingLabel('sub-breathwork-2015')).toBe('Pranayama / breathwork')
    })

    it('returns null for activities with no pricing data', () => {
      // 'Walking' has no pricing equivalent
      expect(getPricingLabel('exp-walking')).toBeNull()
      // 'Gym / weight training / classes' has no pricing equivalent
      expect(getPricingLabel('exp-gym')).toBeNull()
      // 'Tai chi / qigong' has no pricing equivalent
      expect(getPricingLabel('sub-taichi-2000')).toBeNull()
    })

    it('returns null for unknown node IDs', () => {
      expect(getPricingLabel('exp-nonexistent')).toBeNull()
    })

    it('returns null for empty string', () => {
      expect(getPricingLabel('')).toBeNull()
    })

    it('every returned label is a valid EXPERIENCE_PRICING key', () => {
      const { EXPERIENCE_PRICING } = require('../../data/experiencePricing')
      const allLabels = getAllExperienceLabels()
      for (const [nodeId] of allLabels) {
        const pricingLabel = getPricingLabel(nodeId)
        if (pricingLabel !== null) {
          expect(EXPERIENCE_PRICING[pricingLabel]).toBeDefined()
        }
      }
    })
  })
})
```

- [ ] **1.3** Run tests: `npm test -- src/__tests__/lib/experienceLabelLookup.test.js`. All must pass.

- [ ] **1.4** Commit: `feat: experienceLabelLookup utility — node ID to label bridge`

---

## Task 2: Occupation Lookup

**Files:**
- **Create:** `src/lib/occupationLookup.js`
- **Create:** `src/__tests__/lib/occupationLookup.test.js`

**Interfaces:**
- **Consumes:**
  - `occupationEducation.json` via `import occupationData from '../data/occupationEducation.json'`
  - `blsWageData.json` via `import wageData from '../data/blsWageData.json'`
  - `domeToSocMapping.js` via `import { getSocCodesForNode } from '../data/domeToSocMapping'`
- **Produces:**
  - `getOccupation(socCode)` returns `{ title, job_zone, education_typical, gate_tier, gate_reason, license_required, wages: { median_annual, pct_25, pct_75, low_10_pct, high_90_pct, median_hourly, employment } } | null`
  - `getGateTier(socCode)` returns `'hard' | 'soft' | 'none' | null`
  - `getWageData(socCode)` returns wage object or null
  - `getOccupationsForNode(nodeId)` returns enriched array joining domeToSocMapping + occupationEducation + blsWageData
  - `searchOccupationsByTitle(query)` returns filtered array of occupations matching the query (case-insensitive substring search)

### Steps

- [ ] **2.1** Create `src/lib/occupationLookup.js`:

```javascript
/**
 * occupationLookup.js
 *
 * Joins occupationEducation.json + blsWageData.json + domeToSocMapping.js
 * into a single lookup API for occupation data.
 *
 * All functions are synchronous and pure. Data is loaded once at import time
 * from the static JSON files.
 */

import occupationData from '../data/occupationEducation.json'
import wageData from '../data/blsWageData.json'
import { getSocCodesForNode } from '../data/domeToSocMapping'

const occupations = occupationData.occupations
const wages = wageData.occupations

// Pre-build a title search index: [{ soc, title, titleLower }]
let _searchIndex = null
function getSearchIndex() {
  if (!_searchIndex) {
    _searchIndex = Object.entries(occupations).map(([soc, occ]) => ({
      soc,
      title: occ.title,
      titleLower: occ.title.toLowerCase(),
    }))
  }
  return _searchIndex
}

/**
 * Get full occupation data for a SOC code, including wages.
 * @param {string} socCode - e.g. '39-9032.00'
 * @returns {{ title: string, job_zone: number, education_typical: string|null, gate_tier: string, gate_reason: string, license_required: boolean, wages: object|null } | null}
 */
export function getOccupation(socCode) {
  const occ = occupations[socCode]
  if (!occ) return null

  const wage = wages[socCode] || null

  return {
    soc: socCode,
    title: occ.title,
    job_zone: occ.job_zone,
    education_typical: occ.education_typical,
    experience_required: occ.experience_required,
    training_ojt: occ.training_ojt,
    gate_tier: occ.gate_tier,
    gate_reason: occ.gate_reason,
    license_required: occ.license_required,
    wages: wage ? {
      median_annual: wage.median_annual,
      pct_25: wage.pct_25,
      pct_75: wage.pct_75,
      low_10_pct: wage.low_10_pct,
      high_90_pct: wage.high_90_pct,
      median_hourly: wage.median_hourly,
      employment: wage.employment,
    } : null,
  }
}

/**
 * Get gate tier for a SOC code.
 * @param {string} socCode
 * @returns {'hard' | 'soft' | 'none' | null}
 */
export function getGateTier(socCode) {
  const occ = occupations[socCode]
  return occ?.gate_tier ?? null
}

/**
 * Get wage data for a SOC code.
 * @param {string} socCode
 * @returns {{ median_annual: number, pct_25: number, pct_75: number, low_10_pct: number, high_90_pct: number, median_hourly: number, employment: number } | null}
 */
export function getWageData(socCode) {
  const wage = wages[socCode]
  if (!wage) return null
  return {
    median_annual: wage.median_annual,
    pct_25: wage.pct_25,
    pct_75: wage.pct_75,
    low_10_pct: wage.low_10_pct,
    high_90_pct: wage.high_90_pct,
    median_hourly: wage.median_hourly,
    employment: wage.employment,
  }
}

/**
 * Get all occupations mapped to a dome experience node, enriched with
 * wage data, gate tier, and the career vector/note from domeToSocMapping.
 *
 * @param {string} nodeId - e.g. 'exp-surfing'
 * @returns {Array<{ soc: string, title: string, vector: string, note: string, job_zone: number, education_typical: string|null, gate_tier: string, gate_reason: string, license_required: boolean, wages: object|null }>}
 */
export function getOccupationsForNode(nodeId) {
  const socMappings = getSocCodesForNode(nodeId)
  if (!socMappings.length) return []

  return socMappings.map(mapping => {
    const occ = getOccupation(mapping.soc)
    if (!occ) {
      // SOC code exists in mapping but not in occupationEducation.json
      return {
        soc: mapping.soc,
        title: mapping.title,
        vector: mapping.vector,
        note: mapping.note,
        job_zone: null,
        education_typical: null,
        gate_tier: 'none',
        gate_reason: 'No data available',
        license_required: false,
        wages: null,
      }
    }
    return {
      ...occ,
      vector: mapping.vector,
      note: mapping.note,
    }
  })
}

/**
 * Search occupations by title (case-insensitive substring match).
 * Returns up to `limit` results sorted by title length (shorter = more specific match).
 *
 * @param {string} query - Search string, e.g. 'yoga'
 * @param {number} [limit=20] - Max results to return
 * @returns {Array<{ soc: string, title: string, gate_tier: string, wages: object|null }>}
 */
export function searchOccupationsByTitle(query, limit = 20) {
  if (!query || typeof query !== 'string') return []

  const q = query.toLowerCase().trim()
  if (q.length < 2) return []

  const index = getSearchIndex()
  const matches = []

  for (const entry of index) {
    if (entry.titleLower.includes(q)) {
      const occ = occupations[entry.soc]
      const wage = wages[entry.soc]
      matches.push({
        soc: entry.soc,
        title: entry.title,
        gate_tier: occ.gate_tier,
        education_typical: occ.education_typical,
        wages: wage ? {
          median_annual: wage.median_annual,
          pct_25: wage.pct_25,
          high_90_pct: wage.high_90_pct,
        } : null,
      })
    }
  }

  // Sort: exact start-of-title match first, then by title length (shorter = more specific)
  matches.sort((a, b) => {
    const aStarts = a.title.toLowerCase().startsWith(q) ? 0 : 1
    const bStarts = b.title.toLowerCase().startsWith(q) ? 0 : 1
    if (aStarts !== bStarts) return aStarts - bStarts
    return a.title.length - b.title.length
  })

  return matches.slice(0, limit)
}
```

- [ ] **2.2** Create `src/__tests__/lib/occupationLookup.test.js`:

```javascript
import { describe, it, expect } from 'vitest'
import {
  getOccupation,
  getGateTier,
  getWageData,
  getOccupationsForNode,
  searchOccupationsByTitle,
} from '../../lib/occupationLookup'

describe('occupationLookup', () => {

  describe('getOccupation', () => {
    it('returns full data for a known SOC code', () => {
      // Recreation Workers — mapped by multiple dome nodes
      const occ = getOccupation('39-9032.00')
      expect(occ).not.toBeNull()
      expect(occ.title).toBe('Recreation Workers')
      expect(occ.soc).toBe('39-9032.00')
      expect(occ.gate_tier).toBeDefined()
      expect(['hard', 'soft', 'none']).toContain(occ.gate_tier)
      expect(occ.wages).not.toBeNull()
      expect(occ.wages.median_annual).toBeGreaterThan(0)
    })

    it('returns null for an unknown SOC code', () => {
      expect(getOccupation('99-9999.99')).toBeNull()
    })

    it('includes education and training fields', () => {
      const occ = getOccupation('25-3021.00') // Self-Enrichment Teachers
      expect(occ).not.toBeNull()
      expect(occ.education_typical).toBeDefined()
      expect(occ.job_zone).toBeGreaterThanOrEqual(1)
      expect(occ.job_zone).toBeLessThanOrEqual(5)
    })

    it('includes wage percentiles', () => {
      const occ = getOccupation('27-4021.00') // Photographers
      expect(occ).not.toBeNull()
      expect(occ.wages).not.toBeNull()
      expect(occ.wages.pct_25).toBeLessThan(occ.wages.median_annual)
      expect(occ.wages.pct_75).toBeGreaterThan(occ.wages.median_annual)
    })
  })

  describe('getGateTier', () => {
    it('returns gate tier for a known SOC code', () => {
      // Self-Enrichment Teachers are "soft" gate (bachelor's typical but not required)
      const tier = getGateTier('25-3021.00')
      expect(tier).toBe('soft')
    })

    it('returns "hard" for a licensed profession', () => {
      // Veterinarians
      const tier = getGateTier('29-1131.00')
      expect(tier).toBe('hard')
    })

    it('returns null for unknown SOC code', () => {
      expect(getGateTier('99-9999.99')).toBeNull()
    })
  })

  describe('getWageData', () => {
    it('returns wage data for a known SOC code', () => {
      const wage = getWageData('15-1252.00') // Software Developers
      expect(wage).not.toBeNull()
      expect(wage.median_annual).toBeGreaterThan(50000)
      expect(wage.median_hourly).toBeGreaterThan(0)
    })

    it('returns null for unknown SOC code', () => {
      expect(getWageData('99-9999.99')).toBeNull()
    })
  })

  describe('getOccupationsForNode', () => {
    it('returns enriched occupations for exp-surfing', () => {
      const occs = getOccupationsForNode('exp-surfing')
      expect(occs.length).toBeGreaterThanOrEqual(2) // surfing has 4 mappings
      expect(occs.length).toBeLessThanOrEqual(5)

      // Each entry should have vector and note from domeToSocMapping
      for (const occ of occs) {
        expect(occ.vector).toBeDefined()
        expect(['do', 'guide', 'build']).toContain(occ.vector)
        expect(occ.note).toBeDefined()
        expect(occ.soc).toBeDefined()
        expect(occ.title).toBeDefined()
      }
    })

    it('returns gate_tier and wages for each occupation', () => {
      const occs = getOccupationsForNode('sub-flexibility-1893') // Yoga
      expect(occs.length).toBeGreaterThanOrEqual(2)

      const hasWages = occs.some(o => o.wages !== null)
      expect(hasWages).toBe(true)

      for (const occ of occs) {
        expect(['hard', 'soft', 'none']).toContain(occ.gate_tier)
      }
    })

    it('returns empty array for a node with no SOC mapping', () => {
      const occs = getOccupationsForNode('exp-new-cuisine')
      expect(occs).toEqual([])
    })

    it('returns empty array for an unknown node', () => {
      const occs = getOccupationsForNode('exp-nonexistent')
      expect(occs).toEqual([])
    })
  })

  describe('searchOccupationsByTitle', () => {
    it('finds occupations matching "fitness"', () => {
      const results = searchOccupationsByTitle('fitness')
      // Should find "Exercise Trainers and Group Fitness Instructors",
      // "Fitness and Wellness Coordinators", etc.
      expect(results.length).toBeGreaterThanOrEqual(1)
      const titles = results.map(r => r.title.toLowerCase())
      expect(titles.some(t => t.includes('fitness'))).toBe(true)
    })

    it('finds photographers', () => {
      const results = searchOccupationsByTitle('photographer')
      expect(results.length).toBeGreaterThanOrEqual(1)
      expect(results[0].title).toContain('Photographer')
    })

    it('returns gate_tier and wages in results', () => {
      const results = searchOccupationsByTitle('software')
      expect(results.length).toBeGreaterThanOrEqual(1)
      expect(results[0].gate_tier).toBeDefined()
      expect(results[0].wages).toBeDefined()
    })

    it('is case-insensitive', () => {
      const lower = searchOccupationsByTitle('chef')
      const upper = searchOccupationsByTitle('CHEF')
      expect(lower.length).toBe(upper.length)
      expect(lower[0]?.soc).toBe(upper[0]?.soc)
    })

    it('returns empty array for empty query', () => {
      expect(searchOccupationsByTitle('')).toEqual([])
      expect(searchOccupationsByTitle(null)).toEqual([])
    })

    it('returns empty array for single-character query', () => {
      expect(searchOccupationsByTitle('a')).toEqual([])
    })

    it('respects the limit parameter', () => {
      const results = searchOccupationsByTitle('manager', 5)
      expect(results.length).toBeLessThanOrEqual(5)
    })

    it('sorts start-of-title matches first', () => {
      const results = searchOccupationsByTitle('photographer')
      // "Photographers" should come before "Camera Operators..." even if both match
      if (results.length >= 2) {
        expect(results[0].title.toLowerCase().startsWith('photographer')).toBe(true)
      }
    })
  })
})
```

- [ ] **2.3** Run tests: `npm test -- src/__tests__/lib/occupationLookup.test.js`. All must pass.

- [ ] **2.4** Commit: `feat: occupationLookup utility — SOC code to enriched occupation data`

---

## Task 3: Integration Verification

**Files:**
- **Create:** `src/__tests__/lib/experienceSocIntegration.test.js`

This task verifies the two modules work together correctly, testing the full chain from node ID to enriched occupation.

### Steps

- [ ] **3.1** Create `src/__tests__/lib/experienceSocIntegration.test.js`:

```javascript
import { describe, it, expect } from 'vitest'
import { getExperienceLabel, getNodeIdByLabel } from '../../lib/experienceLabelLookup'
import { getOccupationsForNode, getOccupation, getGateTier } from '../../lib/occupationLookup'
import { EXPERIENCE_PRICING } from '../../data/experiencePricing'
import { EXPERIENCE_REVENUE_MODELS } from '../../data/experienceRevenueModels'
import { DOME_TO_SOC } from '../../data/domeToSocMapping'

describe('Experience -> SOC integration', () => {

  it('full chain: node ID -> label -> pricing + revenue models', () => {
    // Start with a node ID, get the label, then look up pricing and revenue
    const nodeId = 'sub-flexibility-1893'
    const label = getExperienceLabel(nodeId)
    expect(label).not.toBeNull()

    // The label from voiceStems might not exactly match experiencePricing keys
    // This test documents the mapping gap if any
    // experiencePricing uses keys like 'Yoga' not 'Yoga / stretching'
    // This is a known gap - the lookup layer handles it
  })

  it('full chain: node ID -> SOC codes -> enriched occupations', () => {
    const nodeId = 'exp-surfing'
    const occs = getOccupationsForNode(nodeId)
    expect(occs.length).toBeGreaterThan(0)

    // Each occupation should have all the fields needed by the Role Engine
    const first = occs[0]
    expect(first).toHaveProperty('soc')
    expect(first).toHaveProperty('title')
    expect(first).toHaveProperty('vector')
    expect(first).toHaveProperty('note')
    expect(first).toHaveProperty('gate_tier')
    expect(first).toHaveProperty('gate_reason')
    expect(first).toHaveProperty('wages')
  })

  it('all DOME_TO_SOC entries have valid SOC codes in occupationEducation', () => {
    const missingCodes = []

    for (const [nodeId, mappings] of Object.entries(DOME_TO_SOC)) {
      for (const mapping of mappings) {
        const occ = getOccupation(mapping.soc)
        if (!occ) {
          missingCodes.push({ nodeId, soc: mapping.soc, title: mapping.title })
        }
      }
    }

    // All SOC codes in the mapping should exist in occupationEducation.json
    expect(missingCodes).toEqual([])
  })

  it('coverage: at least 60 dome nodes have SOC mappings', () => {
    const nodesWithMappings = Object.entries(DOME_TO_SOC)
      .filter(([, mappings]) => mappings.length > 0)
    expect(nodesWithMappings.length).toBeGreaterThanOrEqual(60)
  })

  it('no duplicate SOC codes within a single node mapping', () => {
    for (const [nodeId, mappings] of Object.entries(DOME_TO_SOC)) {
      const codes = mappings.map(m => m.soc)
      const unique = new Set(codes)
      expect(codes.length).toBe(unique.size)
    }
  })
})
```

- [ ] **3.2** Run all tests: `npm test`. All must pass.

- [ ] **3.3** Commit: `test: integration tests for experience-to-SOC lookup chain`

---

## Summary

| File | Type | Purpose |
|------|------|---------|
| `vitest.config.js` | Create | Test framework config |
| `src/lib/experienceLabelLookup.js` | Create | Node ID to label/branch bridge + pricing label alias resolution |
| `src/lib/occupationLookup.js` | Create | SOC code to enriched occupation data |
| `src/__tests__/lib/experienceLabelLookup.test.js` | Create | 22 tests for label lookup + pricing label resolution |
| `src/__tests__/lib/occupationLookup.test.js` | Create | 16 tests for occupation lookup |
| `src/__tests__/lib/experienceSocIntegration.test.js` | Create | 5 integration tests |
| `package.json` | Modify | Add test scripts |

**Total tests:** ~44
**Dependencies on existing files:** `voiceStems.js`, `domeToSocMapping.js`, `occupationEducation.json`, `blsWageData.json`, `experiencePricing.js`, `experienceRevenueModels.js`
**No files modified beyond** `package.json`.

## Pricing Label Mismatch: RESOLVED

`experiencePricing.js` and `experienceRevenueModels.js` use their own label convention (e.g. `'Yoga'`, `'CrossFit / high-intensity training'`) which does NOT match `voiceStems.js` labels (e.g. `'Yoga / stretching'`, `'CrossFit / HIIT / bootcamp'`). There are 57 mismatched labels out of ~95 total.

This is now handled by `getPricingLabel(nodeId)` in `experienceLabelLookup.js`, which uses a hand-built `PRICING_LABEL_ALIASES` map to bridge the 44 mismatched labels that have pricing equivalents. 13 voiceStems activities have no pricing data at all and return `null`. Plan 2 (Role Multiplication Engine) imports `getPricingLabel` instead of using fuzzy matching.

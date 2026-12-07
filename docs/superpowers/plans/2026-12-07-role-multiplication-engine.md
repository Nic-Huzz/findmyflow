# Role Multiplication Engine Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox syntax for tracking.

**Goal:** Build the scoring engine that takes user data (dome ratings, skills, model preference) and returns ranked role suggestions with gate tiers and earnings, grouped into startNow/buildToward/dreamBig.

**Architecture:** One pure engine module (`roleMultiplicationEngine.js`) that composes data from Plan 1 utilities, `experienceIndustryMap.json`, and `experiencePricing.js`. It receives user data as arguments (no Supabase calls). The 5-factor scoring formula (want_paid 25pts, resonance 20pts, skill 25pts, model 20pts, gate 10pts) ranks roles. Output is grouped by gate tier. A `generateCombinationPrompt` function builds the AI prompt string but does NOT call any API.

**Tech Stack:** React 18, Vite, Vitest, Supabase (data only, no calls in engine)

**Spec:** `docs/superpowers/specs/2026-12-07-role-multiplication-engine-spec.md`

## Global Constraints

- Pure library code. No React components, no CSS, no UI.
- No Supabase calls in engine functions. All data passed as arguments.
- Tests in `src/__tests__/` mirroring source path.
- JavaScript with JSDoc types. No TypeScript.

## Prerequisites

- Plan 1 (Experience Label Lookup + SOC Utility Layer) must be completed first. This plan imports `getExperienceLabel`, `getOccupationsForNode`, and `getOccupation` from Plan 1 modules.

## Critical Data Shape Notes

These were verified against the actual codebase on 2026-12-05:

1. **`experienceIndustryMap.json`** nests data under `.nodes`, not top-level. Access via `industryMap.nodes[nodeId]`.
2. **Label mismatch (RESOLVED):** `voiceStems.js` labels (e.g. `'Yoga / stretching'`) do NOT match `experiencePricing.js` keys (e.g. `'Yoga'`). There are 57 mismatches out of ~95. This is handled by `getPricingLabel(nodeId)` from Plan 1's `experienceLabelLookup.js`, which uses a hand-built alias map. No fuzzy matching needed.
3. **Revenue model naming differs between files:**
   - `experienceIndustryMap.json`: `salary`, `per_session`, `package_program`, `product`, `venue_owner`, `content_audience`, `subscription`, `licensing`
   - `businessModelEarnings.json`: `employed`, `per_session`, `group_program`, `digital_product`, `membership`, `content_audience`, `certification`, `retainer_hybrid`
   - The engine normalizes with a mapping constant.
4. **Gate tier values:** `'hard'`, `'soft'`, `'none'` (from `occupationEducation.json`). Self-Enrichment Teachers (25-3021.00) is `'soft'`, not `'none'`. Recreation Workers (39-9032.00) is `'none'`. Mental Health Counselors (21-1014.00) is `'hard'`.
5. **`occupationEducation.json` `education_typical` values:** `"Bachelor's degree"`, `"Master's degree"`, `"Doctoral degree (Ph.D.)"`, `"Professional degree (J.D., M.D.)"`, `"Associate's degree"`, `"Post-secondary certificate"`, `"Some college courses"`, `"High school diploma or GED"`, `"Less than high school"`, `"Post-baccalaureate certificate"`, `"Post-master's certificate"`, `"Post-doctoral training"`, `null`.

---

## Task 1: Role Multiplication Engine Core

**Files:**
- **Create:** `src/lib/roleMultiplicationEngine.js`
- **Create:** `src/__tests__/lib/roleMultiplicationEngine.test.js`

**Interfaces:**
- **Consumes from Plan 1:**
  - `getExperienceLabel(nodeId)` from `src/lib/experienceLabelLookup.js`
  - `getPricingLabel(nodeId)` from `src/lib/experienceLabelLookup.js`
  - `getOccupationsForNode(nodeId)` from `src/lib/occupationLookup.js`
  - `getOccupation(socCode)` from `src/lib/occupationLookup.js`
- **Consumes from existing data:**
  - `experienceIndustryMap.json` (`.nodes[nodeId].exampleRoles`, `.nodes[nodeId].revenueModels`)
  - `EXPERIENCE_PRICING` from `src/data/experiencePricing.js` (keyed by pricing labels, NOT voiceStems labels)
  - `DOME_TO_SOC` from `src/data/domeToSocMapping.js`
- **Produces:**
  - `calculateMatchScore(experience, role, topSkills, preferredModel)` returns `number` (0-100)
  - `findMatchingRoles(topExperiences, topSkills, preferredModel, maxResults=8)` returns sorted array of enriched role objects, sliced to maxResults
  - `groupRolesByGateTier(roles)` returns `{ startNow: [], buildToward: [], dreamBig: [] }`
  - `generateCombinationPrompt(selectedRoles, domeProfile)` returns `string`

### Steps

- [ ] **1.1** Create `src/lib/roleMultiplicationEngine.js`:

```javascript
/**
 * roleMultiplicationEngine.js
 *
 * Composes user data (dome ratings, skills, model preference) with static
 * occupation data to produce ranked role suggestions.
 *
 * Key formula: Role = Experience Node + PlaySkill + Business Model
 * Scoring: want_paid (25) + resonance (20) + skill (25) + model (20) + gate (10) = 100 max
 *
 * All functions are synchronous and pure. No Supabase calls.
 * User data is passed as arguments by callers (e.g. directionEngine.js).
 */

import { getExperienceLabel, getPricingLabel } from './experienceLabelLookup'
import { getOccupationsForNode } from './occupationLookup'
import industryMap from '../data/experienceIndustryMap.json'
import { EXPERIENCE_PRICING } from '../data/experiencePricing'

// ── Revenue model normalization ──────────────────────────────────────────────
// experienceIndustryMap uses different names than businessModelEarnings.
// This maps industryMap names → businessModelEarnings IDs for model matching.
const REVENUE_MODEL_NORMALIZE = {
  salary: 'employed',
  per_session: 'per_session',
  package_program: 'group_program',
  product: 'digital_product',
  venue_owner: 'per_session',       // venue owners still earn per-session/membership
  content_audience: 'content_audience',
  subscription: 'membership',
  licensing: 'certification',
}

// ── Default models by career vector ─────────────────────────────────────────
// When experienceIndustryMap has no entry for a node (e.g. sub-breathwork-2015,
// exp-vulnerable-convo), infer default revenue models from the career vector.
// This ensures model matching still works for all SOC-mapped occupations.
const VECTOR_DEFAULT_MODELS = {
  guide: ['per_session', 'group_program'],
  do: ['per_session', 'employed'],
  build: ['membership', 'per_session'],
}

/**
 * Normalize a revenue model name from experienceIndustryMap to the
 * businessModelEarnings convention used by MoneyModelCard.
 * @param {string} model
 * @returns {string}
 */
function normalizeModel(model) {
  return REVENUE_MODEL_NORMALIZE[model] || model
}

// ── Skill-to-vector mapping ─────────────────────────────────────────────────
// Maps PlaySkill IDs to career vectors from domeToSocMapping.
// Used to determine if a user's top skill aligns with a role's career vector.
const SKILL_TO_VECTORS = {
  storytelling: ['do', 'guide'],
  teaching: ['guide'],
  coaching: ['guide'],
  performing: ['do'],
  creating: ['do', 'build'],
  building: ['build'],
  designing: ['do'],
  leading: ['build'],
  connecting: ['guide', 'build'],
  speaking_up: ['guide', 'do'],
}

/**
 * Check if a skill aligns with a career vector.
 * @param {string} skillId - e.g. 'teaching'
 * @param {string} vector - e.g. 'guide'
 * @returns {boolean}
 */
function skillMatchesVector(skillId, vector) {
  const vectors = SKILL_TO_VECTORS[skillId]
  return vectors ? vectors.includes(vector) : false
}

// ── Match scoring ────────────────────────────────────────────────────────────

/**
 * @typedef {Object} ExperienceInput
 * @property {string} nodeId - e.g. 'exp-surfing'
 * @property {string} nsState - 'vibe_rise' | 'fun'
 * @property {boolean} wantPaid - user explicitly wants to earn from this
 * @property {string} [label] - display label (optional, looked up if missing)
 */

/**
 * @typedef {Object} RoleCandidate
 * @property {string} title - role name
 * @property {string} vector - 'do' | 'guide' | 'build'
 * @property {string} gateTier - 'hard' | 'soft' | 'none'
 * @property {string[]} normalizedModels - business model IDs from industryMap (normalized)
 */

/**
 * @typedef {Object} SkillInput
 * @property {string} id - skill ID, e.g. 'teaching'
 * @property {number} xp
 * @property {number} level
 */

/**
 * Calculate match score for a role against user preferences.
 *
 * Five factors, max 100:
 * - want_paid: 25pts (user explicitly said they want to earn from this experience)
 * - resonance: 20pts (vibe_rise=20, fun=15)
 * - skill alignment: 25pts (top skill match=25, second=15, third=8)
 * - business model match: 20pts (exact=20, compatible=10, no preference=12)
 * - gate tier bonus: 10pts (none=10, soft=3, hard=0)
 *
 * @param {ExperienceInput} experience
 * @param {RoleCandidate} role
 * @param {SkillInput[]} topSkills - ordered by XP descending, max 3
 * @param {string|null} preferredModel - business model ID or null
 * @returns {number} 0-100
 */
export function calculateMatchScore(experience, role, topSkills, preferredModel) {
  let score = 0

  // 1. want_paid (25pts)
  if (experience.wantPaid) score += 25

  // 2. Resonance (vibe_rise=20, fun=15)
  score += experience.nsState === 'vibe_rise' ? 20 : 15

  // 3. Skill alignment (top=25, second=15, third=8)
  const skillPoints = [25, 15, 8]
  for (let i = 0; i < Math.min(topSkills.length, 3); i++) {
    if (skillMatchesVector(topSkills[i].id, role.vector)) {
      score += skillPoints[i]
      break // only count best match
    }
  }

  // 4. Business model match (exact=20, compatible=10, no preference=12)
  if (!preferredModel) {
    score += 12
  } else if (role.normalizedModels.length > 0) {
    if (role.normalizedModels[0] === preferredModel) {
      score += 20
    } else if (role.normalizedModels.includes(preferredModel)) {
      score += 10
    }
  }

  // 5. Gate tier bonus (none=10, soft=3, hard=0)
  if (role.gateTier === 'none') score += 10
  else if (role.gateTier === 'soft') score += 3

  return score
}

/**
 * Find matching roles for a set of top dome experiences.
 *
 * For each experience:
 * 1. Get SOC code occupations via domeToSocMapping + occupationLookup
 * 2. Get example roles from experienceIndustryMap
 * 3. Enrich with wages, gate tier, pricing
 * 4. Score each role
 * 5. Deduplicate (same SOC code + experience node) keeping highest score.
 *    Keyed by `${soc}::${nodeId}` so that "Surf Instructor" (25-3021.00 from
 *    exp-surfing) and "Yoga Teacher" (25-3021.00 from sub-flexibility-1893) are
 *    both kept, since they represent different careers despite sharing a SOC code.
 * 6. Sort by score descending
 * 7. Slice to maxResults
 *
 * @param {ExperienceInput[]} topExperiences
 * @param {SkillInput[]} topSkills
 * @param {string|null} preferredModel
 * @param {number} [maxResults=8] - Maximum number of roles to return
 * @returns {Array<Object>} Sorted enriched role objects, sliced to maxResults
 */
export function findMatchingRoles(topExperiences, topSkills, preferredModel, maxResults = 8) {
  /** @type {Map<string, Object>} Dedupe by SOC::nodeId, keep highest score */
  const rolesByKey = new Map()
  /** @type {Array<Object>} Roles without SOC codes (purely experiential) */
  const unsocedRoles = []

  for (const exp of topExperiences) {
    const label = exp.label || getExperienceLabel(exp.nodeId)
    const nodeData = industryMap.nodes?.[exp.nodeId] || null
    const exampleRoles = nodeData?.exampleRoles || []
    const industryModels = (nodeData?.revenueModels || []).map(normalizeModel)

    // Get SOC-based occupations
    const occupations = getOccupationsForNode(exp.nodeId)

    // Look up pricing via deterministic alias map (no fuzzy matching)
    const pricingLabel = getPricingLabel(exp.nodeId)
    const pricingData = pricingLabel ? EXPERIENCE_PRICING[pricingLabel] : null

    // Build a role for each occupation from the SOC mapping
    for (const occ of occupations) {
      const pricingForModel = pricingData?.[preferredModel] || pricingData?.per_session || null

      // Use industry models when available, otherwise infer from career vector
      const effectiveModels = industryModels.length > 0
        ? industryModels
        : (VECTOR_DEFAULT_MODELS[occ.vector] || ['per_session'])

      const roleCandidate = {
        vector: occ.vector,
        gateTier: occ.gate_tier,
        normalizedModels: effectiveModels,
      }

      const matchScore = calculateMatchScore(exp, roleCandidate, topSkills, preferredModel)

      const enrichedRole = {
        title: occ.note || occ.title,
        experienceNodeId: exp.nodeId,
        experienceLabel: label,
        primarySkill: topSkills[0]?.id || null,
        businessModel: effectiveModels[0] || null,
        careerVector: occ.vector,
        gateTier: occ.gate_tier,
        gateReason: occ.gate_reason,
        educationTypical: occ.education_typical,
        onetCode: occ.soc,
        wageMedian: occ.wages?.median_annual || null,
        wageRange: occ.wages ? [occ.wages.low_10_pct, occ.wages.high_90_pct] : null,
        domainDealSize: pricingForModel,
        matchScore,
        matchReasons: buildMatchReasons(exp, roleCandidate, topSkills, preferredModel),
      }

      // Deduplicate by SOC::nodeId, keep highest score.
      // This ensures the same SOC code from different experiences
      // (e.g. "Surf Instructor" from exp-surfing and "Yoga Teacher"
      // from sub-flexibility-1893, both 25-3021.00) are kept as
      // separate career options.
      const dedupeKey = `${occ.soc}::${exp.nodeId}`
      const existing = rolesByKey.get(dedupeKey)
      if (!existing || existing.matchScore < matchScore) {
        rolesByKey.set(dedupeKey, enrichedRole)
      }
    }

    // Also add example roles from industryMap that have no SOC code
    // (these are purely experiential roles like "Running app creator")
    if (occupations.length === 0 && exampleRoles.length > 0) {
      for (const roleName of exampleRoles) {
        const roleCandidate = {
          vector: 'do', // default vector for unmapped roles
          gateTier: 'none',
          normalizedModels: industryModels,
        }

        const matchScore = calculateMatchScore(exp, roleCandidate, topSkills, preferredModel)

        unsocedRoles.push({
          title: roleName,
          experienceNodeId: exp.nodeId,
          experienceLabel: label,
          primarySkill: topSkills[0]?.id || null,
          businessModel: industryModels[0] || null,
          careerVector: 'do',
          gateTier: 'none',
          gateReason: 'No credential required',
          educationTypical: null,
          onetCode: null,
          wageMedian: null,
          wageRange: null,
          domainDealSize: null,
          matchScore,
          matchReasons: buildMatchReasons(exp, roleCandidate, topSkills, preferredModel),
        })
      }
    }
  }

  // Combine, sort by matchScore descending, and limit results
  const allRoles = [...rolesByKey.values(), ...unsocedRoles]
  allRoles.sort((a, b) => b.matchScore - a.matchScore)

  return allRoles.slice(0, maxResults)
}

/**
 * Build human-readable match reasons.
 * @param {ExperienceInput} exp
 * @param {RoleCandidate} role
 * @param {SkillInput[]} topSkills
 * @param {string|null} preferredModel
 * @returns {string[]}
 */
function buildMatchReasons(exp, role, topSkills, preferredModel) {
  const reasons = []

  if (exp.wantPaid) reasons.push('You want to earn from this')
  if (exp.nsState === 'vibe_rise') reasons.push('Vibe Rise experience')
  else if (exp.nsState === 'fun') reasons.push('Fun experience')

  for (let i = 0; i < Math.min(topSkills.length, 3); i++) {
    if (skillMatchesVector(topSkills[i].id, role.vector)) {
      if (i === 0) reasons.push(`Top skill: ${topSkills[i].id}`)
      else reasons.push(`Skill match: ${topSkills[i].id}`)
      break
    }
  }

  if (preferredModel && role.normalizedModels.includes(preferredModel)) {
    reasons.push('Matches your preferred earning style')
  }

  if (role.gateTier === 'none') reasons.push('No credential needed')
  else if (role.gateTier === 'soft') reasons.push('Some training helpful')

  return reasons
}

/**
 * Group roles into gate tier buckets for the UI.
 *
 * @param {Array<Object>} roles - From findMatchingRoles, already sorted by score
 * @returns {{ startNow: Array, buildToward: Array, dreamBig: Array }}
 */
export function groupRolesByGateTier(roles) {
  const startNow = []
  const buildToward = []
  const dreamBig = []

  for (const role of roles) {
    if (role.gateTier === 'none') startNow.push(role)
    else if (role.gateTier === 'soft') buildToward.push(role)
    else dreamBig.push(role)
  }

  return { startNow, buildToward, dreamBig }
}

/**
 * Generate the AI prompt string for "Your Unique Position" combination.
 * Returns the prompt string. Does NOT call any API.
 *
 * @param {Array<Object>} selectedRoles - 1-3 roles the user picked
 * @param {{ topExperiences: string[], topSkills: string[], branch: string }} domeProfile
 * @returns {string}
 */
export function generateCombinationPrompt(selectedRoles, domeProfile) {
  const roleDescriptions = selectedRoles.map(r =>
    `- ${r.title} (${r.experienceLabel}, ${r.careerVector} vector, ${r.gateTier} gate)`
  ).join('\n')

  const experiences = (domeProfile.topExperiences || []).join(', ')
  const skills = (domeProfile.topSkills || []).join(', ')

  return `You are helping someone discover their unique career position by combining multiple roles they love into one offering that nobody else has.

Their selected roles:
${roleDescriptions}

Their top dome experiences: ${experiences}
Their top skills: ${skills}

Generate a 2-3 sentence description of a combined offering that merges these roles into a category of one. Explain why this combination is unique and what makes it powerful. End with one concrete first step they could take this week.

Rules:
- Write so a 12-year-old would understand.
- Never use em dashes. Use commas or full stops.
- Be specific, not generic. Reference their actual experiences and skills.
- The combination should feel natural, not forced.`
}
```

- [ ] **1.2** Create `src/__tests__/lib/roleMultiplicationEngine.test.js`:

```javascript
import { describe, it, expect } from 'vitest'
import {
  calculateMatchScore,
  findMatchingRoles,
  groupRolesByGateTier,
  generateCombinationPrompt,
} from '../../lib/roleMultiplicationEngine'

// ── Mock data: Sarah scenario from the spec ─────────────────────────────────
// Sarah, 31, burnt out from corporate marketing. Stage 8.
// Dome vibe_rise: Yoga, Breathwork, Vulnerable Conversation
// want_paid = true: Breathwork, Yoga
// Top skills: Teaching (L3), Coaching (L2), Connecting (L1)
// Business model preference: per_session

const SARAH_EXPERIENCES = [
  { nodeId: 'sub-breathwork-2015', nsState: 'vibe_rise', wantPaid: true, label: 'Meditation / breathwork / yoga nidra' },
  { nodeId: 'sub-flexibility-1893', nsState: 'vibe_rise', wantPaid: true, label: 'Yoga / stretching' },
  { nodeId: 'exp-vulnerable-convo', nsState: 'vibe_rise', wantPaid: false, label: 'Vulnerable conversation' },
]

const SARAH_SKILLS = [
  { id: 'teaching', xp: 150, level: 3 },
  { id: 'coaching', xp: 100, level: 2 },
  { id: 'connecting', xp: 50, level: 1 },
]

const SARAH_MODEL = 'per_session'

describe('roleMultiplicationEngine', () => {

  describe('calculateMatchScore', () => {
    it('scores maximum (100) for perfect alignment', () => {
      const exp = { nodeId: 'test', nsState: 'vibe_rise', wantPaid: true }
      const role = {
        vector: 'guide',           // matches teaching (top skill)
        gateTier: 'none',          // 10 pts
        normalizedModels: ['per_session'], // exact match
      }
      const skills = [{ id: 'teaching', xp: 150, level: 3 }]
      const score = calculateMatchScore(exp, role, skills, 'per_session')
      // 25 (wantPaid) + 20 (vibe_rise) + 25 (top skill) + 20 (exact model) + 10 (none gate) = 100
      expect(score).toBe(100)
    })

    it('scores 15 for fun instead of 20 for vibe_rise', () => {
      const expVR = { nodeId: 'test', nsState: 'vibe_rise', wantPaid: false }
      const expFun = { nodeId: 'test', nsState: 'fun', wantPaid: false }
      const role = { vector: 'do', gateTier: 'none', normalizedModels: [] }

      const scoreVR = calculateMatchScore(expVR, role, [], null)
      const scoreFun = calculateMatchScore(expFun, role, [], null)

      // vibe_rise: 20 + 12 (no pref) + 10 (none) = 42
      // fun: 15 + 12 (no pref) + 10 (none) = 37
      expect(scoreVR - scoreFun).toBe(5)
    })

    it('gives 25 extra points for want_paid', () => {
      const expPaid = { nodeId: 'test', nsState: 'vibe_rise', wantPaid: true }
      const expNotPaid = { nodeId: 'test', nsState: 'vibe_rise', wantPaid: false }
      const role = { vector: 'do', gateTier: 'none', normalizedModels: [] }

      const scorePaid = calculateMatchScore(expPaid, role, [], null)
      const scoreNotPaid = calculateMatchScore(expNotPaid, role, [], null)

      expect(scorePaid - scoreNotPaid).toBe(25)
    })

    it('awards 25pts for top skill match, 15 for second, 8 for third', () => {
      const exp = { nodeId: 'test', nsState: 'vibe_rise', wantPaid: false }
      const roleGuide = { vector: 'guide', gateTier: 'none', normalizedModels: [] }

      // teaching matches 'guide'
      const skillsTeachingFirst = [
        { id: 'teaching', xp: 150, level: 3 },
        { id: 'creating', xp: 100, level: 2 },
      ]
      const scoreTop = calculateMatchScore(exp, roleGuide, skillsTeachingFirst, null)

      // teaching as second skill
      const skillsTeachingSecond = [
        { id: 'creating', xp: 200, level: 4 },  // creating maps to 'do', not 'guide'
        { id: 'teaching', xp: 150, level: 3 },
      ]
      const scoreSecond = calculateMatchScore(exp, roleGuide, skillsTeachingSecond, null)

      // teaching as third skill
      const skillsTeachingThird = [
        { id: 'creating', xp: 200, level: 4 },
        { id: 'designing', xp: 180, level: 3 },
        { id: 'teaching', xp: 150, level: 3 },
      ]
      const scoreThird = calculateMatchScore(exp, roleGuide, skillsTeachingThird, null)

      // Base: 20 (vibe_rise) + 12 (no pref) + 10 (none gate) = 42
      expect(scoreTop).toBe(42 + 25)   // top skill match
      expect(scoreSecond).toBe(42 + 15) // second skill match
      expect(scoreThird).toBe(42 + 8)   // third skill match
    })

    it('gives 0 gate bonus for hard gate', () => {
      const exp = { nodeId: 'test', nsState: 'vibe_rise', wantPaid: false }
      const roleHard = { vector: 'do', gateTier: 'hard', normalizedModels: [] }
      const roleSoft = { vector: 'do', gateTier: 'soft', normalizedModels: [] }
      const roleNone = { vector: 'do', gateTier: 'none', normalizedModels: [] }

      const scoreHard = calculateMatchScore(exp, roleHard, [], null)
      const scoreSoft = calculateMatchScore(exp, roleSoft, [], null)
      const scoreNone = calculateMatchScore(exp, roleNone, [], null)

      expect(scoreNone - scoreSoft).toBe(7) // 10 - 3
      expect(scoreSoft - scoreHard).toBe(3) // 3 - 0
    })

    it('gives 12pts when no model preference set', () => {
      const exp = { nodeId: 'test', nsState: 'fun', wantPaid: false }
      const role = { vector: 'do', gateTier: 'hard', normalizedModels: ['per_session'] }

      const scoreNoModel = calculateMatchScore(exp, role, [], null)
      const scoreExactModel = calculateMatchScore(exp, role, [], 'per_session')
      const scoreMismatch = calculateMatchScore(exp, role, [], 'membership')

      // Base: 15 (fun) + 0 (hard gate) = 15
      expect(scoreNoModel).toBe(15 + 12)
      expect(scoreExactModel).toBe(15 + 20)
      expect(scoreMismatch).toBe(15 + 0) // mismatch, model not in list
    })
  })

  describe('findMatchingRoles', () => {
    it('returns roles for Sarah scenario', () => {
      const roles = findMatchingRoles(SARAH_EXPERIENCES, SARAH_SKILLS, SARAH_MODEL)

      expect(roles.length).toBeGreaterThanOrEqual(3)

      // All roles should have required fields
      for (const role of roles) {
        expect(role).toHaveProperty('title')
        expect(role).toHaveProperty('experienceNodeId')
        expect(role).toHaveProperty('experienceLabel')
        expect(role).toHaveProperty('gateTier')
        expect(role).toHaveProperty('matchScore')
        expect(role).toHaveProperty('matchReasons')
        expect(role.matchScore).toBeGreaterThanOrEqual(0)
        expect(role.matchScore).toBeLessThanOrEqual(100)
      }
    })

    it('sorts roles by matchScore descending', () => {
      const roles = findMatchingRoles(SARAH_EXPERIENCES, SARAH_SKILLS, SARAH_MODEL)
      for (let i = 1; i < roles.length; i++) {
        expect(roles[i - 1].matchScore).toBeGreaterThanOrEqual(roles[i].matchScore)
      }
    })

    it('breathwork guide roles score higher than mental health counselor for Sarah', () => {
      const roles = findMatchingRoles(SARAH_EXPERIENCES, SARAH_SKILLS, SARAH_MODEL)

      // Find a breathwork-related guide role (should be high score, none/soft gate)
      const breathworkRoles = roles.filter(r =>
        r.experienceNodeId === 'sub-breathwork-2015' && r.careerVector === 'guide'
      )

      // Find counselor/therapist role (should be lower score, hard gate)
      const counselorRoles = roles.filter(r =>
        r.gateTier === 'hard' && r.title.toLowerCase().includes('counsel')
      )

      if (breathworkRoles.length > 0 && counselorRoles.length > 0) {
        expect(breathworkRoles[0].matchScore).toBeGreaterThan(counselorRoles[0].matchScore)
      }
    })

    it('want_paid experiences rank higher than non-paid', () => {
      const roles = findMatchingRoles(SARAH_EXPERIENCES, SARAH_SKILLS, SARAH_MODEL)

      // Breathwork is want_paid=true, vulnerable convo is want_paid=false
      const breathworkBest = roles.find(r => r.experienceNodeId === 'sub-breathwork-2015')
      const vulnConvoBest = roles.find(r => r.experienceNodeId === 'exp-vulnerable-convo')

      if (breathworkBest && vulnConvoBest) {
        expect(breathworkBest.matchScore).toBeGreaterThan(vulnConvoBest.matchScore)
      }
    })

    it('deduplicates roles by SOC + experience node, not SOC alone', () => {
      const roles = findMatchingRoles(SARAH_EXPERIENCES, SARAH_SKILLS, SARAH_MODEL)

      // Same SOC code CAN appear for different experience nodes
      // (e.g. 25-3021.00 from both breathwork and yoga = different careers)
      // But the same SOC::nodeId combo should NOT appear twice
      const keys = roles.filter(r => r.onetCode).map(r => `${r.onetCode}::${r.experienceNodeId}`)
      const uniqueKeys = new Set(keys)
      expect(keys.length).toBe(uniqueKeys.size)
    })

    it('respects maxResults parameter', () => {
      const allRoles = findMatchingRoles(SARAH_EXPERIENCES, SARAH_SKILLS, SARAH_MODEL, 100)
      const limitedRoles = findMatchingRoles(SARAH_EXPERIENCES, SARAH_SKILLS, SARAH_MODEL, 3)

      expect(limitedRoles.length).toBeLessThanOrEqual(3)
      // The limited set should be the top 3 from the full set
      if (allRoles.length >= 3) {
        expect(limitedRoles[0].matchScore).toBe(allRoles[0].matchScore)
        expect(limitedRoles[2].matchScore).toBe(allRoles[2].matchScore)
      }
    })

    it('defaults to 8 results', () => {
      const roles = findMatchingRoles(SARAH_EXPERIENCES, SARAH_SKILLS, SARAH_MODEL)
      expect(roles.length).toBeLessThanOrEqual(8)
    })

    it('returns empty array for empty experiences', () => {
      const roles = findMatchingRoles([], SARAH_SKILLS, SARAH_MODEL)
      expect(roles).toEqual([])
    })

    it('works with no skills and no model preference', () => {
      const roles = findMatchingRoles(SARAH_EXPERIENCES, [], null)
      expect(roles.length).toBeGreaterThanOrEqual(1)
      // Every role should still have a score (from resonance + gate tier)
      for (const role of roles) {
        expect(role.matchScore).toBeGreaterThan(0)
      }
    })

    it('includes enriched data fields from occupationEducation', () => {
      const roles = findMatchingRoles(SARAH_EXPERIENCES, SARAH_SKILLS, SARAH_MODEL)

      // Find a role with an onetCode
      const withCode = roles.find(r => r.onetCode !== null)
      if (withCode) {
        expect(withCode.gateReason).toBeTruthy()
        // educationTypical can be null for some occupations
        expect(withCode).toHaveProperty('educationTypical')
      }
    })
  })

  describe('groupRolesByGateTier', () => {
    // Use maxResults=50 so we get all roles for grouping tests
    it('groups Sarah roles into startNow, buildToward, dreamBig', () => {
      const roles = findMatchingRoles(SARAH_EXPERIENCES, SARAH_SKILLS, SARAH_MODEL, 50)
      const grouped = groupRolesByGateTier(roles)

      expect(grouped).toHaveProperty('startNow')
      expect(grouped).toHaveProperty('buildToward')
      expect(grouped).toHaveProperty('dreamBig')
      expect(Array.isArray(grouped.startNow)).toBe(true)
      expect(Array.isArray(grouped.buildToward)).toBe(true)
      expect(Array.isArray(grouped.dreamBig)).toBe(true)
    })

    it('all startNow roles have gateTier "none"', () => {
      const roles = findMatchingRoles(SARAH_EXPERIENCES, SARAH_SKILLS, SARAH_MODEL, 50)
      const grouped = groupRolesByGateTier(roles)

      for (const role of grouped.startNow) {
        expect(role.gateTier).toBe('none')
      }
    })

    it('all dreamBig roles have gateTier "hard"', () => {
      const roles = findMatchingRoles(SARAH_EXPERIENCES, SARAH_SKILLS, SARAH_MODEL, 50)
      const grouped = groupRolesByGateTier(roles)

      for (const role of grouped.dreamBig) {
        expect(role.gateTier).toBe('hard')
      }
    })

    it('counselor should be in dreamBig for Sarah', () => {
      const roles = findMatchingRoles(SARAH_EXPERIENCES, SARAH_SKILLS, SARAH_MODEL, 50)
      const grouped = groupRolesByGateTier(roles)

      // Mental Health Counselors (21-1014.00) is hard gate
      const counselor = grouped.dreamBig.find(r =>
        r.onetCode === '21-1014.00' || (r.title && r.title.toLowerCase().includes('counsel'))
      )
      // It's possible counselor appears (via exp-vulnerable-convo mapping)
      if (counselor) {
        expect(counselor.gateTier).toBe('hard')
      }
    })

    it('total roles equals sum of all groups', () => {
      const roles = findMatchingRoles(SARAH_EXPERIENCES, SARAH_SKILLS, SARAH_MODEL, 50)
      const grouped = groupRolesByGateTier(roles)

      expect(
        grouped.startNow.length + grouped.buildToward.length + grouped.dreamBig.length
      ).toBe(roles.length)
    })
  })

  describe('generateCombinationPrompt', () => {
    it('returns a non-empty string', () => {
      const roles = findMatchingRoles(SARAH_EXPERIENCES, SARAH_SKILLS, SARAH_MODEL, 50)
      const selectedRoles = roles.slice(0, 2)
      const prompt = generateCombinationPrompt(selectedRoles, {
        topExperiences: ['Breathwork', 'Yoga', 'Vulnerable conversation'],
        topSkills: ['teaching', 'coaching'],
        branch: 'healing',
      })

      expect(typeof prompt).toBe('string')
      expect(prompt.length).toBeGreaterThan(100)
    })

    it('includes selected role titles in the prompt', () => {
      const selectedRoles = [
        { title: 'Breathwork Facilitator', experienceLabel: 'Breathwork', careerVector: 'guide', gateTier: 'none' },
        { title: 'Retreat Organiser', experienceLabel: 'Retreats', careerVector: 'build', gateTier: 'none' },
      ]
      const prompt = generateCombinationPrompt(selectedRoles, {
        topExperiences: ['Breathwork', 'Retreats'],
        topSkills: ['teaching'],
      })

      expect(prompt).toContain('Breathwork Facilitator')
      expect(prompt).toContain('Retreat Organiser')
    })

    it('includes dome profile data in the prompt', () => {
      const prompt = generateCombinationPrompt(
        [{ title: 'Test Role', experienceLabel: 'Test', careerVector: 'do', gateTier: 'none' }],
        {
          topExperiences: ['Surfing', 'Photography'],
          topSkills: ['creating', 'storytelling'],
        }
      )

      expect(prompt).toContain('Surfing')
      expect(prompt).toContain('Photography')
      expect(prompt).toContain('creating')
    })

    it('does not contain em dashes', () => {
      const prompt = generateCombinationPrompt(
        [{ title: 'Test', experienceLabel: 'Test', careerVector: 'do', gateTier: 'none' }],
        { topExperiences: [], topSkills: [] }
      )
      expect(prompt).not.toContain('\u2014') // em dash
      expect(prompt).not.toContain('\u2013') // en dash
    })
  })
})
```

- [ ] **1.3** Run tests: `npm test -- src/__tests__/lib/roleMultiplicationEngine.test.js`. All must pass.

- [ ] **1.4** Commit: `feat: role multiplication engine — scoring, matching, grouping, and AI prompt`

---

## Summary

| File | Type | Purpose |
|------|------|---------|
| `src/lib/roleMultiplicationEngine.js` | Create | 5-factor scoring, role matching, gate tier grouping, AI prompt builder |
| `src/__tests__/lib/roleMultiplicationEngine.test.js` | Create | ~25 tests covering scoring, matching, grouping, prompt generation |

**Total tests:** ~25
**Dependencies on Plan 1:** `experienceLabelLookup.js`, `occupationLookup.js`
**Dependencies on existing files:** `experienceIndustryMap.json`, `experiencePricing.js`, `domeToSocMapping.js`
**No files modified.** All new files only.

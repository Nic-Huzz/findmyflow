# Economic Guidance System — Product Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add earning previews to path selection and a personalised economics screen to onboarding, so users make informed decisions about which life paths to pursue.

**Architecture:** A shared `earningBandEngine.js` library performs all data lookups (crosswalk + SOI + BLS + pricing + budgets + living costs). This engine is consumed by four UI touchpoints: dream location picker, earning preview on AI-suggested paths (both in ChooseQuestsFlow), economics screen Q1-Q4 (in VoiceStemFlow), and the persistent earning band on quest cards (QuestBoardCard). All computation is client-side from static JSON.

**Tech Stack:** React 18, existing Supabase schema (new columns on `quests` table), pre-computed `earningLookup.json` (111KB, already built), no new edge functions for Tasks 1-5.

**Spec:** `docs/superpowers/specs/2026-12-14-economic-guidance-system-brief.md` — sections "Earning Preview + Economics Screen (revised Dec 16, 2026)" and "What to Explore and Build Next"

**Pre-computed data:** `src/data/earningLookup.json` (111KB) replaces importing the full SOI (95KB), crosswalk (130KB), and ATO (212KB) files at runtime. All pricing strings are pre-parsed into `{low, high}` numeric ranges. Import ONLY this file in the engine, not the source files.

## Global Constraints

- Bioluminescent dark theme on `/7-day-challenge` route. ChooseQuestsFlow uses light theme (`#f5f5f0`). VoiceStemFlow uses light theme for onboarding mode.
- Never hardcode CSS colors. Use `var()` from `src/styles/theme-tokens.css`.
- CSS scoped to parent class (`.cqf-` prefix for ChooseQuestsFlow, `.vs-` prefix for VoiceStemFlow).
- Write so a 12-year-old would understand. No jargon.
- Never use em dashes in user-facing copy.
- Import dimension data from `src/data/domeDimensions.js`, never redefine inline.
- Fixed bottom buttons: `left: 50%; transform: translateX(-50%); max-width: 480px; padding-bottom: env(safe-area-inset-bottom)`.

---

### Task 1: Earning Band Engine (`earningBandEngine.js`)

**Files:**
- Create: `src/lib/earningBandEngine.js`
- Test: manual — run the engine functions in browser console against Eva/Andrew/Laura test cases

**Interfaces:**
- Consumes: `economicCrosswalk.json`, `soiSolePropData.json`, `atoSolePropData.json`, `blsWageData.json`, `experiencePricing.js`, `directEntryBudgets.js`, `livingCosts.js`, `moneyModelLadder.js`, `domeBusinessModels.js`, `pppConversionFactors.json`
- Produces: `getEarningPreview(domeNodeIds)` returns `{ soiRange, employedRange, gate, startup, businessType, profitablePct }` and `computePersonalisedEstimate(questEconomics)` returns `{ annualLow, annualHigh, formula, coversLocation, ladderPosition, nextRung }`

- [ ] **Step 1: Create the engine file with imports and data loading**

```javascript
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
import { DIRECT_ENTRY_BUDGETS } from '../data/directEntryBudgets'
import { LIVING_COSTS } from '../data/livingCosts'
import { MONEY_MODEL_LADDER } from '../data/moneyModelLadder'

// Pre-indexed — no runtime loops needed
const crosswalkByDomeId = lookupData.crosswalk   // keyed by dome_id
const soiByName = lookupData.soi                   // keyed by lowercase subsector name
const pricingByLabel = lookupData.pricing           // keyed by experience label, prices pre-parsed to {low, high}
```

- [ ] **Step 2: Implement `getEarningPreview(domeNodeIds)`**

This is the function used by ChooseQuestsFlow to show ranges on AI-suggested paths. No questions asked yet, just dome node IDs.

```javascript
/**
 * Compute an earning preview for a set of dome nodes.
 * Returns a RANGE because industry hasn't been refined by category stems yet.
 *
 * @param {string[]} domeNodeIds - e.g. ['sub-breathwork-2015', 'exp-nature-stillness']
 * @param {string} locationKey - e.g. 'bali' from livingCosts.js
 * @returns {{ soiRange: { low, high }, employedRange: { low, high }, profitablePctRange, gate, startup, businessType, coversLocation }}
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
        .filter(c => !c.required)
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
    ? { threshold, coveredBySoiHigh: soiRange.high >= threshold, coveredByEmployed: employedRange ? employedRange.high >= threshold : false }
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
```

- [ ] **Step 3: Implement `computePersonalisedEstimate(questEconomics)`**

This is used after the Economics Screen Q1-Q4 to compute the personalised number.

```javascript
/**
 * Compute a personalised earning estimate from Economics Screen answers.
 *
 * @param {{ pathType, businessModel, frequency, locationKey, pricingLabel, selectedNaics }} questEconomics
 * @returns {{ annualLow, annualHigh, formula, coversLocation, ladderPosition, nextRung, employedAlternative }}
 */
export function computePersonalisedEstimate(questEconomics) {
  const { businessModel, frequency, locationKey, pricingLabel } = questEconomics

  // Get ladder rung data
  const rung = MONEY_MODEL_LADDER.find(r => r.id === businessModel)
  const rungIndex = MONEY_MODEL_LADDER.findIndex(r => r.id === businessModel)
  const nextRung = rungIndex < MONEY_MODEL_LADDER.length - 1
    ? MONEY_MODEL_LADDER[rungIndex + 1]
    : null

  // Parse frequency into a multiplier
  const annualMultiplier = getAnnualMultiplier(businessModel, frequency)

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
    const priceLow = getPriceLow(questEconomics.pricingLabel, businessModel) || 30
    const priceHigh = getPriceHigh(questEconomics.pricingLabel, businessModel) || 90
    annualLow = sessionsPerWeek * peoplePerSession * priceLow * 50
    annualHigh = sessionsPerWeek * peoplePerSession * priceHigh * 50
    formula = `${sessionsPerWeek}x/week x ${peoplePerSession} people x $${priceLow}-${priceHigh} x 50 weeks`
  } else if (businessModel === 'retreat' || businessModel === 'live_events') {
    // Events per year x people x price
    const eventsPerYear = parseInt(frequency) || 4
    const peoplePerEvent = 12
    const priceLow = getPriceLow(questEconomics.pricingLabel, 'workshop_retreat') || 500
    const priceHigh = getPriceHigh(questEconomics.pricingLabel, 'workshop_retreat') || 2000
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

// ── Helpers ──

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
```

- [ ] **Step 4: Implement `getLocationOptions()` and `getLadderForExperience()`**

```javascript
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
 * @param {string} currentRungId - where the user is now (default: null = show from bottom)
 * @returns {Array<{ id, label, dealSize, description, available, domeReady }>}
 */
export function getLadderForExperience(domeId, currentRungId = null) {
  const node = crosswalkByDomeId[domeId]
  const pricing = node?.pricing_label ? EXPERIENCE_PRICING[node.pricing_label] : null

  const currentIdx = currentRungId
    ? MONEY_MODEL_LADDER.findIndex(r => r.id === currentRungId)
    : 0

  // Show current rung + next 3 rungs (capped)
  const startIdx = Math.max(0, currentIdx)
  const endIdx = Math.min(MONEY_MODEL_LADDER.length, startIdx + 4)

  return MONEY_MODEL_LADDER.slice(startIdx, endIdx).map(rung => {
    // Personalise deal size from experiencePricing if available
    let dealSize = rung.dealSize
    if (pricing && pricing[rung.id]) {
      dealSize = pricing[rung.id]
    }
    return {
      id: rung.id,
      label: rung.label,
      dealSize,
      description: rung.description,
    }
  })
}
```

- [ ] **Step 5: Verify engine works with real data**

Open browser console on dev server and run:
```javascript
import { getEarningPreview } from './lib/earningBandEngine'
// Eva's breathwork path
console.log(getEarningPreview(['sub-breathwork-2015', 'exp-nature-stillness', 'sub-outdoor-1907'], 'bali'))
// Should show soiRange with low ~$7K and high ~$30K, employedRange, gate: 'none'
```

- [ ] **Step 6: Commit**

```bash
git add src/lib/earningBandEngine.js
git commit -m "feat: add earningBandEngine — shared data lookup for earning previews and estimates"
```

---

### Task 2: Dream Location Picker in ChooseQuestsFlow

**Files:**
- Create: `src/components/DreamLocationPicker.jsx`
- Create: `src/components/DreamLocationPicker.css`
- Modify: `src/flows/ChooseQuestsFlow.jsx` — add new step 0 before INTRO
- Modify: `src/data/livingCosts.js` — add `region` to any locations missing it

**Interfaces:**
- Consumes: `getLocationOptions()` from `earningBandEngine.js`
- Produces: `onSelect(locationKey)` callback. Location stored in component state and passed through to earning preview.

- [ ] **Step 1: Create DreamLocationPicker component**

```jsx
// src/components/DreamLocationPicker.jsx
import { useState } from 'react'
import { getLocationOptions } from '../lib/earningBandEngine'
import './DreamLocationPicker.css'

export default function DreamLocationPicker({ onSelect }) {
  const [showFallback, setShowFallback] = useState(false)
  const { nomadHubs, homeCountries } = getLocationOptions()

  return (
    <div className="dlp">
      <div className="dlp-container">
        <h2 className="dlp-title">Where's the dream?</h2>
        <p className="dlp-subtitle">Where do you want to be living?</p>

        <div className="dlp-section">
          <div className="dlp-section-label">Popular with nomads</div>
          <div className="dlp-grid">
            {nomadHubs.map(loc => (
              <button
                key={loc.key}
                className="dlp-option"
                onClick={() => onSelect(loc.key)}
              >
                <span className="dlp-option-label">{loc.label}</span>
                <span className="dlp-option-cost">
                  ${loc.monthlyComfortable.toLocaleString()}/mo
                </span>
              </button>
            ))}
          </div>
        </div>

        <div className="dlp-section">
          <div className="dlp-section-label">Home countries</div>
          <div className="dlp-grid">
            {homeCountries.map(loc => (
              <button
                key={loc.key}
                className="dlp-option"
                onClick={() => onSelect(loc.key)}
              >
                <span className="dlp-option-label">{loc.label}</span>
                <span className="dlp-option-cost">
                  ${loc.monthlyComfortable.toLocaleString()}/mo
                </span>
              </button>
            ))}
          </div>
        </div>

        <button
          className="dlp-dont-know"
          onClick={() => setShowFallback(true)}
        >
          I don't know yet
        </button>

        {showFallback && (
          <div className="dlp-fallback">
            <p>No worries. Where are you living now?</p>
            <div className="dlp-grid">
              {[...nomadHubs, ...homeCountries].map(loc => (
                <button
                  key={loc.key}
                  className="dlp-option dlp-option-small"
                  onClick={() => onSelect(loc.key)}
                >
                  {loc.label}
                </button>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
```

- [ ] **Step 2: Create CSS**

```css
/* src/components/DreamLocationPicker.css */
.dlp { padding: 60px 24px 24px; max-width: 480px; margin: 0 auto; }
.dlp-title { color: var(--text-primary); font-size: 1.5rem; font-weight: 800; margin: 0 0 4px; }
.dlp-subtitle { color: var(--text-secondary); font-size: 0.95rem; margin: 0 0 24px; }
.dlp-section { margin-bottom: 20px; }
.dlp-section-label { color: var(--text-muted); font-size: 0.75rem; font-weight: 600; text-transform: uppercase; letter-spacing: 0.5px; margin-bottom: 8px; }
.dlp-grid { display: flex; flex-wrap: wrap; gap: 8px; }
.dlp-option {
  display: flex; flex-direction: column; align-items: flex-start;
  padding: 12px 16px; border-radius: 12px;
  border: 2px solid var(--border-default); background: var(--bg-surface);
  cursor: pointer; font-family: inherit; transition: border-color 0.2s;
}
.dlp-option:active { border-color: var(--accent-primary); }
.dlp-option-label { color: var(--text-primary); font-size: 0.9rem; font-weight: 600; }
.dlp-option-cost { color: var(--text-muted); font-size: 0.75rem; margin-top: 2px; }
.dlp-option-small { padding: 8px 12px; }
.dlp-option-small .dlp-option-label { font-size: 0.8rem; }
.dlp-dont-know {
  display: block; width: 100%; padding: 12px; margin-top: 16px;
  background: none; border: none; color: var(--text-muted);
  font-size: 0.85rem; cursor: pointer; font-family: inherit;
  text-decoration: underline;
}
.dlp-fallback { margin-top: 12px; }
.dlp-fallback p { color: var(--text-secondary); font-size: 0.9rem; margin-bottom: 12px; }
```

- [ ] **Step 3: Wire into ChooseQuestsFlow**

In `src/flows/ChooseQuestsFlow.jsx`, add a `DREAM_LOCATION` step before `INTRO`:

```javascript
// Add to STEPS object (line ~18)
const STEPS = {
  DREAM_LOCATION: 'dream_location',  // NEW
  INTRO: 'intro',
  SELECT: 'select',
  // ... rest unchanged
}

// Add state (near other useState calls ~line 35)
const [dreamLocation, setDreamLocation] = useState(null)

// Change initial step (where step is initialized, ~line 55)
// From: const [step, setStep] = useState(STEPS.INTRO)
// To:
const [step, setStep] = useState(STEPS.DREAM_LOCATION)

// Add the screen render (before the INTRO render block, ~line 400)
if (step === STEPS.DREAM_LOCATION) {
  return (
    <div className="cqf">
      <DreamLocationPicker onSelect={(key) => {
        setDreamLocation(key)
        // Persist via saveSession (same mechanism VoiceStemFlow uses)
        // VoiceStemFlow's saveSession writes to localStorage key 'voice_stems_session'
        // ChooseQuestsFlow runs inside VoiceStemFlow, so import and call saveSession:
        import('../../flows/VoiceStemFlow').catch(() => {})
        // Actually — saveSession is a module-level function, not exported.
        // Simpler: write to localStorage directly using the SAME key VoiceStemFlow uses.
        try {
          const STORAGE_KEY = 'voice_stems_session'
          const existing = JSON.parse(localStorage.getItem(STORAGE_KEY) || '{}')
          existing.dreamLocation = key
          localStorage.setItem(STORAGE_KEY, JSON.stringify(existing))
        } catch { /* non-fatal */ }
        // Also save to Supabase user profile for persistence across devices
        if (user?.id) {
          supabase.from('user_stage_progress').upsert({
            user_id: user.id,
            dream_location: key,
          }, { onConflict: 'user_id' }).then(() => {})
        }
        goTo(STEPS.INTRO)
      }} />
    </div>
  )
}
```

Add the import at the top:
```javascript
import DreamLocationPicker from '../components/DreamLocationPicker'
```

- [ ] **Step 4: Test dream location picker**

Run dev server (`npm run dev`), navigate to `/choose-quests`. Verify:
1. Dream location screen appears first
2. Tapping a location advances to the intro screen
3. "I don't know yet" shows fallback with current location question

- [ ] **Step 5: Commit**

```bash
git add src/components/DreamLocationPicker.jsx src/components/DreamLocationPicker.css src/flows/ChooseQuestsFlow.jsx
git commit -m "feat: add dream location picker as step 0 of Choose Quests"
```

---

### Task 3: Earning Preview on AI-Suggested Paths

**Files:**
- Create: `src/components/EarningPreviewCard.jsx`
- Create: `src/components/EarningPreviewCard.css`
- Modify: `src/flows/ChooseQuestsFlow.jsx` — enrich paths after AI returns, show preview in PATHS_REVIEW

**Interfaces:**
- Consumes: `getEarningPreview(domeNodeIds, locationKey)` from `earningBandEngine.js`, `dreamLocation` from Task 2 state
- Produces: Visual earning data on each AI-suggested path card. No new data stored yet (preview only).

- [ ] **Step 1: Create EarningPreviewCard component**

```jsx
// src/components/EarningPreviewCard.jsx
import './EarningPreviewCard.css'

/**
 * Compact earning preview shown on each AI-suggested path in Choose Quests.
 * Shows ranges (not point estimates) because industry hasn't been refined yet.
 */
export default function EarningPreviewCard({ preview, locationLabel }) {
  if (!preview) return null

  const { soiRange, employedRange, profitablePctRange, gate, startup, businessType, coversLocation, hasBlended } = preview

  const gateLabel = gate === 'none' ? 'No degree needed' : gate === 'soft' ? 'Degree helpful but not required' : 'Qualification required'
  const typeLabel = businessType === 'service' ? 'Service business' : businessType === 'asset' ? 'Asset business (needs capital)' : 'Hybrid business'

  const formatK = (n) => {
    if (n == null) return '?'
    return n >= 1000 ? `$${Math.round(n / 1000)}K` : `$${n}`
  }

  return (
    <div className="epc">
      {soiRange && (
        <div className="epc-row">
          <span className="epc-label">Self-starter:</span>
          <span className="epc-value">{formatK(soiRange.low)}-{formatK(soiRange.high)} net/yr</span>
        </div>
      )}
      {employedRange && (
        <div className="epc-row">
          <span className="epc-label">Or get hired:</span>
          <span className="epc-value">{formatK(employedRange.low)}-{formatK(employedRange.high)}/yr</span>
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
          Covers {locationLabel}: {coversLocation.coveredBySoiHigh
            ? 'refine after you define your angle'
            : coversLocation.coveredByEmployed
              ? 'tight as self-starter, yes if employed'
              : 'challenging'
          }
        </div>
      )}
      {hasBlended && (
        <div className="epc-caveat">Range depends on how you position it</div>
      )}
    </div>
  )
}
```

- [ ] **Step 2: Create CSS**

```css
/* src/components/EarningPreviewCard.css */
.epc { padding: 10px 0 4px; border-top: 1px solid var(--border-light); margin-top: 8px; }
.epc-row { display: flex; justify-content: space-between; align-items: center; padding: 2px 0; font-size: 0.8rem; }
.epc-label { color: var(--text-muted); }
.epc-value { color: var(--text-primary); font-weight: 600; }
.epc-row-muted { color: var(--text-muted); font-size: 0.75rem; justify-content: flex-start; }
.epc-tags { display: flex; flex-wrap: wrap; gap: 4px; margin-top: 6px; }
.epc-tag {
  font-size: 0.65rem; padding: 2px 8px; border-radius: 4px;
  background: var(--bg-muted); color: var(--text-secondary); font-weight: 500;
}
.epc-gate-none { background: rgba(34,197,94,0.1); color: var(--color-success); }
.epc-gate-soft { background: rgba(251,191,36,0.1); color: var(--color-warning); }
.epc-gate-hard { background: rgba(239,68,68,0.1); color: var(--color-danger); }
.epc-covers { font-size: 0.75rem; margin-top: 6px; padding: 4px 8px; border-radius: 6px; }
.epc-covers-yes { background: rgba(34,197,94,0.06); color: var(--color-success); }
.epc-covers-no { background: rgba(251,191,36,0.06); color: var(--color-warning); }
.epc-caveat { font-size: 0.7rem; color: var(--text-faint); font-style: italic; margin-top: 4px; }
```

- [ ] **Step 3: Enrich paths with earning preview in ChooseQuestsFlow**

After the AI returns paths (in the `callAI` function or `proceedFromProjects`), add earning data to each path. Find where `paths` state is set after AI processing (~line 160-195):

```javascript
// After paths are set from AI response, enrich with earning preview
// Add this import at top:
import { getEarningPreview } from '../lib/earningBandEngine'
import EarningPreviewCard from '../components/EarningPreviewCard'

// In the path processing section, after setPaths(aiPaths):
// Enrich each path with earning preview using its drawsFrom dome IDs
const enrichedPaths = aiPaths.map(path => {
  const domeIds = (path.drawsFrom || [])
    .map(label => {
      // Find dome ID by label match
      const exp = [...pathActivities, ...passions].find(e => e.label.toLowerCase() === label.toLowerCase())
      return exp?.id
    })
    .filter(Boolean)
  return {
    ...path,
    earningPreview: domeIds.length ? getEarningPreview(domeIds, dreamLocation) : null,
  }
})
setPaths(enrichedPaths)
```

- [ ] **Step 4: Render EarningPreviewCard in PATHS_REVIEW**

In the PATHS_REVIEW render section (~line 706), inside each path card, add the preview below the projects list:

```jsx
{/* Add after the projects section, inside the path card div (~line 740) */}
{path.earningPreview && (
  <EarningPreviewCard
    preview={path.earningPreview}
    locationLabel={LIVING_COSTS[dreamLocation]?.label}
  />
)}
```

Add the import:
```javascript
import { LIVING_COSTS } from '../data/livingCosts'
```

- [ ] **Step 5: Add "We'll refine these numbers" note below the path list**

After the paths list in PATHS_REVIEW, before the save button:

```jsx
<p className="cqf-refine-note">
  We'll refine these numbers after you define your unique angle.
</p>
```

Add CSS:
```css
/* Add to ChooseQuestsFlow.css */
.cqf-refine-note { color: #888; font-size: 0.8rem; text-align: center; margin: 12px 0; font-style: italic; }
```

- [ ] **Step 5b: Store dome_node_ids on quest creation**

In ChooseQuestsFlow's save handler (where `supabase.from('quests').insert(...)` is called, ~line 281), add `dome_node_ids` to the insert payload:

```javascript
// In the quest insert (~line 281), add:
dome_node_ids: domeIds, // The dome IDs collected in the enrichment step above
dream_location: dreamLocation,
```

This ensures VoiceStemFlow can look up the correct crosswalk nodes for the Economics Screen later.

- [ ] **Step 6: Test earning preview**

Run dev server, go through Choose Quests flow. After AI suggests paths, verify:
1. Each path card shows self-starter range, employed range, profitability, gate, business type
2. Location threshold shows correctly based on dream location selection
3. Paths without matching dome data gracefully show no preview

- [ ] **Step 7: Commit**

```bash
git add src/components/EarningPreviewCard.jsx src/components/EarningPreviewCard.css src/flows/ChooseQuestsFlow.jsx src/flows/ChooseQuestsFlow.css
git commit -m "feat: earning preview on AI-suggested paths in Choose Quests"
```

---

### Task 4a: Economics Screen Component (Q1-Q4)

**Files:**
- Create: `src/components/EconomicsScreen.jsx`
- Create: `src/components/EconomicsScreen.css`

**Interfaces:**
- Consumes: `getLadderForExperience()`, `computePersonalisedEstimate()` from `earningBandEngine.js`
- Produces: `onComplete({ pathType, credentialStatus, businessModel, deliveryFrequency, earningEstimateLow, earningEstimateHigh })` callback. Standalone component, no VoiceStemFlow wiring yet.

- [ ] **Step 1: Create EconomicsScreen component**

```jsx
// src/components/EconomicsScreen.jsx
import { useState, useMemo } from 'react'
import { getLadderForExperience, computePersonalisedEstimate } from '../lib/earningBandEngine'
import './EconomicsScreen.css'

const FREQUENCY_OPTIONS = {
  employed: { label: 'How many days per week?', options: ['1', '2', '3', '4', '5'] },
  per_session: { label: 'How many sessions per week?', options: ['1x', '2-3x', '4-5x', 'full_time'] },
  group_program: { label: 'How many sessions per week?', options: ['1x', '2-3x', '4-5x', 'full_time'] },
  content: { label: "What's your audience size?", options: ['1K', '10K', '100K'] },
  digital_product: { label: 'How many sales per month?', options: ['10', '50', '100', '500'] },
  membership: { label: 'How many members?', options: ['10', '50', '100', '500'] },
  live_events: { label: 'How many per year?', options: ['2', '4', '6', '12'] },
  retreat: { label: 'How many per year?', options: ['2', '4', '6', '12'] },
  certification: { label: 'How many trainees per year?', options: ['5', '10', '20', '50'] },
}

export default function EconomicsScreen({
  questLabel,
  domeId,
  locationKey,
  locationLabel,
  crosswalkNode,
  onComplete,
}) {
  const [step, setStep] = useState(0) // 0=Q1, 1=Q2, 2=Q3, 3=Q4, 4=result
  const [pathType, setPathType] = useState(null)
  const [credentialStatus, setCredentialStatus] = useState(null)
  const [businessModel, setBusinessModel] = useState(null)
  const [frequency, setFrequency] = useState(null)

  // Check if Q2 (credential) needs to show
  const needsCredentialCheck = crosswalkNode?.easiest_entry?.gate && crosswalkNode.easiest_entry.gate !== 'none'

  // Get ladder rungs for this experience
  const ladderRungs = useMemo(
    () => domeId ? getLadderForExperience(domeId) : [],
    [domeId]
  )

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
            <button className="vs-econ-option econ-option-muted" onClick={() => { setPathType('unsure'); setStep(needsCredentialCheck ? 1 : 2) }}>
              I don't know yet
            </button>
          </div>
        </div>
      </div>
    )
  }

  // Q2: Credential Check (conditional)
  if (step === 1) {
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
          <h2 className="vs-econ-title">Where are you on the ladder?</h2>
          <p className="vs-econ-desc">Each rung builds on the one below. You climb it, you don't skip it.</p>
          <div className="vs-econ-ladder">
            {ladderRungs.map((rung, i) => (
              <button
                key={rung.id}
                className={`econ-rung ${businessModel === rung.id ? 'econ-rung-selected' : ''}`}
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
                className="vs-econ-option econ-option-compact"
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

  // Result
  if (step === 4 && estimate) {
    return (
      <div className="vs-econ">
        <div className="vs-econ-container">
          <div className="vs-econ-label">{questLabel}</div>
          <h2 className="vs-econ-title">Your earning estimate</h2>

          <div className="vs-econ-result">
            <div className="vs-econ-result-main">
              ${estimate.annualLow.toLocaleString()} - ${estimate.annualHigh.toLocaleString()}/yr
            </div>
            <div className="vs-econ-result-formula">{estimate.formula}</div>

            {estimate.coversLocation && (
              <div className={`econ-covers ${estimate.coversLocation.covered ? 'econ-covers-yes' : 'econ-covers-no'}`}>
                {locationLabel}: ${estimate.coversLocation.threshold.toLocaleString()}/yr
                {estimate.coversLocation.covered ? ' ✓ covered' : ' ✗ below threshold'}
              </div>
            )}

            {estimate.ladderPosition && (
              <div className="vs-econ-ladder-pos">
                You are here: {estimate.ladderPosition.label}
                {estimate.nextRung && (
                  <span className="vs-econ-next-rung"> → heading to {estimate.nextRung.label}</span>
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
```

- [ ] **Step 2: Create CSS**

```css
/* src/components/EconomicsScreen.css */
.econ { min-height: 100vh; display: flex; align-items: flex-start; justify-content: center; padding: 60px 24px 100px; }
.vs-econ-container { max-width: 480px; width: 100%; }
.vs-econ-label { color: var(--text-muted); font-size: 0.75rem; font-weight: 600; text-transform: uppercase; letter-spacing: 0.5px; margin-bottom: 4px; }
.vs-econ-title { color: var(--text-primary); font-size: 1.3rem; font-weight: 800; margin: 0 0 8px; }
.vs-econ-desc { color: var(--text-secondary); font-size: 0.9rem; margin: 0 0 20px; }
.vs-econ-options { display: flex; flex-direction: column; gap: 10px; }
.vs-econ-option {
  display: flex; flex-direction: column; align-items: flex-start;
  padding: 14px 18px; border-radius: 12px;
  border: 2px solid var(--border-default); background: var(--bg-surface);
  cursor: pointer; font-family: inherit; transition: border-color 0.2s; text-align: left;
}
.vs-econ-option:active { border-color: var(--accent-primary); }
.vs-econ-option strong { color: var(--text-primary); font-size: 0.95rem; }
.vs-econ-option span { color: var(--text-muted); font-size: 0.8rem; margin-top: 2px; }
.vs-econ-option-muted { border-color: var(--border-light); }
.vs-econ-option-muted strong { color: var(--text-muted); }
.vs-econ-option-compact { flex-direction: row; justify-content: center; padding: 12px; }
.vs-econ-option-compact strong { font-size: 1rem; }

/* Ladder */
.vs-econ-ladder { display: flex; flex-direction: column-reverse; gap: 0; }
.vs-econ-rung {
  display: flex; align-items: flex-start; gap: 12px;
  padding: 12px 14px; border: 2px solid var(--border-default); border-bottom: none;
  background: var(--bg-surface); cursor: pointer; font-family: inherit;
  text-align: left; transition: border-color 0.2s;
}
.vs-econ-rung:first-child { border-bottom: 2px solid var(--border-default); border-radius: 0 0 12px 12px; }
.vs-econ-rung:last-child { border-radius: 12px 12px 0 0; }
.vs-econ-rung:active, .vs-econ-rung-selected { border-color: var(--accent-primary); background: rgba(94,23,235,0.04); }
.vs-econ-rung-num { color: var(--text-faint); font-size: 0.75rem; font-weight: 700; min-width: 16px; padding-top: 2px; }
.vs-econ-rung-info { display: flex; flex-direction: column; }
.vs-econ-rung-info strong { color: var(--text-primary); font-size: 0.9rem; }
.vs-econ-rung-deal { color: var(--accent-gold); font-size: 0.75rem; font-weight: 600; }
.vs-econ-rung-desc { color: var(--text-muted); font-size: 0.75rem; margin-top: 2px; }

/* Result */
.vs-econ-result { background: var(--bg-surface); border: 1px solid var(--border-default); border-radius: 14px; padding: 20px; margin-bottom: 20px; }
.vs-econ-result-main { font-size: 1.4rem; font-weight: 800; color: var(--accent-gold); text-align: center; }
.vs-econ-result-formula { font-size: 0.8rem; color: var(--text-muted); text-align: center; margin-top: 4px; }
.vs-econ-covers { font-size: 0.85rem; text-align: center; margin-top: 12px; padding: 8px; border-radius: 8px; }
.vs-econ-covers-yes { background: rgba(34,197,94,0.06); color: var(--color-success); }
.vs-econ-covers-no { background: rgba(239,68,68,0.06); color: var(--color-danger); }
.vs-econ-ladder-pos { font-size: 0.8rem; color: var(--text-secondary); text-align: center; margin-top: 10px; }
.vs-econ-next-rung { color: var(--text-muted); }

.vs-econ-bottom-action {
  position: fixed; bottom: 0; left: 50%; transform: translateX(-50%);
  max-width: 480px; width: 100%; padding: 16px 24px calc(16px + env(safe-area-inset-bottom));
  background: var(--bg-page);
}
.vs-econ-btn-primary {
  width: 100%; padding: 14px; border-radius: 12px; border: none;
  background: var(--gradient-primary); color: var(--text-on-gradient);
  font-size: 1rem; font-weight: 700; cursor: pointer; font-family: inherit;
}
```

- [ ] **Step 3: Commit EconomicsScreen component**

```bash
git add src/components/EconomicsScreen.jsx src/components/EconomicsScreen.css
git commit -m "feat: EconomicsScreen component (Q1-Q4) — standalone, not yet wired"
```

---

### Task 4b: Wire Economics Screen into VoiceStemFlow + DB Migration

**Files:**
- Modify: `src/flows/VoiceStemFlow.jsx` — add `economics` screen between `category_reveal` and `path_definition`

**Interfaces:**
- Consumes: `EconomicsScreen` component from Task 4a, quest data from VoiceStemFlow state
- Produces: Economics data saved to quest in Supabase. Screen flow: category_reveal → economics → path_definition.

- [ ] **Step 1: Wire into VoiceStemFlow**

In `src/flows/VoiceStemFlow.jsx`:

Add the screen state. Find the screen comment block (~line 1316) and add `economics`:
```javascript
// Add to the screen documentation comment:
// * 'economics'       — economics Q1-Q4 (onboarding, after category reveal)
```

Add state for economics data (~line 1367 area):
```javascript
const [economicsData, setEconomicsData] = useState(null)
```

Add the screen transition. In the `CategoryReveal` render block (line ~2647), the `onContinue` handler ultimately calls `setScreen('path_definition')` (line ~2670 for onboarding mode). Change this to go to `economics` first:

```javascript
// At line ~2670, inside the CategoryReveal onContinue handler:
// Find: setScreen('path_definition')
// Replace with: setScreen('economics')
```

This only affects the onboarding path. Workshop mode (`!isOnboarding`) goes to `'nudges'` which is unchanged.

Add the economics screen render (after the category_reveal block, ~line 2668):

```jsx
{/* ECONOMICS SCREEN (after category reveal, before path definition) */}
{screen === 'economics' && (
  <EconomicsScreen
    questLabel={selectedQuestLabel}
    domeId={null /* dome_id not on quest — pass the first dome node from the quest's branch if needed */}
    locationKey={(() => { try { return JSON.parse(localStorage.getItem('voice_stems_session'))?.dreamLocation || 'bali' } catch { return 'bali' } })()}
    locationLabel={(() => { try { const k = JSON.parse(localStorage.getItem('voice_stems_session'))?.dreamLocation; return k ? LIVING_COSTS[k]?.label : 'Bali' } catch { return 'Bali' } })()}
    crosswalkNode={(() => {
      // Look up crosswalk node using dome_node_ids stored on quest (from Task 3)
      // Falls back to branch-based lookup if dome_node_ids not available
      const quest = pathDefQuests[pathDefIndex]
      const domeIds = quest?.dome_node_ids || []
      if (domeIds.length) return lookupData.crosswalk[domeIds[0]] || null
      // Fallback: match by branch
      const branch = quest?.branch?.[0]
      if (!branch) return null
      const match = Object.values(lookupData.crosswalk).find(n => n.dome_branch === branch)
      return match || null
    })()}
    onComplete={async (data) => {
      setEconomicsData(data)
      saveSession({ economicsData: data })
      // Save to quest in DB
      if (pathDefQuests[pathDefIndex]?.id) {
        await supabase.from('quests').update({
          path_type: data.pathType,
          credential_status: data.credentialStatus,
          business_model: data.businessModel,
          delivery_frequency: data.deliveryFrequency,
          earning_estimate_low: data.earningEstimateLow,
          earning_estimate_high: data.earningEstimateHigh,
        }).eq('id', pathDefQuests[pathDefIndex].id)
      }
      setScreen('path_definition')
    }}
  />
)}
```

Add the imports:
```javascript
import EconomicsScreen from '../components/EconomicsScreen'
import lookupData from '../data/earningLookup.json'
import { LIVING_COSTS } from '../data/livingCosts'
```

**Note:** The `dreamLocation` from ChooseQuestsFlow needs to be persisted so VoiceStemFlow can access it. Save it via `saveSession({ dreamLocation })` in ChooseQuestsFlow and read it back in VoiceStemFlow from the session.

- [ ] **Step 4: Add new columns to quests table**

Run this SQL in Supabase SQL editor:

```sql
ALTER TABLE quests ADD COLUMN IF NOT EXISTS path_type text;
ALTER TABLE quests ADD COLUMN IF NOT EXISTS credential_status text;
ALTER TABLE quests ADD COLUMN IF NOT EXISTS business_model text;
ALTER TABLE quests ADD COLUMN IF NOT EXISTS delivery_frequency text;
ALTER TABLE quests ADD COLUMN IF NOT EXISTS earning_estimate_low integer;
ALTER TABLE quests ADD COLUMN IF NOT EXISTS earning_estimate_high integer;
ALTER TABLE quests ADD COLUMN IF NOT EXISTS selected_naics text;
ALTER TABLE quests ADD COLUMN IF NOT EXISTS dream_location text;
ALTER TABLE quests ADD COLUMN IF NOT EXISTS dome_node_ids text[];
```

**Note:** `dome_node_ids` stores the dome experience node IDs that this quest was created from (e.g. `{'sub-breathwork-2015', 'exp-nature-stillness'}`). This is needed for accurate crosswalk lookups. Backfill for existing quests is not critical (they'll use branch-based fallback).

- [ ] **Step 5: Test full flow**

Run dev server, go through full onboarding:
1. Dream location picker shows, select Bali
2. Experience game, then Choose Quests
3. AI suggests paths with earning previews
4. Pick paths, do category stems
5. Category reveal
6. Economics Screen: Q1 (path type) → Q2 (credential, if applicable) → Q3 (ladder) → Q4 (frequency) → result
7. Result shows personalised estimate anchored to Bali
8. Continue to Path Definition

Verify quest has economics data saved in Supabase.

- [ ] **Step 6: Commit**

```bash
git add src/components/EconomicsScreen.jsx src/components/EconomicsScreen.css src/flows/VoiceStemFlow.jsx
git commit -m "feat: economics screen Q1-Q4 in onboarding after category reveal"
```

---

### Task 5: Earning Band on Quest Cards (persistent display)

**Files:**
- Create: `src/components/EarningBand.jsx`
- Create: `src/components/EarningBand.css`
- Modify: `src/components/QuestBoardCard.jsx` — add collapsible earning band section

**Interfaces:**
- Consumes: `computePersonalisedEstimate()` from `earningBandEngine.js`, quest economics fields from DB
- Produces: Visual earning band on each quest card. Collapsible. Editable (re-opens Economics Screen as a modal).

- [ ] **Step 1: Create EarningBand component**

```jsx
// src/components/EarningBand.jsx
import { useMemo, useState } from 'react'
import { computePersonalisedEstimate } from '../lib/earningBandEngine'
import { LIVING_COSTS } from '../data/livingCosts'
import './EarningBand.css'

export default function EarningBand({ quest }) {
  const [expanded, setExpanded] = useState(false)

  const hasEconomics = quest.business_model && quest.delivery_frequency

  const estimate = useMemo(() => {
    if (!hasEconomics) return null
    return computePersonalisedEstimate({
      pathType: quest.path_type,
      businessModel: quest.business_model,
      frequency: quest.delivery_frequency,
      locationKey: quest.dream_location,
      pricingLabel: null, // Could look up from crosswalk if dome_id available
      selectedNaics: quest.selected_naics,
    })
  }, [quest.business_model, quest.delivery_frequency, quest.dream_location, quest.path_type, quest.selected_naics, hasEconomics])

  if (!hasEconomics) {
    return (
      <div className="eb eb-empty">
        <span className="eb-empty-text">Set up economics to see your earning estimate</span>
      </div>
    )
  }

  if (!estimate) return null

  const location = quest.dream_location ? LIVING_COSTS[quest.dream_location] : null

  return (
    <div className="eb" onClick={() => setExpanded(!expanded)}>
      <div className="eb-header">
        <span className="eb-headline">
          ${estimate.annualLow.toLocaleString()} - ${estimate.annualHigh.toLocaleString()}/yr
        </span>
        <span className="eb-toggle">{expanded ? '▾' : '▸'}</span>
      </div>

      {expanded && (
        <div className="eb-detail">
          <div className="eb-formula">{estimate.formula}</div>

          {estimate.coversLocation && location && (
            <div className={`eb-covers ${estimate.coversLocation.covered ? 'eb-yes' : 'eb-no'}`}>
              {location.label}: ${estimate.coversLocation.threshold.toLocaleString()}/yr
              {estimate.coversLocation.covered ? ' ✓' : ' ✗'}
            </div>
          )}

          {estimate.ladderPosition && (
            <div className="eb-ladder">
              {estimate.ladderPosition.label}
              {estimate.nextRung && <span className="eb-next"> → {estimate.nextRung.label}</span>}
            </div>
          )}
        </div>
      )}
    </div>
  )
}
```

- [ ] **Step 2: Create CSS**

```css
/* src/components/EarningBand.css */
.eb { padding: 8px 0; border-top: 1px solid var(--border-light); margin-top: 8px; cursor: pointer; }
.eb-header { display: flex; justify-content: space-between; align-items: center; }
.eb-headline { font-size: 0.85rem; font-weight: 700; color: var(--accent-gold); }
.eb-toggle { color: var(--text-faint); font-size: 0.7rem; }
.eb-detail { margin-top: 8px; }
.eb-formula { font-size: 0.75rem; color: var(--text-muted); }
.eb-covers { font-size: 0.75rem; margin-top: 6px; padding: 4px 8px; border-radius: 6px; }
.eb-yes { background: rgba(34,197,94,0.06); color: var(--color-success); }
.eb-no { background: rgba(239,68,68,0.06); color: var(--color-danger); }
.eb-ladder { font-size: 0.75rem; color: var(--text-secondary); margin-top: 6px; }
.eb-next { color: var(--text-muted); }
.eb-empty { padding: 8px 0; }
.eb-empty-text { font-size: 0.75rem; color: var(--text-faint); font-style: italic; }
```

- [ ] **Step 3: Wire into QuestBoardCard**

In `src/components/QuestBoardCard.jsx`, add the EarningBand inside the expanded card content. Find where the quest card's expanded content renders (look for `{expanded &&` block):

```jsx
// Add import at top:
import EarningBand from './EarningBand'

// Inside the expanded section of the quest card, after the tasks/experiences:
<EarningBand quest={quest} />
```

The `quest` prop already has all the fields we added to the quests table. The component reads `quest.business_model`, `quest.delivery_frequency`, etc.

- [ ] **Step 4: Verify quest select query includes new columns**

`LevelTab.jsx` already uses `.select('*')` (line 172), so the new columns will come through automatically. No code change needed. Verify by logging `quest` in the EarningBand component to confirm the new fields are present after the DB migration.

- [ ] **Step 5: Test quest card earning band**

1. Complete onboarding with Economics Screen
2. Go to Paths tab, expand a quest card
3. Verify earning band shows with correct estimate
4. Verify collapsing/expanding works
5. Test with a quest that has no economics data (should show "Set up economics" prompt)

- [ ] **Step 6: Commit**

```bash
git add src/components/EarningBand.jsx src/components/EarningBand.css src/components/QuestBoardCard.jsx
git commit -m "feat: earning band on quest cards showing personalised estimate"
```

---

### Task 7: Build Verification

**Files:** None new. This task verifies the full build.

- [ ] **Step 1: Run production build**

```bash
npm run build
```

Must pass with no errors. Chunk size warning is expected and acceptable.

- [ ] **Step 2: Test full onboarding flow end-to-end**

Walk through the entire onboarding on dev server:
1. All existing stages (1-3, experience game, signup) still work
2. Dream location picker appears at start of Choose Quests
3. AI-suggested paths show earning previews
4. Category stems still record and process
5. Economics Screen Q1-Q4 appears after category reveal
6. Path Definition still works after economics
7. Avatar generation still works
8. Quest card shows earning band on the Paths tab

- [ ] **Step 3: Test with existing users (no economics data)**

Log in as a user who already has quests (e.g. Huzz's account). Verify:
1. Quest cards render without errors (economics data is null)
2. EarningBand shows "Set up economics" prompt
3. No console errors

- [ ] **Step 4: Verify new DB columns**

```sql
SELECT id, label, path_type, business_model, delivery_frequency, earning_estimate_low, earning_estimate_high, dream_location
FROM quests
ORDER BY created_at DESC
LIMIT 5;
```

New columns should exist. Existing quests should have null values.

- [ ] **Step 5: Commit if any fixes needed**

```bash
git add -A
git commit -m "fix: address issues found in build verification"
```

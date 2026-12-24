# Agent Prompt: Wire Career-Specific Ladders into Economics Screen + Add Ecommerce Ladder

**Purpose:** The Economics Screen (Q3 + Q4) currently shows the generic `moneyModelLadder.js` for all careers. Career-specific ladders already exist in `src/data/careerLadders.js` with 5 ladder types. Wire them in, add a 6th (ecommerce), and ensure all 44 careers display correctly.

---

## Part A: Add Ecommerce Ladder

### A1: Add new rungs to `LADDER_RUNGS` in `src/data/careerLadders.js`

Add these 6 entries to the `LADDER_RUNGS` array (the `content` rung already exists in the pool):

```javascript
{ id: 'marketplace_seller',    label: 'Marketplace Seller',    dealSize: '$15-50/unit' },
{ id: 'own_store',             label: 'Own Store',              dealSize: '$30-80 AOV' },
{ id: 'wholesale',             label: 'Wholesale Accounts',     dealSize: '$200-2K/order' },
{ id: 'production_systemised', label: 'Production Systemised',  dealSize: '$5-15K/mo' },
{ id: 'multi_channel',         label: 'Multi-Channel Brand',    dealSize: '$15-50K/mo' },
{ id: 'brand_owner',           label: 'Brand Owner',            dealSize: '$50K+/mo' },
```

### A2: Add `ecommerce` ladder to `CAREER_LADDERS` in `src/data/careerLadders.js`

```javascript
ecommerce: {
  label: 'Ecommerce Ladder',
  tagline: 'The product is the instrument.',
  description: 'Sell one thing, then build a brand around it.',
  rungs: ['marketplace_seller', 'own_store', 'wholesale', 'production_systemised', 'multi_channel', 'content', 'brand_owner'],
  rungNotes: {
    marketplace_seller: 'Sell on Etsy, Amazon, or at markets. The platform finds buyers.',
    own_store: 'Your own website. You own the customer and the margin.',
    wholesale: 'B2B orders to shops, studios, event companies. Predictable reorders.',
    production_systemised: 'Batch production, assistants, or manufacturing. You stop making every unit.',
    multi_channel: 'DTC + marketplace + wholesale running together. Brand, not just product.',
    content: 'Document the craft, build audience. Unlocks digital products and licensing.',
    brand_owner: 'Manufacturing outsourced, team runs ops. You own the brand.',
  },
  breakpoint: { from: 'wholesale', to: 'production_systemised', insight: 'Stop making every unit yourself. Systemise production or outsource it.' },
},
```

### A3: Remap `ecommerce-maker` in `CAREER_TO_LADDER`

Change line 163:
```javascript
// OLD:
'ecommerce-maker':            'service',
// NEW:
'ecommerce-maker':            'ecommerce',
```

---

## Part B: Wire Career Ladders into Economics Screen

### B1: Accept `careerId` as a prop in EconomicsScreen

`src/components/EconomicsScreen.jsx` already receives `questLabel`, `domeId`, `domeIds`, `locationKey`, `crosswalkNode`, `suggestedNaics`, `onComplete`. Add `careerId` as a new optional prop.

### B2: Use `getLadderForCareer()` when careerId is available

Replace the ladder source (lines 53-56):

**Current:**
```javascript
const ladderRungs = useMemo(
  () => getLadderForExperience(domeId || '__default__'),
  [domeId]
)
```

**New:**
```javascript
import { getLadderForCareer } from '../data/careerLadders'

const ladderRungs = useMemo(() => {
  // Prefer career-specific ladder when careerId is set
  if (careerId) {
    const careerLadder = getLadderForCareer(careerId)
    if (careerLadder) {
      // getLadderForCareer returns rungs as {id, label, dealSize, note}
      // getLadderForExperience returns {id, label, dealSize, description, level}
      // Map to match the shape the Q3 render expects (uses .description and .level)
      return careerLadder.rungs.map((rung, i) => ({
        ...rung,
        description: rung.note || '',
        level: i,
      }))
    }
  }
  // Fallback to generic dome-based ladder (used in VoiceStemFlow onboarding where careerId is null)
  return getLadderForExperience(domeId || '__default__')
}, [careerId, domeId])
```

### B3: Update Q3 to show ladder label + tagline

Compute `careerLadder` once at the top of the component (not inside a `useMemo` since `getLadderForCareer` is a cheap lookup):

```javascript
const careerLadder = careerId ? getLadderForCareer(careerId) : null
```

In the Q3 render (step === 2), replace the hardcoded title/description:
```jsx
<h2 className="vs-econ-title">{careerLadder?.label || 'Where are you on the ladder?'}</h2>
<p className="vs-econ-desc">{careerLadder?.tagline || 'Each rung builds on the one below. You climb it, you don\'t skip it.'}</p>
```

Also show the breakpoint indicator below the ladder, before the closing `</div>`:
```jsx
{careerLadder?.breakpoint && (
  <div className="vs-econ-breakpoint">
    Key shift: {careerLadder.breakpoint.insight}
  </div>
)}
```

Add CSS for `.vs-econ-breakpoint` in `src/components/EconomicsScreen.css`:
```css
.vs-econ-breakpoint {
  margin-top: 12px;
  padding: 8px 12px;
  background: var(--bg-muted);
  border-left: 3px solid var(--accent-gold);
  border-radius: 4px;
  font-size: 0.85rem;
  color: var(--text-secondary);
}
```

### B4: Update Q4 frequency options per rung ID

Current `FREQUENCY_OPTIONS` (line 7-17) is keyed by business model ID. Many career-ladder rung IDs are missing. Replace the entire constant with:

```javascript
const FREQUENCY_OPTIONS = {
  // === Shared across ladders ===
  employed:           { label: 'How many days per week?', options: ['1', '2', '3', '4', '5'] },
  content:            { label: "What's your audience size?", options: ['1K', '10K', '100K'] },
  digital_product:    { label: 'How many sales per month?', options: ['10', '50', '100', '500'] },
  membership:         { label: 'How many members?', options: ['10', '50', '100', '500'] },
  certification:      { label: 'How many trainees per year?', options: ['5', '10', '20', '50'] },

  // === Experience ladder ===
  per_session:        { label: 'How many sessions per week?', options: ['1x', '2-3x', '4-5x', 'full_time'] },
  coaching_package:   { label: 'How many clients at a time?', options: ['1-2', '3-5', '6-10', '10+'] },
  group_program:      { label: 'How many groups per week?', options: ['1x', '2-3x', '4-5x', 'full_time'] },

  // === Service ladder ===
  freelance_project:  { label: 'How many projects per month?', options: ['1', '2-3', '4-5', '6+'] },
  retainer:           { label: 'How many retainer clients?', options: ['1', '2-3', '4-5', '6+'] },
  productized:        { label: 'How many clients per month?', options: ['5', '10', '20', '50'] },
  agency:             { label: 'Monthly revenue target?', options: ['$5K', '$10K', '$20K', '$50K'] },

  // === Event ladder ===
  ticket_event:       { label: 'How many events per year?', options: ['2', '4', '6', '12'] },
  venue_series:       { label: 'How many events per year?', options: ['6', '12', '24', '48'] },

  // === Ecommerce ladder ===
  marketplace_seller:    { label: 'How many sales per month?', options: ['5', '20', '50', '100'] },
  own_store:             { label: 'How many orders per month?', options: ['10', '30', '50', '100'] },
  wholesale:             { label: 'How many wholesale accounts?', options: ['1-2', '3-5', '6-10', '10+'] },
  production_systemised: { label: 'Monthly revenue?', options: ['$5K', '$10K', '$15K', '$20K+'] },
  multi_channel:         { label: 'Monthly revenue?', options: ['$15K', '$25K', '$35K', '$50K+'] },
  brand_owner:           { label: 'Monthly revenue?', options: ['$50K', '$75K', '$100K', '$150K+'] },

  // === Operator ladder ===
  research:           { label: 'How many months of research?', options: ['1-3', '3-6', '6-12', '12+'] },
  first_unit:         { label: 'Monthly revenue?', options: ['$20K', '$40K', '$60K', '$80K'] },
  manager_hired:      { label: 'Monthly revenue?', options: ['$30K', '$50K', '$70K', '$90K'] },
  second_unit:        { label: 'Combined monthly revenue?', options: ['$60K', '$80K', '$100K', '$130K'] },
  multi_unit:         { label: 'Combined monthly revenue?', options: ['$100K', '$200K', '$300K', '$400K'] },
  regional:           { label: 'Combined monthly revenue?', options: ['$300K', '$500K', '$700K', '$1M'] },
  portfolio:          { label: 'Combined monthly revenue?', options: ['$800K', '$1M', '$2M', '$5M'] },

  // === Legacy aliases (keep for backward compat with existing DB values) ===
  live_events:        { label: 'How many per year?', options: ['2', '4', '6', '12'] },
  retreat:            { label: 'How many per year?', options: ['2', '4', '6', '12'] },
}
```

### B5: Pass careerId from the callers

`EconomicsScreen` is rendered in two places:

**A) `src/components/QuestBoardCard.jsx` (line 714)** — quest card tap. The quest object has `career_id`. Add the prop:
```jsx
<EconomicsScreen
  careerId={quest.career_id}
  // ... existing props unchanged
/>
```

**B) `src/flows/VoiceStemFlow.jsx` (line 2812)** — during onboarding. This flow has NO `career_id` concept (confirmed: grep returns 0 matches). The EconomicsScreen will always fall through to the generic dome-based ladder here. **Do NOT modify VoiceStemFlow.** Just ensure the `careerId` prop defaults gracefully to `undefined`/`null` in EconomicsScreen.

### B6: Update `onComplete` payload

The `onComplete` callback (EconomicsScreen line 186) already sends `businessModel` to the parent. When career-specific rungs are used, the rung ID will be e.g. `freelance_project` instead of `per_session`. This is correct — the parent (`QuestBoardCard.jsx` line 726) saves it to `quests.business_model`. No mapping needed, the career-ladder rung ID is the correct value to store.

---

## Part C: Add Earning Formulas for All Rung IDs

`computePersonalisedEstimate()` in `src/lib/earningBandEngine.js` (lines 144-223) has an if/else chain. Here is the full compatibility audit:

### Currently handled (9 rung IDs):
`employed`, `per_session`, `group_program`, `retreat`, `live_events`, `digital_product`, `membership`, `content`, `certification`

### Missing — will silently return $0/$0 (22 rung IDs):

| Ladder | Missing Rung IDs |
|---|---|
| Service (16 careers) | `freelance_project`, `retainer`, `productized`, `agency` |
| Experience (12 careers) | `coaching_package` |
| Event (4 careers) | `ticket_event`, `venue_series` |
| Ecommerce (1 career) | `marketplace_seller`, `own_store`, `wholesale`, `production_systemised`, `multi_channel`, `brand_owner` |
| Operator (1 career) | `research`, `first_unit`, `manager_hired`, `second_unit`, `multi_unit`, `regional`, `portfolio` |

### C1: Add all missing formulas

Add these cases to the if/else chain in `computePersonalisedEstimate()` (after the existing `certification` case at line 203, before the location threshold code at line 206):

```javascript
// === Service ladder ===
} else if (businessModel === 'freelance_project') {
  const projectsPerMonth = parseFloat(frequency) || 2
  annualLow = projectsPerMonth * 500 * 12
  annualHigh = projectsPerMonth * 5000 * 12
  formula = `${projectsPerMonth} projects/month x $500-5,000 x 12 months`
} else if (businessModel === 'retainer') {
  const clients = parseFloat(frequency) || 3
  annualLow = clients * 1000 * 12
  annualHigh = clients * 5000 * 12
  formula = `${clients} retainer clients x $1,000-5,000/month x 12 months`
} else if (businessModel === 'productized') {
  const clientsPerMonth = parseInt(frequency) || 10
  annualLow = clientsPerMonth * 97 * 12
  annualHigh = clientsPerMonth * 497 * 12
  formula = `${clientsPerMonth} clients/month x $97-497 x 12 months`
} else if (businessModel === 'agency') {
  const monthlyStr = (frequency || '$10K').replace(/[$K,+]/g, '')
  const monthly = (parseFloat(monthlyStr) || 10) * 1000
  annualLow = monthly * 12 * 0.6
  annualHigh = monthly * 12 * 0.8
  formula = `${frequency}/month x 12 months (60-80% margin)`

// === Experience ladder ===
} else if (businessModel === 'coaching_package') {
  const activeClients = parseFloat(frequency) || 5
  annualLow = activeClients * 500 * 2
  annualHigh = activeClients * 3000 * 2
  formula = `${activeClients} clients x $500-3,000/package x 2 packages/year`

// === Event ladder ===
} else if (businessModel === 'ticket_event') {
  const eventsPerYear = parseInt(frequency) || 4
  const peoplePerEvent = 30
  annualLow = eventsPerYear * peoplePerEvent * 30
  annualHigh = eventsPerYear * peoplePerEvent * 80
  formula = `${eventsPerYear} events/year x ${peoplePerEvent} people x $30-80`
} else if (businessModel === 'venue_series') {
  const eventsPerYear = parseInt(frequency) || 12
  annualLow = eventsPerYear * 1000
  annualHigh = eventsPerYear * 5000
  formula = `${eventsPerYear} events/year x $1,000-5,000 per event`

// === Ecommerce ladder ===
} else if (businessModel === 'marketplace_seller') {
  const salesPerMonth = parseInt(frequency) || 20
  annualLow = salesPerMonth * 15 * 12
  annualHigh = salesPerMonth * 50 * 12
  formula = `${salesPerMonth} sales/month x $15-50/unit x 12 months`
} else if (businessModel === 'own_store') {
  const ordersPerMonth = parseInt(frequency) || 30
  annualLow = ordersPerMonth * 30 * 12
  annualHigh = ordersPerMonth * 80 * 12
  formula = `${ordersPerMonth} orders/month x $30-80 AOV x 12 months`
} else if (businessModel === 'wholesale') {
  const accounts = parseFloat(frequency) || 5
  // Assume monthly reorders per account
  annualLow = accounts * 200 * 12
  annualHigh = accounts * 2000 * 12
  formula = `${accounts} accounts x $200-2,000/order x 12 months`
} else if (businessModel === 'production_systemised') {
  const monthlyStr = (frequency || '$10K').replace(/[$K,+]/g, '')
  const monthly = (parseFloat(monthlyStr) || 10) * 1000
  annualLow = monthly * 12 * 0.3  // 30% margin (physical goods)
  annualHigh = monthly * 12 * 0.5  // 50% margin
  formula = `${frequency}/month revenue x 12 months (30-50% margin)`
} else if (businessModel === 'multi_channel') {
  const monthlyStr = (frequency || '$25K').replace(/[$K,+]/g, '')
  const monthly = (parseFloat(monthlyStr) || 25) * 1000
  annualLow = monthly * 12 * 0.25  // 25% net margin
  annualHigh = monthly * 12 * 0.45  // 45% net margin
  formula = `${frequency}/month revenue x 12 months (25-45% net margin)`
} else if (businessModel === 'brand_owner') {
  const monthlyStr = (frequency || '$50K').replace(/[$K,+]/g, '')
  const monthly = (parseFloat(monthlyStr) || 50) * 1000
  annualLow = monthly * 12 * 0.2   // 20% owner profit
  annualHigh = monthly * 12 * 0.4   // 40% owner profit
  formula = `${frequency}/month revenue x 12 months (20-40% owner profit)`

// === Operator ladder ===
} else if (businessModel === 'research') {
  annualLow = 0
  annualHigh = 0
  formula = 'Research phase: no revenue yet. Budget for franchise fees + working capital.'
} else if (businessModel === 'first_unit') {
  const monthlyStr = (frequency || '$40K').replace(/[$K,+]/g, '')
  const monthly = (parseFloat(monthlyStr) || 40) * 1000
  annualLow = monthly * 12 * 0.1   // 10% owner profit (operator)
  annualHigh = monthly * 12 * 0.2   // 20% owner profit
  formula = `${frequency}/month revenue x 12 months (10-20% owner profit)`
} else if (['manager_hired', 'second_unit', 'multi_unit', 'regional', 'portfolio'].includes(businessModel)) {
  const monthlyStr = (frequency || '$50K').replace(/[$K,+]/g, '')
  const monthly = (parseFloat(monthlyStr) || 50) * 1000
  annualLow = monthly * 12 * 0.08
  annualHigh = monthly * 12 * 0.18
  formula = `${frequency}/month combined revenue x 12 months (8-18% owner profit)`
}
```

### C2: Fix `ladderPosition` and `nextRung` lookups

Lines 148-152 search `MONEY_MODEL_LADDER` which won't find career-specific rung IDs. Import `LADDER_RUNGS` from `careerLadders.js` as fallback:

```javascript
import { LADDER_RUNGS } from '../data/careerLadders'

// Replace lines 148-152:
const rung = MONEY_MODEL_LADDER.find(r => r.id === businessModel)
  || LADDER_RUNGS.find(r => r.id === businessModel)
// nextRung lookup is cosmetic (shows "next step" in result screen).
// For career-specific rungs it requires knowing the full ladder sequence,
// so only compute it for the generic ladder. Career-specific gets null.
const rungIndex = MONEY_MODEL_LADDER.findIndex(r => r.id === businessModel)
const nextRung = rungIndex >= 0 && rungIndex < MONEY_MODEL_LADDER.length - 1
  ? MONEY_MODEL_LADDER[rungIndex + 1]
  : null
```

### C3: `parseFrequency` helper compatibility

The existing `parseFrequency` helper (find it in `earningBandEngine.js`, used at line 167) converts strings like `'2-3x'` and `'full_time'` to numbers. The new frequency options include strings like `'2-3'`, `'1-2'`, `'3-5'`, `'6-10'`, `'10+'`, `'6+'`, `'$5K'`, `'$20K+'`. The new formulas above use `parseFloat`/`parseInt` directly instead of `parseFrequency`, so no changes are needed to the helper. Just ensure it isn't broken by the new frequency values if it's called elsewhere.

---

## Compatibility Audit: All 44 Careers

Every career ID maps to a ladder type via `CAREER_TO_LADDER`. After these changes, here's the full coverage:

| Ladder Type | # Careers | Rung IDs | All in FREQUENCY_OPTIONS? | All in computeEstimate? |
|---|---|---|---|---|
| Service | 16 | employed, freelance_project, retainer, productized, content, digital_product, agency | Yes (after B4) | Yes (after C1) |
| Experience | 12 | employed, per_session, coaching_package, group_program, content, membership, certification | Yes (after B4) | Yes (after C1) |
| Creator | 13 | content, digital_product, coaching_package, membership, certification | Yes (already + B4) | Yes (already + C1) |
| Event | 4 | employed, ticket_event, venue_series, content, membership, certification | Yes (after B4) | Yes (after C1) |
| Ecommerce | 1 | marketplace_seller, own_store, wholesale, production_systemised, multi_channel, content, brand_owner | Yes (after B4) | Yes (after C1) |
| Operator | 1 | research, first_unit, manager_hired, second_unit, multi_unit, regional, portfolio | Yes (after B4) | Yes (after C1) |

**Total: 47 careers across 6 ladder types. All rung IDs covered in both FREQUENCY_OPTIONS and computePersonalisedEstimate.**

Careers without a `career_id` set (new users, onboarding) will continue to see the generic `moneyModelLadder.js` via the `getLadderForExperience` fallback. No regression.

---

## Known Issue: Ecommerce Playbook Mismatch (DO NOT FIX IN THIS PR)

The `ecommerce-maker` playbook (`src/data/rungPlaybooks/ecommerce-maker.json`) still contains **service ladder** rung transitions (`employed → freelance_project → retainer → productized → content → digital_product → agency`). After this change, the Economics Screen will show ecommerce ladder rungs (`marketplace_seller → own_store → wholesale → ...`) but the game milestone seeding (`ambitionService.js` → `seedPlaybookTasks`) will still use the old service transitions from the JSON.

This is acceptable for now because:
- The playbook tasks are generic business actions, not rung-ID-dependent UI
- `seedPlaybookTasks` looks up transitions by key (`0_to_1`, `1_to_2`), not by rung ID
- The mismatch only affects ecommerce-maker (1 of 44 careers)

**Separate follow-up task:** Rewrite `rungPlaybooks/ecommerce-maker.json` to use ecommerce ladder rung IDs (`marketplace_seller`, `own_store`, `wholesale`, etc.) with ecommerce-specific actions, time estimates, and acquisition strategies.

## What NOT to change

- Don't modify `moneyModelLadder.js` (it's the fallback for the onboarding flow)
- Don't remove the fallback to generic ladder (needed when careerId is null)
- Don't rewrite `rungPlaybooks/ecommerce-maker.json` — that's a separate task (see above)
- Don't modify how `quests.business_model` is stored — just ensure the rung ID from the selected ladder is what gets saved
- Don't modify `VoiceStemFlow.jsx` — it has no career_id and uses the generic fallback

## Testing

1. Open `/7-day-challenge` → Paths tab → tap a quest with career_id set
2. Tap the earning band / "Recalculate" button
3. Q3 should show the career-specific ladder rungs:
   - automation-consultant → Service Ladder (employed → freelance_project → retainer → ...)
   - retreat-facilitator → Experience Ladder (employed → per_session → coaching_package → ...)
   - ecommerce-maker → Ecommerce Ladder (marketplace_seller → own_store → wholesale → ...)
   - event-producer → Event Ladder (employed → ticket_event → venue_series → ...)
   - general-content-creator → Creator Ladder (content → digital_product → coaching_package → ...)
4. Q4 should show frequency options matching the selected rung (not the generic ones)
5. Completing should save the career-specific rung ID to `quests.business_model`
6. Earning estimate should be non-zero for all rung IDs (except operator `research`)
7. Test the fallback: open EconomicsScreen via VoiceStemFlow onboarding (no careerId) — should show generic ladder

## Conventions (from CLAUDE.md)

- Never hardcode hex colors — use `var(--token)` from theme-tokens.css
- CSS scoped to parent
- No em dashes in user-facing copy
- Write so a 12 year old would understand

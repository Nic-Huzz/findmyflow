# Agent Prompt: Add "Current Income" Question to Economics Screen

**Purpose:** The Economics Screen computes a theoretical earning estimate but never asks what the user is actually earning. Add a Q5 that asks "What are you earning now from this path?" with rung-appropriate suggested amounts, saving to `income_self_reports`.

**Location:** Economics Screen is shown at `/7-day-challenge` → Paths tab → tap quest card → tap earning band. Code at `src/components/EconomicsScreen.jsx`.

---

## What to Build

### New Q5: "What are you earning now?"

After Q4 (frequency) and before the result screen (step === 4), add a new step (step === 4, shift result to step === 5).

**UX:**
```
About [quest label]

What are you earning from this right now?

[  $___  ]  per month    [USD ▾]

Quick pick (based on your rung):
  [ $0 ]  [ $500 ]  [ $2,000 ]  [ $5,000 ]

This helps us track your real progress, not just estimates.
```

**Rung-based quick pick amounts:** The quick pick buttons should reflect realistic income ranges for the user's selected business model rung. Use the rung's `dealSize` from `LADDER_RUNGS` (in `src/data/careerLadders.js`) to derive sensible monthly amounts:

```javascript
const INCOME_QUICK_PICKS = {
  // Always include $0 as first option
  // === Shared ===
  employed:              [0, 500, 2000, 5000],
  content:               [0, 100, 500, 2000],
  digital_product:       [0, 200, 1000, 5000],
  membership:            [0, 300, 1000, 5000],
  certification:         [0, 1000, 3000, 10000],

  // === Experience ladder ===
  per_session:           [0, 300, 1000, 3000],
  coaching_package:      [0, 500, 2000, 5000],
  group_program:         [0, 500, 2000, 5000],

  // === Service ladder ===
  freelance_project:     [0, 500, 2000, 8000],
  retainer:              [0, 1000, 3000, 10000],
  productized:           [0, 1000, 5000, 15000],
  agency:                [0, 5000, 10000, 30000],

  // === Event ladder ===
  ticket_event:          [0, 300, 1000, 3000],
  venue_series:          [0, 1000, 3000, 8000],

  // === Ecommerce ladder ===
  marketplace_seller:    [0, 200, 500, 1500],
  own_store:             [0, 500, 2000, 5000],
  wholesale:             [0, 1000, 3000, 8000],
  production_systemised: [0, 3000, 8000, 15000],
  multi_channel:         [0, 5000, 15000, 30000],
  brand_owner:           [0, 10000, 30000, 60000],

  // === Operator ladder ===
  research:              [0, 0, 0, 0],
  first_unit:            [0, 3000, 6000, 12000],
  manager_hired:         [0, 3000, 8000, 15000],
  second_unit:           [0, 5000, 12000, 25000],
  multi_unit:            [0, 10000, 25000, 50000],
  regional:              [0, 25000, 50000, 100000],
  portfolio:             [0, 50000, 100000, 250000],
}
```

### Implementation

**Step numbering change in `EconomicsScreen.jsx`:**

Currently: step 0=Q1, 1=Q2, 2=Q3, 3=Q4, 4=result

New: step 0=Q1, 1=Q2, 2=Q3, 3=Q4, **4=Q5 (current income)**, 5=result

Update all `setStep()` calls and `if (step === N)` checks accordingly:
- Q4 frequency buttons (line 224): change `setStep(4)` → `setStep(4)` (stays same, now goes to income Q5)
- Result fallback (line 237): change `if (step === 4 && !estimate)` → `if (step === 5 && !estimate)`
- Result render (line 242): change `if (step === 4 && estimate)` → `if (step === 5 && estimate)`
- Result fallback `onComplete` (line 238): add `currentIncome` and `incomeCurrency` to the payload:
  ```javascript
  onComplete({ pathType, credentialStatus, businessModel, deliveryFrequency: frequency, earningEstimateLow: 0, earningEstimateHigh: 0, careerMatches, currentIncome, incomeCurrency })
  ```
- Result screen `onComplete` (line 411-419): add `currentIncome` and `incomeCurrency` to the payload

**New state variables:**
```javascript
const [currentIncome, setCurrentIncome] = useState(null)   // monthly amount in cents
const [incomeCurrency, setIncomeCurrency] = useState('USD') // currency code
```

**Currency picker:** Reuse the same currencies from `IncomePrompt.jsx`:
```javascript
const CURRENCIES = [
  { code: 'USD', symbol: '$', label: 'USD' },
  { code: 'AUD', symbol: 'A$', label: 'AUD' },
  { code: 'GBP', symbol: '£', label: 'GBP' },
  { code: 'EUR', symbol: '€', label: 'EUR' },
  { code: 'IDR', symbol: 'Rp', label: 'IDR' },
]
```

**Q5 render (step === 4):**
```jsx
if (step === 4) {
  const picks = INCOME_QUICK_PICKS[businessModel] || [0, 500, 2000, 5000]
  const selectedCurrency = CURRENCIES.find(c => c.code === incomeCurrency) || CURRENCIES[0]

  return (
    <div className="vs-econ">
      <div className="vs-econ-container">
        <div className="vs-econ-label">About {questLabel}</div>
        <h2 className="vs-econ-title">What are you earning from this right now?</h2>
        <p className="vs-econ-desc">Your real number, not your goal. $0 is a valid answer.</p>

        <div className="vs-econ-income-input">
          <span className="vs-econ-income-symbol">{selectedCurrency.symbol}</span>
          <input
            type="number"
            inputMode="numeric"
            className="vs-econ-income-field"
            placeholder="0"
            value={currentIncome === null ? '' : currentIncome}
            onChange={e => setCurrentIncome(e.target.value === '' ? null : parseInt(e.target.value))}
            autoFocus
          />
          <span className="vs-econ-income-period">per month</span>
          <select
            className="vs-econ-income-currency"
            value={incomeCurrency}
            onChange={e => setIncomeCurrency(e.target.value)}
          >
            {CURRENCIES.map(c => (
              <option key={c.code} value={c.code}>{c.label}</option>
            ))}
          </select>
        </div>

        <div className="vs-econ-income-picks">
          {picks.map(amount => (
            <button
              key={amount}
              className={`vs-econ-option vs-econ-option-compact ${currentIncome === amount ? 'vs-econ-option-selected' : ''}`}
              onClick={() => setCurrentIncome(amount)}
            >
              {amount === 0 ? '$0' : `${selectedCurrency.symbol}${amount.toLocaleString()}`}
            </button>
          ))}
        </div>

        <button
          className="vs-econ-btn-primary"
          disabled={currentIncome === null}
          onClick={() => setStep(5)}
        >
          Continue
        </button>
      </div>
    </div>
  )
}
```

**Update `onComplete` payload:**

The existing `onComplete` callback (currently at step === 4, moving to step === 5) sends economics data to the parent. Add `currentIncome` and `incomeCurrency`:

```javascript
onComplete({
  pathType,
  credentialStatus,
  businessModel,
  deliveryFrequency: frequency,
  earningEstimateLow: estimate?.annualLow || 0,
  earningEstimateHigh: estimate?.annualHigh || 0,
  careerMatches,
  currentIncome,       // NEW: monthly amount (integer, not cents)
  incomeCurrency,      // NEW: currency code
})
```

**Update the parent (`QuestBoardCard.jsx` line 721-740) to save income:**

After the existing `quests` update, add an `income_self_reports` upsert:

```javascript
onComplete={async (data) => {
  setShowEconomicsModal(false)
  await supabase.from('quests').update({
    path_type: data.pathType,
    credential_status: data.credentialStatus,
    business_model: data.businessModel,
    delivery_frequency: data.deliveryFrequency,
    earning_estimate_low: data.earningEstimateLow,
    earning_estimate_high: data.earningEstimateHigh,
  }).eq('id', quest.id)

  // Save current income to income_self_reports
  // IMPORTANT: income_self_reports has UNIQUE(user_id, month_year) with NO quest_id.
  // If the user fills economics for multiple quests in the same month,
  // we ACCUMULATE rather than overwrite. Read existing, add this quest's amount.
  if (data.currentIncome != null && data.currentIncome > 0) {
    const now = new Date()
    const monthYear = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`

    // Read existing entry for this month
    const { data: existing } = await supabase.from('income_self_reports')
      .select('amount_cents, source')
      .eq('user_id', userId)
      .eq('month_year', monthYear)
      .maybeSingle()

    // Parse existing source to check if this quest already has an entry
    let sources = []
    try { sources = JSON.parse(existing?.source || '[]') } catch { sources = [] }
    // Replace any existing entry for this quest, add new one
    sources = sources.filter(s => s.quest_id !== quest.id)
    sources.push({
      quest_id: quest.id,
      amount: data.currentIncome,
      currency: data.incomeCurrency || 'USD',
      type: 'economics_screen',
    })
    // Total = sum of all quest amounts
    const totalCents = sources.reduce((sum, s) => sum + Math.round((s.amount || 0) * 100), 0)

    await supabase.from('income_self_reports').upsert({
      user_id: userId,
      month_year: monthYear,
      amount_cents: totalCents,
      currency: data.incomeCurrency || 'USD',
      source: JSON.stringify(sources),
    }, { onConflict: 'user_id,month_year' })
  }

  if (onUpdate) onUpdate()
}}

### CSS additions in `EconomicsScreen.css`

```css
/* Income input group */
.vs-econ-income-input {
  display: flex;
  align-items: center;
  gap: 8px;
  margin: 16px 0;
  padding: 12px;
  background: var(--bg-input);
  border: 1px solid var(--border-input);
  border-radius: 10px;
}

.vs-econ-income-symbol {
  font-size: 1.2rem;
  font-weight: 600;
  color: var(--text-primary);
}

.vs-econ-income-field {
  flex: 1;
  border: none;
  background: transparent;
  font-size: 1.4rem;
  font-weight: 600;
  color: var(--text-primary);
  outline: none;
  min-width: 0;
}

.vs-econ-income-field::placeholder {
  color: var(--text-faint);
}

.vs-econ-income-period {
  font-size: 0.85rem;
  color: var(--text-secondary);
  white-space: nowrap;
}

.vs-econ-income-currency {
  background: var(--bg-muted);
  border: 1px solid var(--border-default);
  border-radius: 6px;
  padding: 4px 8px;
  font-size: 0.85rem;
  color: var(--text-primary);
}

.vs-econ-income-picks {
  display: flex;
  gap: 8px;
  flex-wrap: wrap;
  margin-bottom: 16px;
}

.vs-econ-option-selected {
  border-color: var(--accent-primary);
  background: var(--accent-primary-bg);
}

/* vs-econ-btn-primary already exists in EconomicsScreen.css (used on result screen).
   Just add the :disabled state if not already there. */
.vs-econ-btn-primary:disabled {
  opacity: 0.4;
  cursor: not-allowed;
}
```

### Also update VoiceStemFlow caller

`VoiceStemFlow.jsx` renders EconomicsScreen at line 2812 during onboarding. Its `onComplete` handler is at lines 2831-2845. Currently it saves economics data to the quest row and moves to `path_definition` screen. It does NOT handle income.

Add the same income accumulation logic after the existing quest update (line 2842). The quest ID is `pathDefQuests[pathDefIndex]?.id`. The user ID is available via `const { data: { user } } = await supabase.auth.getUser()` or from props — check what the flow already uses.

```javascript
// After the existing quest update at line 2842:
if (data.currentIncome != null && data.currentIncome > 0 && pathDefQuests[pathDefIndex]?.id) {
  const now = new Date()
  const monthYear = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`
  const questId = pathDefQuests[pathDefIndex].id
  const { data: { user } } = await supabase.auth.getUser()
  if (user) {
    const { data: existing } = await supabase.from('income_self_reports')
      .select('amount_cents, source')
      .eq('user_id', user.id)
      .eq('month_year', monthYear)
      .maybeSingle()
    let sources = []
    try { sources = JSON.parse(existing?.source || '[]') } catch { sources = [] }
    sources = sources.filter(s => s.quest_id !== questId)
    sources.push({ quest_id: questId, amount: data.currentIncome, currency: data.incomeCurrency || 'USD', type: 'economics_screen' })
    const totalCents = sources.reduce((sum, s) => sum + Math.round((s.amount || 0) * 100), 0)
    await supabase.from('income_self_reports').upsert({
      user_id: user.id,
      month_year: monthYear,
      amount_cents: totalCents,
      currency: data.incomeCurrency || 'USD',
      source: JSON.stringify(sources),
    }, { onConflict: 'user_id,month_year' })
  }
}
```

---

## What NOT to change

- Don't modify `income_self_reports` table schema (it already has everything needed)
- Don't modify the WeeklyReview income question (it's gated at stage 8+ and may be restored later)
- Don't modify IncomePrompt / DirectionSection (same — gated, may be restored)
- Don't change the earning estimate computation — Q5 is about ACTUAL income, the estimate stays as the theoretical projection

## Testing

1. Open `/7-day-challenge` → Paths tab → tap a quest → tap earning band → "Tap to set up economics" or the existing range
2. Answer Q1-Q4 as before
3. Q5 should appear: "What are you earning from this right now?"
4. Quick pick buttons should match the selected rung's income range
5. Typing a number or tapping a quick pick → Continue → result screen
6. Check `income_self_reports` table: should have a new row with the entered amount

## Conventions (from CLAUDE.md)

- Never hardcode hex colors — use `var(--token)` from theme-tokens.css
- CSS scoped to parent (`.vs-econ-` prefix already established)
- No em dashes in user-facing copy
- Write so a 12 year old would understand

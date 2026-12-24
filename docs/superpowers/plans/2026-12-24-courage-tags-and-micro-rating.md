# Agent Prompt: Auto-Tag Courage Dimensions + Pre-Completion Micro-Rating with Sentence Tiers

**Purpose:** Three connected changes to how courage dimensions work on game tasks:
1. Auto-tag courage dimensions by comparing playbook values against user's current dome (highlight what's outside comfort zone)
2. Show micro-rating BEFORE task completion (not after)
3. Use the sentence-based dimension tiers from `domeDimensions.js` instead of numeric 1-5 taps

---

## Context

Each courage challenge task has `courage_tags` from the career playbook JSON (e.g. `{"people": 3, "money": 0, "business_commitment": 2}`). Currently these are displayed as static pink pills showing dimension names.

Each quest has `current_dimensions` (e.g. `{"people": 4, "money": 5, "vulnerability": 5, ...}`) representing the user's current comfort zone.

Each dimension has qualitative levels in `src/data/domeDimensions.js`. For example, Vulnerability level 3 = "Face on screen: On camera but behind a screen". These should be what the user picks from, not numeric 1-5.

---

## Change 1: Auto-Tag Courage From Dome Comparison

**File:** `src/components/game/PlaybookBadges.jsx`

**Current:** `CourageTags` shows a pill for every dimension with value > 0:
```javascript
if (courage.people > 0) dims.push({ label: 'People', value: courage.people })
```

**New:** Accept `currentDimensions` as a prop. Show the tag only when the action's courage value EXCEEDS the user's current dome level for that dimension. This means the tag = "this will push you."

```jsx
export function CourageTags({ courage, currentDimensions }) {
  if (!courage) return null
  const dims = []
  const current = currentDimensions || {}

  // Show tag when playbook courage value > user's current level
  // If no current dimensions, fall back to showing all non-zero (existing behavior)
  if (courage.people > 0) {
    const isStretch = !current.people || courage.people > current.people
    if (isStretch || !currentDimensions) dims.push({ label: 'People', value: courage.people, stretch: isStretch })
  }
  if (courage.money > 0) {
    const isStretch = !current.money || courage.money > current.money
    if (isStretch || !currentDimensions) dims.push({ label: 'Money', value: courage.money, stretch: isStretch })
  }
  if (courage.business_commitment > 0) {
    const isStretch = !current.business_commitment || courage.business_commitment > current.business_commitment
    if (isStretch || !currentDimensions) dims.push({ label: 'Commitment', value: courage.business_commitment, stretch: isStretch })
  }
  // Also check other dome dimensions if tagged
  if (courage.vulnerability > 0) {
    const isStretch = !current.vulnerability || courage.vulnerability > current.vulnerability
    if (isStretch || !currentDimensions) dims.push({ label: 'Vulnerability', value: courage.vulnerability, stretch: isStretch })
  }
  if (courage.stakes > 0) {
    const isStretch = !current.stakes || courage.stakes > current.stakes
    if (isStretch || !currentDimensions) dims.push({ label: 'Stakes', value: courage.stakes, stretch: isStretch })
  }
  if (courage.rarity > 0) {
    const isStretch = !current.rarity || courage.rarity > current.rarity
    if (isStretch || !currentDimensions) dims.push({ label: 'Rarity', value: courage.rarity, stretch: isStretch })
  }
  if (courage.identity > 0) {
    const isStretch = !current.identity || courage.identity > current.identity
    if (isStretch || !currentDimensions) dims.push({ label: 'Identity', value: courage.identity, stretch: isStretch })
  }
  if (courage.context > 0) {
    const isStretch = !current.context || courage.context > current.context
    if (isStretch || !currentDimensions) dims.push({ label: 'Context', value: courage.context, stretch: isStretch })
  }

  if (dims.length === 0) return null
  // ... render as before, but add a 'stretch' class for visual distinction
}
```

Add CSS for stretch tags — make them brighter/bolder to indicate "this is outside your zone":
```css
.game-quests-courage-tag.stretch {
  background: var(--accent-primary);
  color: var(--text-on-gradient);
}
.game-quests-courage-tag:not(.stretch) {
  opacity: 0.5;
}
```

**Pass `currentDimensions` down from GameQuests:** `CourageTags` is rendered at `GameQuests.jsx` line 617. The selected quest is accessed via `ambition.quests.find(q => q.id === ambition.selectedQuestId)` (see line 274 for the pattern). Compute it once at the top of the component:
```jsx
const selectedQuest = ambition.quests.find(q => q.id === ambition.selectedQuestId)
```
Then pass it:
```jsx
<CourageTags courage={task.courage_tags} currentDimensions={selectedQuest?.current_dimensions} />
```

---

## Change 2: Pre-Completion Micro-Rating

**File:** `src/components/game/MicroRatingModal.jsx` and `src/components/game/GameQuests.jsx`

**Current flow (GameQuests.jsx lines 591-600):**
```javascript
// User taps circle → task completes → THEN micro-rating shows
ambition.toggleTask(task.id).then(() => {
  setMicroRatingTask(task)
})
```

**New flow:** Show micro-rating FIRST, complete AFTER user rates.

Change lines 596-599 to:
```javascript
// For get_paid playbook tasks: show micro-rating BEFORE completion
if (task.source === 'playbook' || task.source === 'business_launch') {
  setMicroRatingTask(task)  // show modal first, don't toggle yet
} else {
  ambition.toggleTask(task.id)  // non-playbook tasks: complete immediately, no rating
}
```

Then update the `MicroRatingModal` onSave handler (lines 902-904) to complete the task AFTER saving ratings:
```javascript
onSave={(taskId, ratings) => {
  ambition.saveDimensionRatings(taskId, ratings)
  ambition.toggleTask(taskId)  // NOW complete the task
  setMicroRatingTask(null)
}}
```

The existing state `microRatingTask` (line 34) and modal render (lines 898-907) stay as-is — just the trigger order changes.

---

## Change 3: Sentence-Based Tiers in Micro-Rating

**File:** `src/components/game/MicroRatingModal.jsx`

**Current:** Shows 5 numeric buttons (1-5) per dimension:
```javascript
const MICRO_DIMENSIONS = [
  { key: 'vulnerability', label: 'Vulnerability', description: 'How exposed did you feel?' },
  { key: 'stakes', label: 'Stakes', description: 'What was at risk?' },
  ...
]
// Renders [1] [2] [3] [4] [5] buttons
```

**New:** Import `DOME_DIMENSIONS` from `src/data/domeDimensions.js`. Use the dimension's `levels` array to show sentence labels instead of numbers.

```javascript
import { DOME_DIMENSIONS, getDimensionById } from '../../data/domeDimensions'

// Remove the hardcoded MICRO_DIMENSIONS array.
// Use DOME_DIMENSIONS directly, filtering to the 5 qualitative ones:
const RATING_DIMENSIONS = ['vulnerability', 'stakes', 'rarity', 'identity', 'context']
```

Replace the numeric buttons with the sentence tiers:

```jsx
{RATING_DIMENSIONS.map(dimId => {
  const dim = getDimensionById(dimId)
  if (!dim) return null
  return (
    <div key={dimId} className="game-quests-micro-dim">
      <div className="game-quests-micro-dim-label">{dim.label}</div>
      <div className="game-quests-micro-dim-options">
        {dim.levels.map(level => (
          <button
            key={level.level}
            className={`game-quests-micro-option${ratings[dimId] === level.level ? ' active' : ''}`}
            onClick={() => setRatings(prev => ({ ...prev, [dimId]: level.level }))}
          >
            <span className="game-quests-micro-option-label">{level.label}</span>
          </button>
        ))}
      </div>
    </div>
  )
})}
```

**Update the modal title** from "Rate this challenge" (or whatever it says) to something like "How far did this push you?"

**CSS for sentence options:** Each level should be a horizontal pill or stacked list, not a row of numbered circles. Since some dimensions have 4 levels and some have 5, use a flex-wrap layout:

```css
.game-quests-micro-dim {
  margin-bottom: 16px;
}

.game-quests-micro-dim-label {
  font-size: 11px;
  font-weight: 600;
  text-transform: uppercase;
  letter-spacing: 0.5px;
  color: var(--text-muted);
  margin-bottom: 6px;
}

.game-quests-micro-dim-options {
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.game-quests-micro-option {
  padding: 8px 12px;
  border-radius: 8px;
  border: 1px solid var(--border-default);
  background: var(--bg-surface);
  color: var(--text-secondary);
  font-size: 13px;
  text-align: left;
  cursor: pointer;
  transition: background 0.15s, border-color 0.15s;
}

.game-quests-micro-option.active {
  border-color: var(--accent-primary);
  background: var(--accent-primary-bg);
  color: var(--text-primary);
}
```

**Also add People, Money, Business Commitment** to the rating dimensions — currently MicroRatingModal only rates 5 of the 8 dimensions. Add all 8:

```javascript
const RATING_DIMENSIONS = ['people', 'money', 'vulnerability', 'stakes', 'rarity', 'identity', 'context', 'business_commitment']
```

**Numeric vs qualitative dimensions:** `people` and `money` are `type: 'numeric'` in domeDimensions.js — they have `tiers` arrays (numbers) not `levels` arrays (sentences).

- `people` tiers: `[1, 10, 50, 100, 250, 500, 1000, 10000]`
- `money` tiers: `[0, 100, 250, 500, 1000, 2500, 5000, 10000, 25000, 50000]`

For numeric dimensions, show the tier values as quick-pick buttons:
```jsx
if (dim.type === 'numeric') {
  // Show tier values as selectable options
  return dim.tiers.map(tier => (
    <button onClick={() => setRatings(prev => ({ ...prev, [dimId]: tier }))}>
      {dimId === 'money' ? `$${tier.toLocaleString()}` : tier.toLocaleString()}
    </button>
  ))
}
```

For `people`, the question from domeDimensions is "How many people participated?" — use `dim.question` as the label.
For `money`, the question is "How much did you ask someone to pay?"

6 qualitative dimensions show sentence tiers, 2 numeric dimensions show number quick-picks. All 8 dimensions rated before task completion.

---

---

## Change 4: Wire CORE "Business Model" Track to Career-Specific Ladder

**Files:** `src/components/game/gameQuestUtils.js`, `src/components/game/GameQuests.jsx`, `src/lib/ambitionService.js`

### 4a: Career-specific labels for Business Model track

Currently `MANUAL_TIER_LABELS` in `gameQuestUtils.js:19` has hardcoded generic labels:
```javascript
'Business model': ['Employed', 'Per Session', 'Group', 'Digital Product'],
```

These should come from the career-specific ladder. The quest object (available in GameQuests) has `career_id`. Use `getLadderForCareer(quest.career_id)` from `src/data/careerLadders.js` to get the actual rung labels.

In `GameQuests.jsx`, where MANUAL_TIER_LABELS is used (search for `tierLabels` or `MANUAL_TIER_LABELS`), override Business model labels when a career ladder is available:

```javascript
import { getLadderForCareer } from '../../data/careerLadders'

// Inside the drill-down render, where tierLabels is computed:
const selectedQuest = ambition.quests.find(q => q.id === ambition.selectedQuestId)
let tierLabels = MANUAL_TIER_LABELS[task.label]

// Override Business model with career-specific rungs
if (task.label === 'Business model' && selectedQuest?.career_id) {
  const ladder = getLadderForCareer(selectedQuest.career_id)
  if (ladder) {
    tierLabels = ladder.rungs.map(r => r.label)
  }
}
```

Also update `tier_thresholds` for Business model — currently `[1, 2, 3, 4]` but career ladders have 5-7 rungs. The thresholds should match the rung count. This requires updating the milestone_task row when career_id is set. Add to the `seedMilestonesForQuest` function in `ambitionService.js`:

```javascript
// After seeding tasks, update Business model thresholds to match career ladder
if (careerId) {
  const ladder = getLadderForCareer(careerId)
  if (ladder) {
    const bmTask = await findTask('get_paid', 'Business model')
    if (bmTask) {
      const thresholds = ladder.rungs.map((_, i) => i + 1)
      await supabase.from('milestone_tasks').update({
        tier_thresholds: thresholds,
      }).eq('id', bmTask.id)
    }
  }
}
```

### 4b: Auto-sync Business Model tier from quest data

When `quests.business_model` is set (via Economics Screen or SQL), the Business model milestone_task `current_tier` should update automatically. Add this to the reinforcement engine in `ambitionService.js`, or add it to the `seedMilestonesForQuest` function:

```javascript
// Sync business model tier from quest data
if (careerId) {
  const ladder = getLadderForCareer(careerId)
  if (ladder) {
    // Find which rung index matches the quest's business_model
    const quest = await supabase.from('quests').select('business_model').eq('id', questId).single()
    const rungIndex = ladder.rungs.findIndex(r => r.id === quest.data?.business_model)
    if (rungIndex >= 0) {
      const bmTask = // find the Business model task for this milestone
      await supabase.from('milestone_tasks').update({
        current_count: rungIndex + 1,
        current_tier: rungIndex + 1,
      }).eq('id', bmTask.id)
    }
  }
}
```

The `findTask` helper already exists in `ambitionService.js` — search for `async function findTask` to find it. It takes milestone_type and label.

### 4c: Rename "Revenue split" to "Income without you"

In `gameQuestUtils.js`, the labels and display name come from `MANUAL_TIER_LABELS` and `MILESTONE_STARTERS` in `ambitionStarters.js`.

Update in `ambitionStarters.js`:
```javascript
// Change label
{ label: 'Income without you', task_type: 'tier', tier_thresholds: [25, 50, 75, 100], gem_value: 10, sort_order: 3 },
```

Update in `gameQuestUtils.js`:
```javascript
// In MANUAL_TRACKS:
'Income without you',  // was 'Revenue split'

// In MANUAL_TIER_LABELS:
'Income without you': ['0% on autopilot', '25% on autopilot', '50% on autopilot', '75%+ on autopilot'],
```

Also update the icon mapping in `ambitionStarters.js` and `trackIcons.jsx` — search for `Revenue split` and replace.

**DB migration needed:** Rename existing milestone_tasks rows:
```sql
UPDATE milestone_tasks SET label = 'Income without you'
WHERE label = 'Revenue split';
```

This is safe because the label is the display text and the unique constraint is `(milestone_id, trunk_type, label)`. Run via Supabase SQL or create a migration file.

---

## What NOT to change

- Don't modify `domeDimensions.js` (source of truth for dimension definitions)
- Don't modify the playbook JSON files (courage values are pre-computed)
- Don't change how `dimension_ratings` is stored in `milestone_tasks` — it's already a JSONB column

## Testing

1. Open `/game` → Quests tab → Get Paid section → BUILD tasks
2. Courage tags should only appear on tasks that EXCEED the quest's `current_dimensions`
3. Tap a playbook task circle → micro-rating modal should appear BEFORE completion
4. Modal should show sentence-based tiers (e.g. "Not visible yet" / "Behind the scenes" / etc.)
5. Tapping "Done" should save ratings AND complete the task
6. After completion, the courage tags should still show (now with the user's actual rating data)
7. CORE section: Business model should show career-specific rung labels (e.g. Experience Ladder rungs for retreat-facilitator)
8. CORE section: Business model tier should auto-populate from `quests.business_model`
9. "Income without you" should replace "Revenue split" with clearer labels

## Conventions (from CLAUDE.md)

- Never hardcode hex colors — use `var(--token)` from theme-tokens.css
- CSS scoped to parent
- No em dashes in user-facing copy
- Write so a 12 year old would understand
- Import dimensions from `src/data/domeDimensions.js`, never redefine inline
- Import ladder data from `src/data/careerLadders.js`, never hardcode rung labels

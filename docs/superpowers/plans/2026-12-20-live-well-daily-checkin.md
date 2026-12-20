# Live Well Daily Check-in Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build a daily check-in for 4 Live Well branches (Movement, Sleep, Bonds, Leisure) inside the Live Well quest's L2 drill-down, with auto-save, history strip, and Home tab wiring.

**Architecture:** New `branch_checkins` table stores one row per branch per day. `LiveWellCheckin` component renders inside GameQuests L2 when the expanded milestone is `live_well` (replacing the standard Tools/Learning/Locks layout). Service layer handles CRUD with debounced auto-save. Home tab bars query today's check-ins instead of using hardcoded placeholders.

**Tech Stack:** React 18, Supabase (PostgreSQL + RLS), CSS custom properties, existing push notification infrastructure (`scheduled-notifications` edge function + `push_subscriptions` table).

**Spec:** `docs/superpowers/specs/2026-12-20-live-well-daily-checkin-design.md`

## Global Constraints

- **Branch:** `feat/ambition-game`. Never commit to `main`.
- **Theme:** All game components use `theme-bioluminescent` class (inherited from GamePage wrapper).
- **CSS scoping:** All new classes prefixed `.game-checkin-`. Never use unprefixed generic classes.
- **Colors:** Use CSS custom properties only. Never hardcode hex in CSS rules. Define component-level tokens on `.game-checkin` for any colors not in theme-tokens (e.g., `--checkin-play-bg: rgba(0, 188, 212, 0.15)`). Live Well accent: `var(--game-cyan)` (defined on `.game-quests` as `#00BCD4`).
- **Copy:** No em dashes. Write so a 12-year-old would understand.
- **Haptics:** `import { hapticLight } from '../../lib/haptics'`
- **Supabase project ID:** `qlwfcfypnoptsocdpxuv`
- **No test framework** in this project. Verify via build + visual inspection.

## NOT in scope

- Nourishment input (Receipt Score, separate spec)
- Regulate check-in (separate build)
- Wearable integrations for Movement/Sleep

---

### Task 1: Database Migration

**Files:**
- Create: `supabase/migrations/20261220000003_branch_checkins.sql`

**Interfaces:**
- Consumes: `auth.users(id)` FK
- Produces: `branch_checkins` table with columns `id`, `user_id`, `branch`, `checkin_date`, `value`, `raw_data`, `created_at`, `updated_at`. UNIQUE constraint on `(user_id, branch, checkin_date)`.

- [ ] **Step 1: Write the migration file**

Create `supabase/migrations/20261220000003_branch_checkins.sql`:

```sql
-- =============================================================================
-- Branch Check-ins: daily readings for the 5 Live Well branches
-- One row per user per branch per day. Value range depends on branch.
-- =============================================================================

CREATE TABLE IF NOT EXISTS branch_checkins (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  branch TEXT NOT NULL CHECK (branch IN ('movement', 'nourishment', 'sleep', 'bonds', 'leisure')),
  checkin_date DATE NOT NULL DEFAULT CURRENT_DATE,
  value NUMERIC,
  raw_data JSONB,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE(user_id, branch, checkin_date)
);

CREATE INDEX IF NOT EXISTS idx_branch_checkins_user_date
  ON branch_checkins(user_id, checkin_date);

ALTER TABLE branch_checkins ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users see own checkins"
  ON branch_checkins FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users insert own checkins"
  ON branch_checkins FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users update own checkins"
  ON branch_checkins FOR UPDATE USING (auth.uid() = user_id);
```

- [ ] **Step 2: Apply via Supabase MCP**

Use `mcp__supabase__apply_migration` with project_id `qlwfcfypnoptsocdpxuv` and name `branch_checkins`.

- [ ] **Step 3: Verify table exists**

```sql
SELECT table_name FROM information_schema.tables
WHERE table_schema = 'public' AND table_name = 'branch_checkins';
```

Expected: 1 row.

- [ ] **Step 4: Commit**

```bash
git add supabase/migrations/20261220000003_branch_checkins.sql
git commit -m "feat: add branch_checkins table for Live Well daily check-in"
```

---

### Task 2: Service Layer

**Files:**
- Create: `src/lib/branchCheckinService.js`

**Interfaces:**
- Consumes: `supabase` client from `'./supabaseClient'`, `branch_checkins` table from Task 1
- Produces: `saveBranchCheckin(userId, branch, value, rawData)` returns `{ data, error }`, `batchSaveBranchCheckins(userId, entries)` returns `{ saved, errors }`, `fetchTodayCheckins(userId)` returns `CheckinRow[]`, `fetchYesterdayCheckins(userId)` returns `CheckinRow[]`, `fetchWeekCheckins(userId)` returns `CheckinRow[]`, `fetchMonthCheckins(userId)` returns `CheckinRow[]`

- [ ] **Step 1: Create the service file**

Create `src/lib/branchCheckinService.js`:

```javascript
// src/lib/branchCheckinService.js
import { supabase } from './supabaseClient'

function daysAgoStr(n) {
  const d = new Date()
  d.setDate(d.getDate() - n)
  return d.toISOString().split('T')[0]
}

function todayStr() { return daysAgoStr(0) }

/**
 * Upsert a single branch check-in for today.
 */
export async function saveBranchCheckin(userId, branch, value, rawData = null) {
  const { data, error } = await supabase
    .from('branch_checkins')
    .upsert({
      user_id: userId,
      branch,
      checkin_date: todayStr(),
      value,
      raw_data: rawData,
      updated_at: new Date().toISOString(),
    }, { onConflict: 'user_id,branch,checkin_date' })
    .select()
    .single()
  return { data, error }
}

/**
 * Batch-save multiple branch check-ins at once (for "Same as yesterday").
 * Saves sequentially to avoid race conditions, fires one round-trip per branch.
 */
export async function batchSaveBranchCheckins(userId, entries) {
  const results = []
  for (const { branch, value, rawData } of entries) {
    const result = await saveBranchCheckin(userId, branch, value, rawData)
    results.push(result)
  }
  return { saved: results.filter(r => !r.error).length, errors: results.filter(r => r.error) }
}

/**
 * Fetch all of today's check-ins for a user (up to 5 rows).
 */
export async function fetchTodayCheckins(userId) {
  const { data } = await supabase
    .from('branch_checkins')
    .select('*')
    .eq('user_id', userId)
    .eq('checkin_date', todayStr())
  return data || []
}

/**
 * Fetch yesterday's check-ins (for "Same as yesterday" feature).
 */
export async function fetchYesterdayCheckins(userId) {
  const { data } = await supabase
    .from('branch_checkins')
    .select('*')
    .eq('user_id', userId)
    .eq('checkin_date', daysAgoStr(1))
  return data || []
}

/**
 * Fetch last 7 days of check-ins for history strip.
 */
export async function fetchWeekCheckins(userId) {
  const { data } = await supabase
    .from('branch_checkins')
    .select('*')
    .eq('user_id', userId)
    .gte('checkin_date', daysAgoStr(6))
    .lte('checkin_date', todayStr())
    .order('checkin_date', { ascending: true })
  return data || []
}

/**
 * Fetch last 30 days of check-ins for correlation analysis.
 */
export async function fetchMonthCheckins(userId) {
  const { data } = await supabase
    .from('branch_checkins')
    .select('*')
    .eq('user_id', userId)
    .gte('checkin_date', daysAgoStr(29))
    .lte('checkin_date', todayStr())
    .order('checkin_date', { ascending: true })
  return data || []
}
```

- [ ] **Step 2: Verify import resolves**

Run `npm run build`.

- [ ] **Step 3: Commit**

```bash
git add src/lib/branchCheckinService.js
git commit -m "feat: add branchCheckinService with single + batch save, day/week/month fetch"
```

---

### Task 3a: LiveWellCheckin CSS + Slider Sections (Movement, Sleep, Bonds)

**Files:**
- Create: `src/components/game/LiveWellCheckin.css`
- Create: `src/components/game/LiveWellCheckin.jsx` (partial: sliders only, no Leisure or history yet)

**Interfaces:**
- Consumes: `saveBranchCheckin`, `fetchTodayCheckins`, `fetchYesterdayCheckins` from Task 2. `hapticLight` from `'../../lib/haptics'`.
- Produces: `<LiveWellCheckin userId={string} />` component (renders Movement, Sleep, Bonds sliders + Nourishment placeholder)

- [ ] **Step 1: Create LiveWellCheckin.css**

All classes prefixed `.game-checkin-`. Define component-level color tokens on `.game-checkin` for any rgba values:

```css
/* LiveWellCheckin.css */

/* Component-level color tokens */
.game-checkin {
  --checkin-cyan: var(--game-cyan, #00BCD4);
  --checkin-cyan-bg: rgba(0, 188, 212, 0.12);
  --checkin-cyan-glow: rgba(0, 188, 212, 0.8);
  --checkin-cyan-glow-soft: rgba(0, 188, 212, 0.6);
  --checkin-cyan-band: rgba(0, 188, 212, 0.3);
  --checkin-play-bg: rgba(0, 188, 212, 0.15);
  --checkin-consumption-bg: rgba(255, 184, 0, 0.15);
  padding: 0 0 32px;
}

/* Section cards */
.game-checkin-section {
  background: var(--bg-surface);
  border: 1px solid var(--border-default);
  border-radius: 12px;
  padding: 16px;
  margin-bottom: 12px;
  position: relative;
}

.game-checkin-section-header {
  font-size: 15px;
  font-weight: 600;
  color: var(--text-primary);
  margin-bottom: 2px;
}

@keyframes game-checkin-save-glow {
  0% { text-shadow: 0 0 12px var(--checkin-cyan-glow); }
  100% { text-shadow: none; }
}

.game-checkin-section-header.glow {
  animation: game-checkin-save-glow 0.6s ease-out forwards;
}

.game-checkin-question {
  font-size: 13px;
  color: var(--text-muted);
  margin-bottom: 12px;
}

/* Sliders */
.game-checkin-slider {
  width: 100%;
  accent-color: var(--checkin-cyan);
  margin: 4px 0;
}

.game-checkin-slider-ends {
  display: flex;
  justify-content: space-between;
  font-size: 11px;
  color: var(--text-faint);
  margin-top: 2px;
}

.game-checkin-reading {
  font-size: 13px;
  color: var(--text-secondary);
  margin-top: 6px;
}

/* Sleep toggle buttons */
.game-checkin-toggle-row {
  display: flex;
  gap: 8px;
  margin-bottom: 12px;
}

.game-checkin-toggle-btn {
  flex: 1;
  padding: 10px;
  border-radius: 8px;
  border: 1.5px solid var(--border-default);
  background: transparent;
  color: var(--text-primary);
  font: inherit;
  font-size: 14px;
  font-weight: 500;
  cursor: pointer;
  transition: all 0.2s;
}

.game-checkin-toggle-btn.active {
  border-color: var(--checkin-cyan);
  background: var(--checkin-cyan-bg);
  color: var(--checkin-cyan);
}

/* Sleep green band overlay */
.game-checkin-sleep-green {
  position: absolute;
  left: 54.5%;
  width: 18.2%;
  height: 4px;
  background: var(--checkin-cyan-band);
  border-radius: 2px;
  top: -20px;
  pointer-events: none;
}

.game-checkin-sleep-band {
  display: flex;
  justify-content: space-between;
  font-size: 11px;
  color: var(--text-faint);
  margin-top: 2px;
  position: relative;
}

/* Nourishment placeholder */
.game-checkin-placeholder {
  border: 1px dashed var(--text-faint);
  border-radius: 12px;
  padding: 20px 16px;
  text-align: center;
  font-size: 13px;
  color: var(--text-faint);
  margin-bottom: 12px;
}

/* "Same as yesterday" button */
.game-checkin-same-btn {
  width: 100%;
  padding: 12px;
  border-radius: 10px;
  border: 1.5px solid var(--border-default);
  background: var(--bg-surface);
  color: var(--text-secondary);
  font: inherit;
  font-size: 14px;
  font-weight: 500;
  cursor: pointer;
  margin-bottom: 16px;
  transition: all 0.2s;
}

.game-checkin-same-btn:active {
  background: var(--bg-surface-hover);
  border-color: var(--checkin-cyan);
}

/* Leisure chips */
.game-checkin-chip-label {
  font-size: 12px;
  color: var(--text-faint);
  margin-bottom: 6px;
  margin-top: 10px;
}

.game-checkin-chip-label:first-of-type {
  margin-top: 0;
}

.game-checkin-chips {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}

.game-checkin-chip {
  padding: 8px 12px;
  border-radius: 8px;
  border: 1.5px solid var(--border-default);
  background: transparent;
  color: var(--text-primary);
  font: inherit;
  font-size: 13px;
  cursor: pointer;
  transition: all 0.2s;
  min-height: 38px;
}

.game-checkin-chip.play-active {
  border-color: var(--checkin-cyan);
  background: var(--checkin-play-bg);
  color: var(--checkin-cyan);
}

.game-checkin-chip.consumption-active {
  border-color: var(--accent-gold);
  background: var(--checkin-consumption-bg);
  color: var(--accent-gold);
}

/* History strip */
.game-checkin-history {
  background: var(--bg-surface);
  border: 1px solid var(--border-default);
  border-radius: 12px;
  padding: 14px 16px;
}

.game-checkin-history-title {
  font-size: 11px;
  font-weight: 600;
  text-transform: uppercase;
  letter-spacing: 1.2px;
  color: var(--text-faint);
  margin-bottom: 10px;
}

.game-checkin-history-row {
  display: flex;
  align-items: center;
  gap: 4px;
  margin-bottom: 6px;
}

.game-checkin-history-row:last-child {
  margin-bottom: 0;
}

.game-checkin-history-label {
  font-size: 11px;
  font-weight: 600;
  color: var(--text-faint);
  width: 14px;
  text-align: right;
  margin-right: 6px;
}

.game-checkin-dot {
  width: 6px;
  height: 6px;
  border-radius: 50%;
  flex-shrink: 0;
}

.game-checkin-dot.filled-good {
  background: var(--checkin-cyan);
}

.game-checkin-dot.filled-bad {
  background: var(--color-danger);
}

.game-checkin-dot.empty {
  border: 1px solid var(--text-faint);
  background: transparent;
}
```

- [ ] **Step 2: Create LiveWellCheckin.jsx (Movement, Sleep, Bonds only)**

Create `src/components/game/LiveWellCheckin.jsx`. No Leisure or history yet (Task 3b adds those).

```jsx
// src/components/game/LiveWellCheckin.jsx
import { useState, useEffect, useRef, useCallback } from 'react'
import { saveBranchCheckin, batchSaveBranchCheckins, fetchTodayCheckins, fetchYesterdayCheckins } from '../../lib/branchCheckinService'
import { hapticLight } from '../../lib/haptics'
import './LiveWellCheckin.css'

export default function LiveWellCheckin({ userId }) {
  const [movement, setMovement] = useState(50)
  const [sleepRested, setSleepRested] = useState(null)
  const [sleepHours, setSleepHours] = useState(7)
  const [bonds, setBonds] = useState(2)
  const [hasCheckedInToday, setHasCheckedInToday] = useState(false)
  const [yesterdayData, setYesterdayData] = useState(null)
  const [loading, setLoading] = useState(true)
  const [glowBranch, setGlowBranch] = useState(null)
  const saveTimers = useRef({})

  // Cleanup pending debounce timers on unmount
  useEffect(() => {
    return () => Object.values(saveTimers.current).forEach(clearTimeout)
  }, [])

  // Load existing data on mount
  useEffect(() => {
    if (!userId) return
    async function load() {
      const [today, yesterday] = await Promise.all([
        fetchTodayCheckins(userId),
        fetchYesterdayCheckins(userId),
      ])
      setYesterdayData(yesterday)
      setHasCheckedInToday(today.length > 0)
      for (const c of today) {
        if (c.branch === 'movement') setMovement(c.value ?? 50)
        if (c.branch === 'sleep') {
          setSleepRested(c.raw_data?.rested ?? null)
          setSleepHours(c.raw_data?.hours ?? 7)
        }
        if (c.branch === 'bonds') setBonds(c.value ?? 2)
      }
      setLoading(false)
    }
    load()
  }, [userId])

  // Debounced save per branch
  const debouncedSave = useCallback((branch, value, rawData) => {
    clearTimeout(saveTimers.current[branch])
    saveTimers.current[branch] = setTimeout(async () => {
      await saveBranchCheckin(userId, branch, value, rawData)
      hapticLight()
      setGlowBranch(branch)
      setTimeout(() => setGlowBranch(null), 600)
      setHasCheckedInToday(true)
    }, 500)
  }, [userId])

  // "Same as yesterday" copies all branches in one batch
  async function copyYesterday() {
    if (!yesterdayData?.length) return
    const entries = yesterdayData
      .filter(c => ['movement', 'sleep', 'bonds'].includes(c.branch))
      .map(c => ({ branch: c.branch, value: c.value, rawData: c.raw_data }))
    await batchSaveBranchCheckins(userId, entries)
    // Restore state from yesterday
    for (const c of yesterdayData) {
      if (c.branch === 'movement') setMovement(c.value ?? 50)
      if (c.branch === 'sleep') {
        setSleepRested(c.raw_data?.rested ?? null)
        setSleepHours(c.raw_data?.hours ?? 7)
      }
      if (c.branch === 'bonds') setBonds(c.value ?? 2)
    }
    hapticLight()
    setHasCheckedInToday(true)
  }

  // Sleep value: proportional (hours-based), not binary. raw_data stores both signals.
  function sleepValue(rested, hours) {
    return rested ? Math.round((hours / 11) * 100) : 0
  }

  // Time-of-day ordering
  const isMorning = new Date().getHours() < 12

  function renderMovement() {
    return (
      <div className="game-checkin-section" key="movement">
        <div className={`game-checkin-section-header${glowBranch === 'movement' ? ' glow' : ''}`}>
          Movement
        </div>
        <div className="game-checkin-question">Was your body moving, or held in one position?</div>
        <input
          type="range" className="game-checkin-slider"
          min="0" max="100" step="1" value={movement}
          onChange={e => { const v = Number(e.target.value); setMovement(v); debouncedSave('movement', v, null) }}
        />
        <div className="game-checkin-slider-ends">
          <span>Mostly one position</span><span>Mostly moving</span>
        </div>
        <div className="game-checkin-reading">
          Reading: {Math.round(movement)}
          {movement < 40 ? ' (mostly held still)' : movement < 70 ? ' (mixed)' : ' (mostly moving)'}
        </div>
      </div>
    )
  }

  function renderSleep() {
    return (
      <div className="game-checkin-section" key="sleep">
        <div className={`game-checkin-section-header${glowBranch === 'sleep' ? ' glow' : ''}`}>
          Sleep
        </div>
        <div className="game-checkin-question">Did you wake rested, without an alarm?</div>
        <div className="game-checkin-toggle-row">
          <button
            className={`game-checkin-toggle-btn${sleepRested === true ? ' active' : ''}`}
            onClick={() => { setSleepRested(true); debouncedSave('sleep', sleepValue(true, sleepHours), { rested: true, hours: sleepHours }) }}
          >Yes</button>
          <button
            className={`game-checkin-toggle-btn${sleepRested === false ? ' active' : ''}`}
            onClick={() => { setSleepRested(false); debouncedSave('sleep', sleepValue(false, sleepHours), { rested: false, hours: sleepHours }) }}
          >No</button>
        </div>
        <div className="game-checkin-question">Hours slept</div>
        <div style={{ position: 'relative' }}>
          <input
            type="range" className="game-checkin-slider"
            min="0" max="11" step="0.5" value={sleepHours}
            onChange={e => {
              const v = Number(e.target.value); setSleepHours(v)
              if (sleepRested !== null) debouncedSave('sleep', sleepValue(sleepRested, v), { rested: sleepRested, hours: v })
            }}
          />
          <div className="game-checkin-sleep-green" />
        </div>
        <div className="game-checkin-sleep-band">
          <span>0</span><span>6 to 8</span><span>11</span>
        </div>
        <div className="game-checkin-reading">{sleepHours} hours</div>
      </div>
    )
  }

  function renderBonds() {
    return (
      <div className="game-checkin-section" key="bonds">
        <div className={`game-checkin-section-header${glowBranch === 'bonds' ? ' glow' : ''}`}>
          Bonds
        </div>
        <div className="game-checkin-question">Hours of real time, in person, with people you know</div>
        <input
          type="range" className="game-checkin-slider"
          min="0" max="8" step="0.5" value={bonds}
          onChange={e => { const v = Number(e.target.value); setBonds(v); debouncedSave('bonds', v, null) }}
        />
        <div className="game-checkin-slider-ends">
          <span>0</span><span>8 or more</span>
        </div>
        <div className="game-checkin-reading">
          {bonds >= 8 ? '8 or more' : String(bonds)} hours today
        </div>
      </div>
    )
  }

  if (loading) {
    return <div className="game-checkin"><div style={{ padding: 24, textAlign: 'center', color: 'var(--text-muted)' }}>Loading...</div></div>
  }

  const sections = isMorning
    ? [renderSleep, renderMovement, renderBonds]
    : [renderMovement, renderBonds, renderSleep]

  return (
    <div className="game-checkin">
      {!hasCheckedInToday && yesterdayData && yesterdayData.length > 0 && (
        <button className="game-checkin-same-btn" onClick={copyYesterday}>Same as yesterday</button>
      )}
      {sections.map(fn => fn())}
      <div className="game-checkin-placeholder">Scan a receipt to score your food (coming soon)</div>
    </div>
  )
}
```

- [ ] **Step 3: Verify**

Run `npm run build`.

- [ ] **Step 4: Commit**

```bash
git add src/components/game/LiveWellCheckin.jsx src/components/game/LiveWellCheckin.css
git commit -m "feat: build LiveWellCheckin — Movement, Sleep, Bonds sliders with auto-save"
```

---

### Task 3b: Leisure Tap-Toggle + History Strip

**Files:**
- Modify: `src/components/game/LiveWellCheckin.jsx` (add Leisure section + history strip)

**Interfaces:**
- Consumes: `fetchWeekCheckins` from Task 2 (add to existing mount fetch)
- Produces: Leisure tap-toggle chips + 7-day history strip rendered below the sliders

- [ ] **Step 1: Add Leisure state + logic**

Add to component:
- State: `leisureActivities` (`{}`, maps activity name to 0/1/2 count)
- Constants (outside component): `PLAY_ACTIVITIES = ['Sport or dance', 'Games with people', 'Made something', 'Long conversation', 'Nap']`, `CONSUMPTION_ACTIVITIES = ['Streaming', 'Scrolling', 'Gaming alone', 'Drinking']`
- `toggleActivity(name)`: cycles count 0→1→2→0, computes `play/consumption/score`, calls `debouncedSave('leisure', score, { play, consumption, activities })`
- `getLeisureScore()`: sums play + consumption from state, returns `{ play, consumption, total }`
- Restore from today's check-in: if `c.branch === 'leisure' && c.raw_data?.activities`, set `leisureActivities`

Render two chip groups:
- "Play and rest" label + chip buttons (class `play-active` when count > 0)
- "Consumption" label + chip buttons (class `consumption-active` when count > 0)
- Show `×2` suffix when count === 2
- Reading line: `Play {play}, Consumption {consumption} (Score: {score})`

- [ ] **Step 2: Add history strip**

Add `weekData` state. Fetch in mount effect: add `fetchWeekCheckins(userId)` to the `Promise.all`.

Pure function (outside component). Note: takes 3 args because sleep needs `rawData.rested`:
```javascript
function isInRange(branch, value, rawData) {
  if (value === null || value === undefined) return null
  if (branch === 'sleep') return rawData?.rested === true // rested is the signal, not hours
  if (branch === 'leisure') return value > 50 // play > consumption
  return null // movement, bonds: no threshold yet, show neutral
}
```

Render after the nourishment placeholder:
- Card with "This week" title
- 4 rows (M, S, B, L), each with 7 dots for the last 7 days
- Each dot: `filled-good` (cyan), `filled-bad` (danger), or `empty` (hollow)
- Build days array: `Array.from({ length: 7 }, (_, i) => daysAgoStr(6 - i))`
- Match each dot to `weekData.find(c => c.branch === key && c.checkin_date === day)`

- [ ] **Step 3: Verify**

Run `npm run build`. Component should render all 4 inputs + placeholder + history strip.

- [ ] **Step 4: Commit**

```bash
git add src/components/game/LiveWellCheckin.jsx
git commit -m "feat: add Leisure tap-toggle chips + 7-day history strip to LiveWellCheckin"
```

---

### Task 4: Wire into GameQuests L2

**Files:**
- Modify: `src/components/game/GameQuests.jsx`

**Interfaces:**
- Consumes: `LiveWellCheckin` from Tasks 3a/3b, `expandedType` already computed in GameQuests (line 215: `const expandedType = expandedMilestone?.milestone_type`)
- Produces: When Live Well is expanded, renders `LiveWellCheckin` instead of Tools/Learning/Locks

- [ ] **Step 1: Add import**

At the top of `GameQuests.jsx`, add:
```javascript
import LiveWellCheckin from './LiveWellCheckin'
```

- [ ] **Step 2: Add conditional L2 rendering**

Find the L2 section: search for `{expandedMilestone && expandedCfg && (` in GameQuests.jsx. Inside that block, after the drill header's closing `</div>`, wrap the existing TOOLS/LEARNING/LOCKS swim sections in a conditional:

```jsx
{expandedType === 'live_well' ? (
  <LiveWellCheckin userId={expandedMilestone.user_id} />
) : (
  <>
    {/* existing TOOLS swim-section */}
    {/* existing LEARNING swim-section */}
    {/* existing LOCKS swim-section */}
  </>
)}
```

The drill header (back button + "Live Well" title in cyan + gem circle) stays for all milestone types. Only the body content changes.

- [ ] **Step 3: Verify**

Run `npm run build`. Navigate to `/game/quests`, tap the Live Well card. Should see the check-in inputs. Tap a per-path card (Be It, etc.) and confirm the standard Tools/Learning/Locks layout still renders.

- [ ] **Step 4: Commit**

```bash
git add src/components/game/GameQuests.jsx
git commit -m "feat: wire LiveWellCheckin into GameQuests L2 for live_well milestone"
```

---

### Task 5: Wire Home Tab Bars to Real Data

**Files:**
- Modify: `src/components/game/GameHome.jsx`

**Interfaces:**
- Consumes: `fetchTodayCheckins` from Task 2
- Produces: Home tab Live Well bars show today's real check-in data instead of hardcoded placeholders

- [ ] **Step 1: Add import**

```javascript
import { fetchTodayCheckins } from '../../lib/branchCheckinService'
```

- [ ] **Step 2: Replace hardcoded bars with fetched data**

Remove the `LIVE_WELL_BARS` constant (line 28, the array with hardcoded M/E/S/B/L objects).

Add state with the same shape as fallback defaults:

```javascript
const [liveWellBars, setLiveWellBars] = useState([
  { label: 'M', height: 4, good: false },
  { label: 'E', height: 4, good: false },
  { label: 'S', height: 4, good: false },
  { label: 'B', height: 4, good: false },
  { label: 'L', height: 4, good: false },
])
```

Add a useEffect that fetches on mount:

```javascript
useEffect(() => {
  if (!userId) return
  fetchTodayCheckins(userId).then(checkins => {
    const BRANCH_MAP = [
      { key: 'movement', label: 'M' },
      { key: 'nourishment', label: 'E' },
      { key: 'sleep', label: 'S' },
      { key: 'bonds', label: 'B' },
      { key: 'leisure', label: 'L' },
    ]
    const bars = BRANCH_MAP.map(b => {
      const c = checkins.find(ci => ci.branch === b.key)
      if (!c || c.value === null) return { label: b.label, height: 4, good: false }
      let height, good
      if (b.key === 'movement') {
        height = Math.max(4, Math.round((c.value / 100) * 28))
        good = false // no researched threshold
      } else if (b.key === 'sleep') {
        // Sleep value is proportional (hours-based), not binary
        height = Math.max(4, Math.round((c.value / 100) * 28))
        good = c.raw_data?.rested === true
      } else if (b.key === 'bonds') {
        height = Math.max(4, Math.round((c.value / 8) * 28))
        good = false // no researched threshold
      } else if (b.key === 'leisure') {
        height = Math.max(4, Math.round((c.value / 100) * 28))
        good = c.value > 50 // play > consumption
      } else {
        height = 4 // nourishment placeholder
        good = false
      }
      return { label: b.label, height, good }
    })
    setLiveWellBars(bars)
  })
}, [userId])
```

- [ ] **Step 3: Update the JSX**

Find `LIVE_WELL_BARS.map(` (line 215) and replace with `liveWellBars.map(`. The `.map()` callback stays the same since the object shape is identical.

- [ ] **Step 4: Verify**

Run `npm run build`. Home tab bars should render at minimum height with no check-in data. After a check-in, switching back to Home re-mounts the component and fetches fresh data.

- [ ] **Step 5: Commit**

```bash
git add src/components/game/GameHome.jsx
git commit -m "feat: wire Home tab Live Well bars to real check-in data"
```

---

### Task 6: Evening Push Notification + Deep Link

**Files:**
- Modify: `supabase/functions/scheduled-notifications/index.ts` (add check-in reminder block)
- Modify: `src/components/game/GameQuests.jsx` (read `open` query param to auto-expand)

**Interfaces:**
- Consumes: `branch_checkins` table, `push_subscriptions` table, existing `send-push-notification` function (expects `{ userId, title, body, url, tag }`)
- Produces: 9pm daily push notification that deep-links to `/game/quests?open=live_well`. GameQuests auto-expands Live Well card from the query param.

- [ ] **Step 1: Add check-in reminder to scheduled-notifications**

Read `supabase/functions/scheduled-notifications/index.ts`. The function already has:
- A `NUDGE_24H` and `FAREWELL_7D` notification constant
- Logic that builds `nudge24hUserIds` and `farewell7dUserIds` arrays
- An `allTargetUserIds` array that combines them
- A `notificationsToSend` array built from subscriptions + notification type
- APNs + Web Push sending loop

Add a third notification type for check-in reminders. Here are the exact changes:

**A) Add the constant** after `FAREWELL_7D` (around line 23):

```typescript
const CHECKIN_REMINDER = {
  title: 'How was today?',
  body: 'Quick check-in on your branches',
  url: '/game/quests?open=live_well',
  tag: 'checkin-reminder',
}
```

**B) Add check-in reminder logic** after the `farewell7dUserIds` loop (after line 77). Gate it to evening hours only (UTC+8, so 12:00-14:00 UTC = 20:00-22:00 Bali time):

```typescript
// Check-in reminders: only in the evening (20:00-22:00 UTC+8 = 12:00-14:00 UTC)
const checkinReminderUserIds: string[] = []
const utcHour = new Date().getUTCHours()
if (utcHour >= 12 && utcHour <= 14) {
  // Find all users with push subscriptions
  const { data: allSubs } = await supabaseClient
    .from('push_subscriptions')
    .select('user_id')
  const allSubUserIds = [...new Set((allSubs || []).map(s => s.user_id))]

  if (allSubUserIds.length > 0) {
    // Count today's check-ins per user
    const today = new Date().toISOString().split('T')[0]
    const { data: checkins } = await supabaseClient
      .from('branch_checkins')
      .select('user_id, branch')
      .eq('checkin_date', today)
      .in('user_id', allSubUserIds)

    const checkinCounts = new Map<string, number>()
    for (const c of (checkins || [])) {
      checkinCounts.set(c.user_id, (checkinCounts.get(c.user_id) || 0) + 1)
    }

    // Users with < 4 branches checked in today
    for (const uid of allSubUserIds) {
      if ((checkinCounts.get(uid) || 0) < 4) {
        checkinReminderUserIds.push(uid)
      }
    }
  }
}
```

**C) Add checkin reminder IDs to `allTargetUserIds`** (around line 79):

Change:
```typescript
const allTargetUserIds = [...nudge24hUserIds, ...farewell7dUserIds]
```
To:
```typescript
const allTargetUserIds = [...new Set([...nudge24hUserIds, ...farewell7dUserIds, ...checkinReminderUserIds])]
```

Use `new Set()` to deduplicate since a user could be in both the inactivity nudge and the check-in reminder lists.

**D) Add checkin reminder to the notification builder** (around line 110). Add after the farewell7dSet:

```typescript
const checkinReminderSet = new Set(checkinReminderUserIds)
```

And in the `for (const sub of subscriptions)` loop, add before the closing brace:

```typescript
      // Check-in reminder (lowest priority, don't send if already getting nudge/farewell)
      if (checkinReminderSet.has(sub.user_id) && !farewell7dSet.has(sub.user_id) && !nudge24hSet.has(sub.user_id)) {
        notificationsToSend.push({ subscription: sub, notification: CHECKIN_REMINDER })
      }
```

**E) Update the console.log** to include check-in count:

```typescript
console.log(`Sending ${notificationsToSend.length} notifications (24h: ${nudge24hUserIds.length}, 7d: ${farewell7dUserIds.length}, checkin: ${checkinReminderUserIds.length})`)
```

- [ ] **Step 2: Add query param handling to GameQuests**

In `GameQuests.jsx`, add `useSearchParams` import from `react-router-dom`. Add a useEffect that reads the `open` param and auto-expands the matching milestone:

```javascript
import { useSearchParams } from 'react-router-dom'

// Inside the component, after milestones is computed:
const [searchParams, setSearchParams] = useSearchParams()

useEffect(() => {
  const openParam = searchParams.get('open')
  if (openParam === 'live_well' && !expandedMilestoneId) {
    // Find the Live Well global milestone
    const liveWellMs = milestones.find(m => m.milestone_type === 'live_well' && !m.quest_id)
    if (liveWellMs) {
      setExpandedMilestoneId(liveWellMs.id)
      searchParams.delete('open')
      setSearchParams(searchParams, { replace: true })
    }
  }
}, [searchParams, milestones, expandedMilestoneId, setSearchParams])
```

- [ ] **Step 3: Verify**

Run `npm run build`. Navigate to `/game/quests?open=live_well`. The Live Well card should auto-expand to the check-in view.

- [ ] **Step 4: Commit**

```bash
git add supabase/functions/scheduled-notifications/index.ts src/components/game/GameQuests.jsx
git commit -m "feat: add evening check-in reminder to scheduled notifications + deep link auto-expand"
```

---

### Task 7: Branch Correlation Insights

**Files:**
- Modify: `src/components/game/LiveWellCheckin.jsx`

**Interfaces:**
- Consumes: `fetchMonthCheckins(userId)` from Task 2 (already created in service layer)
- Produces: 1-2 insight sentences displayed below the history strip when 14+ days of data exist

- [ ] **Step 1: Add pure functions outside the component**

Add these two functions ABOVE the `export default function LiveWellCheckin` line:

```javascript
function pearson(pairs) {
  const n = pairs.length
  let sumX = 0, sumY = 0, sumXY = 0, sumX2 = 0, sumY2 = 0
  for (const [x, y] of pairs) {
    sumX += x; sumY += y; sumXY += x * y; sumX2 += x * x; sumY2 += y * y
  }
  const num = n * sumXY - sumX * sumY
  const den = Math.sqrt((n * sumX2 - sumX * sumX) * (n * sumY2 - sumY * sumY))
  return den === 0 ? 0 : num / den
}

function computeInsights(data) {
  const days = [...new Set(data.map(d => d.checkin_date))]
  if (days.length < 14) return []

  const insights = []
  const branches = ['movement', 'sleep', 'bonds', 'leisure']

  const dayMap = {}
  for (const d of data) {
    if (!dayMap[d.checkin_date]) dayMap[d.checkin_date] = {}
    dayMap[d.checkin_date][d.branch] = d.value
  }

  // Pairwise correlation
  for (let i = 0; i < branches.length; i++) {
    for (let j = i + 1; j < branches.length; j++) {
      const a = branches[i], b = branches[j]
      const pairs = days
        .filter(d => dayMap[d]?.[a] != null && dayMap[d]?.[b] != null)
        .map(d => [dayMap[d][a], dayMap[d][b]])
      if (pairs.length < 10) continue

      const r = pearson(pairs)
      if (Math.abs(r) > 0.3) {
        const aName = a.charAt(0).toUpperCase() + a.slice(1)
        const bName = b.charAt(0).toUpperCase() + b.slice(1)
        if (r > 0) {
          insights.push(`On days you have more ${aName}, your ${bName} tends to be higher too.`)
        } else {
          insights.push(`On days you have more ${aName}, your ${bName} tends to drop.`)
        }
      }
    }
  }

  // Weekday vs weekend patterns
  for (const branch of branches) {
    const weekday = [], weekend = []
    for (const day of days) {
      const v = dayMap[day]?.[branch]
      if (v == null) continue
      const dow = new Date(day).getDay()
      if (dow === 0 || dow === 6) weekend.push(v)
      else weekday.push(v)
    }
    if (weekday.length < 5 || weekend.length < 2) continue
    const wdAvg = weekday.reduce((s, v) => s + v, 0) / weekday.length
    const weAvg = weekend.reduce((s, v) => s + v, 0) / weekend.length
    const delta = Math.abs(wdAvg - weAvg)
    const max = Math.max(wdAvg, weAvg) || 1
    if (delta / max > 0.2) {
      const name = branch.charAt(0).toUpperCase() + branch.slice(1)
      if (wdAvg > weAvg) {
        insights.push(`Your ${name} is higher on weekdays than weekends.`)
      } else {
        insights.push(`Your ${name} is higher on weekends than weekdays.`)
      }
    }
  }

  return insights.slice(0, 2)
}
```

- [ ] **Step 2: Wire into the component**

Add import at top:
```javascript
import { fetchMonthCheckins } from '../../lib/branchCheckinService'
```

Add state: `const [insights, setInsights] = useState([])`

Inside the existing mount `useEffect`'s `load()` function, add after the week data fetch. Gate the month fetch behind a localStorage timestamp so it only runs once per week:

```javascript
// Only compute insights weekly (spec says "recalculate weekly, not on every render")
const INSIGHTS_KEY = `checkin-insights-${userId}`
const INSIGHTS_TTL = 7 * 24 * 60 * 60 * 1000 // 7 days
const cached = localStorage.getItem(INSIGHTS_KEY)
let cachedInsights = null
if (cached) {
  try {
    const parsed = JSON.parse(cached)
    if (Date.now() - parsed.ts < INSIGHTS_TTL) {
      cachedInsights = parsed.insights
    }
  } catch {}
}

if (cachedInsights) {
  setInsights(cachedInsights)
} else {
  const monthData = await fetchMonthCheckins(userId)
  const result = computeInsights(monthData)
  setInsights(result)
  localStorage.setItem(INSIGHTS_KEY, JSON.stringify({ ts: Date.now(), insights: result }))
}
```

- [ ] **Step 3: Render insights below history strip**

After the history strip `</div>`, add:
```jsx
{insights.length > 0 && (
  <div className="game-checkin-section" style={{ marginTop: 12 }}>
    <div className="game-checkin-section-header">Patterns</div>
    {insights.map((text, i) => (
      <div key={i} className="game-checkin-reading">{text}</div>
    ))}
  </div>
)}
```

- [ ] **Step 4: Verify**

Run `npm run build`. Insights won't render until a user has 14+ days of data, but the component should compile and render without errors with zero data.

- [ ] **Step 5: Commit**

```bash
git add src/components/game/LiveWellCheckin.jsx
git commit -m "feat: add branch correlation insights after 14+ days of check-in data"
```

---

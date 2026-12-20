# Live Well Daily Check-in Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build a daily check-in for 4 Live Well branches (Movement, Sleep, Bonds, Leisure) inside the Live Well quest's L2 drill-down, with auto-save, history strip, and Home tab wiring.

**Architecture:** New `branch_checkins` table stores one row per branch per day. `LiveWellCheckin` component renders inside GameQuests L2 when the expanded milestone is `live_well` (replacing the standard Tools/Learning/Locks layout). Service layer handles CRUD with debounced auto-save. Home tab bars query today's check-ins instead of using hardcoded placeholders.

**Tech Stack:** React 18, Supabase (PostgreSQL + RLS), CSS custom properties, existing push notification infrastructure (`send-push-notification` edge function + `push_subscriptions` table).

**Spec:** `docs/superpowers/specs/2026-12-20-live-well-daily-checkin-design.md`

## Global Constraints

- **Branch:** `feat/ambition-game`. Never commit to `main`.
- **Theme:** All game components use `theme-bioluminescent` class (inherited from GamePage wrapper).
- **CSS scoping:** All new classes prefixed `.game-checkin-`. Never use unprefixed generic classes.
- **Colors:** Use CSS custom properties only. Never hardcode hex in CSS rules. Live Well accent: `var(--game-cyan)` (defined on `.game-quests` as `#00BCD4`).
- **Copy:** No em dashes. Write so a 12-year-old would understand.
- **Haptics:** `import { hapticLight } from '../../lib/haptics'`
- **Supabase project ID:** `qlwfcfypnoptsocdpxuv`
- **No test framework** in this project. Verify via build + visual inspection.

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
-- Branch Check-ins — daily readings for the 5 Live Well branches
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
- Produces: `saveBranchCheckin(userId, branch, value, rawData)`, `fetchTodayCheckins(userId)`, `fetchWeekCheckins(userId)`, `fetchYesterdayCheckins(userId)`

- [ ] **Step 1: Create the service file**

Create `src/lib/branchCheckinService.js`:

```javascript
// src/lib/branchCheckinService.js
import { supabase } from './supabaseClient'

function todayStr() {
  return new Date().toISOString().split('T')[0]
}

function yesterdayStr() {
  const d = new Date()
  d.setDate(d.getDate() - 1)
  return d.toISOString().split('T')[0]
}

function weekAgoStr() {
  const d = new Date()
  d.setDate(d.getDate() - 6)
  return d.toISOString().split('T')[0]
}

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
    .eq('checkin_date', yesterdayStr())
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
    .gte('checkin_date', weekAgoStr())
    .lte('checkin_date', todayStr())
    .order('checkin_date', { ascending: true })
  return data || []
}
```

- [ ] **Step 2: Verify import resolves**

Run `npm run build` — should pass with no errors about the new file.

- [ ] **Step 3: Commit**

```bash
git add src/lib/branchCheckinService.js
git commit -m "feat: add branchCheckinService — CRUD for daily check-ins"
```

---

### Task 3: LiveWellCheckin Component

**Files:**
- Create: `src/components/game/LiveWellCheckin.jsx`
- Create: `src/components/game/LiveWellCheckin.css`

**Interfaces:**
- Consumes: `saveBranchCheckin`, `fetchTodayCheckins`, `fetchYesterdayCheckins`, `fetchWeekCheckins` from Task 2. `hapticLight` from `'../../lib/haptics'`.
- Produces: `<LiveWellCheckin userId={string} />` component

This is the largest task. The component renders 4 input sections + nourishment placeholder + 7-day history strip. Each input auto-saves with 500ms debounce.

- [ ] **Step 1: Create LiveWellCheckin.css**

All classes prefixed `.game-checkin-`. Key sections:

```css
/* LiveWellCheckin.css */

.game-checkin {
  padding: 0 0 32px;
}

/* ── Section cards ── */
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
  transition: text-shadow 0.6s ease;
}

.game-checkin-section-header.saved {
  text-shadow: 0 0 8px rgba(0, 188, 212, 0.6);
}

@keyframes game-checkin-save-glow {
  0% { text-shadow: 0 0 12px rgba(0, 188, 212, 0.8); }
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

/* ── Sliders ── */
.game-checkin-slider {
  width: 100%;
  accent-color: var(--game-cyan, #00BCD4);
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

/* ── Sleep toggle buttons ── */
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
  border-color: var(--game-cyan, #00BCD4);
  background: rgba(0, 188, 212, 0.12);
  color: var(--game-cyan, #00BCD4);
}

/* Sleep hours green band — rendered via linear-gradient on the slider track */
.game-checkin-sleep-slider {
  accent-color: var(--game-cyan, #00BCD4);
}

.game-checkin-sleep-band {
  display: flex;
  justify-content: space-between;
  font-size: 11px;
  color: var(--text-faint);
  margin-top: 2px;
  position: relative;
}

.game-checkin-sleep-green {
  position: absolute;
  left: 54.5%;  /* 6/11 */
  width: 18.2%; /* 2/11 */
  height: 4px;
  background: rgba(0, 188, 212, 0.3);
  border-radius: 2px;
  top: -20px;
  pointer-events: none;
}

/* ── Leisure chips ── */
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
  border-color: var(--game-cyan, #00BCD4);
  background: rgba(0, 188, 212, 0.15);
  color: var(--game-cyan, #00BCD4);
}

.game-checkin-chip.consumption-active {
  border-color: var(--accent-gold);
  background: rgba(255, 184, 0, 0.15);
  color: var(--accent-gold);
}

/* ── Nourishment placeholder ── */
.game-checkin-placeholder {
  border: 1px dashed var(--text-faint);
  border-radius: 12px;
  padding: 20px 16px;
  text-align: center;
  font-size: 13px;
  color: var(--text-faint);
  margin-bottom: 12px;
}

/* ── "Same as yesterday" button ── */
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
  border-color: var(--game-cyan, #00BCD4);
}

/* ── History strip ── */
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
  background: var(--game-cyan, #00BCD4);
}

.game-checkin-dot.filled-bad {
  background: var(--color-danger);
}

.game-checkin-dot.empty {
  border: 1px solid var(--text-faint);
  background: transparent;
}
```

- [ ] **Step 2: Create LiveWellCheckin.jsx**

The component structure:

```jsx
// src/components/game/LiveWellCheckin.jsx
import { useState, useEffect, useRef, useCallback } from 'react'
import { saveBranchCheckin, fetchTodayCheckins, fetchYesterdayCheckins, fetchWeekCheckins } from '../../lib/branchCheckinService'
import { hapticLight } from '../../lib/haptics'
import './LiveWellCheckin.css'

// Leisure activity definitions
const PLAY_ACTIVITIES = ['Sport or dance', 'Games with people', 'Made something', 'Long conversation', 'Nap']
const CONSUMPTION_ACTIVITIES = ['Streaming', 'Scrolling', 'Gaming alone', 'Drinking']

// Branch display config
const BRANCHES = [
  { key: 'movement', label: 'M', name: 'Movement' },
  { key: 'sleep', label: 'S', name: 'Sleep' },
  { key: 'bonds', label: 'B', name: 'Bonds' },
  { key: 'leisure', label: 'L', name: 'Leisure' },
]

// Determine if a check-in value is "in range" for history dots
function isInRange(branch, value, rawData) {
  if (value === null || value === undefined) return null
  if (branch === 'sleep') return value > 0 // rested = yes
  if (branch === 'leisure') return value > 50 // play > consumption
  return null // movement, bonds: no threshold yet, show neutral
}

export default function LiveWellCheckin({ userId }) {
  // State for each branch's current value
  const [movement, setMovement] = useState(50)
  const [sleepRested, setSleepRested] = useState(null) // null = not answered, true/false
  const [sleepHours, setSleepHours] = useState(7)
  const [bonds, setBonds] = useState(2)
  const [leisureActivities, setLeisureActivities] = useState({}) // { activityName: 0|1|2 }

  // State for "same as yesterday" and history
  const [yesterdayData, setYesterdayData] = useState(null) // null = loading, [] = no data
  const [hasCheckedInToday, setHasCheckedInToday] = useState(false)
  const [weekData, setWeekData] = useState([])
  const [loading, setLoading] = useState(true)

  // Save glow state per branch
  const [glowBranch, setGlowBranch] = useState(null)

  // Debounce refs
  const saveTimers = useRef({})

  // ── Load existing data on mount ──
  useEffect(() => {
    if (!userId) return
    async function load() {
      const [today, yesterday, week] = await Promise.all([
        fetchTodayCheckins(userId),
        fetchYesterdayCheckins(userId),
        fetchWeekCheckins(userId),
      ])
      setWeekData(week)
      setYesterdayData(yesterday)
      setHasCheckedInToday(today.length > 0)

      // Restore today's values
      for (const c of today) {
        if (c.branch === 'movement') setMovement(c.value ?? 50)
        if (c.branch === 'sleep') {
          setSleepRested(c.raw_data?.rested ?? null)
          setSleepHours(c.raw_data?.hours ?? 7)
        }
        if (c.branch === 'bonds') setBonds(c.value ?? 2)
        if (c.branch === 'leisure' && c.raw_data?.activities) {
          setLeisureActivities(c.raw_data.activities)
        }
      }
      setLoading(false)
    }
    load()
  }, [userId])

  // ── Debounced save ──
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

  // ── "Same as yesterday" ──
  async function copyYesterday() {
    if (!yesterdayData?.length) return
    for (const c of yesterdayData) {
      if (c.branch === 'movement') { setMovement(c.value); debouncedSave('movement', c.value, null) }
      if (c.branch === 'sleep') {
        setSleepRested(c.raw_data?.rested ?? null)
        setSleepHours(c.raw_data?.hours ?? 7)
        debouncedSave('sleep', c.raw_data?.rested ? 100 : 0, c.raw_data)
      }
      if (c.branch === 'bonds') { setBonds(c.value); debouncedSave('bonds', c.value, null) }
      if (c.branch === 'leisure') {
        if (c.raw_data?.activities) setLeisureActivities(c.raw_data.activities)
        debouncedSave('leisure', c.value, c.raw_data)
      }
    }
    hapticLight()
  }

  // ── Leisure helpers ──
  function toggleActivity(name) {
    setLeisureActivities(prev => {
      const current = prev[name] || 0
      const next = (current + 1) % 3
      const updated = { ...prev, [name]: next }

      // Compute score
      let play = 0, consumption = 0
      for (const a of PLAY_ACTIVITIES) play += (updated[a] || 0)
      for (const a of CONSUMPTION_ACTIVITIES) consumption += (updated[a] || 0)
      const total = play + consumption
      const score = total > 0 ? Math.round((play / total) * 100) : null

      debouncedSave('leisure', score, { play, consumption, activities: updated })
      return updated
    })
  }

  function getLeisureScore() {
    let play = 0, consumption = 0
    for (const a of PLAY_ACTIVITIES) play += (leisureActivities[a] || 0)
    for (const a of CONSUMPTION_ACTIVITIES) consumption += (leisureActivities[a] || 0)
    return { play, consumption, total: play + consumption }
  }

  // ── Time-of-day ordering (spec 10.2) ──
  const isMorning = new Date().getHours() < 12

  // Section render functions (defined below, called in time-of-day order)
  function renderMovement() {
    return (
      <div className="game-checkin-section" key="movement">
        <div className={`game-checkin-section-header${glowBranch === 'movement' ? ' glow' : ''}`}>
          Movement
        </div>
        <div className="game-checkin-question">Was your body moving, or held in one position?</div>
        <input
          type="range"
          className="game-checkin-slider"
          min="0" max="100" step="1"
          value={movement}
          onChange={e => {
            const v = Number(e.target.value)
            setMovement(v)
            debouncedSave('movement', v, null)
          }}
        />
        <div className="game-checkin-slider-ends">
          <span>Mostly one position</span>
          <span>Mostly moving</span>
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
            onClick={() => {
              setSleepRested(true)
              debouncedSave('sleep', 100, { rested: true, hours: sleepHours })
            }}
          >Yes</button>
          <button
            className={`game-checkin-toggle-btn${sleepRested === false ? ' active' : ''}`}
            onClick={() => {
              setSleepRested(false)
              debouncedSave('sleep', 0, { rested: false, hours: sleepHours })
            }}
          >No</button>
        </div>
        <div className="game-checkin-question">Hours slept</div>
        <div style={{ position: 'relative' }}>
          <input
            type="range"
            className="game-checkin-slider game-checkin-sleep-slider"
            min="0" max="11" step="0.5"
            value={sleepHours}
            onChange={e => {
              const v = Number(e.target.value)
              setSleepHours(v)
              if (sleepRested !== null) {
                debouncedSave('sleep', sleepRested ? 100 : 0, { rested: sleepRested, hours: v })
              }
            }}
          />
          <div className="game-checkin-sleep-green" />
        </div>
        <div className="game-checkin-sleep-band">
          <span>0</span>
          <span>6 to 8</span>
          <span>11</span>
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
          type="range"
          className="game-checkin-slider"
          min="0" max="8" step="0.5"
          value={bonds}
          onChange={e => {
            const v = Number(e.target.value)
            setBonds(v)
            debouncedSave('bonds', v, null)
          }}
        />
        <div className="game-checkin-slider-ends">
          <span>0</span>
          <span>8 or more</span>
        </div>
        <div className="game-checkin-reading">
          {bonds >= 8 ? '8 or more' : String(bonds)} hours today
        </div>
      </div>
    )
  }

  function renderLeisure() {
    const { play, consumption, total } = getLeisureScore()
    const score = total > 0 ? Math.round((play / total) * 100) : null

    return (
      <div className="game-checkin-section" key="leisure">
        <div className={`game-checkin-section-header${glowBranch === 'leisure' ? ' glow' : ''}`}>
          Leisure
        </div>
        <div className="game-checkin-question">Tap once for a bit, twice for a lot, third to clear</div>

        <div className="game-checkin-chip-label">Play and rest</div>
        <div className="game-checkin-chips">
          {PLAY_ACTIVITIES.map(name => {
            const count = leisureActivities[name] || 0
            return (
              <button
                key={name}
                className={`game-checkin-chip${count > 0 ? ' play-active' : ''}`}
                onClick={() => toggleActivity(name)}
              >
                {name}{count === 2 ? ' ×2' : ''}
              </button>
            )
          })}
        </div>

        <div className="game-checkin-chip-label">Consumption</div>
        <div className="game-checkin-chips">
          {CONSUMPTION_ACTIVITIES.map(name => {
            const count = leisureActivities[name] || 0
            return (
              <button
                key={name}
                className={`game-checkin-chip${count > 0 ? ' consumption-active' : ''}`}
                onClick={() => toggleActivity(name)}
              >
                {name}{count === 2 ? ' ×2' : ''}
              </button>
            )
          })}
        </div>

        {total > 0 && (
          <div className="game-checkin-reading">
            Play {play}, Consumption {consumption}
            {score !== null && ` (Score: ${score})`}
          </div>
        )}
      </div>
    )
  }

  // ── History strip (spec section 7) ──
  function renderHistory() {
    // Build 7-day grid: for each branch, for each of the last 7 days, is there a check-in?
    const today = new Date()
    const days = Array.from({ length: 7 }, (_, i) => {
      const d = new Date(today)
      d.setDate(d.getDate() - (6 - i))
      return d.toISOString().split('T')[0]
    })

    const displayBranches = [
      { key: 'movement', label: 'M' },
      { key: 'sleep', label: 'S' },
      { key: 'bonds', label: 'B' },
      { key: 'leisure', label: 'L' },
    ]

    return (
      <div className="game-checkin-history">
        <div className="game-checkin-history-title">This week</div>
        {displayBranches.map(b => (
          <div key={b.key} className="game-checkin-history-row">
            <span className="game-checkin-history-label">{b.label}</span>
            {days.map(day => {
              const checkin = weekData.find(c => c.branch === b.key && c.checkin_date === day)
              let dotClass = 'game-checkin-dot empty'
              if (checkin) {
                const inRange = isInRange(b.key, checkin.value, checkin.raw_data)
                if (inRange === null) dotClass = 'game-checkin-dot filled-good' // neutral = cyan
                else if (inRange) dotClass = 'game-checkin-dot filled-good'
                else dotClass = 'game-checkin-dot filled-bad'
              }
              return <span key={day} className={dotClass} />
            })}
          </div>
        ))}
      </div>
    )
  }

  if (loading) {
    return (
      <div className="game-checkin">
        <div style={{ padding: 24, textAlign: 'center', color: 'var(--text-muted)' }}>Loading...</div>
      </div>
    )
  }

  // Time-of-day section ordering (spec 10.2)
  const sections = isMorning
    ? [renderSleep, renderMovement, renderBonds, renderLeisure]
    : [renderMovement, renderBonds, renderSleep, renderLeisure]

  return (
    <div className="game-checkin">
      {/* "Same as yesterday" button (spec 10.1) */}
      {!hasCheckedInToday && yesterdayData && yesterdayData.length > 0 && (
        <button className="game-checkin-same-btn" onClick={copyYesterday}>
          Same as yesterday
        </button>
      )}

      {/* Branch inputs in time-of-day order */}
      {sections.map(fn => fn())}

      {/* Nourishment placeholder */}
      <div className="game-checkin-placeholder">
        Scan a receipt to score your food (coming soon)
      </div>

      {/* 7-day history strip */}
      {renderHistory()}
    </div>
  )
}
```

- [ ] **Step 3: Verify component compiles**

Run `npm run build` — no import errors.

- [ ] **Step 4: Commit**

```bash
git add src/components/game/LiveWellCheckin.jsx src/components/game/LiveWellCheckin.css
git commit -m "feat: build LiveWellCheckin — 4 branch inputs, auto-save, history strip"
```

---

### Task 4: Wire into GameQuests L2

**Files:**
- Modify: `src/components/game/GameQuests.jsx`

**Interfaces:**
- Consumes: `LiveWellCheckin` from Task 3, `expandedType` and `expandedMilestone.user_id` already computed in GameQuests
- Produces: When Live Well is expanded, renders `LiveWellCheckin` instead of Tools/Learning/Locks

- [ ] **Step 1: Add import**

At the top of `GameQuests.jsx`, add:
```javascript
import LiveWellCheckin from './LiveWellCheckin'
```

- [ ] **Step 2: Add conditional L2 rendering**

In the L2 section (after the drill header, around line 441), wrap the existing Tools/Learning/Locks sections in a conditional:

```jsx
{/* After the drill header closing div */}

{expandedType === 'live_well' ? (
  <LiveWellCheckin userId={expandedMilestone.user_id} />
) : (
  <>
    {/* existing TOOLS section */}
    {/* existing LEARNING section */}
    {/* existing LOCKS section */}
  </>
)}
```

The drill header (back button + title + gem circle) stays for all milestone types. Only the body changes.

- [ ] **Step 3: Verify**

Run `npm run build`. Navigate to `/game/quests`, tap the Live Well card — should see the check-in inputs instead of Tools/Learning/Locks. Other milestone cards should still show the standard layout.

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
- Produces: Home tab Live Well bars show today's real check-in data

- [ ] **Step 1: Add import**

```javascript
import { fetchTodayCheckins } from '../../lib/branchCheckinService'
```

- [ ] **Step 2: Replace hardcoded bars with fetched data**

Remove the `LIVE_WELL_BARS` constant. Add state and effect:

```javascript
const [liveWellBars, setLiveWellBars] = useState([
  { label: 'M', height: 4, good: false },
  { label: 'E', height: 4, good: false },
  { label: 'S', height: 4, good: false },
  { label: 'B', height: 4, good: false },
  { label: 'L', height: 4, good: false },
])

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
        good = false // no threshold
      } else if (b.key === 'sleep') {
        height = c.value > 0 ? 26 : 8
        good = c.value > 0
      } else if (b.key === 'bonds') {
        height = Math.max(4, Math.round((c.value / 8) * 28))
        good = false // no threshold
      } else if (b.key === 'leisure') {
        height = Math.max(4, Math.round((c.value / 100) * 28))
        good = c.value > 50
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

- [ ] **Step 3: Update the JSX to use `liveWellBars` state**

Replace `LIVE_WELL_BARS.map(` with `liveWellBars.map(` in the render.

- [ ] **Step 4: Verify**

Run `npm run build`. Check Home tab — bars should start at minimum height (no check-in data yet). After entering a check-in in the Live Well drill-down and switching back to Home, bars should update on next mount.

- [ ] **Step 5: Commit**

```bash
git add src/components/game/GameHome.jsx
git commit -m "feat: wire Home tab Live Well bars to real check-in data"
```

---

### Task 6: Evening Push Notification

**Files:**
- Create: `supabase/functions/checkin-reminder/index.ts`
- Modify: `src/components/game/GameQuests.jsx` — read `open` query param to auto-expand Live Well

**Interfaces:**
- Consumes: `branch_checkins` table, `push_subscriptions` table, existing `send-push-notification` edge function pattern
- Produces: 9pm daily push notification that deep-links to `/game/quests?open=live_well`

- [ ] **Step 1: Create the edge function**

Create `supabase/functions/checkin-reminder/index.ts`. Follow the pattern from `supabase/functions/send-push-notification/index.ts` for web push + APNs sending.

```typescript
import { serve } from 'https://deno.land/std@0.168.0/http/server.ts'
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.7.1'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders })

  const supabase = createClient(
    Deno.env.get('SUPABASE_URL')!,
    Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
  )

  const today = new Date().toISOString().split('T')[0]

  // Find users with push subscriptions
  const { data: subs } = await supabase
    .from('push_subscriptions')
    .select('user_id')

  if (!subs?.length) {
    return new Response(JSON.stringify({ sent: 0 }), { headers: { ...corsHeaders, 'Content-Type': 'application/json' } })
  }

  // Get today's check-ins for all subscribed users
  const userIds = [...new Set(subs.map(s => s.user_id))]
  const { data: checkins } = await supabase
    .from('branch_checkins')
    .select('user_id, branch')
    .eq('checkin_date', today)
    .in('user_id', userIds)

  // Find users missing check-ins (less than 4 branches)
  const checkinCounts = new Map()
  for (const c of (checkins || [])) {
    checkinCounts.set(c.user_id, (checkinCounts.get(c.user_id) || 0) + 1)
  }

  const usersToNotify = userIds.filter(uid => (checkinCounts.get(uid) || 0) < 4)

  // Send push to each user via the existing send-push-notification function.
  // That function expects { userId, title, body, url, tag } and handles
  // looking up push_subscriptions + sending via web-push and APNs internally.
  let sent = 0
  for (const userId of usersToNotify) {
    try {
      await supabase.functions.invoke('send-push-notification', {
        body: {
          userId,
          title: 'How was today?',
          body: 'Quick check-in on your branches',
          url: '/game/quests?open=live_well',
          tag: 'checkin-reminder',
        },
      })
      sent++
    } catch (e) {
      console.error('Push failed for', userId, e)
    }
  }

  return new Response(
    JSON.stringify({ sent, skipped: userIds.length - usersToNotify.length }),
    { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
  )
})
```

- [ ] **Step 2: Deploy the edge function**

Use `mcp__supabase__deploy_edge_function` with project_id `qlwfcfypnoptsocdpxuv`, function name `checkin-reminder`.

- [ ] **Step 3: Add query param handling to GameQuests**

In `GameQuests.jsx`, read the `open` query param on mount to auto-expand:

```javascript
import { useSearchParams } from 'react-router-dom'

// Inside the component:
const [searchParams, setSearchParams] = useSearchParams()

useEffect(() => {
  const openParam = searchParams.get('open')
  if (openParam === 'live_well' && !expandedMilestoneId) {
    const liveWellMs = milestones.find(m => m.milestone_type === 'live_well' && !m.quest_id)
    if (liveWellMs) {
      setExpandedMilestoneId(liveWellMs.id)
      // Clear the param so it doesn't re-trigger
      searchParams.delete('open')
      setSearchParams(searchParams, { replace: true })
    }
  }
}, [searchParams, milestones, expandedMilestoneId, setSearchParams])
```

- [ ] **Step 4: Verify**

Run `npm run build`. Test by navigating to `/game/quests?open=live_well` — should auto-expand the Live Well card.

- [ ] **Step 5: Commit**

```bash
git add supabase/functions/checkin-reminder/index.ts src/components/game/GameQuests.jsx
git commit -m "feat: add evening push notification for check-in reminder + auto-expand from deep link"
```

---

### Task 7: Branch Correlation Insights

**Files:**
- Modify: `src/components/game/LiveWellCheckin.jsx`
- Modify: `src/lib/branchCheckinService.js`

**Interfaces:**
- Consumes: `fetchMonthCheckins(userId)` (new service function), 30 days of `branch_checkins` data
- Produces: 1-2 insight sentences displayed below the history strip when 14+ days of data exist

- [ ] **Step 1: Add `fetchMonthCheckins` to service**

Add to `src/lib/branchCheckinService.js`:

```javascript
/**
 * Fetch last 30 days of check-ins for correlation analysis.
 */
export async function fetchMonthCheckins(userId) {
  const today = new Date()
  const monthAgo = new Date(today)
  monthAgo.setDate(monthAgo.getDate() - 29)
  const { data } = await supabase
    .from('branch_checkins')
    .select('*')
    .eq('user_id', userId)
    .gte('checkin_date', monthAgo.toISOString().split('T')[0])
    .lte('checkin_date', today.toISOString().split('T')[0])
    .order('checkin_date', { ascending: true })
  return data || []
}
```

- [ ] **Step 2: Add correlation computation to LiveWellCheckin**

Add `computeInsights` and `pearson` as top-level functions OUTSIDE the component (they're pure, no state dependency). Add state and a fetch call inside the existing `load()` function in the mount effect.

```javascript
// Add this import at the top of LiveWellCheckin.jsx:
import { fetchMonthCheckins } from '../../lib/branchCheckinService'

// Add these TWO functions OUTSIDE the component (above the export default):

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
  // Need at least 14 unique days
  const days = [...new Set(data.map(d => d.checkin_date))]
  if (days.length < 14) return []

  const insights = []
  const branches = ['movement', 'sleep', 'bonds', 'leisure']

  // Build day → branch → value map
  const dayMap = {}
  for (const d of data) {
    if (!dayMap[d.checkin_date]) dayMap[d.checkin_date] = {}
    dayMap[d.checkin_date][d.branch] = d.value
  }

  // Pairwise Pearson correlation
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

  // Return top 2 insights
  return insights.slice(0, 2)
}

// Inside the component, add state:
// const [insights, setInsights] = useState([])

// Inside the existing mount useEffect's load() function, add after the
// fetchWeekCheckins call:
//   const monthData = await fetchMonthCheckins(userId)
//   setInsights(computeInsights(monthData))
```

- [ ] **Step 3: Render insights below history**

```jsx
{/* After the history strip */}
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

Run `npm run build`. Insights won't show until a user has 14+ days of data, but the component should render without errors.

- [ ] **Step 5: Commit**

```bash
git add src/lib/branchCheckinService.js src/components/game/LiveWellCheckin.jsx
git commit -m "feat: add branch correlation insights after 14+ days of check-in data"
```

---

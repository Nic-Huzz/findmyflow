# Live Well Daily Check-in — Design Spec

**Date:** 2026-12-20
**Status:** Approved design, ready for implementation plan
**Related:** `docs/superpowers/specs/2026-12-19-ambition-game-design.md` (section 3.5), Phase 3 canon (`phase-3-canon.md`)
**Branch:** `feat/ambition-game`

---

## 1. What this is

A daily check-in for 4 of the 5 Live Well branches (Nourishment deferred to separate Receipt Score spec). The user taps the Live Well card on the Quests tab, and instead of the standard Tools/Learning/Locks drill-down, they see the check-in inputs.

This is the data source for the Live Well bars on the Home tab, replacing the current hardcoded placeholder data.

---

## 2. Where it lives

Inside the Live Well milestone's L2 drill-down on `/game/quests`. When `expandedMilestoneId` is a global milestone with `milestone_type === 'live_well'`, render `LiveWellCheckin` instead of the standard Tools/Learning/Locks sections.

Same pattern will apply to Regulate (separate build).

---

## 3. The 5 branches

Source: Phase 3 canon sections 3 and 7.

### 3.1 Movement

- **Question:** "Was your body moving, or held in one position?"
- **Input:** Range slider 0-100
- **Ends:** "Mostly one position" / "Mostly moving"
- **Display:** Current value as text below slider
- **Value saved:** 0-100 (the slider value)
- **"In range":** No researched range (canon: "Missing"). Placeholder: always show as neutral, not good/bad.

### 3.2 Sleep

- **Question:** "Did you wake rested, without an alarm?"
- **Input:** Two toggle buttons: Yes / No
- **Sub-input:** Hours slider 0-11 (step 0.5)
- **Display:** Green band at 6-8 hours on the slider track (canon: "stand-in, not ruled")
- **Value saved:** 100 if rested, 0 if not
- **raw_data:** `{ rested: boolean, hours: number }`
- **"In range":** Rested = yes AND hours between 6-8 (placeholder, canon: "Not ruled")

### 3.3 Bonds

- **Question:** "Hours of real time, in person, with people you know"
- **Input:** Range slider 0-8 (step 0.5)
- **Ends:** "0" / "8 or more"
- **Display:** Current value as "[X] hours today"
- **Value saved:** 0-8 (the slider value)
- **"In range":** No researched range (canon: "Missing"). Placeholder: always neutral.

### 3.4 Leisure

- **Question:** "Tap once for a bit, twice for a lot, third to clear"
- **Input:** Two groups of tap-toggle chips
  - **Play and rest:** Sport or dance, Games with people, Made something, Long conversation, Nap
  - **Consumption:** Streaming, Scrolling, Gaming alone, Drinking
- **Tap cycle:** 0 → 1 (selected) → 2 (×2 suffix) → 0 (cleared)
- **Display:** "Play [X], Consumption [Y]" and computed score
- **Value saved:** `play / (play + consumption) * 100` (0-100). If nothing tapped, null.
- **raw_data:** `{ play: totalPlayCount, consumption: totalConsCount, activities: { [name]: count } }`
- **"In range":** Play > Consumption (score > 50). Canon: "Researched: 2-5 free hours a day."

### 3.5 Nourishment (placeholder only)

- **Display:** Disabled card with text "Scan a receipt to score your food"
- **No input.** Deferred to Receipt Score spec.
- **On Home tab:** Bar stays at minimum height, neutral color.

---

## 4. Data model

### 4.1 New table

```sql
branch_checkins (
  id UUID PK DEFAULT gen_random_uuid(),
  user_id UUID FK NOT NULL,
  branch TEXT NOT NULL CHECK (IN 'movement','nourishment','sleep','bonds','leisure'),
  checkin_date DATE NOT NULL DEFAULT CURRENT_DATE,
  value NUMERIC,          -- 0-100 for movement/leisure, 0-8 for bonds, 0 or 100 for sleep
  raw_data JSONB,         -- branch-specific details
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now(),
  UNIQUE(user_id, branch, checkin_date)
)
```

RLS: users see/insert/update own rows only.

### 4.2 Why one row per branch per day

- Each branch has different value ranges and raw_data shapes
- Branches may be checked in at different times
- Easier to query "all movement data for 30 days"
- Easier to add branches later

---

## 5. Save behavior

Auto-save on change with 500ms debounce. Upsert per branch per day. No submit button. The user adjusts a slider or taps a chip, and it saves silently.

On re-opening the same day, inputs restore from the saved values.

---

## 6. Home tab wiring

Replace the hardcoded `LIVE_WELL_BARS` array in `GameHome.jsx` with a fetch to `branch_checkins` for today.

Bar mapping:
- **Movement:** height = value/100 * 28px. Good/bad = neutral (no threshold).
- **Sleep:** height = rested ? 26px : 8px. Good = rested.
- **Bonds:** height = value/8 * 28px. Good/bad = neutral (no threshold).
- **Leisure:** height = value/100 * 28px. Good = value > 50 (play > consumption).
- **Nourishment:** height = 8px (placeholder). Bad = neutral.

Fallback: if no check-ins exist for today, show all bars at minimum height (4px), neutral color.

---

## 7. 7-day history strip

Below the inputs, show a simple visual for the past 7 days per branch. One row per branch, 7 dots. Each dot = one day.

| Dot state | Visual |
|-----------|--------|
| Checked in, in range | Filled, cyan |
| Checked in, out of range | Filled, danger |
| Not checked in | Hollow, faint |

This gives the user a streak-like view without over-gamifying it.

---

## 8. L2 layout

```
[Back button]  Live Well (cyan title)

── Movement ──────────────────────
Was your body moving, or held in one position?
[━━━━━━━━━━━●━━━━━━━━━━━━━━━━━━]
Mostly one position          Mostly moving
Reading: 65

── Sleep ─────────────────────────
Did you wake rested, without an alarm?
[Yes]  [No]
Hours slept
[━━━━━━━━━●━━━━━━━━━━━━━━━━━━━━]
 0        [===6-8===]          11
7 hours

── Bonds ─────────────────────────
Hours of real time, in person, with people you know
[━━━━━━━●━━━━━━━━━━━━━━━━━━━━━━]
 0                        8 or more
3.5 hours today

── Leisure ───────────────────────
Tap once for a bit, twice for a lot, third to clear

Play and rest
[Sport or dance] [Games with people] [Made something ×2]
[Long conversation] [Nap]

Consumption
[Streaming] [Scrolling ×2] [Gaming alone] [Drinking]

Play 4, Consumption 3 — Score: 57

── Nourishment ───────────────────
Scan a receipt to score your food (coming soon)

── This week ─────────────────────
M  ● ● ○ ● ● ● ○
S  ● ● ● ● ○ ● ●
B  ○ ● ○ ● ● ○ ●
L  ● ○ ● ● ● ○ ○
```

---

## 9. Visual design

- Bioluminescent dark theme (inherits from game container)
- CSS scoped with `.game-checkin-` prefix
- Section cards: `var(--bg-surface)` background, `var(--border-default)` border, 12px radius
- Slider accent: `var(--game-cyan)` (Live Well's color)
- Chip buttons: same tap-toggle pattern as V5 mockup checkboxes
  - Play active: `rgba(0, 188, 212, 0.15)` background, cyan text
  - Consumption active: `rgba(255, 184, 0, 0.15)` background, gold text
- Sleep green band: rendered as a colored segment on the slider track background
- Section headers: 15px weight 600, `var(--text-primary)`
- Questions: 13px, `var(--text-muted)`
- History dots: 6px circles, 4px gap

---

## 10. Improvements

### 10.1 "Same as yesterday" button (20%)

If the user hasn't checked in today, show a "Same as yesterday" button at the top of the check-in. One tap copies all of yesterday's values into today and saves them. Most days are similar. Turns a 30-second check-in into 1 second on routine days.

Implementation: fetch yesterday's check-ins, pre-fill all inputs, auto-save each. Button only appears when today has no check-ins and yesterday has at least 1.

### 10.2 Time-of-day ordering (20%)

Before noon: lead with Sleep (freshest in memory after waking). After noon: lead with Movement and Bonds (you know the answer by evening). Leisure always last (accumulates through the day).

Implementation: `new Date().getHours() < 12` to pick the section order. The inputs are the same, just reordered.

### 10.3 Haptic + save glow (20%)

Each auto-save triggers `hapticLight()` and a brief cyan pulse animation on the section header. Confirms the save happened without a toast notification. The glow fades over 600ms.

Implementation: after successful upsert, set a `saved` flag per branch that triggers a CSS animation class, plus call `hapticLight()`.

### 10.4 Evening push notification (100%)

A 9pm push notification that deep-links to `/game/quests` with Live Well already expanded. The check-in comes to you, you don't go to it. Completion rate depends entirely on whether the user has to remember to navigate there.

Implementation: use the existing Web Push API (`push_subscriptions` table, VAPID keys already configured). Add a cron edge function (`checkin-reminder`) that fires at 9pm local time, checks if today's check-in is incomplete, and sends a push with action URL `/game/quests?open=live_well`. GameQuests reads the `open` query param to auto-expand the Live Well card.

### 10.5 Branch correlation insights (100%)

After 14+ days of data, show simple correlations below the 7-day history strip. "On days you move more, you sleep better." "Your bonds drop on weekdays." The user goes from "I'm logging data" to "I'm learning about myself."

Implementation: fetch 30 days of check-ins. For each pair of branches, compute Pearson correlation on daily values. For day-of-week patterns, compute weekday vs weekend averages. Show the top 1-2 insights with the strongest signal (|r| > 0.3 or weekday/weekend delta > 20%). One sentence each, plain language. Recalculate weekly, not on every render.

---

## 11. Files

| Action | File |
|--------|------|
| Create | `supabase/migrations/20261220000003_branch_checkins.sql` |
| Create | `src/lib/branchCheckinService.js` |
| Create | `src/components/game/LiveWellCheckin.jsx` |
| Create | `src/components/game/LiveWellCheckin.css` |
| Modify | `src/components/game/GameQuests.jsx` — conditional L2 for live_well |
| Modify | `src/components/game/GameHome.jsx` — real check-in data for bars |
| Create | `supabase/functions/checkin-reminder/index.ts` (10.4 push notification) |

---

## 12. Not in scope

- Nourishment input (Receipt Score, separate spec)
- Regulate check-in (separate build)
- Wearable integrations for Movement/Sleep
- Calendar pre-fill for Bonds
- Screen time auto-detection for Leisure consumption
- Bands and ranges research (canon says "not ruled" for most)
- Weekly/monthly aggregation views

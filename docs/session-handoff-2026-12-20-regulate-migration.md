# Session Handoff: Regulate Milestone Migration

## Goal

Move the existing Tune tab content from `/7-day-challenge` into the Regulate milestone's L2 drill-down on `/game/quests`. The Tune tab's daily practices, reconnect practices, rest tracking, and regulation exercises all feed the Regulate global milestone.

## Status

No brainstorm, no spec, no plan. The game's Regulate card exists on the Quests tab but shows the generic empty Tools/Learning/Locks layout. It needs a custom L2 component (like Live Well got `LiveWellCheckin`).

## What exists

### The Tune tab (source code)
`src/components/TuneTab.jsx` (1557 lines) + `src/components/TuneTab.css` (985 lines)

Four sections in TuneTab:
1. **Today's Experiences** — predict outcomes, close the loop, calibration (uses `experience_checkins`)
2. **Daily Practices** — 6 items with inline 2-option state check
3. **Reconnect Practices** — opens `HealingCompletionModal` for multi-step input
4. **Rest** — simple checkbox with inline 2-option state check

### Related components imported by TuneTab
- `RegulationCard` (`src/components/RegulationCard.jsx`) — NS state display
- `PatternInterruptFlow` (`src/components/PatternInterruptFlow.jsx`)
- `ADACFlow` (`src/components/ADACFlow.jsx`)
- `TripleWarmerFlow` (`src/components/TripleWarmerFlow.jsx`)
- `GarbageCanFlow` (`src/components/GarbageCanFlow.jsx`)
- `HealingCompletionModal` (`src/components/HealingCompletionModal.jsx`)
- `QuadrantCard` (`src/components/level/QuadrantCard.jsx`)
- `REGULATION_EXERCISES` from `src/lib/nervousSystemConstants.js`

### Related data
- `src/components/DailyCheckin.jsx` + `.css` — daily check-in component
- `src/hooks/useCapacityScore.js` — capacity score hook (Safety x Expression)
- `nervous_system_checkins` table — before/after state per courage challenge
- `experience_checkins` table — daily experience check-ins

### The game's Regulate milestone
- `src/data/ambitionStarters.js` — `MILESTONE_STARTERS.regulate` has `core: []` and 3 tools: ADAC, Triple Warmer, Garbage Can
- `src/components/game/GameQuests.jsx` — Regulate currently renders the standard Tools/Learning/Locks L2 (should render a custom component instead, like Live Well does)
- The conditional pattern already exists: `expandedType === 'live_well'` renders `LiveWellCheckin`. Add `expandedType === 'regulate'` to render `RegulateCheckin`.

## Key design decisions to make during brainstorm

1. **What moves, what stays?** The Tune tab has 4 sections. Which belong in Regulate vs elsewhere?
   - Daily Practices (6 items) → Regulate? Or some feed Live Well branches?
   - Reconnect Practices → Regulate (healing/NS regulation)
   - Rest → Live Well Sleep branch? Or Regulate?
   - Today's Experiences → This might belong on a different tab (Courage?) or in the per-path milestones

2. **Reuse vs rebuild?** TuneTab.jsx is 1557 lines with its own state management, data fetching, and UI patterns. Options:
   - Extract and re-import the same components into `RegulateCheckin`
   - Build fresh components that read the same data but use the game's bioluminescent theme
   - Hybrid: reuse the logic/hooks, rebuild the UI

3. **Data sources.** The Tune tab reads from `nervous_system_checkins`, `experience_checkins`, and inline state. The Regulate milestone should derive its progress from this data:
   - % time in ventral/vibe rise (from `nervous_system_checkins.after_state`)
   - Regulation exercise completion (ADAC, Triple Warmer, Garbage Can)
   - Daily practice streak

4. **Should `/7-day-challenge` Tune tab be removed after migration?** Or keep both until the full navigation swap? The spec (section 17.1) says build on new routes alongside existing app, swap when ready.

5. **The 3 regulation exercise flows (ADACFlow, TripleWarmerFlow, GarbageCanFlow) already exist.** How should they launch from the game — modal overlay? Navigate to existing route? Inline in the drill-down?

## What the Regulate L2 should show (proposed)

```
[Back button]  Regulate (purple title)

── Your nervous system ───────────
[RegulationCard showing current NS state]
72% ventral this week
[mini chart of last 7 days]

── Daily practices ───────────────
[6 practice items with checkboxes]

── Regulation exercises ──────────
[ADAC] [Triple Warmer] [Garbage Can]
Tap to start

── Reconnect ─────────────────────
[Reconnect practice list]
```

## Branch

Continue on `feat/ambition-game`.

## Files the agent should read first

1. `src/components/TuneTab.jsx` — the full Tune tab (1557 lines, understand all 4 sections)
2. `src/components/TuneTab.css` — styles
3. `src/components/RegulationCard.jsx` — NS state display
4. `src/hooks/useCapacityScore.js` — capacity score hook
5. `src/lib/nervousSystemConstants.js` — regulation exercise definitions
6. `src/components/ADACFlow.jsx` — existing exercise flow
7. `src/components/game/GameQuests.jsx` — where RegulateCheckin will be wired (see the Live Well pattern at `expandedType === 'live_well'`)
8. `src/components/game/LiveWellCheckin.jsx` — reference for the custom L2 pattern
9. `docs/superpowers/specs/2026-12-19-ambition-game-design.md` — section 3.3 (Regulate milestone), section 9.1 (what the game absorbs)

## Process

Invoke `superpowers:brainstorming` → spec → `superpowers:writing-plans` → `superpowers:subagent-driven-development`.

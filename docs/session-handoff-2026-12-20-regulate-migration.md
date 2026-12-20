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

### Related components imported by TuneTab (with line counts)
- `RegulationCard` (`src/components/RegulationCard.jsx`, 81 lines) — NS state display
- `PatternInterruptFlow` (`src/components/PatternInterruptFlow.jsx`, 144 lines)
- `ADACFlow` (`src/components/ADACFlow.jsx`, 189 lines)
- `TripleWarmerFlow` (`src/components/TripleWarmerFlow.jsx`, 156 lines)
- `GarbageCanFlow` (`src/components/GarbageCanFlow.jsx`, 230 lines)
- `HealingCompletionModal` (`src/components/HealingCompletionModal.jsx`, 149 lines)
- `QuadrantCard` (`src/components/level/QuadrantCard.jsx`)
- `REGULATION_EXERCISES` from `src/lib/nervousSystemConstants.js` (82 lines)
- `DailyCheckin` (`src/components/DailyCheckin.jsx`, 224 lines)

### Related data
- `src/components/DailyCheckin.jsx` + `.css` — daily check-in component
- `src/hooks/useCapacityScore.js` — capacity score hook (Safety x Expression)
- `nervous_system_checkins` table — before/after state per courage challenge
- `experience_checkins` table — daily experience check-ins

### The game's Regulate milestone
- `src/data/ambitionStarters.js` — `MILESTONE_STARTERS.regulate` has `core: []` and 3 tools: ADAC, Triple Warmer, Garbage Can
- `src/components/game/GameQuests.jsx` — Regulate currently renders the standard Tools/Learning/Locks L2 (should render a custom component instead, like Live Well does)
- The conditional pattern already exists: `expandedType === 'live_well'` renders `LiveWellCheckin`. Add `expandedType === 'regulate'` to render `RegulateCheckin`.

## Design decisions

### RESOLVED (the user has ruled on these, don't re-ask)

1. **ALL of the Tune tab feeds Regulate.** The user said "all of the tune tab fields feeds the regulate milestone." Don't split content between Regulate and Live Well. All 4 sections move into Regulate's L2.
2. **Keep `/7-day-challenge` running in parallel.** The spec (section 17.1) says "build on new routes alongside existing app, swap when ready." Don't remove or modify the Tune tab. The game reads the same data.
3. **Bioluminescent theme.** Regulate L2 uses the game's dark theme, not the existing Tune tab's styles. Reuse logic/hooks but rebuild the UI with `.game-regulate-` prefixed CSS, same pattern as `LiveWellCheckin`.

### OPEN (decide during brainstorm)

1. **Reuse vs rebuild depth.** The exercise flows (ADAC, Triple Warmer, Garbage Can) are 189/156/230 lines each with their own styling. Options: (a) render them as modal overlays from the game, (b) navigate to existing routes, (c) build lightweight versions. The user should see the existing flows to decide.
2. **How to show NS state.** `RegulationCard` (81 lines) exists but uses light-theme styling. Rebuild for bioluminescent, or wrap with theme override?
3. **Regulate progress metric.** The spec says "Tiers TBC (% time in ventral/vibe rise)" but the data is in `nervous_system_checkins.after_state`. What counts as "in range" for the Regulate milestone?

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

## Lessons from the Ambition Game session (avoid these traps)

1. **Don't skip brainstorm → spec → plan.** Dispatching agents with inline prompts (no plan) produces code with bugs that take longer to fix than writing the plan would have taken.
2. **Full code blocks in the plan, not prose bullet points.** Plans with "implement these 8 requirements" produced worse code than plans with the actual JSX to copy.
3. **Gun-to-head the plan before executing.** Self-review catches real issues every time.
4. **CSS: define component-level tokens for any rgba/hex values.** Pattern: `.game-foo { --foo-cyan: rgba(...) }` then `var(--foo-cyan)`.
5. **No em dashes in user-facing strings.** Use commas, parentheses, or rephrase.
6. **Agents switch branches silently.** Always verify `git branch --show-current` before committing.
7. **When modifying existing files: search for the insertion point by content pattern, not line number.** Line numbers shift after every edit.

## Process

Invoke `superpowers:brainstorming` → spec → `superpowers:writing-plans` → `superpowers:subagent-driven-development`.

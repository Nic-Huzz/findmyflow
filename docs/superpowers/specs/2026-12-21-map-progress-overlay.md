# Map Progress Overlay — Design Brief

## What

A button on `/game/map` that opens a scrollable overlay containing all progress data currently only visible on the old `/7-day-challenge` Progress tab. No weekly check-in — just read-only progress visualizations accessible from the map.

## Why

The Progress tab (1757 lines, `src/components/ProgressTab.jsx`) lives on the old `/7-day-challenge` route. Users on `/game` can't see their journey quadrant, zone calibration, aliveness baseline, voice patterns, or observations. This data needs a home in the new game layout.

## Design

**Trigger:** Button in the map header (chart/stats icon). Always visible on `/game/map`.

**Overlay:** Full-screen scrollable panel that slides up over the map. Dark theme, same `--bg-surface` as the rest of `/game`. Close via X button or backdrop tap.

**No weekly check-in.** This is read-only progress data. Income is captured per-move (revenue_actual). Expenses/savings go in the second onboarding call. Life Fuel is captured in the post-courage flow.

## Sections to migrate (from ProgressTab.jsx)

| # | Section | Source lines | What it shows | Adaptation needed |
|---|---------|-------------|---------------|-------------------|
| 1 | **Journey Quadrant Map** | 1041-1200 | Zone path visualization (Clarity x Action quadrant with stage dots) | Extract as standalone component. Currently depends on `userStage`, `essenceData`, `heroStages` |
| 2 | **Zone Cal Section** | 1213-1214 | Zone calibration component (imported from ZoneCalSection) | Already a standalone component. Just render it |
| 3 | **Aliveness Baseline** | 1237-1286 | Retroactive aliveness radar with 5 dimensions | Extract. Uses `alivenessEngine` data |
| 4 | **Aliveness Check-in Prompt** | 1286-1340 | Bi-weekly aliveness check-in trigger | Extract. Timer-based prompt |
| 5 | **Observations** | 1340-1358 | AI-generated intelligence observations | Extract. Uses `observationEngine` |
| 6 | **Voice Section** | 1358-1466 | Dot chart of protective voice patterns + healing CTA | Extract. Uses `voicePatternDetector` data |

## What's NOT moving (already covered)

| Old section | New home | Why |
|---|---|---|
| Hero Card (avatar + stage) | Game Home | Already has avatar |
| Essence Card | Game Home | Covered by avatar |
| Evidence Feed (this week) | Game Map | Gems ARE the evidence |
| Income Card | Get Paid milestone | Monthly income track + revenue_actual per move |
| Journey/Your Paths | Quests tab | Quest cards |
| Trajectory summary | Game Map | Gem positions show trajectory |

## Data dependencies

Each section needs specific data. The overlay component will need to fetch or receive:

- `userId`, `userEmail` — from auth
- `userStage` — from `user_stage_progress`
- `essenceData` — from `flow_sessions` (essence mirror)
- Aliveness data — from `alivenessEngine.js`
- Observations — from `observationEngine.js`
- Voice patterns — from `voicePatternDetector.js` + `voice_pattern_prompts` table
- Zone cal — `ZoneCalSection` component handles its own data

## Implementation approach

1. Create `src/components/game/MapProgressOverlay.jsx` — the overlay container
2. Extract each section from ProgressTab.jsx into small standalone components (or reuse existing ones like ZoneCalSection)
3. Add overlay toggle state + button to GameMap.jsx
4. Wire data fetching — most can use existing hooks/engines

## Resolved questions

- **Structure:** Same as current `/progress` tab — same section order, same layout, just rendered as a full-screen overlay instead of a route. No accordion, no tabs, just scroll.
- **Priority order:** Same as ProgressTab.jsx (Journey Quadrant → Zone Cal → Essence → Aliveness → Observations → Voice → Evidence → Income)

## 20% / 100% improvements for the implementing agent

| # | Improvement | Type | Evidence | Add? | Reasoning |
|---|---|---|---|---|---|
| 1 | Don't extract components — import ProgressTab.jsx directly and render it inside the overlay wrapper | 100% | ProgressTab is 1757 lines. Extracting 6 sections into new files is high-effort, high-risk (data dependency breakage). Wrapping the existing component in an overlay div is 20 lines. | YES | Same visual result, 10x less work, zero regression risk. The component already renders correctly — just needs a container. |
| 2 | Pass existing props from GameMap's parent (GamePage) — userId, userEmail come from auth, stage data can be fetched inside ProgressTab as it already does | 100% | ProgressTab.jsx already fetches its own data via useEffect hooks. It just needs userId and userEmail as props. | YES | No new data wiring needed. |
| 3 | Add slide-up animation (transform translateY) instead of instant appear | 20% | Dark theme overlays in the app use slide-up pattern (MoveCreator, GemSheet). Consistency. | YES | 3 lines of CSS. Matches existing patterns. |
| 4 | Hide the map FAB (+) button when overlay is open | 20% | FAB would float over the overlay, confusing. | YES | One conditional className. |
| 5 | Deferred: refactor ProgressTab into smaller components | 20% | No evidence the monolith causes problems today. Refactor when a section needs independent reuse. | NO | Premature. Wrapping works now. |
| 6 | Deferred: add section deep-links (e.g. #voice) | 20% | No user request. | NO | YAGNI. |

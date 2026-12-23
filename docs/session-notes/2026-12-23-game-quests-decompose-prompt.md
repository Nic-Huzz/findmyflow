# Agent Prompt: Decompose GameQuests.jsx + CSS

`src/components/game/GameQuests.jsx` is 1,236 lines / 55KB — too large for a single component. `GameQuests.css` is 1,259 lines / 29KB. Decompose into focused files while preserving all functionality.

## Read first

1. `src/components/game/GameQuests.jsx` — the full component
2. `src/components/game/GameQuests.css` — the full stylesheet

## Current structure (from analysis)

**8 utility functions** (lines 42-150):
- `getLearningMeta`, `findLearningTaskOnQuest`, `computeProgress`, `getTierProgressPct`, `getTierValueLabel`, `getGemCount`, `getMaxGems`, `getNextSetupLabel`

**6 sub-components** (lines 150-455):
- `GemCircle` (~28 lines) — 54px gem progress circle
- `DrillGemCircle` (~32 lines) — drill view gem circle
- `LoopScoreBar` (~46 lines) — 3-loop progress display (position/offer/flywheel)
- `SkillBadge` (~13 lines) — shows matched Guru Stack skill per challenge
- `CourageTags` (~28 lines) — shows auto-tagged courage dimensions
- `MicroRatingModal` (~78 lines) — 5-dimension post-challenge rating modal

**1 massive main component** (~780 lines from line 455 to end)

## Decomposition plan

Extract into these files:

### 1. `src/components/game/gameQuestUtils.js`
Move all 8 utility functions. Export each by name.

### 2. `src/components/game/GemCircles.jsx`
Move `GemCircle` and `DrillGemCircle`. They share the gem-circle CSS.

### 3. `src/components/game/LoopScoreBar.jsx`
Move `LoopScoreBar`. Self-contained progress display.

### 4. `src/components/game/PlaybookBadges.jsx`
Move `SkillBadge` and `CourageTags`. Both are playbook-data display components.

### 5. `src/components/game/MicroRatingModal.jsx`
Move `MicroRatingModal`. Self-contained modal with its own state.

### 6. `src/components/game/GameQuests.jsx`
Keep the main component. Should shrink from ~1,236 to ~450 lines. Import the extracted components.

### 7. CSS stays as one file
`GameQuests.css` is well-scoped (all `.game-*` prefix, 209 selectors). Don't split it — keeping CSS together prevents specificity bugs. The extracted components import the same CSS file.

## Rules

1. **Zero functionality changes.** This is a pure refactor. The app must behave identically before and after.
2. **Preserve all imports in the main file.** The main component may import from supabase, hooks, etc. — don't lose those.
3. **Each extracted file imports what IT needs.** Don't pass React/hooks through props when the sub-component can import directly.
4. **CSS import stays in GameQuests.jsx only.** Sub-components don't need their own CSS import since they're always rendered inside the `.game-quests` scope.
5. **Run `npx vite build --mode consumer` after decomposition** — must pass.
6. **Commit as a single commit** with message: `refactor: decompose GameQuests.jsx into 5 focused modules`

## Verification

After decomposition:
- `GameQuests.jsx` should be under 500 lines
- Build passes
- No new CSS files created
- All 6 sub-components render identically (same class names, same structure)
- `git diff --stat` shows only file moves + import changes, no logic changes

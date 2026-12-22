# Phase 1 Inventory Report: Verifying Section 5 of the Agent Brief

**Date:** 2026-12-21
**Branch:** `feat/ambition-game` at commit `ffd0085a`
**Status:** Read-only. Nothing changed.

---

## A. List Files (Section 5 claims 3)

| File | Brief says | Verified | Notes |
|------|-----------|----------|-------|
| `src/data/experienceDomeSubNodes.js` | Yes | Confirmed | DEFINES sub-node IDs (fmt-\*). ~100 parent keys, each with 5-10 format variations |
| `src/data/voiceStems.js` | Yes | Confirmed | DEFINES `EXPERIENCE_ACTIVITIES` array with ~100 node IDs + old branch names |
| `src/lib/experienceDomeConfig.js` | Yes | Confirmed | DEFINES PRUNED_IDS, EXPERIENCE_LABELS, CORE_NODE_IDS (104), VIRTUAL_EXPERIENCE_NODES (52), EXPERIENCE_DUPLICATES |

### Additional list files NOT in Section 5

| File | What it stores |
|------|---------------|
| `src/data/experience_career_bridge.json` | 99 node IDs mapped to career paths |
| `src/data/economicCrosswalk.json` | 99 nodes with SOC codes, NAICS, business type |
| `src/data/dome_ai_remote_scores.json` | 95 nodes with AI exposure + remote scores |
| `src/data/tier1Challenges.js` | 4 node IDs (exp-coding, exp-graphic-design, exp-spreadsheets, exp-selling) + courage ladder templates |
| `src/lib/ruleBreakTreeData.js` | Full innovation tree hierarchy. DEFINES `PRIMALS` (12 old), `INDUSTRIES`, `industryNodes` with branch fields |
| `src/data/domeSkillInference.json` | Node to skill inferences |

---

## B. Code That Reads Node/Sub-Node IDs (Section 5 claims 11 files + economicCrosswalk)

| File | Brief says | Verified | What it does |
|------|-----------|----------|-------------|
| `src/flows/VoiceStemFlow.jsx` | Yes | Confirmed | Reads EXPERIENCE_ACTIVITIES. Reads `quests.dome_node_ids` and `quests.branch` from DB. Passes dome IDs to EconomicsScreen. Reads `experience_dome_ratings` |
| `src/flows/ChooseQuestsFlow.jsx` | Yes | Confirmed | Imports `getSubNodes`. Stores fmt-\* IDs in React state, converts to labels before writing `format_picks`. Writes `dome_node_ids` to quests |
| `src/flows/ExperienceGameFlow.jsx` | Yes | Confirmed | Reads CORE_NODE_IDS + VIRTUAL_EXPERIENCE_NODES for tap-game rating |
| `src/flows/ExperienceDomeOnboarding.jsx` | Yes | Confirmed | Exists, routed from AppRouter |
| `src/flows/DebFlow.jsx` | Yes | Confirmed | Imports `getSubNodes`. Same format selection to label conversion as ChooseQuestsFlow |
| `src/components/DiscoverTab.jsx` | Yes | Confirmed | Reads + upserts `experience_dome_ratings` |
| `src/components/DomeRadar.jsx` | Yes | Confirmed | Imports CORE_NODE_IDS, VIRTUAL_EXPERIENCE_NODES, `isCoreNode()`. Groups nodes by primal |
| `src/components/direction/MoneyModelCard.jsx` | Yes | Confirmed | Reads `experience_dome_ratings`. Shows TIER1_IDS cards. Calls `createFinancialSecurityPath()` |
| `src/lib/directionEngine.js` | Yes | Confirmed | Imports VIRTUAL_EXPERIENCE_NODES. Reads `experience_dome_ratings`. PREFIX_TO_PRIMAL inline mapping |
| `src/lib/domeSummary.js` | Yes | Confirmed | Imports `getSubNodes`. Builds nodeId to {primal, label} lookup. Resolves fmt IDs to labels for AI prompts |
| `src/pages/RuleBreakTree.jsx` | Yes | Confirmed | Uses ruleBreakTreeData for tree visualization |
| `src/data/economicCrosswalk.json` | Yes | Confirmed | 99 nodes with dome_id keys |

### Additional files NOT in Section 5 that read/write node IDs

| File | What it does |
|------|-------------|
| `src/hooks/useDomeData.js` | **PRIMARY** DB interface. Reads/upserts/deletes `experience_dome_ratings` by node_id |
| `src/hooks/useChallengeData.js` | Counts `experience_dome_ratings` rows |
| `src/hooks/useBranchScoring.js` | Reads `quests.branch`, `curiosity_clusters.branch`. Defines ALL_BRANCHES (12 old) |
| `src/lib/careerMatchEngine.js` | Imports `experience_career_bridge.json`. Looks up careers by dome ID |
| `src/lib/moneyMapUtils.js` | Writes `skill_node_id` to quests table |
| `src/lib/financialSecurityEngine.js` | Reads `quest.skill_node_id` for courage ladder lookup |
| `src/lib/scoreUtilities.js` | Reads `experience_dome_ratings` |
| `src/lib/heroStageChecker.js` | Counts `experience_dome_ratings` |
| `src/lib/branchCheckinService.js` | Reads/writes `branch_checkins` with NEW 5-branch names |
| `src/components/ExperienceGameLive.jsx` | Interactive dome game component |
| `src/components/game/LiveWellCheckin.jsx` | Uses NEW 5-branch checkin system |
| `src/components/QuestBoardCard.jsx` | Reads `quest.dome_node_ids` for career card display |
| `src/components/level/LevelTab.jsx` | Reads `experience_dome_ratings` count + `quest.dome_node_ids` for career hints |
| `src/components/BranchInsightCard.jsx` | BRANCH_META for 10 old branches |
| `src/components/LifePathMap/LifePathWidget.jsx` | Reads `experience_dome_ratings` |
| `src/components/ProgressTab.jsx` | Reads `experience_dome_ratings` |
| `src/flows/CuriosityMapFlow.jsx` | Reads `quest.branch` (old names). Reads `format_picks` and passes to edge function |
| `src/flows/LifeMapFlow.jsx` | Reads `curiosity_clusters.branch` |
| `src/flows/CareerAlignmentFlow.jsx` | Reads `curiosity_clusters.branch` |
| `src/flows/RemarkableFlow.jsx` | Reads `remarkable_angles.branch` |
| `src/pages/FacilitatorScore.jsx` | Reads `remarkable_angles.branch` + `scale_diagnostics.branch` |
| `src/components/CreatorHome/CreatorHomeV2.jsx` | Reads `remarkable_angles.branch` + `scale_diagnostics.branch` |
| `src/pages/LifePathWidgetTest.jsx` | Reads `curiosity_clusters.branch` |
| `supabase/functions/suggest-life-paths/index.ts` | Receives dome ratings + format data for AI path generation |
| `supabase/functions/generate-flow-statement/index.ts` | Receives `format_picks` labels for AI context |

---

## C. Database Columns (Section 5 claims 11 columns across 7 tables)

| Column | Brief says | Verified | Access pattern |
|--------|-----------|----------|---------------|
| `experience_dome_ratings.node_id` | "280 rows, 4 users, 106 distinct" | Column confirmed. Row counts not verified (needs DB query) | READ: useDomeData, DiscoverTab, directionEngine, scoreUtilities, heroStageChecker, useChallengeData, MoneyModelCard, LevelTab, ProgressTab, LifePathWidget, VoiceStemFlow. WRITE: useDomeData, DiscoverTab |
| `quests.format_picks` | "stores sub-node labels, not ids" | Confirmed | WRITE: ChooseQuestsFlow, DebFlow (converts fmt-\* to labels before save). READ: CuriosityMapFlow to edge function |
| `quests.dome_node_ids` | Yes | Confirmed | WRITE: ChooseQuestsFlow. READ: VoiceStemFlow, QuestBoardCard, LevelTab |
| `quests.skill_node_id` | Yes | Confirmed | WRITE: moneyMapUtils. READ: financialSecurityEngine |
| `quests.branch` | Yes | Confirmed | READ: VoiceStemFlow (.select includes branch), useBranchScoring, CuriosityMapFlow. Text[] array |
| `quest_tasks.node_id` | Yes | **Not found in any migration or code.** Described in CLAUDE.md and a spec doc but may be unbuilt | Needs DB verification |
| `branch_checkins.branch` | Yes | Confirmed | CHECK constraint: 5 NEW branches only. READ/WRITE: branchCheckinService |
| `curiosity_clusters.branch` | Yes | Confirmed | READ: useBranchScoring, LifeMapFlow, CareerAlignmentFlow, LifePathWidgetTest. Old branch names |
| `remarkable_angles.branch` | Yes | Confirmed | READ: CreatorHomeV2, RemarkableFlow, FacilitatorScore. Old branch names |
| `scale_diagnostics.branch` | Yes | Confirmed | READ: CreatorHomeV2, FacilitatorScore. Old branch names |
| `monopoly_moves.trunk_tags` | Yes | Confirmed | READ/WRITE: ambitionService, GameMap, MoveCreator. Values: be_it, live_there, get_paid, master_it |

### Additional DB column NOT in Section 5

| Column | What it stores |
|--------|---------------|
| `groan_challenges.source_value` | Stores node IDs when source_type is 'skill' (from financialSecurityEngine) |

---

## D. Old Branch Names in Code

Section 5 says "about 119 files." Found ~144 files containing old branch-name strings, but the vast majority are incidental word usage ("tools", "status", "fire", "play" etc.).

### Files with REAL branch references (need attention during migration)

| File | Branches used | Type |
|------|--------------|------|
| `src/lib/ruleBreakTreeData.js` | All 12 old primals | DEFINES primal system |
| `src/data/voiceStems.js` | movement, nourishment, status, bonds, shelter, story, play, fire, healing, sleep, tools | DEFINES per-activity branch |
| `src/lib/experienceDomeConfig.js` | VIRTUAL_EXPERIENCE_NODES has `primal` + `branch` fields using old names + compound names (move-outdoor, story-oral, etc.) | DEFINES node to primal mapping |
| `src/hooks/useBranchScoring.js` | ALL_BRANCHES = 12 old names. Maps problems, careers, skills to branches | READS old branches from DB |
| `src/components/BranchInsightCard.jsx` | BRANCH_META for 10 old branches | DISPLAYS branch profiles |
| `src/flows/CuriosityMapFlow.jsx` | Maps branch to emoji icon for 12 old names | DISPLAYS cluster branches |
| `src/lib/branchCheckinService.js` | movement, nourishment, sleep, bonds, leisure | READS/WRITES NEW 5-branch system |
| `src/components/game/LiveWellCheckin.jsx` | movement, sleep, bonds, leisure, nourishment | USES NEW 5-branch system |

Two systems coexist: the new 5-branch system (`branch_checkins` table, `LiveWellCheckin`, `branchCheckinService`) and the old 12-primal system (everywhere else). They are not yet connected.

---

## E. Corrections to Section 5

1. **`quest_tasks.node_id`** — listed in the brief but no migration creates this column, and no code reads/writes it. Described in CLAUDE.md and a spec doc but may be unbuilt.

2. **`remarkable_angles.branch` and `scale_diagnostics.branch`** — both confirmed to exist and be read by CreatorHomeV2 and FacilitatorScore.

3. **Significant files missing from Section 5's "code that reads them":**
   - `src/hooks/useDomeData.js` — the PRIMARY database interface for dome ratings (most important omission)
   - `src/lib/careerMatchEngine.js` — imports the bridge JSON, looks up careers by dome ID
   - `src/hooks/useBranchScoring.js` — central branch scoring logic, reads branches from 3 tables
   - `src/components/QuestBoardCard.jsx` — reads `dome_node_ids` for career display
   - `src/components/level/LevelTab.jsx` — reads dome ratings + dome_node_ids for career hints
   - `src/lib/moneyMapUtils.js` + `src/lib/financialSecurityEngine.js` — read/write `skill_node_id`
   - `src/components/ExperienceGameLive.jsx` — interactive dome game
   - `src/flows/CuriosityMapFlow.jsx` — reads `quest.branch` + `format_picks`
   - `src/components/ProgressTab.jsx` — reads dome ratings
   - `src/components/LifePathMap/LifePathWidget.jsx` — reads dome ratings

4. **Data files missing from Section 5's list files:**
   - `src/data/tier1Challenges.js` — defines 4 Tier 1 node IDs with courage ladder
   - `src/data/experience_career_bridge.json` (mentioned separately but is a list file)
   - `src/data/dome_ai_remote_scores.json` — 95 nodes with AI/remote scores
   - `src/lib/ruleBreakTreeData.js` — full innovation tree with all old primals/branches

---

## F. Key Architectural Finding

**Sub-node IDs (fmt-\*) are never stored in the database.** The flow is:

1. UI: User selects format checkboxes with fmt-\* IDs in React state
2. Before save: Convert fmt-\* IDs to labels via `getSubNodes().map(s => s.label)`
3. Database: `quests.format_picks` stores LABELS as text[]
4. Only 2 life paths across all users have format_picks data

This means renaming sub-node labels affects saved data, but renaming sub-node IDs does not.

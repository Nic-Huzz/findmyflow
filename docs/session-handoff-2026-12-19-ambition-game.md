# Session Handoff: Ambition Game Design + Mockups (2026-12-19)

## What was built (Tasks 1–7, branch: `feat/ambition-game`)

### Files created
- `src/pages/GamePage.jsx` — 4-tab shell with fixed tab bar, AuthGate, `useAmbitionMilestones` hook
- `src/pages/GamePage.css` — container layout, tab bar, community placeholder
- `src/components/game/GameHome.jsx` — Home tab: path picker dropdown, Live Well/Regulate/Streak strip, big ambition text, 4-column animated equalizer, detail panels per milestone type
- `src/components/game/GameHome.css`
- `src/components/game/GameQuests.jsx` — Quests tab: L1 milestone cards with gem circles + tier tracks + Next CTA; L2 slide-in drill-down with Tools/Learning/Locks swim lanes
- `src/components/game/GameQuests.css`
- `src/components/game/GameMap.jsx` — Map tab: full-screen SVG constellation, gem states (ghost/active/completed/bhaa), filter chips, bottom sheet with touch-to-dismiss
- `src/components/game/GameMap.css`
- `src/components/game/trackIcons.jsx` — SVG icons per tier track label
- `src/data/ambitionStarters.js` — `MILESTONE_STARTERS` (default tasks per type), `MILESTONE_CONFIG` (labels/colors), `TRACK_ICONS`
- `src/lib/ambitionService.js` — `seedMilestonesForQuest`, `seedGlobalMilestones`, `toggleSetupTask`
- `src/hooks/useAmbitionMilestones.js` — fetches milestones/tasks/locks, auto-seeds on first load, exposes helpers + `toggleTask`
- Supabase migrations: `ambition_milestones`, `milestone_tasks`, `milestone_locks`, `monopoly_moves` tables

### Files modified
- `src/AppRouter.jsx` — added `/game` route + hidden bottom toolbar + hidden Zarlo on `/game`

### Tab summary
- **Home** — Global health strip (Live Well bars, Regulate pulse, Streak). Path picker selects active quest. Big ambition quote (or empty state). 4-column equalizer showing milestone progress; tap column to expand detail panel with tier track bars.
- **Quests** — 4 milestone cards (Be It / Master It / Get Paid / Live There). Each shows gem progress ring, tier tracks, lock badge, next CTA. Tap to slide into L2 drill-down showing Tools checkboxes (toggle-able), Learning placeholder, Locks with Book Session button.
- **Map** — Full-screen constellation SVG. Gems from `monopoly_moves` plotted by business scale (X) + aliveness (Y). BHAA star at top-right if `big_ambition` set. Filter chips for ghost/active/completed. Tap gem for bottom sheet with scores, trunk pills, revenue/people stats.
- **Community** — Placeholder ("coming soon").

### Known issues / limitations
- Live Well bars are placeholder data (static). Need real data from `nervous_system_checkins` / `experience_checkins`.
- Regulate % is hardcoded at 72%. Need real NS classification data.
- Streak is hardcoded at 12 days. Need real streak logic.
- Learning section in drill-down shows placeholder ("Personalised from your session") — no task type for learning seeded yet.
- Equalizer % shows 0% until user has milestones seeded (auto-seeds on first load if quests exist).
- `big_ambition` column needs to exist on `quests` table for the ambition text to show.
- `monopoly_moves` table must be populated externally for map gems to appear.

### What is NOT built yet
- Second call flow (voice stems → future pacing diagnostic)
- Reinforcement engine (gem saves → auto-increment milestone tasks)
- Lock clearing (reconsolidation session booking)
- Live Well real data connections
- Community tab
- Navigation swap (game still lives at `/game`, separate from main 5-tab nav)

## What was done (design session)

**Design spec written and approved:** `docs/superpowers/specs/2026-12-19-ambition-game-design.md` — 14 sections covering game structure, data model, second call flow, milestones, gem mechanics, standard starters, visual design, and improvements.

**12 HTML mockups built** in `public/`:
- Home tab: `game-home-v1-cards.html`, `game-home-v2-dashboard.html`, `game-home-v3-constellation.html`
- Quests tab: `game-quests-v1-list.html`, `game-quests-v2-kanban.html`, `game-quests-v3-progress.html`, `game-quests-v4-ttt.html`, `game-quests-v5-combined.html`, `game-quests-v6-refined.html`, `game-quests-v7-visual.html`
- Map tab: `game-map-v1-scatter.html`, `game-map-v2-timeline.html`, `game-map-v3-clusters.html`

**Source docs read:** `second-call-and-game-ideas.md` (Huzz's brainstorm), `trunk-and-experience-taxonomy.md` (5 branches + 7 trunk), 4 TTT screenshots, `Receipt Score.md` (nourishment tool).

**Ryan checked in Supabase:** User `8c754306-d29a-4fac-a72b-203cc4c8133c`, email `ryan@sales.co`. Has `user_stage_progress` (stage: validation, onboarding incomplete) + `lead_flow_profiles` (Controller + Sacred Jester archetypes). No quests, no challenges, no flows completed.

## Decisions made

### Game structure
- **6 Ambition Milestones:** 4 per-path (Be It, Live There, Master It, Get Paid) + 2 global (Live Well, Regulate). Someone with 2 paths has 10 milestones total (4+4+2).
- **4 tabs:** Home, Map, Quests, Community. Replaces current 5-tab structure (Discover/Paths/Tune/Courage/Progress).
- **Game is a mirror, not a reward system.** No unlock rewards. Progress IS the life happening. The game shows how far you've grown.
- **Build on separate routes** (`/game`, `/game/map`, `/game/quests`) alongside existing app. Swap navigation when ready, revert if needed.

### Milestones
- **Multiple tier tracks per milestone** (not one counter). Get Paid has 6 tracks (single sale, monthly income, business model, revenue split, runway, capital leverage). Master It has 5. Be It has 4. Live There has 3.
- **5 supports per milestone:** Core (tier tracks), Tools (making), Learning (education, TBC/personalised), Inside Lock (healing), Outside Lock (threat).
- **Locks cleared by reconsolidation session** with Huzz, using `/vibe-rise-shift` (BossFightCard) as pre-session intake. Multiple beliefs per lock allowed.
- **Naval's leverage frameworks** distributed across milestones: Revenue split (Get Paid), Labor/Code leverage (Master It), Media leverage (Be It), Runway (Get Paid, feeds Live There).
- **Specific knowledge % removed** as separate track. The whole game IS the measurement.

### Gems and moves
- **Gems are moves only.** Tasks drive milestone progress but don't appear on the map. No second currency.
- **Map and quests are separate.** Moves (gems) and trunk list tasks are different records. A move can increment a task's progress via rule-based reinforcement.
- **Trunk tags on moves** (`trunk_tags text[]`). Rule engine fires on save: revenue > 0 = Get Paid, people > 0 = Master It, etc. `reinforced_task_ids[]` stored for audit.
- **Gem states:** Ghost (AI suggestion, dashed pulse) → Active (committed, solid) → Completed (bright + white tick checkmark).

### Chapters (hero stages)
- **3 chapters stay** as story arc, but triggers derive from milestone data.
- **Search (Stage 4):** Default until second call. Milestones within: Essence archetype, life paths identified, first call complete, big ambition, dream location, second call complete.
- **Challenge (Stage 5):** Second call done, working toward Breakthrough. Shows gap: current income vs dream place cost.
- **Breakthrough (Stage 6):** Self-employed income >= dream place cost.

### Second call
- 60-minute guided meditation, eyes closed, voice stems capture answers.
- Future pacing is the diagnostic engine. 12 stages from "Set the ambition" to "Commit 1-3 moves."
- **Second call diagnoses, reconsolidation session heals.** Clean separation.
- Consequences stems from onboarding already captured, no readback needed.
- Healing gap borrows Q2 from Limiting Belief Rewire: "How is this belief slowing your flow?"

### Visual direction (from mockup reviews)
- **Home tab:** Keep existing stage/journey component at top. Add V2 equalizer bars underneath. Essence image at top (not yet mockuped).
- **Quests tab:** V7 visual — compact cards with SVG icons + progress circle for gems + "Next" CTA. Level 2 drill-down uses V2 kanban swim lanes (Tools/Learning/Locks). Subtexts under bars removed for cleaner look.
- **Map tab:** V1 scatter constellation, full-screen (edge to edge like TTT location map). Completed gems have white tick. 3 test gems added at bottom edge.

### Live Well branch gauges
- 5 branches with specific inputs: Nourishment (Receipt Score photo tool), Movement (wearable/slide), Sleep (yes/no + hours), Bonds (slide 0-8h), Leisure (play vs consumption taps).
- Receipt Score tool exists at `/Users/nichuzz/Downloads/New Folder With Items 3/Receipt Score.html`.

### Standard starter tools per milestone
- **Get Paid:** CRM, landing page, first ad (all 3 have Guru Stack MCP skills).
- **Master It:** Equipment.
- **Be It:** Instagram bio, content strategy (needs Guru Stack skill), personal style items.
- **Live There:** Visa, find house.
- **Regulate:** ADAC, Triple Warmer, Garbage Can (already built).
- **Learning:** TBC for all, personalised from second call.

## In progress / next steps

1. **Execute the build.** The spec is approved, mockup directions chosen. Next step: invoke `writing-plans` skill to create the implementation plan from the spec.
2. **Build sequence:** DB migrations → `/game` Home tab → `/game/quests` → `/game/map` → reinforcement rules → lock mechanics → swap navigation.
3. **Essence image on Home tab** — not yet mockuped. Add character card (avatar + chapter name) at top of Home tab.
4. **Update spec** with mockup decisions (which versions won, chapter triggers, visual refinements).

## Gotchas discovered

- **matrixCodeQuiz.js Performer bug:** 10 archetype labels mislabeled ('Controller' should be 'Performer' for all mask emoji options). Confirmed, needs fixing before build.
- **3 protective voice lists don't match** across the codebase. Needs resolution before build.
- **RLS blocks anon key queries.** Need service role key or MCP Supabase tool for user data queries.
- **The spec still says `current_level` on `ambition_milestones`** but milestones have multiple tier tracks now, so overall level is derived. The spec's data model section is consistent with this (level lives on `milestone_tasks`, not `ambition_milestones`).

## Recommendations

1. **Start with the implementation plan** (writing-plans skill) in the next session. The spec + mockups are ready.
2. **Fix the Performer bug** and voice list mismatch as a quick pre-build cleanup.
3. **Consider running the second call with yourself first** (or a friend) to test the flow before building the UI for it. The game can be built without the second call — standard starters populate the milestones.

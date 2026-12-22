# Be It + Live There → Global Milestones Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Move `be_it` and `live_there` milestones from per-quest to global (like `live_well` and `regulate`), so identity/location progress is shared across all quests.

**Architecture:** Change the type classification in `ambitionService.js`, update the hook's milestone filtering, update the reinforcement engine to also query global milestones, migrate existing DB rows to consolidate duplicates into one global row per type, and update UI components to render these in the global section.

**Tech Stack:** React, Supabase PostgreSQL, existing ambition milestone system

**Spec:** User directive — Be It (identity, content, media) and Live There (visa, housing) are the same regardless of quest. Instagram bio doesn't change per quest.

## Global Constraints

- Never hardcode hex colors — use CSS custom properties from `src/styles/theme-tokens.css`
- CSS scoped to parent class prefix
- No em dashes in user-facing copy
- Bioluminescent dark theme on `/game` routes
- Existing milestone task completion data must NOT be lost during migration

---

## File Structure

| File | Action | Responsibility |
|------|--------|----------------|
| `src/lib/ambitionService.js` | Modify | Move `be_it`, `live_there` from `PER_PATH_TYPES` to `GLOBAL_TYPES`. Update `reinforceFromMove` to also query global milestones. |
| `src/hooks/useAmbitionMilestones.js` | Modify | Update seeding check — `be_it`/`live_there` should seed as global, not per-quest. |
| `src/components/game/GameHome.jsx` | Modify | Equalizer `COLUMNS` array: only `master_it` + `get_paid` are per-quest bars now. |
| `src/components/game/GameQuests.jsx` | Modify | Move `be_it`/`live_there` from `PRIMARY_TYPES` to `GLOBAL_TYPES` list. |
| DB migration (via Supabase SQL) | Execute | Consolidate per-quest `be_it`/`live_there` milestones into one global row each, merge task progress (keep highest values). |

---

### Task 1: DB Migration — Consolidate per-quest be_it/live_there to global

**Why first:** The code changes depend on the data being in the right shape. If we change code first, the app breaks because it looks for global milestones that don't exist yet.

**Current state:** 4 copies each of `be_it` and `live_there` milestones (one per quest). Buy Headsets `be_it` has 2 completed tasks. All others have 0 progress.

**Files:**
- Execute: SQL via Supabase MCP

- [ ] **Step 1: Verify current state**

```sql
SELECT milestone_type, quest_id, id
FROM ambition_milestones
WHERE user_id = (SELECT id FROM auth.users WHERE email = 'huzz@nichuzz.com' LIMIT 1)
  AND milestone_type IN ('be_it', 'live_there')
ORDER BY milestone_type, quest_id;
```

- [ ] **Step 2: Run the full migration in one transaction**

This single SQL block handles both types. For each type it: creates the global milestone, re-parents the best source's tasks (most completed_at or highest current_tier), deletes orphaned tasks, deletes per-quest milestone rows.

```sql
DO $$
DECLARE
  v_user_id uuid;
  v_global_id uuid;
  v_best_source uuid;
  v_type text;
BEGIN
  SELECT id INTO v_user_id FROM auth.users WHERE email = 'huzz@nichuzz.com' LIMIT 1;

  FOREACH v_type IN ARRAY ARRAY['be_it', 'live_there'] LOOP
    -- 1. Create global milestone (quest_id = NULL)
    INSERT INTO ambition_milestones (user_id, quest_id, milestone_type)
    VALUES (v_user_id, NULL, v_type)
    ON CONFLICT DO NOTHING;

    SELECT id INTO v_global_id FROM ambition_milestones
    WHERE user_id = v_user_id AND milestone_type = v_type AND quest_id IS NULL;

    -- 2. Find the per-quest copy with the most progress (completed tasks + tiered tasks)
    SELECT am.id INTO v_best_source
    FROM ambition_milestones am
    LEFT JOIN milestone_tasks mt ON mt.milestone_id = am.id
    WHERE am.user_id = v_user_id AND am.milestone_type = v_type AND am.quest_id IS NOT NULL
    GROUP BY am.id
    ORDER BY COUNT(*) FILTER (WHERE mt.completed_at IS NOT NULL) DESC,
             SUM(COALESCE(mt.current_tier, 0)) DESC
    LIMIT 1;

    IF v_best_source IS NOT NULL THEN
      -- 3. Re-parent best source's tasks to the global milestone
      UPDATE milestone_tasks SET milestone_id = v_global_id
      WHERE milestone_id = v_best_source;

      -- 4. Delete tasks from all other per-quest copies
      DELETE FROM milestone_tasks
      WHERE milestone_id IN (
        SELECT id FROM ambition_milestones
        WHERE user_id = v_user_id AND milestone_type = v_type AND quest_id IS NOT NULL
      );

      -- 5. Delete per-quest milestone rows
      DELETE FROM ambition_milestones
      WHERE user_id = v_user_id AND milestone_type = v_type AND quest_id IS NOT NULL;
    END IF;
  END LOOP;
END $$;
```

- [ ] **Step 3: Verify migration**

```sql
SELECT am.milestone_type, am.quest_id, COUNT(mt.id) as tasks,
  COUNT(*) FILTER (WHERE mt.completed_at IS NOT NULL) as completed
FROM ambition_milestones am
LEFT JOIN milestone_tasks mt ON mt.milestone_id = am.id
WHERE am.user_id = (SELECT id FROM auth.users WHERE email = 'huzz@nichuzz.com' LIMIT 1)
  AND am.milestone_type IN ('be_it', 'live_there', 'live_well', 'regulate')
GROUP BY am.milestone_type, am.quest_id
ORDER BY am.milestone_type;
```

Expected: `be_it` (9 tasks, 2 completed) and `live_there` (5 tasks, 0 completed) each appear once with `quest_id = NULL`.

---

### Task 2: Update ambitionService.js — type classification + reinforcement

**Files:**
- Modify: `src/lib/ambitionService.js:4-5` (type arrays)
- Modify: `src/lib/ambitionService.js:135-150` (reinforceFromMove query)

**Interfaces:**
- Produces: `PER_PATH_TYPES = ['master_it', 'get_paid']`, `GLOBAL_TYPES = ['live_well', 'regulate', 'be_it', 'live_there']`
- Produces: `reinforceFromMove` queries both per-quest AND global milestones

- [ ] **Step 1: Move be_it and live_there to GLOBAL_TYPES**

In `src/lib/ambitionService.js`, change lines 4-5:

```javascript
const PER_PATH_TYPES = ['master_it', 'get_paid']
const GLOBAL_TYPES = ['live_well', 'regulate', 'be_it', 'live_there']
```

- [ ] **Step 2: Update reinforceFromMove to also query global milestones**

The current query at line 139-143 only fetches milestones where `quest_id = move.quest_id`. Be It reinforcement rules (accountability cadence, recognition, media leverage) need to find the global be_it milestone.

Replace lines 138-150 in `reinforceFromMove`:

```javascript
  // 1. Fetch milestones for this quest AND global milestones
  const { data: questMilestones } = await supabase
    .from('ambition_milestones')
    .select('id, milestone_type')
    .eq('user_id', userId)
    .eq('quest_id', move.quest_id)

  const { data: globalMilestones } = await supabase
    .from('ambition_milestones')
    .select('id, milestone_type')
    .eq('user_id', userId)
    .is('quest_id', null)

  const allMilestones = [...(questMilestones || []), ...(globalMilestones || [])]
  if (allMilestones.length === 0) return []

  const milestoneByType = {}
  for (const ms of allMilestones) {
    milestoneByType[ms.milestone_type] = ms.id
  }
```

- [ ] **Step 3: Build and verify no compile errors**

```bash
npm run build 2>&1 | tail -3
```

- [ ] **Step 4: Commit**

```bash
git add src/lib/ambitionService.js
git commit -m "refactor: move be_it and live_there to global milestone types

reinforceFromMove now queries both per-quest and global milestones
so Be It tracks (recognition, media, accountability) update from any quest's moves."
```

---

### Task 3: Update useAmbitionMilestones.js — seeding logic

**Files:**
- Modify: `src/hooks/useAmbitionMilestones.js:82-102` (seeding effect)

**Interfaces:**
- Consumes: `seedMilestonesForQuest` (now only seeds `master_it`, `get_paid`)
- Consumes: `seedGlobalMilestones` (now also seeds `be_it`, `live_there`)

- [ ] **Step 1: Update the seeding check**

The current seeding logic at lines 82-102 checks if each quest has milestones. After the type change, `seedMilestonesForQuest` only seeds `master_it` + `get_paid`. The global seeding (`seedGlobalMilestones`) handles the rest. The existing code already calls `seedGlobalMilestones` when no global milestones exist — this should work automatically since `GLOBAL_TYPES` now includes `be_it` and `live_there`.

However, the check `milestones.filter(m => !m.quest_id).length === 0` only triggers seeding when there are ZERO globals. After migration, there are already 2 globals (live_well, regulate). The new globals (be_it, live_there) won't be seeded because the count > 0.

Fix: check that ALL global types have milestones, not just that any exist.

```javascript
  // Seed milestones for quests that don't have them yet (on first load)
  useEffect(() => {
    if (!userId || seeded || loading || quests.length === 0) return
    const questIds = new Set(milestones.filter(m => m.quest_id).map(m => m.quest_id))
    const unseeded = quests.filter(q => !questIds.has(q.id))

    // Check if all 4 global types exist (live_well, regulate, be_it, live_there)
    const globalTypes = new Set(milestones.filter(m => !m.quest_id).map(m => m.milestone_type))
    const EXPECTED_GLOBALS = 4 // live_well, regulate, be_it, live_there — count matches GLOBAL_TYPES in ambitionService.js
    const missingGlobals = globalTypes.size < EXPECTED_GLOBALS

    if (unseeded.length > 0 || missingGlobals) {
      (async () => {
        for (const q of unseeded) {
          await seedMilestonesForQuest(userId, q.id)
        }
        if (missingGlobals) {
          await seedGlobalMilestones(userId)
        }
        setSeeded(true)
        await fetchAll()
      })()
    } else {
      setSeeded(true)
    }
  }, [userId, quests, milestones, loading, seeded, fetchAll])
```

- [ ] **Step 2: Build and verify**

```bash
npm run build 2>&1 | tail -3
```

- [ ] **Step 3: Commit**

```bash
git add src/hooks/useAmbitionMilestones.js
git commit -m "fix: seed global be_it and live_there milestones for new users"
```

---

### Task 4: Update GameHome.jsx — equalizer shows only 2 per-quest bars

**Files:**
- Modify: `src/components/game/GameHome.jsx:26` (COLUMNS array)
- Modify: `src/components/game/GameHome.jsx:9-15` (SEGMENT_COLOURS — remove be_it/live_there entries, or keep them for the global health strip)

**Interfaces:**
- Consumes: `ambition.getActiveMilestones()` — now returns global be_it/live_there + per-quest master_it/get_paid

- [ ] **Step 1: Change COLUMNS to only per-quest types**

The equalizer bars should only show `master_it` and `get_paid` (the two remaining per-quest types). Be It and Live There move to the global health strip.

In `src/components/game/GameHome.jsx`, change line 26:

```javascript
const COLUMNS = ['master_it', 'get_paid']
```

**Side effect:** The detail panels at line 441 also iterate over `COLUMNS`. Shrinking to 2 means Be It / Live There detail panels disappear from the Home tab. This is correct — users drill into them from the Quests tab (Task 5) where they appear in the global section.

- [ ] **Step 2: Add Be It and Live There to the health strip**

The health strip (lines 295-337) has 3 sections: Live Well (bar chart), Regulate (pulse icon + %), Streak (flame + days). Add Be It and Live There as compact progress indicators.

Inside `GameHome`, add a `getMilestoneByType` call that also checks global milestones. Currently `getMilestoneByType` only queries `getActiveMilestones()` which already includes globals, so this works.

Add these two sections inside the `.game-home-health-strip` div, **before** the Streak section (line 326):

```jsx
        {/* Be It (global) */}
        <div className="game-home-health-section" onClick={() => togglePanel('be_it')}>
          <div className="game-home-health-pct" style={{ color: 'var(--color-pink, #FF3CAC)' }}>
            {(() => {
              const m = ambition.getActiveMilestones().find(ms => ms.milestone_type === 'be_it' && !ms.quest_id)
              return m ? computeProgress(m.id, ambition.getTasksForMilestone) + '%' : '--'
            })()}
          </div>
          <div className="game-home-health-label">Be It</div>
        </div>

        {/* Live There (global) */}
        <div className="game-home-health-section" onClick={() => togglePanel('live_there')}>
          <div className="game-home-health-pct" style={{ color: 'var(--color-teal, #00D4AA)' }}>
            {(() => {
              const m = ambition.getActiveMilestones().find(ms => ms.milestone_type === 'live_there' && !ms.quest_id)
              return m ? computeProgress(m.id, ambition.getTasksForMilestone) + '%' : '--'
            })()}
          </div>
          <div className="game-home-health-label">Live There</div>
        </div>
```

Add the CSS class in `GameHome.css`:

```css
.game-home-health-pct {
  font-size: 18px;
  font-weight: 700;
  text-align: center;
  min-height: 32px;
  display: flex;
  align-items: center;
  justify-content: center;
}
```

**Note:** The `togglePanel('be_it')` and `togglePanel('live_there')` calls will try to open detail panels, but those iterate over `COLUMNS` which no longer includes these types. To support click-to-expand on the health strip, add `be_it` and `live_there` back to the detail panel render loop. Replace line 441:

```javascript
      {/* Detail Panels — per-quest + global identity/location */}
      {[...COLUMNS, 'be_it', 'live_there'].map(type => {
```

This renders detail panels for all 4 types (2 per-quest from COLUMNS + 2 global hardcoded). The `getMilestoneByType` function will find them in `getActiveMilestones()`.

- [ ] **Step 3: Build and verify**

```bash
npm run build 2>&1 | tail -3
```

- [ ] **Step 4: Visual test on localhost**

Navigate to `/game` and verify:
- Equalizer shows 2 bars (Master It, Get Paid) per selected quest
- Health strip shows 5 items: Live Well, Regulate, Be It, Live There, Streak
- Tapping Be It or Live There in health strip opens detail panel
- Switching quests changes the 2 bars but NOT Be It / Live There values

- [ ] **Step 5: Commit**

```bash
git add src/components/game/GameHome.jsx src/components/game/GameHome.css
git commit -m "feat: equalizer shows only per-quest bars, be_it/live_there in global health strip"
```

---

### Task 5: Update GameQuests.jsx — be_it/live_there in global section

**Files:**
- Modify: `src/components/game/GameQuests.jsx:339-349` (type arrays)

**Interfaces:**
- Consumes: `ambition.getActiveMilestones()` — returns all milestones

- [ ] **Step 1: Move be_it/live_there to GLOBAL_TYPES**

In `src/components/game/GameQuests.jsx`, update the type arrays around line 339:

```javascript
  // Per-path milestones (2 — per quest)
  const PRIMARY_TYPES = ['master_it', 'get_paid']
  const cards = PRIMARY_TYPES.map(type => {
    return milestones.find(m => m.milestone_type === type) || null
  }).filter(Boolean)

  // Global milestones (Live Well + Regulate + Be It + Live There)
  const GLOBAL_TYPES = ['live_well', 'regulate', 'be_it', 'live_there']
  const globalCards = GLOBAL_TYPES.map(type => {
    return milestones.find(m => m.milestone_type === type && !m.quest_id) || null
  }).filter(Boolean)
```

- [ ] **Step 2: Build and verify**

```bash
npm run build 2>&1 | tail -3
```

- [ ] **Step 3: Visual test**

Navigate to `/game` → Quests tab:
- Global section shows Live Well, Regulate, Be It, Live There
- Per-path section (below quest picker) shows only Master It, Get Paid
- Switching quests changes Master It / Get Paid but NOT the global cards

- [ ] **Step 4: Commit**

```bash
git add src/components/game/GameQuests.jsx
git commit -m "feat: be_it and live_there shown as global milestone cards on Quests tab"
```

---

### Task 6: End-to-end verification

- [ ] **Step 1: Verify data integrity**

```sql
-- All be_it and live_there should be quest_id = NULL
SELECT milestone_type, quest_id
FROM ambition_milestones
WHERE user_id = (SELECT id FROM auth.users WHERE email = 'huzz@nichuzz.com' LIMIT 1)
  AND milestone_type IN ('be_it', 'live_there', 'live_well', 'regulate', 'master_it', 'get_paid')
ORDER BY milestone_type;
```

Expected: `be_it`, `live_there`, `live_well`, `regulate` all have `quest_id = NULL`. `master_it` and `get_paid` each appear per quest.

- [ ] **Step 2: Test reinforcement still works**

Create a test move via the app (or use PostMoveScorer on an existing move). Verify that:
- Revenue updates Get Paid tracks (per-quest)
- People updates Master It tracks (per-quest) 
- Distribution score updates Be It: Media leverage (now global)

- [ ] **Step 3: Test quest switching**

Switch between quests on Home tab:
- Master It and Get Paid bars should change
- Be It and Live There (in health strip) should stay the same

---

## Rollback

If something goes wrong, the DB migration is the riskiest part. Before executing Task 1, the executor should save milestone IDs so they can re-parent tasks back. The code changes are safe to revert with `git revert`.

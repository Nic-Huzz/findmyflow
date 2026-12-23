# Agent Prompt: Guide Huzz Through Filling Onboarding Data

**Purpose:** Walk huzz@nichuzz.com through the app flows that populate the fields the Unified MCP dashboard needs. The user has a rich app history (255 courage challenges, 381 NS check-ins, 4 active quests) but the business/economics fields are all empty because they were never filled in.

**User ID:** `ebe69854-2ebd-4236-a437-3a362f5e1af4`
**Email:** `huzz@nichuzz.com`
**Supabase project:** `qlwfcfypnoptsocdpxuv`

---

## What's Missing (and what fills it)

| Field | Table.Column | Current Value | How to Fill |
|---|---|---|---|
| Career ID | `quests.career_id` | null on all 4 active quests | Pick a career from `src/data/career_paths.json` for each quest. Update via Supabase SQL. |
| Business Model | `quests.business_model` | null | Run Economics Screen per quest (in-app at quest card → tap empty earning band) |
| Earning Estimate | `quests.earning_estimate_low/high` | null | Computed by Economics Screen after Q1-Q4 answered |
| Path Type | `quests.path_type` | null (except AI Coding = financial_security) | Economics Screen Q1 |
| Category Name | `quests.category_name` | null | Category Stems flow (voice stems stage 4) OR manual SQL |
| Super Profile | `quests.super_profile` | null | Category Stems AI analysis OR manual SQL |
| Voice Stems | `public_leads.flow_results` | Exists under `nic@nichuzz.com`, NOT linked to auth | Re-run `/try/onboarding` under huzz@nichuzz.com OR copy data via SQL |

## The 4 Active Quests

| Quest Label | Quest ID | Current State | What it needs |
|---|---|---|---|
| Buy Headsets Ecommerce Site | `87e0f331-6d0b-4299-b5a9-08f4dc921d97` | All null | career_id, business_model, path_type, earning estimates, category, super_profile |
| AI Coding | `e38723b3-e4a7-4447-9f3e-508ad7228df5` | path_type = `financial_security` | career_id, business_model, earning estimates, category, super_profile |
| Vibe Rise Events | `209c9633-4976-45a4-a408-7524e6fa1fb4` | All null | Everything — primary quest for testing MCP |
| Speaking Your Truth to Big Audiences | `d819e1a0-c673-42f7-b329-d10bd110742f` | career_id = `dome-bridge-1789145249487-1` (invalid, from old system) | Needs valid career_id + everything else |

## Recommended Order

### Step 1: Map career IDs to quests (fastest, SQL)

Career IDs are from `src/data/career_paths.json`. Confirmed these exist in the playbook system (`src/data/rungPlaybooks/index.js`). **Ask the user which mapping they want before running SQL.**

Suggested mappings:
- AI Coding → `freelance-web-developer` (ID confirmed at career_paths.json:39) or `automation-consultant` (line 436)
- Buy Headsets → `ecommerce-maker` (line 1685)
- Speaking Your Truth → `general-content-creator` (shared playbook for 13 creator careers) or `retreat-facilitator` (line 840)
- Vibe Rise Events → `event-producer` (line 804) or `retreat-facilitator`

```sql
-- Run these AFTER user confirms the mapping
UPDATE quests SET career_id = 'event-producer' 
  WHERE id = '209c9633-4976-45a4-a408-7524e6fa1fb4';

UPDATE quests SET career_id = 'ecommerce-maker' 
  WHERE id = '87e0f331-6d0b-4299-b5a9-08f4dc921d97';

UPDATE quests SET career_id = 'freelance-web-developer' 
  WHERE id = 'e38723b3-e4a7-4447-9f3e-508ad7228df5';

-- Speaking Your Truth has an invalid career_id from old system, replace it
UPDATE quests SET career_id = 'general-content-creator' 
  WHERE id = 'd819e1a0-c673-42f7-b329-d10bd110742f';
```

After setting career_id, the app auto-seeds career playbook tasks. The `useAmbitionMilestones` hook in `src/hooks/useAmbitionMilestones.js` calls `seedMilestonesForQuest(userId, questId, careerId)` on mount when it detects a quest without milestones. Opening `/game` in the browser should trigger this. If it doesn't (because milestones already exist without career tasks), the user may need to manually trigger re-seeding — this is a known gap, the seed is idempotent but only runs for quests that DON'T have milestones yet.

### Step 2: Run Economics Screen per quest (in-app)

For each quest, go to `/7-day-challenge` → Paths tab → tap the quest card → tap the empty earning band or "Recalculate" button. Answer 4 questions:
1. Path type (main income / passion project / unsure)
2. Credential status (if applicable)
3. Business model (employed / per_session / group_program / etc.)
4. Delivery frequency

This populates: `path_type`, `business_model`, `credential_status`, `delivery_frequency`, `earning_estimate_low`, `earning_estimate_high`.

### Step 3: Fill category name + super profile (SQL shortcut)

Rather than re-running voice stems, manually set based on what Huzz already knows about each quest. **Ask the user what they want these to say before running.**

```sql
-- Example — user should confirm or rewrite these
UPDATE quests SET 
  category_name = 'Experience Creator Events',
  super_profile = 'Burnt-out professionals seeking transformative group experiences'
WHERE id = '209c9633-4976-45a4-a408-7524e6fa1fb4';

UPDATE quests SET 
  category_name = 'Silent Disco Equipment',
  super_profile = 'Event organizers and wellness facilitators who need headsets for silent experiences'
WHERE id = '87e0f331-6d0b-4299-b5a9-08f4dc921d97';
```

### Step 4: Verify data populated

Run these checks:
```sql
SELECT label, career_id, business_model, path_type, earning_estimate_low, earning_estimate_high, category_name, super_profile
FROM quests WHERE user_id = 'ebe69854-2ebd-4236-a437-3a362f5e1af4' AND status = 'active';
```

All columns should be non-null for at least the Vibe Rise Events quest.

### Step 5 (optional): Run /business-launch on one quest

After the table `business_launch_outputs` is applied (migration `20261224100000`), run `/business-launch` on the Vibe Rise Events quest to populate:
- Position (FROTO, category, POV)
- Offer (Grand Slam, pricing, guarantee)
- Revenue architecture (attraction/upsell/downsell/continuity)
- Lead gen (channel, lead magnet, Rule of 100)

This fills the MCP dashboard's business pipeline section.

## What the Dashboard Should Show After

```
VIBE RISE EVENTS
Rung 0 → 1: Employed → Per Session (or Ticketed Event)
Experience Ladder

NEXT ACTION
[First action from event-producer playbook, rung 0_to_1]
Courage: People ●●●○○  Money ●●○○○

[Build this with hormozi-offers →]

THIS MONTH
$0 revenue  ·  0 moves  ·  0 people

GET PAID         MASTER IT
░░░░ Tier 0      ░░░░ Tier 0

SELL OUT   Foundation ░░░░░  0/5
```

## Notes

- **remarkable_angles has no quest_id column.** It has `project_name` (text) which loosely matches quest labels. The 3 existing angles are global. The MCP spec's `get_next_step` routing says "Check remarkable_angles for this quest" — this needs to be changed to "Check remarkable_angles for this user" (any row = positioning done). **Spec fix needed in `docs/superpowers/specs/2026-12-21-unified-mcp-design.md` section 4.1 routing logic step 1.**
- **Voice stems data orphaned.** Exists under `nic@nichuzz.com` in `public_leads` but NOT linked to the `huzz@nichuzz.com` auth account. For a full fix, either re-run `/try/onboarding` under `huzz@nichuzz.com` or write a SQL migration to copy `public_leads.flow_results` to the quests table fields. The quick fix (Step 3 above) bypasses this by writing `category_name` and `super_profile` directly.
- **Milestones already exist for all 4 quests** (12 total). The seed function is idempotent but checks `questIds.has(q.id)` — if milestones exist without career playbook tasks, it won't re-seed. After setting career_id, the user may need to trigger `seedPlaybookTasks()` manually or the agent can call it via the app's `ambitionService.js` exports.

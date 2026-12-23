# Agent Prompt: Build the Unified MCP Edge Function

**Purpose:** Rewrite `supabase/functions/mcp-server/index.ts` from scratch with 4 tools that serve as the business co-pilot for experience creators. The old 12-tool MCP is backed up at `index.v1-backup.ts`.

**Spec:** Read the full design spec FIRST: `docs/superpowers/specs/2026-12-21-unified-mcp-design.md`. It contains tool definitions, response shapes, routing logic, table dependencies, and server instructions.

**Supabase project:** `qlwfcfypnoptsocdpxuv`

---

## Context

This MCP bridges three products: FindMyFlow (phone app with game), Scale (creator portal), and Guru Stack (business expertise modules on a separate Cloudflare Worker MCP). The user has completed onboarding, has life paths (quests) with career playbooks, and needs a co-pilot that shows their execution dashboard and loads guru skills when they pick a task.

**The co-pilot does NOT pick the next step.** It presents the full task list from the user's Get Paid milestone, categorised by SETUP/BUILD/TEST/SYSTEM/MEASURE. The user picks. Claude executes.

---

## The 4 Tools (V1)

**Deferred to V2:** `get_path_economics` — earning band, benchmark data, pricing comparisons. Requires `benchmarks` table (not yet seeded) and `earningLookup.json` bundling. Observe-only data that enriches but doesn't block the action loop.

### 1. `get_next_step` — The Execution Dashboard

**What it does:** Returns the user's full execution dashboard. Claude does NOT pick the next step. Claude presents the full categorised task list. The user picks.

**Key reads:**
- `quests` — label, big_ambition, career_id, earning_estimate_low/high
- `ambition_milestones` — per-path (get_paid, master_it) + global
- `milestone_tasks` — all tasks for the Get Paid milestone, with `challenge_category`, `source`, `suggested_skills`, `courage_tags`, `completed_at`
- `milestone_locks` — belief_text, lock_type, cleared
- `monopoly_moves` — count + last move date (for stale nudge)
- `remarkable_angles` — existence check (any row for this user, NOT per quest — table has no quest_id column)
- `user_career_progress` — current_rung, ladder_type (may not exist for all users)
- `ecosystem_system_progress` — sell out checklist completion (for pipeline_summary)

**Response shape (inline — do NOT reference the spec for this, use this shape):**

```json
{
  "quest": {
    "id": "uuid",
    "label": "Breathwork Facilitation",
    "big_ambition": "Run retreats across Southeast Asia...",
    "career_id": "retreat-facilitator",
    "current_rung": "per_session",
    "ladder_type": "experience"
  },
  "gap": {
    "get_paid": {
      "current": 1200, "target": 5000, "unit": "monthly_income", "pct": 24,
      "tracks": [
        { "label": "Single sale", "current_tier": 1, "max_tier": 4, "current_value": 750, "next_threshold": 1000 },
        { "label": "Monthly income", "current_tier": 1, "max_tier": 4, "current_value": 1200, "next_threshold": 3000 }
      ]
    },
    "master_it": { "current": 3, "target": 50, "unit": "sessions_delivered", "pct": 6 }
  },
  "tasks_by_category": {
    "setup": [
      { "id": "uuid", "label": "List on Retreat Guru", "done": false, "source": "playbook", "suggested_skills": [], "courage_tags": null }
    ],
    "build": [
      { "id": "uuid", "label": "Package into 8-Week program ($800-1,200)", "done": false, "source": "playbook", "suggested_skills": ["hormozi-offers"], "courage_tags": { "people": 1, "money": 2, "business_commitment": 2 } }
    ],
    "test": [
      { "id": "uuid", "label": "Pitch offer to 1 person", "done": false, "source": "business_launch", "suggested_skills": ["hormozi-offers"], "courage_tags": { "people": 2, "money": 3 } }
    ],
    "system": [
      { "id": "uuid", "label": "Post on Instagram about retreat prep", "done": false, "source": "playbook", "suggested_skills": ["social-content"], "frequency": "weekly" }
    ],
    "measure": [
      { "id": "uuid", "label": "Ask 5 people: would you pay?", "done": false, "source": "business_launch", "suggested_skills": [] }
    ]
  },
  "locks": [
    { "id": "uuid", "belief_text": "If I charge more, people won't come", "lock_type": "inside", "cleared": false }
  ],
  "remarkable": true,
  "moves_count": 3,
  "nudge": { "days_since_last_move": 14, "message": "You haven't logged a move in 14 days." },
  "pipeline_summary": { "remarkable": true, "moves_count": 3, "sellout_progress": { "foundation": "3/5", "attract": "0/4", "nurture": "0/4", "optimise": "0/5" } }
}
```

**Important:** The task list comes from `milestone_tasks` in the DB, NOT computed at query time. The `challengeGenerator` already seeded these at quest creation. This tool just READS them and groups by `challenge_category`.

**How to build the tasks_by_category:** Query `milestone_tasks` for the Get Paid milestone, then group:
```sql
SELECT id, label, completed_at, source, challenge_category, suggested_skills, courage_tags, frequency
FROM milestone_tasks
WHERE milestone_id = <get_paid_milestone_id>
  AND trunk_type IN ('tools', 'learning')
ORDER BY challenge_category NULLS LAST, sort_order
```
Group results by `challenge_category` (setup/build/test/system/measure). Tasks with NULL `challenge_category` go in `_uncategorized`.

**How to compute the gap section:**
- `gap.get_paid.current` = the "Monthly income" tier track's `current_count` (or 0 if not found)
- `gap.get_paid.target` = `quests.earning_estimate_high` if populated, otherwise the top tier threshold from "Monthly income" (e.g., 6000). If BOTH are null, omit the gap section entirely — the user hasn't set economics yet.
- `gap.get_paid.pct` = `Math.round((current / target) * 100)`, capped at 100
- `gap.master_it.current` = "Sessions delivered" tier track's `current_count`
- `gap.master_it.target` = top tier threshold (e.g., 100)

**When quest has no career_id:** The Get Paid milestone will have the 6 core tier tracks (from ambitionStarters) but NO playbook tasks (empty tools + learning). Return `tasks_by_category` with all empty arrays. This is valid — it means the user needs to set their career_id before they get a task list.

### 2. `get_game_state`

**What it does:** Returns milestone tiers, locks, gem counts, and acquisition data inline.

**Key reads:**
- `quests` — label, big_ambition, status (active only)
- `ambition_milestones` — per-path (get_paid, master_it) + global (be_it, live_there, live_well, regulate)
- `milestone_tasks` — task_type, current_count, current_tier, tier_thresholds, completed_at (for tier tracks and tools)
- `milestone_locks` — belief_text, lock_type, cleared
- `acquisition_events` — channel, revenue_cents, referrer_name, created_at (for inline acquisition section)
- `monopoly_moves` — count + moves this month

**Response shape (inline):**

```json
{
  "quests": [
    {
      "id": "uuid",
      "label": "Breathwork Facilitation",
      "big_ambition": "Run retreats across Southeast Asia...",
      "milestones": {
        "get_paid": {
          "progress_pct": 25,
          "tracks": [
            { "label": "Single sale", "current_tier": 1, "max_tier": 4, "current_value": 750, "next_threshold": 1000 },
            { "label": "Monthly income", "current_tier": 0, "max_tier": 4, "current_value": 0, "next_threshold": 500 }
          ],
          "locks": { "total": 2, "cleared": 0 },
          "tools": { "total": 3, "done": 1 }
        },
        "master_it": { "progress_pct": 10, "tracks": ["...same shape..."], "locks": {}, "tools": {} }
      }
    }
  ],
  "globals": {
    "be_it": { "progress_pct": 0, "tracks": ["..."] },
    "live_there": { "progress_pct": 0, "tracks": ["..."] },
    "live_well": { "branches_in_range": 3, "streak_days": 12 },
    "regulate": { "pct_ventral": 72 }
  },
  "total_moves": 5,
  "moves_this_month": 2,
  "acquisition": {
    "total_clients": 12,
    "referral_rate": "58%",
    "channel_mix": { "referral": 7, "instagram": 3, "event": 2 },
    "revenue_this_month_cents": 420000,
    "super_referrers": [{ "name": "Sarah", "count": 4 }],
    "monthly_trend": [
      { "month": "2026-10", "total": 2 },
      { "month": "2026-11", "total": 4 },
      { "month": "2026-12", "total": 6 }
    ]
  }
}
```

**How to build acquisition section:** Query `acquisition_events` for user, group by channel, compute referral rate = referral count / total. Monthly trend = last 6 months grouped by YYYY-MM. Super-referrers = referrer_name with count >= 3. See V1 backup `handleGetAcquisitionSummary` (lines 1778-1828) and `handleGetReferralTree` (lines 1830-1862) for working patterns — merge both into one section.

**How to compute progress_pct:** Count tasks where completed_at IS NOT NULL (setup) or current_tier > 0 (tier), divide by total tasks. Same logic as `computeProgress` in `src/components/game/gameQuestUtils.js:74-83`.

### 3. `get_guru_context`

**What it does:** Packages the user's data for Guru Stack skill handoff. Without this, guru skills fire without the user's positioning, career context, or diagnostic data. The output becomes generic textbook advice.

**Key reads:**
- `remarkable_angles` — problem, assumption, different, simple_language, vehicle scores, aliveness_score (for user, any row — no quest_id column)
- `quests` — label, business_model, earning_estimate_low/high, dome_node_ids, super_profile, category_name, career_id
- `lead_flow_profiles` — essence_archetype, custom_essence_name
- `business_launch_outputs` — phase, output JSONB, status (table may not exist — catch error, return null)
- `ecosystem_system_progress` — sell out step completion (for pipeline position)

**Agent-context JSONs:** Fetch from site at runtime when a matching sell out step is active:
```typescript
const SITE_URL = Deno.env.get('SITE_URL') || 'https://viberise.nichuzz.com'
// Map sell out step → agent-context file
const STEP_TO_FLOW: Record<string, string> = {
  'build_core_offer': 'attraction-offer',
  'choose_lead_magnet': 'lead-magnet',
  'choose_leads_strategy': 'leads-strategy',
  'design_upsell': 'upsell',
  'design_downsell': 'downsell',
  'design_continuity': 'continuity',
}
// If current sell out step has a mapping, fetch and include:
const flowName = STEP_TO_FLOW[currentSelloutStep]
if (flowName) {
  const resp = await fetch(`${SITE_URL}/agent-context/flows/${flowName}.json`)
  if (resp.ok) diagnosticContext = await resp.json()
}
```
If the fetch fails, return `diagnostic_context: null` — don't crash.

**Response shape (inline):**

```json
{
  "positioning": {
    "problem": "Real transformation is paywalled...",
    "assumption": "Everyone assumes healing must be serious...",
    "different": "Silent discos with breathwork...",
    "simple_language": "It's a party where everyone wears headphones and does breathing exercises",
    "remarkability_score": { "experience": 3, "kpi": 2, "distribution": 3 },
    "aliveness": 3
  },
  "path": {
    "label": "Breathwork Facilitation",
    "business_model": "per_session",
    "earning_band": "$38K-$67K",
    "super_profile": "Burnt-out professionals seeking transformative experiences",
    "category_name": "Experience Creator Events",
    "career_id": "retreat-facilitator",
    "dome_experiences": ["breathwork", "movement", "healing"]
  },
  "identity": {
    "essence_archetype": "The Alchemist",
    "custom_essence_name": "Playful Rebel"
  },
  "launch_outputs": {
    "position": { "status": "designed", "output": { "froto_from": "...", "froto_to": "..." } },
    "offer": { "status": "designed", "output": { "grand_slam_name": "...", "pricing": 1500 } },
    "revenue": null,
    "lead_gen": null,
    "copy": null
  },
  "pipeline_position": {
    "remarkable": true,
    "moves": 5,
    "sellout_phase": "attract",
    "sellout_step": "build_landing_page",
    "game_state_summary": "Get Paid tier 1, Master It tier 2"
  },
  "diagnostic_context": null
}
```

**When positioning is empty** (no remarkable_angles): return `"positioning": null`. This is the signal to Claude that the user needs to run Remarkable first.

### 4. `log_progress`

**What it does:** Single write endpoint with 6 action types.

**All 6 action input shapes (inline — do NOT reference the spec):**

**Action `log_move`:**
```json
{ "action": "log_move", "quest_id": "uuid", "description": "Breathwork session at Desa Potato Head",
  "revenue_actual": 750, "people_actual": 15, "trunk_tags": ["master_it", "get_paid"],
  "channel": "referral", "referrer_name": "Sarah", "notes": "Best turnout yet" }
```
Writes to `monopoly_moves`. Auto-creates `acquisition_events` when `revenue_actual > 0`. Fires reinforcement engine (see below).

**Action `update_tier`:**
```json
{ "action": "update_tier", "task_id": "uuid", "new_count": 5 }
```
Updates `milestone_tasks.current_count`, recomputes `current_tier` from `tier_thresholds[]`.

**Action `mark_sellout_step`:**
```json
{ "action": "mark_sellout_step", "phase": "foundation", "step_id": "build_core_offer", "completed": true }
```
Upserts `ecosystem_system_progress` (user_id + phase + system_id → completed boolean).

**Action `toggle_tool`:**
```json
{ "action": "toggle_tool", "task_id": "uuid" }
```
Toggles `milestone_tasks.completed_at` — if null, sets to now; if set, sets to null.

**Action `save_launch_phase`:**
```json
{ "action": "save_launch_phase", "quest_id": "uuid", "phase": "offer",
  "output": { "grand_slam_name": "The 6-Week Breathwork Reset", "pricing": 1500, "guarantee": "...", "offer_type": "coaching_package" } }
```
Upserts `business_launch_outputs`. Status defaults to `'designed'`. Table may not exist — catch error, return `{ success: false, error: "table not found" }`.

**Action `clear_lock`:**
```json
{ "action": "clear_lock", "lock_id": "uuid", "session_notes": "Traced the belief to age 14. Rewired." }
```
Sets `milestone_locks.cleared = true`, `cleared_at = now()`, `session_notes`.

**All actions return:** `{ success: true, updated: { ...modified record } }`

**log_move specifics:**
- Writes to `monopoly_moves`
- Auto-creates `acquisition_events` row when `revenue_actual > 0` (if `channel` provided, use it; otherwise default to `'event'`)
- **Reinforcement engine:** Port `reinforceFromMove` from `src/lib/ambitionService.js:225-330`. The function:
  1. Fetches milestones for the quest + global milestones
  2. If `revenue_actual > 0`: updates "Single sale" (max of current vs new) + "Monthly income" (sum of all revenue this month for this quest)
  3. If `people_actual > 0`: updates "Sessions delivered" (increment by 1) + "Size of experience" (max of current vs people_actual)
  4. If `trunk_tags` includes `'be_it'`: updates "Accountability cadence" (increment by 1)
  5. Stores `reinforced_task_ids[]` on the move for audit trail
  6. Uses `incrementTierTask` helper (lines 100-123) which updates `current_count` and recomputes `current_tier` from `tier_thresholds[]`
  7. Uses `computeTier` helper (lines 175-180) — simple loop: `for each threshold, if count >= threshold, tier++`
  
  Read the full function before porting. The monthly income calculation queries all moves for the quest this month (lines 279-289).

**save_launch_phase specifics:**
- Upserts to `business_launch_outputs` table
- Status defaults to 'designed'
- Table may not exist yet — handle gracefully

---

## Architecture

### Reuse from V1

**Keep:** `_shared/auth.ts` — the authentication pattern (authenticateRequest, corsHeaders, AuthResult type). Read it at `supabase/functions/_shared/auth.ts`.

**Delete after deploy:** `_shared/flowConfig.ts`, `_shared/scoring.ts`, `_shared/chainHealer.ts`. Not used by the new MCP.

**Keep for reference:** `_shared/taxonomy.ts` — skill IDs, state mappings. May be useful for validation.

### Edge function structure

```typescript
// supabase/functions/mcp-server/index.ts

// 1. Imports (match V1 pattern — see index.v1-backup.ts lines 1-12)
import { authenticateRequest, corsHeaders, type AuthResult } from '../_shared/auth.ts'
// Auth exports: authenticateRequest (async, returns AuthResult | Response),
//               corsHeaders (object), AuthResult (interface: { userId, supabase, permissions })

// 2. Constants (MCP protocol, server info, sell out config)
const MCP_PROTOCOL_VERSION = '2025-03-26'
const SERVER_INFO = { name: 'viberise', version: '2.0.0' }
const SITE_URL = Deno.env.get('SITE_URL') || 'https://viberise.nichuzz.com'

// 3. JSON-RPC helpers — copy from V1 backup lines 28-49:
//    jsonRpcResponse(id, result), jsonRpcError(id, code, message),
//    textResult(data), errorResult(message)
//    Plus error codes: PARSE_ERROR, INVALID_REQUEST, METHOD_NOT_FOUND,
//    INVALID_PARAMS, INTERNAL_ERROR

// 4. Sell Out config (inline, 18 steps)
// 5. Tool definitions (4 tools with inputSchema)
// 6. Tool handlers (one async function per tool)
// 7. MCP protocol router — copy pattern from V1 backup lines 1881-1963
//    (initialize, notifications/initialized, ping, tools/list, tools/call, Deno.serve)
//    Replace the 12 tool case statements with 4 new ones.
```

### MCP protocol boilerplate

Copy the protocol router from V1 backup `index.v1-backup.ts` lines 1881-1963. It handles:
- `initialize` → returns protocolVersion + capabilities + serverInfo
- `notifications/initialized` → returns 202
- `ping` → returns empty
- `tools/list` → returns TOOL_DEFINITIONS array
- `tools/call` → switches on tool name, calls handler

Replace the 12 tool `case` statements with the 4 new tools. Also copy the `Deno.serve` main handler from lines 1967-1995 (OPTIONS handling, auth, JSON parsing, error handling).

### Sell Out config (inline)

```typescript
const SELLOUT_PHASES = [
  {
    id: 'foundation', label: 'Foundation',
    steps: [
      { id: 'build_core_offer', label: 'Build Your Core Offer', method: 'conversation', guru: 'hormozi-offers' },
      { id: 'package_offer_stack', label: 'Package Your Offer Stack', method: 'conversation', guru: 'hormozi-offers' },
      { id: 'choose_lead_magnet', label: 'Choose Your Lead Magnet', method: 'conversation', guru: 'hormozi-leads' },
      { id: 'choose_leads_strategy', label: 'Choose Your Leads Strategy', method: 'conversation', guru: 'hormozi-leads' },
      { id: 'set_pricing', label: 'Set Pricing', method: 'conversation', guru: 'hormozi-offers' },
    ],
  },
  {
    id: 'attract', label: 'Attract',
    steps: [
      { id: 'content_plan', label: 'Create a Content Plan', method: 'conversation', guru: 'content-strategy' },
      { id: 'build_landing_page', label: 'Build a Landing Page', method: 'conversation', guru: 'landing-page-copy' },
      { id: 'first_posts', label: 'Publish First 3 Posts', method: 'app', link: '/crm/content-create', guru: 'social-content' },
      { id: 'warm_outreach', label: 'Start Warm Outreach', method: 'app', link: '/crm/warm-outreach', guru: 'dm-copy' },
    ],
  },
  {
    id: 'nurture', label: 'Nurture',
    steps: [
      { id: 'add_contacts', label: 'Add First Contacts', method: 'app', link: '/crm/contacts' },
      { id: 'welcome_sequence', label: 'Create Welcome Email Sequence', method: 'conversation', guru: 'email-sequence' },
      { id: 'sales_pipeline', label: 'Set Up Sales Pipeline', method: 'app', link: '/crm/sales' },
      { id: 'sales_script', label: 'Save a Sales Script', method: 'conversation', guru: 'hormozi-offers' },
    ],
  },
  {
    id: 'optimise', label: 'Optimise',
    steps: [
      { id: 'expense_tracking', label: 'Set Up Expense Tracking', method: 'app', link: '/crm/tools/expenses' },
      { id: 'first_report', label: 'Review First Report', method: 'app', link: '/crm/reports' },
      { id: 'design_upsell', label: 'Design Upsell', method: 'conversation', guru: 'hormozi-offers' },
      { id: 'design_downsell', label: 'Design Downsell', method: 'conversation', guru: 'hormozi-offers' },
      { id: 'design_continuity', label: 'Design Continuity', method: 'conversation', guru: 'hormozi-models' },
    ],
  },
]
```

---

## MCP Server Instructions

Include these in the `initialize` response's `instructions` field (if the MCP protocol supports it) or in the tool descriptions. See spec section 10 for the full instructions text. Key rule: "NEVER recommend a growth strategy from your own knowledge. ALWAYS use the task list from get_next_step."

---

## Testing

After building, test with this user:

**User ID:** `ebe69854-2ebd-4236-a437-3a362f5e1af4`
**Email:** `huzz@nichuzz.com`

Expected state: 4 active quests (most with null career_id), 12 milestones, 128 milestone tasks, 0 acquisition events, 0 business_launch_outputs, 3 remarkable_angles (no quest_id column on that table).

Test each tool:
1. `get_next_step` — should return task list for the selected quest's Get Paid milestone. With null career_id, tasks_by_category will be empty (only tier tracks, no playbook tasks). That's correct.
2. `get_game_state` — should return 12 milestones with tier progress (all at tier 0 for this user). Acquisition section should be empty (0 events).
3. `get_guru_context` — should return positioning (3 remarkable_angles exist), identity (essence_archetype = "Playful Creator"), and null for launch_outputs and diagnostic_context.
4. `log_progress` with `mark_sellout_step` — should upsert to `ecosystem_system_progress`

### Edge cases to handle
- `career_id` is null on most quests → no playbook tasks seeded → task list may be empty for Get Paid. Return empty categories gracefully.
- `remarkable_angles` has no `quest_id` column → check for ANY row for the user, not per-quest
- `benchmarks` table may not exist → catch the error, return `benchmarks: null`
- `business_launch_outputs` table may not exist → catch the error, return `launch_outputs: null`
- Multiple quests → accept optional `quest_id` param, default to first active quest

---

## What NOT to Build

- No Claude artifact/doc generation (that's Claude's job, not the MCP's)
- No guru skill loading (that's the Guru Stack MCP's job)
- No complex routing algorithm for "next step" (the task list IS the routing — user picks)
- No scoring engine (removed — playbook is source of truth)
- No assessment flows (removed — Option C uses guru reasoning)
- No chain healing, skill XP, or RP scoring (old system, removed)

---

## Validation

After building:
1. `supabase functions serve mcp-server` — should start without errors
2. Send an `initialize` request — should return protocol version + capabilities
3. Send `tools/list` — should return 4 tools (get_next_step, get_game_state, get_guru_context, log_progress)
4. Send `tools/call` with `get_game_state` — should return milestone data for the test user
5. `npm run build` on the main app — should still pass (we didn't change app code)

---

## Files to Create/Modify

| File | Action |
|---|---|
| `supabase/functions/mcp-server/index.ts` | REWRITE (replace V1 with 4 new tools) |
| `supabase/functions/_shared/auth.ts` | KEEP (no changes) |
| `supabase/functions/_shared/flowConfig.ts` | DELETE (after deploy confirmed) |
| `supabase/functions/_shared/scoring.ts` | DELETE (after deploy confirmed) |
| `supabase/functions/_shared/chainHealer.ts` | DELETE (after deploy confirmed) |

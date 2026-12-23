# Agent Prompt: Build the Unified MCP Edge Function

**Purpose:** Rewrite `supabase/functions/mcp-server/index.ts` from scratch with 5 tools that serve as the business co-pilot for experience creators. The old 12-tool MCP is backed up at `index.v1-backup.ts`.

**Spec:** Read the full design spec FIRST: `docs/superpowers/specs/2026-12-21-unified-mcp-design.md`. It contains tool definitions, response shapes, routing logic, table dependencies, and server instructions.

**Supabase project:** `qlwfcfypnoptsocdpxuv`

---

## Context

This MCP bridges three products: FindMyFlow (phone app with game), Scale (creator portal), and Guru Stack (business expertise modules on a separate Cloudflare Worker MCP). The user has completed onboarding, has life paths (quests) with career playbooks, and needs a co-pilot that shows their execution dashboard and loads guru skills when they pick a task.

**The co-pilot does NOT pick the next step.** It presents the full task list from the user's Get Paid milestone, categorised by SETUP/BUILD/TEST/SYSTEM/MEASURE. The user picks. Claude executes.

---

## The 5 Tools

### 1. `get_next_step`

**What it does:** Returns the user's execution dashboard — their gap (current vs target on milestones), their full categorised task list from Get Paid, their locks, and a nudge if stale.

**Key reads:**
- `quests` — label, big_ambition, career_id, business_model, earning_estimate_low/high
- `ambition_milestones` — per-path (get_paid, master_it) + global (be_it, live_there)
- `milestone_tasks` — all tasks for the Get Paid milestone, with challenge_category, source, suggested_skills, courage_tags, completed_at
- `milestone_locks` — belief_text, lock_type, cleared
- `monopoly_moves` — count + last move date (for stale nudge)
- `remarkable_angles` — existence check (any row for this user = positioning done)
- `user_career_progress` — current_rung, ladder_type
- `ecosystem_system_progress` — sell out checklist completion (optional, for pipeline_summary)

**Response shape:** See spec section 4.1. Key fields: `step` (current pipeline position), `tasks_by_category` (the full categorised list), `gap` (current vs target per milestone), `locks`, `nudge` (days_since_last_move).

**Important:** The task list comes from `milestone_tasks` in the DB, NOT computed at query time. The `challengeGenerator` already seeded these at quest creation. This tool just reads them.

### 2. `get_game_state`

**What it does:** Returns milestone tiers, locks, gem counts, and acquisition data inline.

**Key reads:** See spec section 4.3. Includes `acquisition` section with channel mix, referral rate, revenue, super-referrers from `acquisition_events` table.

### 3. `get_path_economics`

**What it does:** Returns earning band, benchmark data, career pricing, and channel recommendations.

**Key reads:** See spec section 4.2. Bundle `earningLookup.json` (111KB) in the edge function for the earning band lookup. Query `benchmarks` table for channel-specific markdown sections.

**Note:** The `benchmarks` table may not exist yet (migration written but possibly not applied). If the table doesn't exist, return `benchmarks: null` gracefully — don't crash.

### 4. `get_guru_context`

**What it does:** Packages the user's data for Guru Stack skill handoff.

**Key reads:** See spec section 4.4. Includes `remarkable_angles`, `quests` (super_profile, category_name, career_id), `lead_flow_profiles` (essence_archetype), `business_launch_outputs` (phase outputs), pipeline position.

**Agent-context JSONs:** These are at `public/agent-context/flows/*.json` (attraction-offer, upsell, downsell, continuity, leads-strategy, lead-magnet). Include the relevant one in `diagnostic_context` based on the current sell out step. Fetch from the site URL at runtime: `${SITE_URL}/agent-context/flows/${flowName}.json`.

### 5. `log_progress`

**What it does:** Single write endpoint with 6 action types.

**Actions:** `log_move`, `update_tier`, `mark_sellout_step`, `toggle_tool`, `clear_lock`, `save_launch_phase`. See spec section 4.5 for input shapes.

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
// 3. JSON-RPC helpers (from V1 — jsonRpcResponse, jsonRpcError, textResult, errorResult)
// 4. Tool definitions (5 tools with inputSchema)
// 5. Tool handlers (one async function per tool)
// 6. MCP protocol router (initialize, tools/list, tools/call)
// 7. Main Deno.serve handler
```

### Bundling earningLookup.json

Copy `src/data/earningLookup.json` (114KB) to `supabase/functions/mcp-server/earningLookup.json`.

**No existing edge function in this project imports JSON.** Deno import assertions (`assert { type: 'json' }`) may not work in Supabase's edge function runtime. Use `Deno.readTextFileSync` instead:

```typescript
const earningLookup = JSON.parse(
  Deno.readTextFileSync(new URL('./earningLookup.json', import.meta.url))
)
```

If `readTextFileSync` fails in the deployed environment (Supabase edge functions run in a restricted sandbox), fall back to inlining the lookup as a TypeScript constant or fetching from the site at runtime: `fetch('${SITE_URL}/data/earningLookup.json')`. The site URL is `Deno.env.get('SITE_URL') || 'https://viberise.nichuzz.com'` (see V1 backup line 18).

### Sell Out config

Bundle the SELLOUT_PHASES config from spec section 6.1 as a static TypeScript constant in the edge function. It's 18 steps across 4 phases.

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
1. `get_next_step` — should return task list for the selected quest's Get Paid milestone
2. `get_game_state` — should return milestones with tier progress
3. `get_path_economics` — should return earning band (may be null if economics not filled)
4. `get_guru_context` — should return whatever positioning/identity data exists
5. `log_progress` with `mark_sellout_step` — should upsert to `ecosystem_system_progress`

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
3. Send `tools/list` — should return 5 tools
4. Send `tools/call` with `get_game_state` — should return milestone data for the test user
5. `npm run build` on the main app — should still pass (we didn't change app code)

---

## Files to Create/Modify

| File | Action |
|---|---|
| `supabase/functions/mcp-server/index.ts` | REWRITE (replace V1 with 5 new tools) |
| `supabase/functions/mcp-server/earningLookup.json` | COPY from `src/data/earningLookup.json` |
| `supabase/functions/_shared/auth.ts` | KEEP (no changes) |
| `supabase/functions/_shared/flowConfig.ts` | DELETE (after deploy confirmed) |
| `supabase/functions/_shared/scoring.ts` | DELETE (after deploy confirmed) |
| `supabase/functions/_shared/chainHealer.ts` | DELETE (after deploy confirmed) |

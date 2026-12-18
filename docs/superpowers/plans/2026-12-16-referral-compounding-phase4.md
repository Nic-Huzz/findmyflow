# Referral Compounding System — Phase 4 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build the data infrastructure and MCP tools for a science-backed referral compounding system. Claude captures client acquisition data conversationally, computes referral rates, detects super-referrers, and nudges with "you were referred" reminders. Zero phone app changes.

**Architecture:** New `acquisition_events` table in Supabase. New MCP tools (via Supabase edge function) for Claude to read/write acquisition data. Claude Doc dashboard (cron-updated) shows referral tree and channel mix. The phone app is untouched — all interaction happens through Claude conversation.

**Key science:** Gershon & Jiang 2024 (n=41.2M, peer-reviewed): referred clients make 31-57% more referrals. A "you were referred" reminder increases referral output by 21%. 72% of service clients are never asked for a referral (Hinge, n=523).

**Tech Stack:** Supabase (PostgreSQL, RLS, Edge Functions), Deno (edge function runtime), MCP tool schema

**Spec:** `docs/superpowers/specs/2026-12-16-customer-acquisition-economics-spec.md`
**Research:** `docs/research/customer-acquisition-benchmarks.md` (Section 13.7: Referral Science)

**Verified codebase facts (Dec 16):**
- Existing edge functions follow pattern: corsHeaders, OPTIONS handler, jsonResponse helper, `createClient` with service role key. See `supabase/functions/admin-data/index.ts`.
- Migrations in `supabase/migrations/` with format `YYYYMMDDHHMMSS_name.sql`.
- Scale MCP exists at `supabase/functions/` with multiple tools already deployed.
- `user_stage_progress` table has `current_journey_level` (integer 0-12) and `user_id`.
- No `referred_by` or `acquisition` fields exist on any current table.

## Global Constraints

- DB changes require migration SQL documented in the plan
- RLS policies required on new tables (users see only their own data)
- Edge functions must include CORS headers and OPTIONS handler
- Edge function pattern: `import { serve }` from deno std, `createClient` from supabase-js@2.7.1
- No phone app files modified in this plan

---

### Task 1: Create `acquisition_events` table

**Files:**
- Create: `supabase/migrations/20261216000001_acquisition_events.sql`

**Interfaces:**
- Produces: `acquisition_events` table with RLS. Consumed by Task 2 (edge function reads/writes).

- [ ] **Step 1: Write the migration SQL**

```sql
-- supabase/migrations/20261216000001_acquisition_events.sql
--
-- Tracks how each client/attendee found the user.
-- Written by Claude MCP (conversational), read by Claude for dashboards.
-- Phone app does NOT interact with this table.

CREATE TABLE IF NOT EXISTS acquisition_events (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  
  -- What happened
  event_type TEXT NOT NULL CHECK (event_type IN (
    'client_acquired', 'event_attended', 'lead_captured'
  )),
  
  -- How they found you (matches CHANNEL_DISPLAY_ORDER in acquisitionConfig.js)
  channel TEXT NOT NULL CHECK (channel IN (
    'referral', 'instagram', 'google', 'facebook', 'tiktok', 'email',
    'event', 'marketplace', 'meta_ads', 'google_ads', 'cold_outreach',
    'partnership', 'podcast', 'youtube', 'linkedin', 'other'
  )),
  
  -- Referral-specific fields
  referrer_name TEXT,
  
  -- Event/session details
  quest_id UUID REFERENCES quests(id),
  revenue_cents INTEGER,
  currency TEXT DEFAULT 'USD',
  
  -- Context
  source_detail TEXT,  -- e.g. "Instagram DM", "Breathwork workshop March 5"
  notes TEXT,
  
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- RLS: users see only their own data
ALTER TABLE acquisition_events ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users read own acquisition events"
  ON acquisition_events FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Users insert own acquisition events"
  ON acquisition_events FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users update own acquisition events"
  ON acquisition_events FOR UPDATE
  USING (auth.uid() = user_id);

-- Indexes for dashboard queries
CREATE INDEX idx_acq_events_user_created
  ON acquisition_events (user_id, created_at DESC);

CREATE INDEX idx_acq_events_channel
  ON acquisition_events (user_id, channel);

CREATE INDEX idx_acq_events_referrer
  ON acquisition_events (user_id, referrer_name)
  WHERE channel = 'referral';
```

- [ ] **Step 2: Add `referred_by` column to user_stage_progress**

```sql
-- Add to same migration file or separate:
-- Stores who referred THIS user to the app (persistent, not localStorage)
-- Used for the Gershon & Jiang "you were referred" nudge (+21% output)

ALTER TABLE user_stage_progress
  ADD COLUMN IF NOT EXISTS referred_by TEXT;
```

- [ ] **Step 3: Run migration in Supabase**

Run via Supabase SQL editor. Verify:
```sql
SELECT column_name, data_type 
FROM information_schema.columns 
WHERE table_name = 'acquisition_events' 
ORDER BY ordinal_position;
```

- [ ] **Step 4: Commit**

```bash
git add supabase/migrations/20261216000001_acquisition_events.sql
git commit -m "feat: add acquisition_events table + referred_by field for referral tracking"
```

---

### Task 2: Add acquisition tools to existing MCP server

**Files:**
- Modify: `supabase/functions/mcp-server/index.ts`

**Interfaces:**
- Consumes: `acquisition_events` table from Task 1, `user_stage_progress.referred_by`
- Produces: 4 new MCP tools added to the existing `viberise` MCP server: `log_acquisition_event`, `get_acquisition_summary`, `get_referral_tree`, `set_user_referred_by`

The MCP server is already deployed at `supabase/functions/mcp-server/index.ts`. It uses JSON-RPC 2.0 with a `TOOL_DEFINITIONS` array and a `switch(toolName)` dispatcher at line ~1741. We add our tools to both.

- [ ] **Step 1: Add tool definitions to TOOL_DEFINITIONS array**

In `supabase/functions/mcp-server/index.ts`, find the `TOOL_DEFINITIONS` array (starts ~line 74). Add these 4 tool definitions after the existing entries (before the closing `]`):

```typescript
  // ── Acquisition tracking tools ──
  {
    name: 'log_acquisition_event',
    description: 'Log a client acquisition event. Call when the user tells you about a new client, attendee, or lead and how they found them. Example: "I got 2 new clients this week, both from referrals."',
    inputSchema: {
      type: 'object' as const,
      properties: {
        event_type: { type: 'string', enum: ['client_acquired', 'event_attended', 'lead_captured'], description: 'Type of acquisition event' },
        channel: { type: 'string', enum: ['referral', 'instagram', 'google', 'facebook', 'tiktok', 'email', 'event', 'marketplace', 'meta_ads', 'google_ads', 'cold_outreach', 'partnership', 'podcast', 'youtube', 'linkedin', 'other'], description: 'How they found you' },
        referrer_name: { type: 'string', description: 'Name of the person who referred them (only if channel=referral)' },
        revenue_cents: { type: 'number', description: 'Revenue from this client in cents (optional)' },
        source_detail: { type: 'string', description: 'Specific detail like "Instagram DM" or "Breathwork workshop March 5"' },
        quest_id: { type: 'string', description: 'Quest ID this relates to (optional)' },
      },
      required: ['channel'],
    },
  },
  {
    name: 'get_acquisition_summary',
    description: 'Get the user acquisition dashboard: referral rate, channel mix, monthly trends, and benchmark comparisons. Call when the user asks "how is my business doing?", "where do my clients come from?", or when updating the acquisition dashboard.',
    inputSchema: { type: 'object' as const, properties: {} },
  },
  {
    name: 'get_referral_tree',
    description: 'Get the referral tree: who referred who, super-referrers, and referral chain insights. Call when the user asks about referrals, who their best referrers are, or when building the referral section of the dashboard.',
    inputSchema: { type: 'object' as const, properties: {} },
  },
  {
    name: 'set_user_referred_by',
    description: 'Record who referred this user to the app. Call when the user says "Sarah told me about this" or "I found this through [name]". Used for the compounding referral nudge.',
    inputSchema: {
      type: 'object' as const,
      properties: {
        referred_by: { type: 'string', description: 'Name of the person who referred the user' },
      },
      required: ['referred_by'],
    },
  },
```

- [ ] **Step 2: Add handler functions**

Add these handler functions above the `tools/call` switch statement (near the other `handle*` functions):

```typescript
// ── Acquisition tool handlers ──

async function handleLogAcquisitionEvent(args: any, auth: AuthResult) {
  const { event_type, channel, referrer_name, quest_id, revenue_cents, source_detail } = args
  if (!channel) return errorResult('channel is required')

  const { data, error } = await auth.supabase
    .from('acquisition_events')
    .insert({
      user_id: auth.userId,
      event_type: event_type || 'client_acquired',
      channel,
      referrer_name: channel === 'referral' ? referrer_name : null,
      quest_id: quest_id || null,
      revenue_cents: revenue_cents || null,
      source_detail: source_detail || null,
    })
    .select('id')
    .single()

  if (error) return errorResult(error.message)
  return textResult({ success: true, event_id: data.id, channel, referrer_name })
}

async function handleGetAcquisitionSummary(auth: AuthResult) {
  const { data: events } = await auth.supabase
    .from('acquisition_events')
    .select('channel, created_at, revenue_cents, referrer_name')
    .eq('user_id', auth.userId)
    .eq('event_type', 'client_acquired')
    .order('created_at', { ascending: false })

  const total = events?.length || 0
  const referrals = events?.filter((e: any) => e.channel === 'referral').length || 0
  const referralRate = total > 0 ? Math.round((referrals / total) * 100) : 0

  const channelCounts: Record<string, number> = {}
  for (const e of (events || [])) {
    channelCounts[e.channel] = (channelCounts[e.channel] || 0) + 1
  }

  // Monthly trend (last 6 months)
  const monthlyTrend = []
  for (let i = 5; i >= 0; i--) {
    const date = new Date()
    date.setMonth(date.getMonth() - i)
    const monthKey = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`
    const monthEvents = (events || []).filter((e: any) => e.created_at?.startsWith(monthKey))
    monthlyTrend.push({
      month: monthKey,
      total: monthEvents.length,
      referrals: monthEvents.filter((e: any) => e.channel === 'referral').length,
    })
  }

  const { data: stageData } = await auth.supabase
    .from('user_stage_progress')
    .select('referred_by')
    .eq('user_id', auth.userId)
    .maybeSingle()

  return textResult({
    totalClients: total,
    referralCount: referrals,
    referralRate: `${referralRate}%`,
    channelMix: channelCounts,
    monthlyTrend,
    referredBy: stageData?.referred_by || null,
    benchmarks: {
      wellnessAvg: '46% cite WOM as most effective (Mindbody 2025, n=1,421)',
      coachingShare: '41% of coaching clients from referrals (ICF)',
      compounding: 'Referred clients make 31-57% more referrals (Gershon & Jiang 2024, n=41.2M)',
    },
  })
}

async function handleGetReferralTree(auth: AuthResult) {
  const { data: referrals } = await auth.supabase
    .from('acquisition_events')
    .select('id, referrer_name, source_detail, created_at, revenue_cents')
    .eq('user_id', auth.userId)
    .eq('channel', 'referral')
    .order('created_at', { ascending: true })

  const tree: Record<string, { count: number; first: string; totalRevenue: number }> = {}
  for (const r of (referrals || [])) {
    const name = r.referrer_name || 'Unknown'
    if (!tree[name]) tree[name] = { count: 0, first: r.created_at, totalRevenue: 0 }
    tree[name].count++
    tree[name].totalRevenue += r.revenue_cents || 0
  }

  const superReferrers = Object.entries(tree)
    .filter(([_, v]) => v.count >= 3)
    .sort((a, b) => b[1].count - a[1].count)
    .map(([name, data]) => ({ name, ...data }))

  return textResult({
    totalReferrals: referrals?.length || 0,
    uniqueReferrers: Object.keys(tree).length,
    referralTree: tree,
    superReferrers,
    insight: superReferrers.length > 0
      ? `${superReferrers[0].name} has referred ${superReferrers[0].count} people. Have you thanked them recently?`
      : (referrals?.length || 0) === 0
        ? 'No referral data yet. Tell me about your recent clients and how they found you.'
        : 'No super-referrers yet. Referral patterns emerge after 10+ clients.',
  })
}

async function handleSetUserReferredBy(args: any, auth: AuthResult) {
  const { referred_by } = args
  if (!referred_by) return errorResult('referred_by is required')

  const { error } = await auth.supabase
    .from('user_stage_progress')
    .update({ referred_by })
    .eq('user_id', auth.userId)

  if (error) return errorResult(error.message)
  return textResult({ success: true, referred_by })
}
```

- [ ] **Step 3: Add cases to the tools/call switch**

In the `switch (toolName)` block (~line 1746), add after the existing cases:

```typescript
        case 'log_acquisition_event':
          result = await handleLogAcquisitionEvent(toolArgs, auth)
          break
        case 'get_acquisition_summary':
          result = await handleGetAcquisitionSummary(auth)
          break
        case 'get_referral_tree':
          result = await handleGetReferralTree(auth)
          break
        case 'set_user_referred_by':
          result = await handleSetUserReferredBy(toolArgs, auth)
          break
```
```

- [ ] **Step 4: Deploy MCP server**

```bash
supabase functions deploy mcp-server
```

- [ ] **Step 5: Commit**

```bash
git add supabase/functions/mcp-server/index.ts
git commit -m "feat: add 4 acquisition MCP tools — log events, summary, referral tree, referred-by"
```

---

### Task 3: Build pass + verify

**Files:**
- All files from Tasks 1-2

- [ ] **Step 1: Verify no phone app files were modified**

```bash
git diff --stat main..HEAD -- src/
```

Expected: NO files in `src/` modified. Only `supabase/` files.

- [ ] **Step 2: Run app build to confirm nothing broke**

```bash
npm run build
```

Expected: Clean build, identical to before this branch.

- [ ] **Step 3: Test edge function end-to-end**

```bash
# Log an event
curl -X POST <supabase-url>/functions/v1/acquisition-data \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer <service_role_key>" \
  -d '{"action": "log_event", "user_id": "<test-user-id>", "channel": "referral", "referrer_name": "Sarah", "source_detail": "Workshop attendee"}'

# Get summary
curl -X POST <supabase-url>/functions/v1/acquisition-data \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer <service_role_key>" \
  -d '{"action": "get_summary", "user_id": "<test-user-id>"}'

# Get referral tree
curl -X POST <supabase-url>/functions/v1/acquisition-data \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer <service_role_key>" \
  -d '{"action": "get_referral_tree", "user_id": "<test-user-id>"}'
```

- [ ] **Step 4: Commit**

```bash
git add -A
git commit -m "chore: verify acquisition data system — build clean, edge function tested"
```

---

## What Claude Does With This (not built, just documented)

Once these MCP tools exist, Claude can:

**Capture data conversationally:**
> User: "I ran a workshop last Tuesday. 15 people came, 3 signed up for my program."
> Claude: *calls `log_acquisition_event` 3x with channel='event'*
> "Nice. 3 out of 15 is a 20% conversion, right on the benchmark. How did those 15 find out about the workshop?"

**Compute and nudge:**
> User: "How's my business doing?"
> Claude: *calls `get_acquisition_summary`*
> "You've acquired 12 clients this quarter. 7 from referrals (58%), 3 from Instagram, 2 from events. Your referral rate is above the wellness average of 46%."

**Referral compounding:**
> Claude: *reads `referred_by` from summary*
> "You were introduced to this app by Sarah. She's also referred 4 other people to your workshops. Have you thanked her recently? People who are reminded they were referred make 31-57% more referrals themselves."

**Super-referrer detection:**
> Claude: *calls `get_referral_tree`*
> "Sarah has referred 4 people. That's your super-referrer. Research shows 20% of advocates drive 80% of referrals. Want to send her something?"

## Deferred (not in this plan)

- **Claude Doc dashboard template** — Claude creates/updates this doc using the MCP tools above. The doc format is a product decision, not an engineering task.
- **Cron-updated dashboard** — requires Claude scheduling infrastructure (separate plan)
- **Dome-aware referral nudges** — Phase 3 prerequisite (dome check logic)
- **Referral rewards system** — product decision needed
- **Weekly review integration** — if business questions move back into the phone app later

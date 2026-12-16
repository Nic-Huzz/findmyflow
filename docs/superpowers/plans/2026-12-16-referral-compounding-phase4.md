# Referral Compounding System — Phase 4 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build a science-backed referral loop where referred clients are tagged, prompted to refer at peak moments, and the user sees their referral tree growing. Based on Gershon & Jiang 2024 (n=41.2M, peer-reviewed): referred clients make 31-57% more referrals, and a simple "you were referred" reminder increases referral output by 21%.

**Architecture:** New `acquisition_events` table in Supabase captures all client acquisition data (channel, referrer, revenue). Post-courage-challenge completion flow gets a referral prompt when `wahooClassification === 'vibe'` (the peak positive moment). MCP tool exposes referral data for Claude Doc dashboard. No new React pages — the referral prompt is a new screen (screen 6) in the existing `GroanCompletionModal.jsx` 5-screen flow.

**Verified codebase facts (Dec 16):**
- `GroanCompletionModal.jsx` exists with screens 1-5 (`screen` state). Screen 1=wahoo classification, 2=aftertaste, 3=voice, 4=continue/pivot, 5=share.
- `wahooClassification === 'vibe'` is the check for peak positive state (NOT `vibe_rise` — that's the after_state label).
- `challengeCompletionService.js` handles the save. Line 167: `if (wahooClassification === 'vibe')` triggers confetti.
- Edge functions follow pattern: corsHeaders, OPTIONS handler, jsonResponse helper. See `supabase/functions/admin-data/index.ts`.
- Migrations go in `supabase/migrations/` with format `YYYYMMDDHHMMSS_name.sql`.

**Tech Stack:** React 18, Supabase (new table + RLS), existing `challengeCompletionService.js` hook point, MCP (read-only tool for Claude)

**Spec:** `docs/superpowers/specs/2026-12-16-customer-acquisition-economics-spec.md` (Section: Referral Science, Section: Dome Integration, Section: Channel 4: Referrals)
**Research:** `docs/research/customer-acquisition-benchmarks.md` (Section 13.7: Referral Science)

## Global Constraints

- Never hardcode CSS colors — use `var()` from `theme-tokens.css`
- CSS scoped to parent class
- No em dashes in user-facing copy
- Write so a 12-year-old would understand
- Bioluminescent dark theme on `/7-day-challenge` route
- DB changes require migration SQL documented in the plan
- RLS policies required on new tables

---

### Task 1: Create `acquisition_events` table in Supabase

**Files:**
- Create: SQL migration (run via Supabase dashboard or CLI)
- Document: Migration SQL in this task

**Interfaces:**
- Produces: `acquisition_events` table with RLS. Consumed by Task 2 (write), Task 3 (read via MCP), Task 4 (referral tree query).

- [ ] **Step 1: Write the migration SQL**

```sql
-- acquisition_events: tracks how each client/attendee found the user
-- Feeds referral compounding, channel mix analytics, and Claude Doc dashboard

CREATE TABLE IF NOT EXISTS acquisition_events (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  
  -- What happened
  event_type TEXT NOT NULL CHECK (event_type IN ('client_acquired', 'event_attended', 'lead_captured')),
  
  -- How they found you
  channel TEXT NOT NULL CHECK (channel IN (
    'referral', 'instagram', 'google', 'facebook', 'tiktok', 'email',
    'event', 'marketplace', 'meta_ads', 'google_ads', 'cold_outreach',
    'partnership', 'podcast', 'youtube', 'other'
  )),
  
  -- Referral-specific fields (null for non-referral channels)
  referrer_name TEXT,                    -- "Sarah" (who referred them)
  referrer_acquisition_event_id UUID,    -- links to the referrer's own acquisition event (referral chain)
  was_reminded_they_were_referred BOOLEAN DEFAULT false,  -- Gershon & Jiang: +21% referral output
  
  -- Event-specific fields
  quest_id UUID REFERENCES quests(id),   -- which life path this relates to
  revenue_cents INTEGER,                  -- revenue from this acquisition (nullable)
  currency TEXT DEFAULT 'USD',
  
  -- Context
  notes TEXT,                             -- free-text context
  source_detail TEXT,                     -- e.g., "Instagram DM", "Workshop: Breathwork Basics", "Google Maps"
  
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- RLS: users can only see/create their own events
ALTER TABLE acquisition_events ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can read own acquisition events"
  ON acquisition_events FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own acquisition events"
  ON acquisition_events FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own acquisition events"
  ON acquisition_events FOR UPDATE
  USING (auth.uid() = user_id);

-- Index for dashboard queries
CREATE INDEX idx_acquisition_events_user_created 
  ON acquisition_events (user_id, created_at DESC);

CREATE INDEX idx_acquisition_events_channel 
  ON acquisition_events (user_id, channel);

-- Referral chain index
CREATE INDEX idx_acquisition_events_referrer 
  ON acquisition_events (referrer_acquisition_event_id) 
  WHERE referrer_acquisition_event_id IS NOT NULL;
```

- [ ] **Step 2: Run migration in Supabase dashboard**

Go to Supabase SQL editor → paste and run. Verify table exists with:
```sql
SELECT column_name, data_type FROM information_schema.columns 
WHERE table_name = 'acquisition_events' ORDER BY ordinal_position;
```

- [ ] **Step 3: Commit migration doc**

Save the SQL as `supabase/migrations/20261216000001_acquisition_events.sql` for version control (matches existing naming pattern).

```bash
git add supabase/migrations/20261216000001_acquisition_events.sql
git commit -m "feat: add acquisition_events table with RLS for referral tracking"
```

---

### Task 2: Add referral prompt to post-courage-challenge flow

**Files:**
- Create: `src/components/ReferralPrompt.jsx`
- Create: `src/styles/referral-prompt.css`
- Modify: `src/components/GroanCompletionModal.jsx` (or wherever the post-completion flow renders)

**Interfaces:**
- Consumes: `saveChallengeCompletion()` result (wahooClassification, afterState), `acquisition_events` table from Task 1
- Produces: `<ReferralPrompt userId={id} questId={id} onClose={fn} />` — small modal/card shown after vibe_rise completion

**Design (from spec):**

The referral prompt appears ONLY when:
1. The courage challenge completion has `after_state = vibe_rise` (peak positive moment)
2. The user is at hero stage 7+ (has quests, is working toward income)
3. The prompt hasn't been shown in the last 7 days (don't nag)

The prompt is screen 6 in `GroanCompletionModal.jsx` (after the existing screen 5=share). It only shows when `wahooClassification === 'vibe'`:

```
Great session! Who else would love this?

[Name field] found me through [dropdown: referral/instagram/event/other]

[Save]  [Skip]
```

If the user came from a referral themselves (check `acquisition_events` where channel='referral' AND user_id matches), show the Gershon & Jiang nudge:
> "You were introduced by [referrer]. Who else in your life would benefit?"

- [ ] **Step 1: Create the CSS**

```css
/* src/styles/referral-prompt.css */

.referral-prompt {
  margin-top: 16px;
  padding: 16px;
  border-radius: 12px;
  background: var(--bg-muted);
  border: 1px solid var(--border-light);
}

.referral-prompt__title {
  font-size: 15px;
  font-weight: 600;
  color: var(--text-primary);
  margin-bottom: 8px;
}

.referral-prompt__subtitle {
  font-size: 13px;
  color: var(--text-secondary);
  margin-bottom: 12px;
  line-height: 1.4;
}

.referral-prompt__form {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.referral-prompt__input {
  padding: 10px 12px;
  border-radius: 8px;
  border: 1px solid var(--border-input);
  background: var(--bg-input);
  color: var(--text-primary);
  font-size: 14px;
}

.referral-prompt__select {
  padding: 10px 12px;
  border-radius: 8px;
  border: 1px solid var(--border-input);
  background: var(--bg-input);
  color: var(--text-primary);
  font-size: 14px;
}

.referral-prompt__actions {
  display: flex;
  gap: 8px;
  margin-top: 8px;
}

.referral-prompt__save {
  flex: 1;
  padding: 10px;
  border-radius: 8px;
  background: var(--gradient-primary);
  color: var(--text-on-gradient);
  font-weight: 600;
  font-size: 14px;
  border: none;
  cursor: pointer;
}

.referral-prompt__skip {
  padding: 10px 16px;
  border-radius: 8px;
  background: transparent;
  color: var(--text-muted);
  font-size: 13px;
  border: none;
  cursor: pointer;
}
```

- [ ] **Step 2: Create ReferralPrompt component**

```jsx
// src/components/ReferralPrompt.jsx
import { useState } from 'react'
import { supabase } from '../lib/supabaseClient'
import '../styles/referral-prompt.css'

const CHANNEL_OPTIONS = [
  { value: 'referral', label: 'Someone referred them' },
  { value: 'instagram', label: 'Instagram' },
  { value: 'google', label: 'Google search' },
  { value: 'event', label: 'Came to an event' },
  { value: 'facebook', label: 'Facebook' },
  { value: 'email', label: 'Email list' },
  { value: 'other', label: 'Other' },
]

export default function ReferralPrompt({ userId, questId, referrerName, onSaved, onSkip }) {
  const [name, setName] = useState('')
  const [channel, setChannel] = useState('referral')
  const [saving, setSaving] = useState(false)

  const handleSave = async () => {
    if (!name.trim()) return
    setSaving(true)
    
    await supabase.from('acquisition_events').insert({
      user_id: userId,
      event_type: 'client_acquired',
      channel,
      referrer_name: channel === 'referral' ? name.trim() : null,
      source_detail: channel !== 'referral' ? name.trim() : null,
      quest_id: questId,
    })
    
    setSaving(false)
    onSaved?.()
  }

  return (
    <div className="referral-prompt">
      <div className="referral-prompt__title">
        {referrerName
          ? `You were introduced by ${referrerName}. Who else would benefit?`
          : 'Great session! Who else would love this?'
        }
      </div>
      <div className="referral-prompt__subtitle">
        Got a new client or attendee recently? Track how they found you.
      </div>
      <div className="referral-prompt__form">
        <input
          className="referral-prompt__input"
          placeholder="Their name"
          value={name}
          onChange={e => setName(e.target.value)}
        />
        <select
          className="referral-prompt__select"
          value={channel}
          onChange={e => setChannel(e.target.value)}
        >
          {CHANNEL_OPTIONS.map(o => (
            <option key={o.value} value={o.value}>{o.label}</option>
          ))}
        </select>
        <div className="referral-prompt__actions">
          <button className="referral-prompt__save" onClick={handleSave} disabled={saving || !name.trim()}>
            {saving ? 'Saving...' : 'Save'}
          </button>
          <button className="referral-prompt__skip" onClick={onSkip}>
            Skip
          </button>
        </div>
      </div>
    </div>
  )
}
```

- [ ] **Step 3: Wire into GroanCompletionModal as screen 6**

Read `src/components/GroanCompletionModal.jsx`. It has `const [screen, setScreen] = useState(...)` with screens 1-5. Add screen 6 for the referral prompt.

At the top, add import:
```jsx
import ReferralPrompt from './ReferralPrompt'
```

Add state for 7-day cooldown check:
```jsx
const [showReferral, setShowReferral] = useState(false)

// Check cooldown on mount
useEffect(() => {
  const lastPrompt = localStorage.getItem('fmf_last_referral_prompt')
  const daysSince = lastPrompt ? (Date.now() - Number(lastPrompt)) / 86400000 : 999
  setShowReferral(daysSince >= 7)
}, [])
```

In the screen transition logic (after screen 5 finishes or where the modal would normally close for vibe classification), add:
```jsx
// After share screen (5), if vibe and cooldown passed, show referral (6)
if (wahooClassification === 'vibe' && showReferral) {
  setScreen(6)
} else {
  // normal close
}
```

Add screen 6 render block after screen 5:
```jsx
{screen === 6 && (
  <ReferralPrompt
    userId={userId}
    questId={sourceQuestId}
    referrerName={localStorage.getItem('fmf_referrer_name')}
    onSaved={() => {
      localStorage.setItem('fmf_last_referral_prompt', String(Date.now()))
      onClose()
    }}
    onSkip={() => {
      localStorage.setItem('fmf_last_referral_prompt', String(Date.now()))
      onClose()
    }}
  />
)}
```

**Key:** The referral screen shows ONLY when `wahooClassification === 'vibe'` AND the last prompt was 7+ days ago. For all other classifications (peace, anxious, shutdown), the modal skips screen 6 entirely.

- [ ] **Step 4: Commit**

```bash
git add src/components/ReferralPrompt.jsx src/styles/referral-prompt.css src/components/GroanCompletionModal.jsx
git commit -m "feat: referral prompt after vibe_rise courage challenges — Gershon & Jiang nudge"
```

---

### Task 3: Create MCP tool for referral data

**Files:**
- Create: `supabase/functions/get-acquisition-data/index.ts` (or add to existing Scale MCP)

**Interfaces:**
- Consumes: `acquisition_events` table from Task 1
- Produces: MCP tool `get_acquisition_data` returning: referral rate, channel mix, referral tree, monthly trend

**Note:** This task creates the Supabase edge function that Claude MCP calls. The actual MCP tool registration depends on the Scale MCP architecture (see `supabase/functions/` for existing pattern).

- [ ] **Step 1: Create the edge function**

```typescript
// supabase/functions/get-acquisition-data/index.ts
import { serve } from 'https://deno.land/std@0.168.0/http/server.ts'
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.7.1'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

function jsonResponse(data: unknown, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { ...corsHeaders, 'Content-Type': 'application/json' },
  })
}

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders })
  }

  const { user_id, query_type } = await req.json()
  
  const supabase = createClient(
    Deno.env.get('SUPABASE_URL')!,
    Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
  )

  if (query_type === 'summary') {
    // Channel mix + referral rate
    const { data: events } = await supabase
      .from('acquisition_events')
      .select('channel, created_at, revenue_cents, referrer_name')
      .eq('user_id', user_id)
      .eq('event_type', 'client_acquired')
      .order('created_at', { ascending: false })

    const total = events?.length || 0
    const referrals = events?.filter(e => e.channel === 'referral').length || 0
    const referralRate = total > 0 ? Math.round((referrals / total) * 100) : 0

    // Channel breakdown
    const channelCounts = {}
    for (const e of (events || [])) {
      channelCounts[e.channel] = (channelCounts[e.channel] || 0) + 1
    }

    // Monthly trend (last 6 months)
    const monthlyTrend = []
    for (let i = 5; i >= 0; i--) {
      const date = new Date()
      date.setMonth(date.getMonth() - i)
      const monthKey = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`
      const monthEvents = (events || []).filter(e => e.created_at?.startsWith(monthKey))
      monthlyTrend.push({
        month: monthKey,
        total: monthEvents.length,
        referrals: monthEvents.filter(e => e.channel === 'referral').length,
      })
    }

    return jsonResponse({
      totalClients: total,
      referralCount: referrals,
      referralRate: `${referralRate}%`,
      channelMix: channelCounts,
      monthlyTrend,
      benchmarkComparison: referralRate >= 46
        ? 'Above wellness average (46% cite WOM as most effective, Mindbody n=1,421)'
        : `Below wellness average. ${46 - referralRate}% gap to close.`,
    }))
  }

  if (query_type === 'referral_tree') {
    // Who referred who (chain visualization)
    const { data: referrals } = await supabase
      .from('acquisition_events')
      .select('id, referrer_name, referrer_acquisition_event_id, source_detail, created_at')
      .eq('user_id', user_id)
      .eq('channel', 'referral')
      .order('created_at', { ascending: true })

    // Build tree: group by referrer
    const tree = {}
    for (const r of (referrals || [])) {
      const name = r.referrer_name || 'Unknown'
      if (!tree[name]) tree[name] = { referrals: 0, first: r.created_at }
      tree[name].referrals++
    }

    // Find super-referrers (Hormozi: 1 in 10 refers 10)
    const superReferrers = Object.entries(tree)
      .filter(([_, v]) => v.referrals >= 3)
      .sort((a, b) => b[1].referrals - a[1].referrals)

    return jsonResponse({
      totalReferrals: referrals?.length || 0,
      uniqueReferrers: Object.keys(tree).length,
      referralTree: tree,
      superReferrers: superReferrers.map(([name, data]) => ({
        name,
        referrals: data.referrals,
        since: data.first,
      })),
      insight: superReferrers.length > 0
        ? `${superReferrers[0][0]} has referred ${superReferrers[0][1].referrals} people. Have you thanked them recently?`
        : 'No super-referrers yet. It takes 10+ clients before referral patterns emerge.',
    }))
  }

  return jsonResponse({ error: 'Unknown query_type' }, 400)
})
```

- [ ] **Step 2: Deploy edge function**

```bash
supabase functions deploy get-acquisition-data
```

- [ ] **Step 3: Commit**

```bash
git add supabase/functions/get-acquisition-data/
git commit -m "feat: acquisition data edge function for Claude MCP — referral tree + channel mix"
```

---

### Task 4: "You were referred" reminder system

**Files:**
- Modify: `src/components/ReferralPrompt.jsx` (add reminder logic)
- Modify: Post-completion flow to check if user was referred

**Interfaces:**
- Consumes: `acquisition_events` table (check if current user was themselves referred)
- Produces: Enhanced referral prompt that shows "You were referred by [name]" nudge

**The science:** Gershon & Jiang (2024) found that reminding someone "you were referred" increases their own referral output by 21%. This is a one-time lookup per user.

- [ ] **Step 1: Add helper to check if user was referred**

```javascript
// In ReferralPrompt.jsx or a utility file
async function getUserReferrerName(userId) {
  // Check if any acquisition_event shows this user was referred
  // This requires the user to have logged their OWN acquisition
  // For now, check localStorage for a stored referrer name
  return localStorage.getItem('fmf_referrer_name') || null
}
```

**Note:** In the full implementation, this would query the user's own acquisition record. For V1, we store the referrer name in localStorage when the user first indicates they were referred (e.g., during onboarding or when they first use the referral prompt).

- [ ] **Step 2: Store referrer on first referral prompt interaction**

When a user SAVES a referral with channel='referral', also store their own referrer awareness. If they indicate "someone referred ME to this app," store that name:

```javascript
// Add to onboarding or first referral interaction
localStorage.setItem('fmf_referrer_name', referrerName)
```

- [ ] **Step 3: Commit**

```bash
git add src/components/ReferralPrompt.jsx
git commit -m "feat: 'you were referred' reminder — Gershon & Jiang +21% referral output nudge"
```

---

### Task 5: Build pass + verify

**Files:**
- All files from Tasks 1-4

- [ ] **Step 1: Run production build**

```bash
npm run build
```

- [ ] **Step 2: Verify edge cases**

- Stage 6 user: no referral prompt shown (below stage 7)
- Stage 9 user, peace classification: no referral prompt (not vibe_rise)
- Stage 9 user, vibe classification: referral prompt shown
- Same user, next day: prompt NOT shown (7-day cooldown)
- Save with no name: button disabled
- Save with name + channel: writes to acquisition_events

- [ ] **Step 3: Commit**

```bash
git add -A
git commit -m "fix: referral system edge cases and build verification"
```

---

## Deferred (not in this plan)

- **Dome-aware referral nudge variants** (Phase 3 prerequisite — needs dome-check logic)
- **Referral tree visualization** (Claude Doc renders this, not in-app)
- **Super-referrer celebration** ("Sarah just referred her 5th person!")
- **Referral rewards system** (structured incentives — needs product decision)
- **Weekly review referral check** (integrate into existing weekly review flow)
- **MCP tool registration** (depends on Scale MCP architecture — the edge function is ready, wiring into MCP schema is separate)

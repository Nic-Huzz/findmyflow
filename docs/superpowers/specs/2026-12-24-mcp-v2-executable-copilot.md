# MCP V2: Executable Co-Pilot

**Date:** 2026-12-24
**Status:** Vision captured, not yet designed
**Depends on:** V1 MCP (4 tools) deployed and working
**Reference:** Shaun Kay Ops Manager system at `/Users/nichuzz/creations/Clients/Coding/Shaun/claude-project/SPEC.md` — proven pattern for CRM-through-Claude

---

## Vision

V1 shows the execution dashboard and loads guru skills. V2 makes every action item EXECUTABLE — Claude doesn't just advise, it builds the thing with you and saves the result to the app's database. The user does the work in Claude, it shows up in the game.

---

## V2 Features (all approved)

### 1. Name + Avatar Header

Show at the top of every co-pilot artifact:

```
[avatar]  Playful Rebel
           Breathwork Facilitation
           Rung 2 · Experience Ladder
```

Data: `user_stage_progress.hero_avatar_url` + `lead_flow_profiles.custom_essence_name` + `quests.label` + `user_career_progress.current_rung` + ladder_type from `careerLadders.js`

### 2. CRM Built Through Claude

When user reaches "Add First Contacts" on the execution dashboard, Claude asks "who are your first 5 potential clients?" and creates `crm_contacts` rows directly.

**MCP action:** `create_contact`
```json
{ "action": "create_contact", "name": "Sarah", "email": "sarah@email.com",
  "source": "referral", "pipeline_stage": "lead", "quest_id": "uuid",
  "notes": "Met at breathwork session, interested in private package" }
```
Writes to `crm_contacts` table (already exists in the app).

### 3. Pipeline Tracking Per Person

Each contact has a pipeline stage: Lead → Opportunity → Customer → Evangelist. Claude moves them through stages as the user reports conversations.

**MCP action:** `update_contact_stage`
```json
{ "action": "update_contact_stage", "contact_id": "uuid", 
  "new_stage": "opportunity", "notes": "Had discovery call, interested in 8-week package" }
```

### 4. Person Lookup

"Tell me about Sarah" → Claude returns everything about one person:
- How they found you (acquisition event)
- Pipeline stage + days at current stage
- What they've paid (revenue from moves/acquisition events)
- Referrals they've made
- Last touchpoint
- Suggested action

**MCP tool:** `lookup_contact`
```json
{ "action": "lookup_contact", "query": "Sarah" }
```
Searches `crm_contacts` by name, returns enriched view with linked `acquisition_events` and `monopoly_moves`.

### 5. Warm Outreach Drafts

When user reaches "Start Warm Outreach" on execution dashboard, Claude loads `/dm-copy` guru skill WITH the contact's data.

Flow: Claude reads contact list → picks contacts at "lead" stage with no recent touchpoint → drafts personalised DMs → user approves → Claude marks as "contacted"

**MCP action:** `log_touchpoint`
```json
{ "action": "log_touchpoint", "contact_id": "uuid", 
  "type": "dm", "platform": "instagram", "notes": "Sent DM about upcoming retreat" }
```

### 6. Stale Pipeline Alerts

Co-pilot artifact shows contacts stuck at a stage for 14+ days:

```
⚠ STALE PIPELINE
Sarah — Lead for 21 days, no touchpoint since Dec 3
Mike — Opportunity for 18 days, no follow-up after consult
[Draft follow-up for Sarah →]
```

**MCP computation:** Query `crm_contacts` where `updated_at < 14 days ago` and `pipeline_stage NOT IN ('customer', 'evangelist')`. Return top 5 stale contacts sorted by days stuck.

### 7. Lead Velocity

Co-pilot shows:
```
THIS WEEK: 4 new leads (↑2 from last week)
THIS MONTH: 12 clients, $4,200 revenue
Referral rate: 58% (benchmark: 46%) ✓
```

**Data:** Already available from `acquisition_events` in `get_game_state`. Add week-over-week comparison by querying current week vs previous week counts.

### 8. Email Sequence Execution

When user reaches "Create Welcome Email Sequence," Claude loads `/email-sequence` guru skill, writes the emails, then SAVES them:

**MCP action:** `save_email_sequence`
```json
{ "action": "save_email_sequence", "quest_id": "uuid",
  "name": "Welcome Sequence",
  "steps": [
    { "delay_days": 0, "subject": "Welcome to the journey", "body": "..." },
    { "delay_days": 3, "subject": "What to expect", "body": "..." },
    { "delay_days": 7, "subject": "Your first step", "body": "..." }
  ]
}
```
Writes to `crm_email_sequences` + `crm_email_steps` tables (already exist in the app).

### 9. Week-Over-Week Deltas

Every number on the co-pilot artifact shows a delta:
```
$4,200 revenue (↑$1,800 from last month)
3 moves (↓1 from last week)
58% referral rate (steady)
```

**Implementation:** Requires temporal snapshots. Options:
- **A. Scorecard tab (Shaun's approach):** A `copilot_snapshots` table where the MCP writes a row each session with key metrics. Deltas computed from last snapshot.
- **B. Computed from raw data:** Query acquisition_events, monopoly_moves, milestone_tasks for current period vs previous period. No new table needed but heavier queries.

Recommendation: B for V2 (no new table), A for V3 if performance matters.

---

## Outputs + Actions Audit: Where Does Each Output Live?

| Action Item | Current Output | Executable Version | Storage |
|---|---|---|---|
| Build landing page | Copy in chat (lost) | Save to `crm_pages` with URL + copy | Existing table |
| Create email sequence | Emails in chat (lost) | Save to `crm_email_sequences` + steps | Existing table |
| Add contacts | User opens app | Claude creates `crm_contacts` rows | Existing table |
| Draft lead magnet | Outline in chat (lost) | Save to `business_launch_outputs.lead_gen` | New table (migration ready) |
| Write offer pitch | Pitch in chat (lost) | Save to `business_launch_outputs.offer` | New table |
| Draft sales script | Script in chat (lost) | Save to `crm_scripts` or `crm_generated_assets` | Existing table |
| Content plan | Plan in chat (lost) | Save to `crm_weekly_tasks` or content calendar | Existing table |
| Warm outreach DMs | DMs in chat (lost) | Save drafts + log touchpoints on contacts | Existing table |
| Log a move | Already executable | `log_progress.log_move` → `monopoly_moves` | V1 tool |
| Mark sell out step | Already executable | `log_progress.mark_sellout_step` | V1 tool |

**Key insight:** Most storage tables already exist from the CRM system built in the Scale portal. The MCP just needs write access to them. No new tables required for most features.

---

## Data Hosting Question: Google Sheets vs Supabase vs Claude Docs

| Option | Pros | Cons |
|---|---|---|
| **Supabase (current)** | App renders it, MCP reads/writes it, RLS security, relational | User can't see raw data without the app |
| **Google Sheets (Shaun's model)** | User can see/edit directly, familiar, shareable | No RLS, manual sync needed, schema fragile |
| **Claude Docs** | Lives right in the conversation, visual, updatable | No programmatic read, can't query, ephemeral |

**Recommendation:** Keep Supabase as the data layer. The app renders it. The MCP reads/writes it. Claude Docs show the co-pilot view (execution dashboard). Don't add Google Sheets — it's complexity for complexity's sake. The user interacts through Claude (MCP) and the app. They don't need a third interface.

If the user specifically asks to see their contacts in a spreadsheet, Claude can generate a Claude Doc table from the CRM data. But it's a view, not the source of truth.

---

## New MCP Actions for V2

Add to `log_progress` tool:

```typescript
// CRM actions
{ action: 'create_contact', name, email?, source, pipeline_stage, quest_id?, notes? }
{ action: 'update_contact_stage', contact_id, new_stage, notes? }
{ action: 'log_touchpoint', contact_id, type, platform?, notes? }
{ action: 'lookup_contact', query }  // search by name, returns enriched view

// Asset creation actions  
{ action: 'save_email_sequence', quest_id, name, steps[] }
{ action: 'save_landing_page', quest_id, url?, copy, status? }
{ action: 'save_outreach_draft', contact_id, message, platform }
{ action: 'save_content_plan', quest_id, plan_data }
{ action: 'save_sales_script', quest_id, script_text, framework? }
```

Or split into a separate `crm_action` tool if `log_progress` gets too big.

---

## Verified Table Schemas (from live Supabase, Dec 24 2026)

### `crm_contacts` — the contact list
```
id UUID PK, user_id UUID FK, name TEXT NOT NULL,
email TEXT, phone TEXT, company TEXT,
lifecycle_stage TEXT DEFAULT 'lead',  -- lead/opportunity/customer/evangelist
source TEXT DEFAULT 'Other',
tags TEXT[], notes TEXT,
social_handle TEXT, platform TEXT,
engagement_type TEXT, outreach_status TEXT,
priority INT, temperature TEXT,
last_message TEXT, outreach_status_entered_at TIMESTAMPTZ,
project TEXT DEFAULT 'findmyflow',
created_at, updated_at
```

### `crm_email_sequences` — email sequence metadata
```
id UUID PK, user_id UUID FK, name TEXT NOT NULL,
sequence_type TEXT DEFAULT 'nurture',  -- cold/welcome/nurture/launch/re-engagement/post-purchase
description TEXT, status TEXT DEFAULT 'draft',
steps_count INT DEFAULT 0, subscribers_count INT DEFAULT 0,
open_rate NUMERIC DEFAULT 0, click_rate NUMERIC DEFAULT 0,
created_at, updated_at
```

### `crm_email_steps` — individual emails in a sequence
```
id UUID PK, sequence_id UUID FK, user_id UUID FK,
step_number INT NOT NULL, subject TEXT NOT NULL, body TEXT,
delay_days INT DEFAULT 1,
sent_count INT DEFAULT 0, open_count INT DEFAULT 0, click_count INT DEFAULT 0,
created_at, updated_at
```

### `crm_pages` — landing pages
```
id UUID PK, user_id UUID FK, project_id UUID,
name TEXT NOT NULL, page_type TEXT NOT NULL, url TEXT,
description TEXT, status TEXT DEFAULT 'draft',
visitors INT DEFAULT 0, conversions INT DEFAULT 0, conversion_rate NUMERIC,
generated_copy JSONB DEFAULT '{}',
created_at, updated_at
```

### `sales_deals` — pipeline deals
```
id UUID PK, user_id UUID FK, project_id UUID,
contact_name TEXT NOT NULL, contact_email TEXT, contact_phone TEXT, contact_id UUID,
source TEXT DEFAULT 'Manual', product_type TEXT NOT NULL,
value INT DEFAULT 0, status TEXT DEFAULT 'lead',  -- lead/qualified/proposal/negotiation/won/lost
probability INT DEFAULT 30,
expected_close_date DATE, actual_close_date DATE,
notes TEXT, conversation_screenshot_url TEXT,
pain_score INT, trust_score INT, urgency_score INT, fit_score INT,
lead_total_score INT DEFAULT 0, lead_temperature VARCHAR DEFAULT 'cold',
stage_history JSONB DEFAULT '[]',
last_contact_date DATE, next_follow_up_date DATE, contact_count INT DEFAULT 0,
meeting_scheduled_at TIMESTAMPTZ, meeting_showed BOOLEAN,
is_continuity BOOLEAN DEFAULT false, continuity_status TEXT,
monthly_value NUMERIC, churn_reason TEXT,
offer_category TEXT, offer_type TEXT, experience_id UUID,
created_at, updated_at
```

### `content_history` — generated content
```
id UUID PK, user_id UUID FK, project_id UUID,
content TEXT NOT NULL, content_type TEXT NOT NULL, platform TEXT NOT NULL,
scheduled_day TEXT, scheduled_date DATE,
status TEXT DEFAULT 'draft',  -- draft/approved/scheduled/posted
posted_at TIMESTAMPTZ, engagement_data JSONB DEFAULT '{}',
voice_profile_id UUID, source TEXT DEFAULT 'single',
content_intent TEXT DEFAULT 'give', cta_type TEXT, cta_text TEXT,
funnel_stage_target TEXT, experience_id UUID,
created_at, updated_at
```

### `deal_outcomes` — win/loss tracking
```
id UUID PK, user_id UUID FK, deal_id UUID,
outcome TEXT NOT NULL,  -- won/lost
primary_reason TEXT, secondary_reasons TEXT[],
competitor_mentioned TEXT,
price_factor BOOLEAN, timing_factor BOOLEAN, fit_factor BOOLEAN,
notes TEXT, created_at
```

---

## Execution Map: Each Sell Out Step → What MCP Writes

| Sell Out Step | Guru Skill | MCP Write Action | Table | Key Fields |
|---|---|---|---|---|
| Build Core Offer | hormozi-offers | `save_launch_phase(phase:'offer')` | `business_launch_outputs` | grand_slam_name, pricing, guarantee |
| Package Offer Stack | hormozi-offers | `save_launch_phase(phase:'revenue')` | `business_launch_outputs` | attraction/upsell/downsell/continuity types |
| Choose Lead Magnet | hormozi-leads | `save_launch_phase(phase:'lead_gen')` | `business_launch_outputs` | lead_magnet type + description |
| Choose Leads Strategy | hormozi-leads | `save_launch_phase(phase:'lead_gen')` | `business_launch_outputs` | channel, rule_of_100_action |
| Set Pricing | hormozi-offers | `save_launch_phase(phase:'offer')` | `business_launch_outputs` | pricing (update existing) |
| Create Content Plan | content-strategy | `save_content_plan` | `crm_content_plans` (header: week_start) + `crm_content_items` (items: content_type, phase, context, post_day) | Plan header + individual content items |
| Build Landing Page | landing-page-copy | `save_landing_page` | `crm_pages` | name, page_type, generated_copy |
| Publish First 3 Posts | social-content | `save_content` | `content_history` | content, content_type, platform |
| Start Warm Outreach | dm-copy | `save_outreach_draft` + `log_touchpoint` | `crm_contacts` | outreach_status, last_message |
| Add First Contacts | — | `create_contact` | `crm_contacts` | name, email, source, lifecycle_stage |
| Create Email Sequence | email-sequence | `save_email_sequence` | `crm_email_sequences` + `crm_email_steps` | name, type, steps with subject/body/delay |
| Set Up Sales Pipeline | — | `create_deal` | `sales_deals` | contact_name, product_type, value, status |
| Save Sales Script | hormozi-offers | `save_content` | `content_history` | content (script text), content_type='script' |
| Design Upsell | hormozi-offers | `save_launch_phase(phase:'revenue')` | `business_launch_outputs` | upsell type + price |
| Design Downsell | hormozi-offers | `save_launch_phase(phase:'revenue')` | `business_launch_outputs` | downsell type + price |
| Design Continuity | hormozi-models | `save_launch_phase(phase:'revenue')` | `business_launch_outputs` | continuity type + price |

Every step produces a database record. Nothing stays in chat.

---

## Rung-Based CRM Customisation

The CRM section of the co-pilot adapts based on the user's current rung. Claude doesn't show pipeline to someone running events. Claude doesn't show event capacity to a freelancer.

### V2 CRM Features (scope)

| Feature | Tables | V2? | Why |
|---|---|---|---|
| **Contacts** (add, lifecycle stage, source, follow-up) | `crm_contacts` | YES | Universal — every rung needs a contact list |
| **Pipeline** (lead → proposal → won/lost) | `sales_deals` | YES | Core for pipeline-based rungs, useful for event-based |
| **Email Sequences** (write to existing fields) | `crm_email_sequences` + `crm_email_steps` | YES | Use existing tables when that feature is built |
| **Content** (save generated content) | `content_history` | YES | Use existing table when content features are added |
| Warm Outreach (status tracking, DM drafts) | `crm_contacts` outreach fields | V3 | Nice-to-have, contacts covers the basics |
| Landing Pages (tracker, copy storage) | `crm_pages` | V3 | Low priority until user has traffic |
| Expenses (monthly tracker) | `project_expenses` | V3 | Useful but not blocking |
| Reports (revenue, funnel, P&L) | Multiple | V3 | Co-pilot gap section covers the basics |
| Ascension (value ladder) | `sales_deals` | V3 | Needs deal volume first |
| Smart Alerts | Multiple | V3 | Nudges in `get_next_step` cover this |

### Event Architecture (verified Dec 24)

Three-layer model — all tables exist:

```
experience_templates (the PRODUCT — reusable, create once)
├── name, description, experience_type, duration_minutes
├── default_ticket_price, modalities[], equipment_needed[]
├── runsheet JSONB, shift_arc JSONB, setup_notes
├── times_delivered, avg_attendees (auto-computed)
│
└── experiences (each INSTANCE of that product)
    ├── template_id FK → experience_templates
    ├── experience_date DATE ← the when
    ├── venue TEXT ← the where
    ├── capacity INT ← how many can come
    ├── ticket_price, early_bird_price, booking_url
    ├── status (planned/active/completed)
    │
    ├── contact_experiences (who's attending)
    │   ├── contact_id FK → crm_contacts
    │   ├── attended BOOLEAN
    │   └── role TEXT
    │
    └── monopoly_moves (the courage + business score)
        ├── experience_id FK → experiences (NEW — migration 20261224300000)
        ├── pre-scores (remarkability), post-scores (actuals)
        ├── dimension_values (via groan_challenges)
        └── revenue_actual, people_actual, trunk_tags
```

**Product library flow:** User tells Claude "I run breathwork sessions" → Claude creates an `experience_template` (the reusable product). Each time they run one, Claude creates an `experience` from the template (with date, venue, capacity). When they're ready to commit, a `monopoly_move` is created linked to the experience (with courage dimensions). After the event, post-scores + actuals fill in.

**MCP actions for events:**
```
{ action: 'create_template', name, experience_type, default_ticket_price, capacity, duration_minutes }
{ action: 'create_experience', template_id, experience_date, venue, capacity?, ticket_price? }
{ action: 'log_attendance', experience_id, attendees: [{ name, email?, attended }] }
```

`log_attendance` creates `crm_contacts` rows (if new) + `contact_experiences` links + updates `experience.total_revenue`. When the linked move is completed, reinforcement fires to increment Get Paid + Master It tier tracks.

**Co-pilot event view data sources:**
- Upcoming events: `SELECT * FROM experiences WHERE user_id = X AND experience_date >= today AND status != 'completed' ORDER BY experience_date`
- Spots filled: `SELECT count(*) FROM contact_experiences WHERE experience_id = X`
- Capacity: `experiences.capacity`
- Venue/date: `experiences.venue`, `experiences.experience_date`

### What Each Rung Sees

**Event-based rungs** (per_session, group_program, ticket_event, venue_series):

```
[avatar] Playful Rebel · Breathwork · Rung 2

NEXT EVENTS
  Sat 10am — Breathwork at Potato Head (8/12 spots)  [Log attendance →]
  Tue 6pm — Yin Yoga in park (3/10 spots)

CONTACTS (12)  ·  3 leads  ·  7 clients  ·  2 referrers
  ⚠ Sarah — no follow-up 18 days              [Draft DM →]
  ⚠ Mike — attended 2x, never bought package   [Draft offer →]

THIS MONTH  $1,200 revenue  ·  2 events  ·  24 people
  Referral rate: 58% (↑12% from last month)

EXECUTION DASHBOARD
  🔧 Setup (2/5)  🏗️ Build (0/3)  🧪 Test (0/2)  🔄 System (0/3)  📊 Measure (0/1)

🔒 "If I charge more, people won't come"      [Clear →]
```

**Pipeline-based rungs** (freelance_project, retainer, coaching_package):

```
[avatar] Playful Rebel · Web Dev · Rung 2

PIPELINE
  2 leads  ·  1 proposal ($5K)  ·  1 active ($2.5K)
  ⚠ Mike — proposal sent 12 days ago          [Draft follow-up →]

CONTACTS (8)  ·  5 leads  ·  2 clients  ·  1 referrer

THIS MONTH  $2,500 revenue  ·  1 project  ·  $7.5K pipeline

EXECUTION DASHBOARD
  🔧 Setup (3/4)  🏗️ Build (1/3)  🧪 Test (0/2)  🔄 System (0/2)  📊 Measure (0/1)
```

**Growth-based rungs** (content, digital_product, membership):

```
[avatar] Playful Rebel · Yoga Content · Rung 4

AUDIENCE
  Email list: 450 (↑32 this month)
  Content: 12 posts this month

MEMBERS (45 active)
  Churn: 2 this month (4.4%)  ·  Renewals due: 5 this week
  ⚠ 3 members inactive 30+ days               [Draft re-engagement →]

THIS MONTH  $1,350 recurring  ·  $200 digital sales

EXECUTION DASHBOARD
  🔧 Setup (4/4)  🏗️ Build (2/4)  🧪 Test (1/2)  🔄 System (2/5)  📊 Measure (0/2)
```

The header and execution dashboard stay the same across all rungs. Only the middle CRM section adapts based on what kind of business the rung implies.

### Rung → View Type Mapping

```typescript
const RUNG_VIEW_TYPE: Record<string, string> = {
  employed: 'minimal',
  per_session: 'event',
  coaching_package: 'pipeline',
  group_program: 'event',
  freelance_project: 'pipeline',
  retainer: 'pipeline',
  productized: 'pipeline',
  ticket_event: 'event',
  venue_series: 'event',
  content: 'growth',
  digital_product: 'growth',
  membership: 'growth',
  certification: 'pipeline',
  agency: 'pipeline',
}
```

This mapping determines which CRM section renders in the co-pilot artifact. The MCP doesn't need to implement the views — Claude reads the rung, looks up the view type, and renders the right artifact sections.

---

## Implementation Order

1. Deploy V1 MCP (4 tools) — get the execution dashboard working
2. Add header (name + avatar) to co-pilot artifact instructions
3. Add `create_contact` + `update_contact_stage` + `lookup_contact` to MCP
4. Add `save_email_sequence` + `save_landing_page` to MCP
5. Add stale pipeline alerts + lead velocity to `get_next_step` response
6. Add `log_touchpoint` + warm outreach flow
7. Add week-over-week deltas
8. Add person lookup as rich response

Each step is independently shippable. User gets value at every step.

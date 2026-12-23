# Unified MCP — Design Spec

**Date:** 2026-12-21 (updated 2026-12-21 — corrected Hormozi accuracy, diagnostic approach, enriched outcomes, clean-slate decision, improvements)
**Status:** Design approved, ready for implementation plan
**Purpose:** Bridge FindMyFlow (self-knowledge + game), Scale (positioning + delivery + marketing), and Guru Stack (business expertise) into a single MCP co-pilot that answers "How do I make money doing this?"

---

## 1. Vision

A power user finishes onboarding and picks a life path. They connect the MCP to Claude. From that moment, Claude becomes their business co-pilot — guiding them through a proven pipeline, backed by real benchmark data, with expert frameworks loaded on demand. The phone app shows their progress. Claude tells them what to do next.

**The pipeline:**
```
Remarkable (position yourself, once)
     → Moves (deliver experiences, per event)
          → Sell Out (fill your sessions, 18-step checklist)
               → Guru Stack (expert help, on demand)
```

**The MCP's job:** Route the user to the ONE right next step. Never show 8 options. Always show THE answer.

---

## 2. Architecture

### 2.1 Where it lives

Supabase Edge Function at `supabase/functions/mcp-server/index.ts`. **Complete rewrite** — the existing 12-tool Vibe Rise MCP (1,996 lines) is removed entirely. V1 backup preserved at `index.v1-backup.ts`.

**Why clean slate, not refactor:** The old MCP reads from the old data model (quest_completions, user_skill_progress, nikigai_clusters, user_projects). The new MCP reads from the Ambition Game model (ambition_milestones, milestone_tasks, milestone_locks, monopoly_moves). Zero code reuse — different tables, different response shapes, different purpose.

**What's removed (all 12 old tools):**

| Old Tool | Why removed |
|---|---|
| `list_flows` | Replaced by Sell Out checklist routing in `get_next_step` |
| `get_flow_questions` | Option C uses guru reasoning, not scoring engine |
| `submit_assessment` | Scoring engine bypassed — guru modules reason from diagnostic Qs |
| `get_user_context` | Replaced by `get_game_state` + `get_guru_context` |
| `list_quests` | Old quest system replaced by Ambition Game milestones |
| `complete_quest` | Replaced by `log_progress` |
| `get_interior_scoreboard` | Old Clarity/Action scores. Replaced by `get_game_state` reading new tables |
| `commit_progress` | Old task/RP/XP system. Replaced by `log_progress` writing to new tables |
| `log_acquisition_event` | Rewritten as action type in `log_progress` |
| `get_acquisition_summary` | Rewritten as section in `get_game_state` |
| `get_referral_tree` | Rewritten as section in `get_game_state` |
| `set_user_referred_by` | Edge case, not pipeline-critical |

**What's kept:** `_shared/auth.ts` (authentication pattern). Everything else is fresh.

The Guru Stack MCP stays separate (Cloudflare Worker at `/creations/guru-stack/mcp-worker/`). This MCP provides the data context. The Guru Stack provides the expertise. Claude orchestrates between them.

### 2.2 Auth model

Multi-tenant from day one (Supabase RLS). User authenticates via MCP OAuth flow (Supabase GoTrue). All queries filtered by `user_id`.

### 2.3 Dependencies

Assumes the Ambition Game tables exist (built by another agent):
- `ambition_milestones` (6 types per path + 2 global)
- `milestone_tasks` (tier tracks + setup tasks)
- `milestone_locks` (beliefs blocking progress)
- `quests.big_ambition` column
- `monopoly_moves.trunk_tags` column

Assumes the benchmarks table exists (seeded from research):
- `benchmarks` (~80 rows, product_type × channel → markdown section)

---

## 3. The Pipeline

### 3.1 Remarkable (once per path)

**What:** 13-step positioning flow. 5 positioning questions (problem, assumption, two worlds, different, 12-year-old language) + 6 vehicle testing (3 scores + 3 "what would make this a 5?") + 2 aliveness check.

**Data produced:** `remarkable_angles` table — problem, assumption, two_worlds, different, simple_language, vehicle scores (results/medium/action 1-5), vehicle "5" aspirations, aliveness score 1-4.

**How it's done:** Currently in Scale MCP as a guided conversational flow (`flows/guides.ts`). Can also be done in the app at `/create/remarkable`.

**Completion check:** `remarkable_angles` row exists for user + quest.

### 3.2 Moves (per event)

**What:** Each delivered experience becomes a gem on the game map. 7-step creation: description, experience pre-score (1-4), KPI (people + reason + target number, scored 1-3), distribution (shareable moment + platforms + reach, scored 1-3), results (what selling + price × buyers, scored 1-3), dimensions (6 manual + 2 auto-filled), body prediction (1-4).

**Data produced:** Two rows per move:
- `groan_challenges` — dimension_values jsonb, predicted_difficulty 1-4
- `monopoly_moves` — description, all pre-scores, KPI fields, distribution fields, revenue_target, audience_size, trunk_tags, groan_challenge_id FK

**Rule-based reinforcement:** When a move is logged with actuals (post-event), rules fire:
- `revenue_actual > 0` → increments Get Paid tier tracks
- `people_actual > 0` → increments Master It session count + size
- `trunk_tags` determine which other milestones are reinforced

**Completion check:** `monopoly_moves` count > 0 for user + quest.

### 3.3 Sell Out (18-step checklist)

The marketing pipeline that fills sessions. 4 phases, each step has either a CRM app link or a Guru Stack skill (or both).

**Foundation** (5 steps — build the offer):

| # | Step | Method | Guru Skill |
|---|---|---|---|
| 1 | Build Your Core Offer | Conversation | `hormozi-offers` |
| 2 | Package Your Offer Stack | Conversation | `hormozi-offers` |
| 3 | Choose Your Lead Magnet | Conversation | `hormozi-leads` |
| 4 | Choose Your Leads Strategy | Conversation | `hormozi-leads` |
| 5 | Set Pricing | Conversation | `hormozi-offers` + benchmarks |

**Attract** (4 steps — get attention):

| # | Step | Method | Guru Skill |
|---|---|---|---|
| 6 | Create a Content Plan | Conversation | `content-strategy` / `social-content` |
| 7 | Build a Landing Page | Conversation | `landing-page-copy` / `hopkins-copywriter` |
| 8 | Publish First 3 Posts | App (`/crm/content-create`) | `social-content` |
| 9 | Start Warm Outreach | App (`/crm/warm-outreach`) | `dm-copy` |

**Nurture** (4 steps — build trust):

| # | Step | Method | Guru Skill |
|---|---|---|---|
| 10 | Add First Contacts | App (`/crm/contacts`) | — |
| 11 | Create Welcome Email Sequence | Conversation | `email-sequence` |
| 12 | Set Up Sales Pipeline | App (`/crm/sales`) | — |
| 13 | Save a Sales Script | Conversation | `hormozi-offers` / `voss-negotiation` |

**Optimise** (5 steps — scale what works):

| # | Step | Method | Guru Skill |
|---|---|---|---|
| 14 | Set Up Expense Tracking | App (`/crm/tools/expenses`) | — |
| 15 | Review First Report | App (`/crm/reports`) | — |
| 16 | Design Upsell | Conversation | `hormozi-offers` |
| 17 | Design Downsell | Conversation | `hormozi-offers` |
| 18 | Design Continuity | Conversation | `hormozi-models` |

**Data:** `ecosystem_system_progress` table (existing). `user_id + phase + system_id → completed boolean`.

**Completion check:** Per-step, via `ecosystem_system_progress` or auto-detection from source tables (existing `AUTO_CHECK_MAP` pattern).

### 3.4 Guru Stack (on demand)

Not part of this MCP. Stays on its separate Cloudflare Worker with 7 tools (`load_guru`, `load_stack`, `get_brain`, `update_brain`, `diagnose_brain`, `list_tools`, `get_session_context`).

This MCP provides the `get_guru_context` handoff payload so Claude can pass the user's positioning, economics, and game state to whatever guru skill is relevant.

### 3.5 Diagnostic Approach — How Guru Modules Work with Offer Selection

**Problem:** 7 of 21 guru modules (Hormozi Offers, Leads, Models, Schwartz, Mina Elias, CP Full, CP Standard) need diagnostic input to work. Without knowing the user's situation, they produce generic textbook advice.

**Solution: Option C (Hybrid).** Use the diagnostic QUESTIONS from the existing `agent-context/flows/*.json` files (they ask the right things about margins, capacity, backend, tracking, etc.) but let Claude + the guru module REASON about the recommendation rather than relying on the JSON's scoring weights. Claude applies Hormozi's principles to the user's answers.

**Why this is better than the scoring engine:** Tested against 3 user profiles:
- Breathwork facilitator: scoring engine recommends WYMB despite no backend (critical gap). Option C catches the gap, routes to Decoy instead. **Option C wins.**
- Online course creator: both land in the same neighborhood. **Tie.**
- Physical product: both recommend BXGY. **Tie.**

The guru modules reason about WHY, not just weighted scores. Edge cases are handled better.

**How it works for Foundation steps:**

The `hormozi-offers` module preamble says: *"Always open with a Value Equation diagnosis. Always close with a M-A-G-I-C name check."* This naturally drives Claude to:

1. **Value Equation diagnosis** — Score Dream Outcome, Perceived Likelihood, Time Delay, Effort & Sacrifice. Fix the weakest denominator first.
2. **Diagnostic questions** — Claude asks the 10 questions from `attraction-offer.json` (margins, capacity, backend, tracking, etc.) conversationally.
3. **Attraction type selection** — Claude applies Hormozi's principles to the answers, selecting from the 6 real Hormozi types.
4. **Grand Slam + MAGIC naming** — Claude packages the chosen type with the module's framing rules.

This happens in ONE conversation, not separate checklist steps. The guru preamble instructs the behaviour; the diagnostic questions provide the data.

### 3.6 Hormozi Attraction Offer Types (verified against $100M Money Models)

All 6 types in the existing `attraction-offer.json` are confirmed real Hormozi from $100M Money Models. Source: Notion notes with screenshots at `Acquisition.com + Hormozi Notes / $100m Money Models / Attraction Offers`.

| Type | Hormozi Source | Mechanism |
|---|---|---|
| **Win Your Money Back** | P7 | Charge upfront. Customers earn refund by completing actions that (a) advertise your business, (b) get results, (c) attend upsell opportunities they don't know are upsell opportunities. 70% hit goal. "Made Alex more money than any other offer." Even if they hit the goal, you've already made money on upsells throughout the process. Key: tie qualification actions to things that grow the business. Give templates to make it easy. |
| **Free Giveaway + Partial Scholarship Save** | P8 | Grand prize = full scholarship to premium program. Everyone who didn't win but expressed interest → contact with "partial scholarship." Reframes sales pitch as consolation prize. "We thought your submission was so compelling we wanted to offer you a partial scholarship." Laws got made ("illegal lottery") because it works so well. More friction in qualifying offer = fewer people, so make grand prize compelling enough. Give value as they go, teasing what's on offer (not just "it's coming"). |
| **Decoy Offer (Free-to-Premium)** | P9 | Give away limited free version → present premium with dramatically more value. "Contrast has to be huge. If people are taking the decoy it's too good." Offer premium FIRST (price anchoring). 70-80% take premium if done right. Even those who take decoy create opportunities to sell other things via "bonuses" (e.g., free nutrition plan → sell supplements). The free version demonstrates the gap. |
| **Buy X Get Y Free** | Section 2 | Bundle pricing psychology. e.g., 3 boots normally $600 but positioned as 1 at $600 + 2 free. "Good salesmanship is built on education. Bad salesmanship is built on deception." The perceived value of "free" items exceeds their cost to deliver. |
| **Pay Less Now or Pay More Later** | Section 2 | Delayed payment + guarantee shows relative value of guaranteed results vs immediate discount. Goal: get enough immediate upsells to cover acquisition costs, then maximise people who pay full deferred price. Pay-now discount amount = the amount needed to cover acquisition costs. Balance of who takes which option. |
| **Free with Consumption to Upsell** | Section 2 | Multi-day free experience (5-day challenge or compressed webinar). Day 1: identify past friction + closer framework (clarify fit, label problem, overview past pain, sell the vacation, explain away problems, reinforce decision, frame the sale). Webinars are compressed: 15min origin story, 15min big obstacle, 45min value, 30min pitch. 5 steps to break beliefs: (1) this is what you used to believe, (2) why it's wrong, (3) what's right, (4) why it's right, (5) proof. |

### 3.7 Guru Module Classification

| Category | Modules | Implication for MCP |
|---|---|---|
| **Execution Tools** (7) — give input, get output | Hopkins, Ogilvy, Nicolas Cole, Ali Abdaal, Hayden, Miller, Prompt Architecture | Load directly. No diagnostic needed. |
| **Works Standalone** (7) — apply principles directly | Cialdini, Voss, Ahrefs SEO, Godin, Naval, Category Pirates (Lean), Rand Fishkin | Load directly. No diagnostic needed. |
| **Needs Diagnostic** (7) — useless without user situation | Hormozi Offers, Hormozi Leads, Hormozi Models, Schwartz, Mina Elias, CP Full, CP Standard | Use Option C: diagnostic Qs from agent-context JSONs + guru reasoning. |

For the 7 that need diagnostic, `get_guru_context` provides the user's situation data (positioning, economics, game state). The agent-context JSON files provide the diagnostic questions. The guru module provides the reasoning framework. Claude orchestrates all three.

---

## 4. MCP Tools (5)

### 4.1 `get_next_step` — The Execution Dashboard

**Purpose:** Returns the user's full execution dashboard: their gap (current vs target), their categorised task list from Get Paid, their locks, and a nudge if stale. Claude does NOT pick the next step. Claude presents the full list. The user picks.

**Input:** `user_id` (from auth), optional `quest_id` (defaults to first active quest)

**What it reads:**
- `quests` — label, big_ambition, career_id, earning_estimate_low/high
- `ambition_milestones` — per-path (get_paid, master_it) + global
- `milestone_tasks` — all tasks for the Get Paid milestone, with `challenge_category`, `source`, `suggested_skills`, `courage_tags`, `completed_at`
- `milestone_locks` — belief_text, lock_type, cleared
- `monopoly_moves` — count + last move date (for nudge)
- `remarkable_angles` — any row for this user = positioning done (no quest_id column on this table)
- `user_career_progress` — current_rung, ladder_type (if exists)

**Response shape:**

```json
{
  "quest": {
    "id": "uuid",
    "label": "Breathwork Facilitation",
    "big_ambition": "Run retreats across Southeast Asia that change how people breathe",
    "career_id": "retreat-facilitator",
    "current_rung": "per_session",
    "ladder_type": "experience"
  },
  "gap": {
    "get_paid": {
      "current": 1200,
      "target": 5000,
      "unit": "monthly_income",
      "pct": 24,
      "tracks": [
        { "label": "Single sale", "current_tier": 1, "max_tier": 4, "current_value": 750, "next_threshold": 1000 },
        { "label": "Monthly income", "current_tier": 1, "max_tier": 4, "current_value": 1200, "next_threshold": 3000 }
      ]
    },
    "master_it": {
      "current": 3,
      "target": 50,
      "unit": "sessions_delivered",
      "pct": 6
    }
  },
  "tasks_by_category": {
    "setup": [
      { "id": "uuid", "label": "List on Retreat Guru (free, 14% commission)", "done": false, "source": "playbook", "suggested_skills": [], "courage_tags": null, "frequency": "setup", "type": "channel_setup" },
      { "id": "uuid", "label": "Create booking page on WeTravel", "done": true, "source": "playbook", "suggested_skills": [], "courage_tags": null }
    ],
    "build": [
      { "id": "uuid", "label": "Package into 8-Week Back Pain Recovery ($800-1,200)", "done": false, "source": "playbook", "suggested_skills": ["hormozi-offers"], "courage_tags": { "people": 1, "money": 2, "business_commitment": 2 } },
      { "id": "uuid", "label": "Draft lead magnet headline", "done": false, "source": "business_launch", "suggested_skills": ["hormozi-leads"] }
    ],
    "test": [
      { "id": "uuid", "label": "Pitch offer to 1 person face to face", "done": false, "source": "business_launch", "suggested_skills": ["hormozi-offers"], "courage_tags": { "people": 2, "money": 3, "business_commitment": 3 } }
    ],
    "system": [
      { "id": "uuid", "label": "Email your existing list about the retreat", "done": false, "source": "playbook", "suggested_skills": [], "frequency": "per_event", "type": "outreach" },
      { "id": "uuid", "label": "Post on Instagram about retreat prep", "done": false, "source": "playbook", "suggested_skills": ["social-content"], "frequency": "weekly", "type": "content" }
    ],
    "measure": [
      { "id": "uuid", "label": "Ask 5 people: would you pay for this?", "done": false, "source": "business_launch", "suggested_skills": [] }
    ]
  },
  "locks": [
    { "id": "uuid", "belief_text": "If I charge more, people won't come", "lock_type": "inside", "cleared": false },
    { "id": "uuid", "belief_text": "Who am I to call myself a leader?", "lock_type": "inside", "cleared": false }
  ],
  "remarkable": true,
  "moves_count": 3,
  "nudge": {
    "days_since_last_move": 14,
    "message": "You haven't logged a move in 14 days."
  },
  "pipeline_summary": {
    "remarkable": true,
    "moves_count": 3,
    "sellout_progress": { "foundation": "3/5", "attract": "0/4", "nurture": "0/4", "optimise": "0/5" }
  }
}
```

### 4.2 `get_path_economics` — The Numbers

**Purpose:** Returns earning potential, benchmark data, and channel recommendations for the user's specific path and business model.

**Input:** `user_id`, optional `quest_id`

**What it reads:**
- `quests` — business_model, path_type, earning_estimate_low/high, dream_location, dome_node_ids
- `economicCrosswalk.json` data (via `earningLookup.json` bundled or replicated in a lookup table) — SOC codes, NAICS, business type, entry gate
- `benchmarks` table — channel-specific markdown section for their product type
- `pppConversionFactors` — local currency if dream_location is set

**Response shape:**

```json
{
  "quest_label": "Breathwork Facilitation",
  "business_model": "per_session",
  "path_type": "passion_project",
  "earning_band": { "low": 38000, "high": 67000, "currency": "USD" },
  "local_earning": { "low": 570000000, "high": 1005000000, "currency": "IDR", "location": "Bali" },
  "self_employed_reality": { "avg_net": 42000, "pct_profitable": 68, "source": "IRS SOI", "grade": "A" },
  "covers_location": { "threshold_monthly": 2100, "earning_monthly_low": 3167, "covered": true },
  "qualification_gate": { "level": "soft", "title": "Breathwork Facilitator", "education": "Certification recommended" },
  "top_channels": [
    { "channel": "referrals", "summary": "60-80% of clients in wellness. Free.", "grade": "D" },
    { "channel": "local_seo", "summary": "Highest ROI for in-person services. Free.", "grade": "B" },
    { "channel": "meta_ads", "summary": "$4-15/registration for 1:Many services.", "grade": "D" }
  ]
}
```

**Economic data access:** The earning band engine logic (`earningBandEngine.js`) needs to be replicated in the edge function. Rather than porting the full 309-line JS engine, create a simplified lookup:
- Bundle `earningLookup.json` (111KB, pre-computed) in the edge function
- Query by dome_node_ids to get pricing + SOI data
- Apply business model + delivery frequency multipliers
- Apply PPP conversion if dream_location is set

### 4.3 `get_game_state` — The Progress

**Purpose:** Returns milestone tiers, locks, and gem counts for all paths.

**Input:** `user_id`, optional `quest_id` (if omitted, returns all paths)

**What it reads:**
- `quests` — label, big_ambition, status
- `ambition_milestones` — per-path (be_it, master_it, get_paid, live_there) + global (live_well, regulate)
- `milestone_tasks` — task_type, current_count, current_tier, tier_thresholds, completed_at
- `milestone_locks` — belief_text, lock_type, cleared

**Response shape:**

```json
{
  "quests": [
    {
      "id": "uuid",
      "label": "Breathwork Facilitation",
      "big_ambition": "Run retreats across Southeast Asia that change how people breathe",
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
        "master_it": { "..." : "..." },
        "be_it": { "..." : "..." },
        "live_there": { "..." : "..." }
      }
    }
  ],
  "globals": {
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

### 4.4 `get_guru_context` — The Bridge

**Purpose:** Packages the user's data into a format Claude can pass directly to any Guru Stack skill. This is what makes generic guru advice personal.

**Input:** `user_id`, `quest_id`

**What it reads:**
- `remarkable_angles` — problem, assumption, different, simple_language, vehicle scores
- `quests` — label, business_model, earning_estimate_low/high, dome_node_ids
- `lead_flow_profiles` — essence_archetype
- `quests.super_profile` — WHO the offer serves. Populated from Voice Stems stages 1-3 AI analysis (`src/flows/VoiceStemFlow.jsx:1984`). This is the target customer profile derived from the user's category stems. `/business-launch` reads it as Phase 1 positioning input.
- `flow_entries` (category stems) — the 4 voice-recorded answers capturing their unique angle
- `business_launch_outputs` — structured phase outputs from `/business-launch` (position, offer, revenue, lead_gen, copy). Each phase is a JSONB row with status (designed/tested/confirmed/live). See migration `20261224100000_business_launch_outputs.sql`.
- `ambition_milestones` / `milestone_tasks` — current pipeline position
- `ecosystem_system_progress` — sell out checklist position

**Response shape:**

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
    "dome_experiences": ["breathwork", "movement", "healing"]
  },
  "identity": {
    "essence_archetype": "The Alchemist",
    "category_stems": {
      "problem_i_see": "transcript text...",
      "everyone_assumes": "transcript text...",
      "experience_that_showed_me": "transcript text...",
      "if_i_could_solve_it": "transcript text..."
    }
  },
  "pipeline_position": {
    "remarkable": true,
    "moves": 5,
    "sellout_phase": "attract",
    "sellout_step": "build_landing_page",
    "game_state_summary": "Get Paid tier 1, Master It tier 2, Be It tier 0"
  },
  "diagnostic_context": {
    "description": "Agent-context guidance for the current Sell Out step. Contains diagnostic questions, per-question reasoning, and outcome descriptions from the relevant agent-context JSON. Only included when the current step has a matching agent-context file.",
    "flow": "attraction-offer",
    "questions": "... (10 questions with agent_context reasoning per Q) ...",
    "outcomes": "... (6 offer types with enriched Hormozi descriptions) ..."
  }
}
```

### 4.5 `log_progress` — The Write

**Purpose:** Single write endpoint. Logs moves, increments tiers, marks sell out steps done, toggles tool tasks.

**Input:** `user_id` + one of the following action types:

**Action: `log_move`**
```json
{
  "action": "log_move",
  "quest_id": "uuid",
  "description": "Breathwork session at Desa Potato Head",
  "revenue_actual": 750,
  "people_actual": 15,
  "trunk_tags": ["master_it", "get_paid"],
  "channel": "referral",
  "referrer_name": "Sarah",
  "notes": "Best turnout yet, 3 referrals"
}
```
Writes to `monopoly_moves`. Fires rule-based reinforcement to increment matching `milestone_tasks` tier tracks. **Auto-creates `acquisition_events` row** when `revenue_actual > 0` — the user doesn't need to separately log the acquisition. If `channel` is provided, uses it; otherwise defaults to "event".

**Action: `update_tier`**
```json
{
  "action": "update_tier",
  "task_id": "uuid",
  "new_count": 5
}
```
Updates `milestone_tasks.current_count` and recomputes `current_tier` from `tier_thresholds[]`.

**Action: `mark_sellout_step`**
```json
{
  "action": "mark_sellout_step",
  "phase": "foundation",
  "step_id": "build_core_offer",
  "completed": true
}
```
Upserts `ecosystem_system_progress`.

**Action: `toggle_tool`**
```json
{
  "action": "toggle_tool",
  "task_id": "uuid"
}
```
Toggles `milestone_tasks.completed_at` for setup-type tasks.

**Action: `save_launch_phase`**
```json
{
  "action": "save_launch_phase",
  "quest_id": "uuid",
  "phase": "offer",
  "output": {
    "grand_slam_name": "The 6-Week Breathwork Reset",
    "pricing": 1500,
    "guarantee": "Complete all 6 sessions or your money back",
    "magic_name": "Breathwork Reset Challenge",
    "value_equation": { "dream": "high", "likelihood": "medium", "time": "low", "effort": "low" },
    "offer_type": "coaching_package"
  }
}
```
Upserts to `business_launch_outputs`. Status defaults to `'designed'`. See migration `20261224100000_business_launch_outputs.sql` for schema.

**Action: `clear_lock`**
```json
{
  "action": "clear_lock",
  "lock_id": "uuid",
  "session_notes": "Traced the belief to age 14. Rewired: I can be seen and be safe."
}
```
Sets `milestone_locks.cleared = true`, `cleared_at`, `session_notes`.

**Response:** All actions return `{ success: true, updated: { ... } }` with the modified record.

---

## 5. Benchmarks Table

### 5.1 Schema

```sql
CREATE TABLE IF NOT EXISTS benchmarks (
  id SERIAL PRIMARY KEY,
  product_type TEXT NOT NULL,
  channel TEXT NOT NULL,
  section_markdown TEXT NOT NULL,
  highest_grade TEXT,
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(product_type, channel)
);
```

### 5.2 Product types (8, matching research Round 1)

`1_1_service`, `1_many_service`, `group_program`, `membership`, `self_paced_course`, `digital_product`, `physical_product`, `content_media`

### 5.3 Channels (10)

`meta_ads`, `google_ads`, `amazon_ads`, `instagram`, `tiktok`, `youtube`, `linkedin`, `seo_blog`, `email`, `referrals`

### 5.4 Mapping from quest data

The user's `quests.business_model` maps to a product type:

| business_model | product_type |
|---|---|
| employed | Not applicable (no acquisition needed) |
| per_session | `1_1_service` |
| group_program | `1_many_service` |
| retreat | `1_many_service` |
| live_events | `1_many_service` |
| digital_product | `digital_product` |
| membership | `membership` |
| content | `content_media` |
| certification | `group_program` |

### 5.5 Seeding

Compile from `docs/research/customer-acquisition-benchmarks.md`. Each row contains the focused markdown section for that product_type × channel combo, preserving all grades, caveats, sources, and notes. ~80 rows total.

---

## 6. Sell Out Checklist Config

### 6.1 Static config (bundled in edge function)

```typescript
const SELLOUT_PHASES = [
  {
    id: 'foundation',
    label: 'Foundation',
    steps: [
      { id: 'build_core_offer', label: 'Build Your Core Offer', method: 'conversation', guru: 'hormozi-offers' },
      { id: 'package_offer_stack', label: 'Package Your Offer Stack', method: 'conversation', guru: 'hormozi-offers' },
      { id: 'choose_lead_magnet', label: 'Choose Your Lead Magnet', method: 'conversation', guru: 'hormozi-leads' },
      { id: 'choose_leads_strategy', label: 'Choose Your Leads Strategy', method: 'conversation', guru: 'hormozi-leads' },
      { id: 'set_pricing', label: 'Set Pricing', method: 'conversation', guru: 'hormozi-offers' },
    ],
  },
  {
    id: 'attract',
    label: 'Attract',
    steps: [
      { id: 'content_plan', label: 'Create a Content Plan', method: 'conversation', guru: 'content-strategy' },
      { id: 'build_landing_page', label: 'Build a Landing Page', method: 'conversation', guru: 'landing-page-copy' },
      { id: 'first_posts', label: 'Publish First 3 Posts', method: 'app', link: '/crm/content-create', guru: 'social-content' },
      { id: 'warm_outreach', label: 'Start Warm Outreach', method: 'app', link: '/crm/warm-outreach', guru: 'dm-copy' },
    ],
  },
  {
    id: 'nurture',
    label: 'Nurture',
    steps: [
      { id: 'add_contacts', label: 'Add First Contacts', method: 'app', link: '/crm/contacts' },
      { id: 'welcome_sequence', label: 'Create Welcome Email Sequence', method: 'conversation', guru: 'email-sequence' },
      { id: 'sales_pipeline', label: 'Set Up Sales Pipeline', method: 'app', link: '/crm/sales' },
      { id: 'sales_script', label: 'Save a Sales Script', method: 'conversation', guru: 'hormozi-offers' },
    ],
  },
  {
    id: 'optimise',
    label: 'Optimise',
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

### 6.2 Auto-detection mapping

Steps that can be auto-detected from existing tables (same pattern as current `ecosystemConfig.js`):

| Step ID | Auto-detect table |
|---|---|
| `build_core_offer` | `offer_builder_assessments` |
| `package_offer_stack` | `grand_slam_offers` |
| `choose_lead_magnet` | `lead_magnet_assessments` |
| `choose_leads_strategy` | `leads_assessments` |
| `design_upsell` | `upsell_assessments` |
| `design_downsell` | `downsell_assessments` |
| `design_continuity` | `continuity_assessments` |

All other steps use manual completion via `ecosystem_system_progress`.

---

## 7. Conversation Examples

### 7.1 New user (post-onboarding, no positioning)

```
User: "I picked breathwork as my path. How do I make money?"

Claude calls get_next_step → { step: "remarkable", phase: "positioning" }
Claude calls get_path_economics → earning band, benchmarks

Claude: "Your breathwork path can earn $38K-$67K/yr as group sessions.
Self-employed facilitators average $42K net (IRS data).

But first, let's figure out what makes YOUR breathwork different.
I'm going to walk you through 13 questions that nail your positioning.
This is the foundation everything else builds on.

Ready to start?"
→ Claude loads Remarkable flow via Scale MCP or runs it conversationally
```

### 7.2 Has positioning, no moves yet

```
User: "What's next?"

Claude calls get_next_step → { step: "first_move", phase: "delivery" }

Claude: "You've nailed your positioning. Your simple language is:
'It's a party where everyone wears headphones and does breathing exercises.'

Now plan your first event. I'll walk you through the 7-step move creator:
what you're doing, who's coming, what number proves it worked,
how it spreads, what you'll sell, and how your body feels about it.

Let's go."
→ Claude walks through move creation
```

### 7.3 Has positioning + moves, working through Sell Out

```
User: "I've run 3 sessions. What should I focus on?"

Claude calls get_next_step → { step: "build_landing_page", phase: "attract" }
Claude calls get_game_state → Master It tier 1 (3/5), Get Paid tier 1 ($750)
Claude calls get_path_economics → benchmarks for 1:Many service

Claude: "You've delivered 3 sessions. 2 more to tier 2 on Master It.

Your Sell Out checklist: Foundation is done (offer + lead magnet + pricing).
You've created a content plan and published your first 3 posts.

Next: Build a landing page. This is where warm outreach and content
drive people. Want me to load Hopkins and write one with you?
Your positioning: 'It's a party where everyone wears headphones and does
breathing exercises' — that's the headline."
→ Claude calls get_guru_context, loads landing-page-copy via Guru Stack
```

### 7.4 Power user, all steps done, checking in

```
User: "Monthly check-in. How am I tracking?"

Claude calls get_game_state → all tiers, locks, gems
Claude calls get_path_economics → benchmarks comparison
Claude calls get_next_step → { step: "review", phase: "optimise" }

Claude: "This month:
- 6 moves delivered, 92 total attendees, $4,200 revenue
- Get Paid: Monthly income tier 2 ($4,200), Runway tier 1 (3 months)
- Master It: Sessions tier 3 (28/50), Size tier 2 (15 avg)
- Be It: Recognition tier 2, Media leverage tier 1

Your per-head is $45. Benchmark for group wellness is $75-150.
You're filling sessions (92 people!) but undercharging.

Your biggest lever: raise prices from $50 to $75. At your current
fill rate, that's $6,300/mo instead of $4,200. Want me to load
Hormozi and redesign your pricing?"
```

---

## 8. What's NOT in V1

| Feature | Why deferred |
|---|---|
| Live Well branch gauges (daily check-in) | Game tables need daily input UX first |
| Regulate percentage | Needs NS check-in aggregation logic |
| Accountability check ("you committed to X, did you do it?") | V2 — needs ghost move tracking |
| Milestone snapshot sharing | V2 — needs image generation |
| Time-lapse replay | V2 — needs temporal snapshots |
| Second Call guided meditation via MCP | V2 — needs voice stem integration |
| CRM data reads (contacts count, pipeline deals) | V2 — not critical for routing |
| Content performance metrics | V2 — needs integration volume |
| Multi-path comparison | V2 — most users have 1-2 paths |

---

## 9. New Infrastructure Required

| Item | What | Effort |
|---|---|---|
| `benchmarks` table | ~80 rows, seeded from research doc | Small — SQL migration + seed script |
| Benchmark seed script | Parse markdown → insert rows | Medium — script to extract sections |
| Edge function rewrite | 5 tools, clean slate | Medium — ~400-600 lines |
| `earningLookup.json` bundled or replicated | Economic data accessible in edge function | Small — import the JSON |
| Sell Out config | Static TypeScript config in edge function | Small — already defined in this spec |
| Enrich `agent-context/flows/*.json` outcomes | Add missing Hormozi details (see section 3.6) to attraction-offer, upsell, downsell, continuity, lead-magnet outcome descriptions | Small — text edits to 5 JSON files |
| Bundle agent-context JSONs in `get_guru_context` | Include relevant diagnostic Qs + agent reasoning in the guru handoff payload | Small — read + return matching JSON |
| Remove old MCP shared files | Delete `_shared/flowConfig.ts`, `_shared/scoring.ts`, `_shared/chainHealer.ts` after new MCP deployed | Small — file deletion |

### 9.2 Design Improvements (folded into V1)

| Improvement | What it does | Why |
|---|---|---|
| **Acquisition data in `get_game_state`** | Channel mix, referral rate, revenue, super-referrers returned inline — no separate acquisition tools | One call instead of 3. Claude asks "how am I doing?" and gets everything. |
| **Quest auto-detection** | `get_next_step` and `log_progress` accept optional `quest_id`. If omitted, defaults to quest furthest along pipeline. `get_guru_context` returns quest mappings so Claude knows which path the conversation is about. | Removes "which path is this for?" friction. |
| **Step details bundled in `get_next_step`** | Each step returns `description`, `guru_skill`, `method`, `app_link` inline — Claude doesn't need to remember the checklist. | Claude has everything it needs in one response. |
| **Auto-acquisition from moves** | `log_progress.log_move` with `revenue_actual > 0` auto-creates an `acquisition_events` row. User logs one thing, two records created. | Removes friction. User shouldn't log a move AND separately log a client. |
| **Proactive nudges** | `get_next_step` returns `nudge` with `days_since_last_move` and `days_since_last_sellout_step`. If stale, includes a coaching message. | Turns Claude from reactive tool into proactive coach. |

### 9.1 Tables that already exist (no changes)

- `remarkable_angles`
- `monopoly_moves` (with `trunk_tags`, `reinforced_task_ids`)
- `groan_challenges`
- `ambition_milestones`, `milestone_tasks`, `milestone_locks`
- `quests` (with `big_ambition`, economics fields)
- `ecosystem_system_progress`
- `acquisition_events`
- `flow_entries` (category stems)
- `lead_flow_profiles` (essence archetype)
- `business_launch_outputs` (phase outputs from /business-launch, JSONB per phase)

---

## 10. MCP Server Instructions

The instructions block that ships with the MCP connector:

```
Vibe Rise business co-pilot. Guides experience creators from positioning
through delivery to selling out their sessions.

Pipeline: Remarkable (position) → Moves (deliver) → Sell Out (market) → Guru Stack (expertise).

ALWAYS call get_next_step first. It returns the user's full execution
dashboard: gap, categorised task list, locks, and nudge. Present the
full list. Do NOT pick the next step — the user picks.

When get_next_step returns a guru_skill, load that skill from the Guru Stack
MCP using load_guru or load_stack. Pass get_guru_context output as the
user's business context.

When get_next_step returns method: "app", tell the user to open that link
in the app. Don't try to replicate the app UI in conversation.

When get_next_step returns method: "conversation", guide the user through
that step right here. Load the recommended guru skill and use the user's
positioning data from get_guru_context.

For offer-related steps (Build Core Offer, Lead Magnet, Upsell, Downsell,
Continuity, Leads Strategy), get_guru_context includes diagnostic_context
with per-question reasoning from the agent-context JSONs. Use these
questions to understand the user's situation BEFORE recommending. Do NOT
use the JSON scoring weights — reason from Hormozi principles applied to
their answers. The guru module preamble tells you to open with Value
Equation diagnosis and close with MAGIC naming. Follow that instruction.

For Build Core Offer and Set Pricing specifically, also check the Guru
Stack brain (get_brain) if available — FROTO and customer voice data
improve the recommendation significantly.

For economics questions, call get_path_economics. For progress questions,
call get_game_state. For "how am I doing" questions, call both.

log_progress is the only write tool. Use it to record moves, increment
tiers, mark sell out steps done, and clear locks.
```

---

## 11. Open Questions

### Resolved

| Question | Resolution |
|---|---|
| Are the attraction-offer.json offer types real Hormozi? | **YES.** All 6 confirmed from $100M Money Models via Notion source notes. See section 3.6. |
| Should we use the JSON scoring engine or guru reasoning? | **Option C (Hybrid).** Diagnostic questions from JSON + guru module reasoning. Tested against 3 profiles, Option C matches or beats scoring engine. See section 3.5. |
| Should Value Equation + Grand Slam be separate checklist steps? | **No (Option B).** The guru module preamble naturally triggers VE diagnosis + MAGIC naming. One conversation, not separate steps. Foundation stays 5 steps. |
| Which guru modules need diagnostic input? | **7 of 21.** Hormozi Offers/Leads/Models, Schwartz, Mina Elias, CP Full/Standard. See section 3.7. |

### Open

| Question | Current thinking |
|---|---|
| Should `get_next_step` skip app-method steps and only return conversation-method steps? | No — Claude should know about app steps too, so it can say "go do this in the app." |
| Should the edge function bundle `earningLookup.json` (111KB) or query a lookup table? | Bundle. It's static data that rarely changes. |
| How does the Sell Out checklist relate to the game's milestone tool tasks? | They're parallel. Game tools (Set up CRM, Build landing page, Create first ad) map 1:1 to Sell Out steps. `get_next_step` checks both and returns the first incomplete. |
| Should `log_progress.log_move` also create the `groan_challenges` row? | Yes, if dimension_values and predicted_difficulty are provided. Otherwise just the `monopoly_moves` row. |
| How do we handle users with multiple quests at different pipeline stages? | `get_next_step` accepts optional `quest_id`. If omitted, defaults to the quest furthest along the pipeline (most likely to convert to income). |
| Should `get_guru_context` also check the Guru Stack brain (`get_brain`) for Build Core Offer and Set Pricing steps? | Recommended for V1 if brain has data. Claude calls both MCPs: this one for situation data, Guru Stack for FROTO/customer voice. |
| HyDE reformulation for Hormozi brain search | Good idea (would fix abstract query misses). Not in this spec — belongs in Guru Stack roadmap. |

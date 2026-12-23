# Next Session Prompt: Career Playbook Integration + Data Enrichment

You're picking up from a massive data research session. Read these docs FIRST:

1. `docs/session-notes/2026-12-23-career-playbook-agent-brief.md` — full data layer overview
2. `docs/session-notes/2026-12-23-career-playbook-research.md` — session handoff with decisions + gotchas
3. `src/data/rungPlaybooks/index.js` — playbook API surface
4. `src/data/guruStackTriggerMap.js` — Guru Stack skill → action mapping
5. `src/data/careerLadders.js` — 5 ladder types including operator
6. `src/data/ambitionStarters.js` — existing Ambition Game milestone structure

## What exists (committed on feat/ambition-game, NOT pushed)

### Career Playbook Data Layer — 34 files, ~3MB total
- **34 playbook JSONs** covering 47 careers across 5 ladder types (service, experience, event, creator, operator)
- **Per transition (198 total), every transition has ALL of these:**
  - `actions` — array of {text, courage: {people, money, business_commitment}} (1,233 total, all tagged)
  - `common_mistakes`, `time_estimate`, `acquisition`, `pricing`, `unique_to_career`
  - `tools` [{name, purpose, cost, when}] — 1,024 total
  - `education` [{name, type, cost, time, note}] — 737 total
  - `startup_costs`, `hours_per_week`, `risk_profile` — strings per transition
  - `failure_patterns` — 788 stories from Reddit/forums
  - `cumulative_months` {low, mid, high} — chained time from career start
- **Top-level per playbook:** unique_vs_other_careers, pricing_benchmarks, sources, source_urls
- **career_paths.json:** 47 careers with `data_confidence` layer (best_source: playbook for 34, both for 11, government for 1)
- **guruStackTriggerMap.js:** 26 keyword→skill entries, `getSkillsForAction()` and `getSkillsForTransition()` exports

### Architecture decisions (locked)
- **Phone app = HUD** (pre-populated actions, progress tracking, reporting)
- **MCP = coaching** (warnings, failure patterns, pricing guidance, risk framing)
- **Playbook actions seed `get_paid` milestone** with career-specific tasks
- **3 pre-tagged courage dims** (people, money, business_commitment) on every action
- **4 user-tagged dims** (stakes, rarity, identity, context) added at task creation/completion
- **Courage dims connect career progression to dome (comfort zone) growth**
- **data_confidence.best_source** tells UI whether to show playbook or government earning data

### QA verified
- 0 errors, 0 warnings across all 34 files
- All 1,233 actions are {text, courage} objects (0 untagged strings)
- All 198 transitions have cumulative_months (monotonically increasing)
- annual_income_range stripped (will be replaced with unit_economics)
- peer_profile stripped (will be redesigned as Supabase schema)
- Build passes

## What needs building (priority order)

### 1. unit_economics per transition (replaces annual_income_range)

The old approach was a fixed annual estimate — false precision. The new approach: structured per-unit economics with frequency toggles the user controls.

Add to each transition:
```json
"unit_economics": {
  "unit": "day retreat",
  "price_range": [75, 200],
  "capacity_range": [8, 12],
  "frequency_options": [
    { "label": "Side hustle (2/yr)", "per_year": 2 },
    { "label": "Part-time (4/yr)", "per_year": 4 },
    { "label": "Full-time (8/yr)", "per_year": 8 }
  ]
}
```

The UI computes: `price × capacity × frequency = annual range`. User slides the toggle, number changes. Much more honest than a hardcoded estimate.

Derive from existing `pricing` text field which already has per-unit rates and volumes.

This connects to `livingCosts.js` (monthly costs × 12 = annual need) → "which rung at which frequency affords your dream place?"

### 2. Supabase peer matching schema

Design and migrate a peer matching system. NOT static JSON — real user data.

**What the playbook provides:** matching criteria (career_id, current_rung, ladder_type)
**What Supabase stores:** user profiles with their career, rung, location, challenges

Schema concept:
```sql
-- Users already have quests with career data
-- Add rung tracking to existing tables or create:
CREATE TABLE user_career_progress (
  user_id UUID REFERENCES auth.users,
  quest_id UUID REFERENCES quests,
  career_id TEXT,
  current_rung TEXT,
  ladder_type TEXT,
  started_at TIMESTAMPTZ,
  UNIQUE(user_id, quest_id)
);

-- Peer matching query:
SELECT * FROM user_career_progress 
WHERE career_id = 'retreat-facilitator' 
AND current_rung = 'per_session'
AND user_id != $current_user;
```

### 3. Ambition Game integration

Wire playbook data into the existing `get_paid` milestone in `ambitionStarters.js`.

Currently `get_paid` has generic tasks:
- "Single sale", "Monthly income", "Business model" (tier tracks)
- "Attraction offer", "Core offer with a price on it" (learning tasks)

After integration:
- Learning tasks become career-specific from playbook actions
- Tools trunk gets playbook `tools` items
- `master_it` learning trunk gets playbook `education` items
- Tier tracks map to rung progression (business_model tier 1→2→3→4 ≈ rung progression)

Key file: `src/lib/ambitionService.js` — `seedMilestonesForQuest()` function

### 4. Zarlo/MCP context injection

Inject playbook context into Zarlo's AI prompt when user asks career questions.

Key files:
- `src/lib/zarlo/zarloPageContent.js` — static page context
- `src/components/Zarlo/ZarloChat.jsx` — Zarlo component

When user is on quest board with a retreat-facilitator quest at Rung 1:
```
System prompt injection:
"User's career: retreat-facilitator (experience ladder)
Current rung: per_session (Rung 1)
Next transition: 1_to_2 (per_session → coaching_package)
Top 3 actions: [from playbook]
Pricing: [from playbook]  
Common mistakes at this rung: [from playbook]
Failure patterns: [from playbook]
Guru Stack skills available: [from trigger map]"
```

### 5. EconomicsScreen preference fix

When `career.data_confidence.best_source === 'playbook'`, show playbook pricing as primary. When `'both'`, show both. When `'government'`, show BLS/SOI.

Key file: `src/components/EconomicsScreen.jsx`
Bounded change — just conditionally render different data source.

### 6. Operator ladder build

Full prompt at `docs/session-notes/2026-12-23-operator-ladder-agent-prompt.md`.
Franchise-operator playbook skeleton exists but needs research enrichment.

## Branch state

Branch: `feat/ambition-game` — 7 commits from playbook session, NOT pushed.
```
44c8ca23 feat: 33 career rung playbooks + data confidence layer + 2 new careers
006fd2ce feat: enrich all 33 playbooks with tools, education, startup costs, hours, risk, failure patterns
814ed1b2 feat: enrich final 4 playbooks + session handoff doc
11229fa7 fix: complete enrichment for interior-designer and online-tutor
629beb16 feat: add courage dimensions (people, money, business_commitment) to all 1,200 actions
5d722647 feat: cumulative_months per rung + Guru Stack trigger map + operator ladder prompts
```

Build passes. Total playbook data ~3MB (consider lazy-loading before production).

## Gotchas

1. `business_type` in career_paths.json is NOT the same as ladder type. Use `careerLadders.js` CAREER_TO_LADDER.
2. 13 creator careers share one playbook (`general-content-creator.json`).
3. Franchise-operator has 4 courage dimensions (adds `capital_partners`), all others have 3.
4. Rate limiting: max 6-8 parallel subagents before hitting 429s.
5. The `pricing` field is free text, not structured. That's why unit_economics is needed.
6. Operator ladder prompt is at `docs/session-notes/2026-12-23-operator-ladder-prompt.md` (spec) and `docs/session-notes/2026-12-23-operator-ladder-agent-prompt.md` (executable prompt).

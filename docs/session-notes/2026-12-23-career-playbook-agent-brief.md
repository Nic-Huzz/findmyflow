# Agent Brief: Career Rung Playbook System

Read these docs FIRST before doing anything:
1. `docs/session-notes/2026-12-23-next-session-prompt.md` — latest session state + 6 prioritized tasks
2. `src/data/rungPlaybooks/index.js` — the API surface
3. `src/data/guruStackTriggerMap.js` — Guru Stack skill → action mapping (26 entries, 24 skills)
4. `src/data/ambitionStarters.js` — the existing milestone structure you'll integrate with
5. `src/data/careerLadders.js` — 5 ladder types (service, experience, event, creator, operator) + CAREER_TO_LADDER mapping
6. `src/data/career_paths.json` — 47 careers with data_confidence layer

## What was built

A complete career guidance data layer — 34 rung playbook JSON files covering 47 careers across 5 ladder types. Every career path a user can choose in the app now has a researched, structured progression guide with courage dimensions, failure patterns, tools, education, and time projections.

### Scale of the data

| Metric | Value |
|--------|-------|
| Playbook files | 34 (13 creator careers share 1, +1 franchise-operator) |
| Total data | ~3 MB |
| Transitions | 198 |
| Fields per rung transition | 16+ |
| Actions (what to do) | 1,233 — all {text, courage} objects |
| Courage dimensions pre-tagged | 3 per action (people, money, business_commitment) on 1,233 actions |
| Tools (what to set up) | 1,024 with name, purpose, cost, timing |
| Education items | 737 typed as required/recommended/optional |
| Failure patterns (anti-playbook) | 788 stories from people who quit |
| Common mistakes | ~950 from successful practitioners |
| Source URLs | 548 (87% verified as live) |
| Named practitioners cited | 200+ with verifiable revenue figures |
| Pricing benchmarks | Per-rung per-career with named sources |
| Startup costs | Per-rung budget breakdowns |
| Hours/week estimates | Per-rung time commitment with activity splits |
| Risk profiles | Per-rung "what you lose if this fails" |
| Cumulative months | Per-rung chained time-to-reach {low, mid, high} |
| Guru Stack triggers | 26 keyword→skill entries mapping actions to 24 automation skills |

### How it's structured

Each playbook file is a JSON with this shape:
```
career_id, ladder_type, sources, source_urls
unique_vs_other_careers (string — what makes THIS career different)
pricing_benchmarks (object — 6 sub-keys of earning data)

rung_transitions: {
  "0_to_1": {
    rung_from, rung_to,
    
    // Core (what successful people did):
    actions [{text, courage: {people: 0-5, money: 0-5, business_commitment: 0-5}}],
    common_mistakes (5-6 career-specific),
    time_estimate (with named practitioner evidence),
    acquisition (where to find clients),
    pricing (what to charge at this rung — FREE TEXT, not structured),
    unique_to_career (what's different here vs generic),
    
    // Enrichment (practical + honest):
    tools [{name, purpose, cost, when}],
    education [{name, type, cost, time, note}],
    startup_costs (budget breakdown),
    hours_per_week (time commitment),
    risk_profile (what you lose if it fails),
    failure_patterns (stories from people who quit),
    
    // Computed:
    cumulative_months {low, mid, high} (chained time from career start to this rung)
  }
}
```

### The 5 ladder types

- **Service** (6 rungs): employed → freelance_project → retainer → productized → content → digital_product → agency
- **Experience** (6 rungs): employed → per_session → coaching_package → group_program → content → membership → certification
- **Event** (5 rungs): employed → ticket_event → venue_series → content → membership → certification
- **Creator** (4 rungs): content → digital_product → coaching_package → membership → certification
- **Operator** (6 rungs): research → first_unit → manager_hired → second_unit → multi_unit → regional → portfolio

### Courage dimensions

3 dimensions pre-tagged on every action (objective, career-knowable):
- **people** — 0=solo, 1=1-2, 2=3-10, 3=10-30, 4=30-100, 5=100+
- **money** — 0=free, 1=<$100, 2=$100-500, 3=$500-2K, 4=$2-10K, 5=$10K+
- **business_commitment** — 0=reversible, 1=hours, 2=days/weeks, 3=months/public, 4=legal/lease/hire, 5=years/major

4 dimensions user-tagged at task creation/completion (subjective, personal):
- **stakes**, **rarity**, **identity**, **context** — from the existing dome dimension system

Franchise-operator has a 4th pre-tagged dimension: **capital_partners** (0=self-funded through 5=institutional capital).

### Supporting data

- `career_paths.json` — 47 careers with SOC/NAICS codes, BLS wages, SOI sole prop data, AI exposure scores, barrier gates, revenue models, monetisation quadrant, speed_to_rung_2, AND `data_confidence` per career (tells you whether government data or playbook pricing is more accurate — playbook is best for 34 careers)
- `experience_career_bridge.json` — 99 dome experience nodes → career paths (many-to-many)
- `careerLadders.js` — CAREER_TO_LADDER mapping (47 entries), LADDER_RUNGS pool (22 rungs), getLadderForCareer(), getCareersByLadder()
- `careerMatchEngine.js` — getCareerMatches(domeIds) returns careers sorted by monetisation ease
- `guruStackTriggerMap.js` — getSkillsForAction(text), getSkillsForTransition(careerId, transition), 26 keyword entries mapping to 24 Guru Stack skills
- `livingCosts.js` — monthly living costs by location, 3 tiers (budget/comfortable/premium), used for "which rung affords your dream place?"

### Data quality

- 1,233 actions, all tagged as {text, courage} objects — 0 untagged strings
- 198 transitions, all with cumulative_months — monotonically increasing, 0 errors
- 548 URLs, 87% resolve, 0% hallucinated in sample
- Named practitioners with verifiable revenue (Adriene Mishler 13.4M subs, Brett Larkin $5M, Catherine Kontos $3,997 ICF cert, etc.)
- Survivorship bias acknowledged — failure_patterns (788) exist as the counter-narrative
- Geographic bias — all pricing US/Western-centric, no regional multiplier yet
- Government data (BLS/SOI) is misleading for 37 of 47 careers — `data_confidence.best_source` tells you to prefer playbook pricing
- QA audit: 0 errors, 0 warnings across all 34 files

## What the user wants to do with it

### Architecture: Phone app = HUD, MCP = coaching

**Phone app (HUD):** Pre-populated actions, progress tracking, reporting, direction
**MCP (coaching):** Warnings, failure patterns, pricing guidance, tools/education recs, risk profiles, nuanced conversation

### Integration plan (prioritized, not yet built):

1. **unit_economics per transition** — structured per-unit pricing with frequency toggles (replaces free-text pricing). User slides "2 events/yr" vs "8 events/yr", income projection updates. Connects to livingCosts.js for "which rung affords your dream place?" See `docs/session-notes/2026-12-23-next-session-prompt.md` for full spec.

2. **Supabase peer matching schema** — `user_career_progress` table for real user peer matching by career + rung. NOT static JSON.

3. **Ambition Game `get_paid` milestone seeded with career-specific playbook actions** — when a user picks "retreat facilitator" in onboarding, their `get_paid` learning tasks become retreat-specific. Tools map to tools trunk, education maps to `master_it` learning trunk.

4. **Zarlo/MCP context injection** — playbook data injected into AI prompt: career, rung, next actions, pricing, mistakes, failure patterns, available Guru Stack skills.

5. **EconomicsScreen preference** — when `data_confidence.best_source === 'playbook'`, show playbook pricing as primary instead of misleading government data.

6. **Operator ladder enrichment** — franchise-operator.json skeleton exists, needs research enrichment. Full prompt at `docs/session-notes/2026-12-23-operator-ladder-agent-prompt.md`.

### Key design decisions (locked):

- Phone app shows ACTIONS (what to do). MCP provides GUIDANCE (warnings, context, nuance).
- `get_paid` milestone is the rung tracker — business model tier maps to rung progression
- Tools map to `get_paid` tools trunk, education maps to `master_it` learning trunk
- Failure patterns are MCP-only — proactive warnings when user is about to make a known mistake
- 13 creator careers share one playbook (platform-driven not niche-driven)
- Playbook pricing > government data for 34 of 47 careers
- 3 pre-tagged courage dims (objective) + 4 user-tagged dims (subjective) = dome growth on every task completion
- Operator ladder is career-agnostic (1 playbook + industry modifiers, NOT separate careers per industry)
- Income projections use unit_economics with user-controlled frequency toggle, NOT fixed annual estimates

## Branch state

Branch: `feat/ambition-game` — 8 commits from playbook session, NOT pushed.
```
44c8ca23 feat: 33 career rung playbooks + data confidence layer + 2 new careers
006fd2ce feat: enrich all 33 playbooks with tools, education, startup costs, hours, risk, failure patterns
814ed1b2 feat: enrich final 4 playbooks + session handoff doc
11229fa7 fix: complete enrichment for interior-designer and online-tutor
629beb16 feat: add courage dimensions (people, money, business_commitment) to all 1,200 actions
5d722647 feat: cumulative_months per rung + Guru Stack trigger map + operator ladder prompts
46906545 docs: next-session prompt + updated operator agent prompt
```

Build passes. Total playbook data ~3MB (consider lazy-loading via dynamic import() before production).

## Gotchas for future agents

1. **`business_type` in career_paths.json is NOT the same as ladder type.** Use `careerLadders.js` CAREER_TO_LADDER.
2. **13 creator careers share one playbook** (`general-content-creator.json`).
3. **Franchise-operator has 4 courage dimensions** (adds `capital_partners`), all others have 3.
4. **Rate limiting: max 6-8 parallel subagents** before hitting 429s.
5. **The `pricing` field is free text, not structured.** That's why unit_economics is the #1 priority task.
6. **Actions are objects now, not strings.** `{text: "...", courage: {people: N, money: N, business_commitment: N}}`. Any code reading actions must handle this shape.
7. **Operator ladder skeleton already exists** in careerLadders.js, career_paths.json, bridge, and index.js. franchise-operator.json exists but needs research enrichment.
8. **Other sessions have modified files on this branch.** The operator ladder, franchise comparison, and niche formula work came from a parallel session. Check `_context.md` for full state.

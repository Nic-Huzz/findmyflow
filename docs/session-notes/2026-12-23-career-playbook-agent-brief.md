# Agent Brief: Career Rung Playbook System

Read these docs FIRST before doing anything:
1. `docs/session-notes/2026-12-23-career-playbook-research.md` — full handoff doc
2. `src/data/rungPlaybooks/index.js` — the API surface
3. `src/data/ambitionStarters.js` — the existing milestone structure you'll integrate with
4. `src/data/careerLadders.js` — ladder types + rung definitions + CAREER_TO_LADDER mapping
5. `src/data/career_paths.json` — 46 careers with data_confidence layer

## What was built

A complete career guidance data layer — 33 rung playbook JSON files covering 46 careers across 4 ladder types (service, experience, event, creator). Every career path a user can choose in the app now has a researched, structured progression guide.

### Scale of the data

| Metric | Value |
|--------|-------|
| Playbook files | 33 (13 creator careers share 1) |
| Total data | 2.4 MB |
| Fields per rung transition | 13 |
| Actions (what to do) | ~1,200 |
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
    actions (5-7 specific sourced steps),
    common_mistakes (5-6 career-specific),
    time_estimate (with named practitioner evidence),
    acquisition (where to find clients),
    pricing (what to charge at this rung),
    unique_to_career (what's different here vs generic),
    
    // Enrichment (practical + honest):
    tools [{name, purpose, cost, when}],
    education [{name, type, cost, time, note}],
    startup_costs (budget breakdown),
    hours_per_week (time commitment),
    risk_profile (what you lose if it fails),
    failure_patterns (stories from people who quit)
  }
}
```

### The 4 ladder types

- **Service** (6 rungs): employed → freelance_project → retainer → productized → content → digital_product → agency
- **Experience** (6 rungs): employed → per_session → coaching_package → group_program → content → membership → certification
- **Event** (5 rungs): employed → ticket_event → venue_series → content → membership → certification
- **Creator** (4 rungs): content → digital_product → coaching_package → membership → certification

### Supporting data

- `career_paths.json` — 46 careers with SOC/NAICS codes, BLS wages, SOI sole prop data, AI exposure scores, barrier gates, revenue models, monetisation quadrant, speed_to_rung_2, AND `data_confidence` per career (tells you whether government data or playbook pricing is more accurate)
- `experience_career_bridge.json` — 99 dome experience nodes → career paths (many-to-many)
- `careerLadders.js` — CAREER_TO_LADDER mapping, LADDER_RUNGS pool, getLadderForCareer()
- `careerMatchEngine.js` — getCareerMatches(domeIds) returns careers sorted by monetisation ease

### Data quality

- 548 URLs, 87% resolve, 0% hallucinated in sample
- Named practitioners with verifiable revenue (Adriene Mishler 13.4M subs, Brett Larkin $5M, Catherine Kontos $3,997 ICF cert, etc.)
- Survivorship bias acknowledged — failure_patterns exist as the counter-narrative but survivorship_note per playbook not yet added
- Geographic bias — all pricing US/Western-centric, no regional multiplier yet
- Government data (BLS/SOI) is misleading for 37 of 46 careers — `data_confidence.best_source` tells you to prefer playbook pricing

## What the user wants to do with it

### Architecture: Phone app = HUD, MCP = coaching

**Phone app (HUD):** Pre-populated actions, progress tracking, reporting, direction
**MCP (coaching):** Warnings, failure patterns, pricing guidance, tools/education recs, risk profiles, nuanced conversation

### Integration plan (not yet built):

1. **Ambition Game `get_paid` milestone seeded with career-specific playbook actions** — when a user picks "retreat facilitator" in onboarding, their `get_paid` learning tasks become retreat-specific ("Assist at 3-5 established retreats", "Run a local day retreat for 8-12 people at $75-200/person") instead of generic ("Attraction offer", "Core offer with a price on it")

2. **Courage radar dimensions on each seeded task** — every playbook action gets tagged with dome dimensions (people, money, vulnerability, stakes, rarity, identity, context, business_commitment) so completing them expands the user's comfort zone. "Contact 10 businesses in your network" = high people + medium vulnerability. "Price your first project at $2,500 minimum" = high money + high identity. This connects the career progression system to the nervous system growth system.

3. **MCP gets full playbook context** — when user asks "how do I get more clients?", the MCP knows their career, current rung, and can reference specific actions, pricing, failure patterns, and tools from the playbook

4. **EconomicsScreen preference** — when `data_confidence.best_source === 'playbook'`, show playbook pricing as primary instead of misleading government data

### Key design decisions already made:

- Phone app shows ACTIONS (what to do). MCP provides GUIDANCE (warnings, context, nuance).
- `get_paid` milestone is the rung tracker — business model tier maps to rung progression
- Tools map to `get_paid` tools trunk, education maps to `master_it` learning trunk
- Failure patterns are MCP-only — proactive warnings when user is about to make a known mistake
- 13 creator careers share one playbook (platform-driven not niche-driven)
- Playbook pricing > government data for 34 of 46 careers

## Branch state

Branch: `feat/ambition-game` — 4 commits from this session, not pushed.
```
44c8ca23 feat: 33 career rung playbooks + data confidence layer + 2 new careers
006fd2ce feat: enrich all 33 playbooks with tools, education, startup costs, hours, risk, failure patterns
814ed1b2 feat: enrich final 4 playbooks + session handoff doc
11229fa7 fix: complete enrichment for interior-designer and online-tutor
```

Build passes (67s due to 2.4MB JSON bundle — should lazy-load before production).

# Session Handoff: Career Rung Playbook Research — Dec 22-23, 2026

## What was done

### Rung Playbooks — 33 files, 2.4 MB, 46 careers covered
- **Path:** `src/data/rungPlaybooks/*.json`
- **Index:** `src/data/rungPlaybooks/index.js` — exports `getPlaybook()`, `getTransition()`, `hasPlaybook()`, `PLAYBOOK_CAREER_IDS`
- Built from scratch across 3 waves:
  - Wave 1: 7 service careers (batch 1 re-enriched from prior session's thinner prompt)
  - Wave 2: 13 new careers (7 experience, 4 event, 2 remaining service)
  - Normalisation pass: 7 files field-renamed, 7 files re-researched for schema consistency
- Enrichment pass: all 33 files enriched with 6 additional fields per transition

### Per-transition fields (13 total per rung):
| Field | Type | Count across all playbooks |
|-------|------|---------------------------|
| `actions` | array of strings | ~1,100 total actions |
| `common_mistakes` | array of strings | ~950 total mistakes |
| `time_estimate` | string | 33 × ~6 = ~190 |
| `acquisition` | string | ~190 |
| `pricing` | string | ~190 |
| `unique_to_career` | string | ~190 |
| `rung_from` / `rung_to` | strings | structural |
| `tools` | array of {name, purpose, cost, when} | 1,024 tools |
| `education` | array of {name, type, cost, time, note} | 737 items |
| `startup_costs` | string | ~190 |
| `hours_per_week` | string | ~190 |
| `risk_profile` | string | ~190 |
| `failure_patterns` | array of strings | 788 failure stories |

### Top-level fields per playbook:
- `career_id`, `ladder_type`, `sources`, `source_urls`
- `unique_vs_other_careers` (string)
- `pricing_benchmarks` (object with 6 sub-keys)
- Some have bonus: `_meta`, `ladder_note`, `revenue_reality`, `credential_landscape`, etc.

### New careers added (2)
- `permaculture-farmer` (experience ladder) — added to `career_paths.json`, `careerLadders.js`, `experience_career_bridge.json`
- `ecommerce-maker` (service ladder) — same files updated
- Total careers now: 46 (was 44)

### Data confidence layer
- `data_confidence` object added to all 46 careers in `career_paths.json`
- Fields: `bls_wage` (high/medium/low), `bls_note`, `soi_income` (high/medium/low), `soi_note`, `playbook_pricing` (high/medium/low), `best_source` (playbook/both/government)
- Result: playbook is best source for 34 careers, both for 11, government for 1

### Source quality
- 548 source URLs across all playbooks
- 87% resolve on random sample, 0% hallucinated
- Named practitioners with verifiable revenue figures

## Decisions made

1. **Playbook pricing > government data for most careers.** SOI data is meaningless for 37 of 46 careers (too broad NAICS). BLS is decent for 15 but a rough proxy for 13 and useless for 18. The `data_confidence.best_source` field tells the UI which to show. WHY: government statistics track industries, not careers. A yoga instructor and a lifeguard share the same NAICS code.

2. **Experience and event ladders use different rung names than service.** Service: employed → freelance_project → retainer → productized → content → digital_product → agency. Experience: employed → per_session → coaching_package → group_program → content → membership → certification. Event: employed → ticket_event → venue_series → content → membership → certification. Creator: content → digital_product → coaching_package → membership → certification. WHY: each ladder type has fundamentally different progression mechanics.

3. **13 creator careers share one playbook.** `general-content-creator.json` is mapped to all 13 niche content creator IDs via `index.js`. WHY: the creator ladder is platform-driven not niche-driven — a food content creator and a sleep content creator follow the same progression.

4. **Failure patterns are the anti-playbook.** Not "common mistakes from successful people" (already in `common_mistakes`) but stories from people who quit or failed. WHY: survivorship bias is the biggest weakness of the playbook data. Failure patterns provide the honest median experience.

5. **Tools and education are per-rung, not per-career.** A retreat facilitator at Rung 0 needs WeTravel and first aid cert. At Rung 4 they need a camera and email platform. WHY: maps directly to the Ambition Game milestone structure — `get_paid` tools trunk gets the tools list, `master_it` learning gets education items.

## In progress / next steps

### Not yet built (design explored, not executed):

1. **Ambition Game integration** — playbook actions should seed career-specific tasks in `get_paid` and `master_it` milestones. The `business_model` tier track in `get_paid` maps to rung progression. Design discussion started but no code written. See brainstorming notes in this session.

2. **Zarlo/MCP context injection** — playbook data should be injected into Zarlo's AI prompt when user asks career questions. Current rung inferred from `get_paid` tier. No code written.

3. **Weekly review integration** — show 2-3 top actions from next transition during weekly review. No code written.

4. **EconomicsScreen preference** — when `data_confidence.best_source === 'playbook'`, show playbook `pricing_benchmarks` as primary instead of SOI/BLS. Bounded code change, not yet done.

5. **Survivorship notes** — per-playbook `survivorship_note` string not yet added. Would frame the data honestly: "These numbers come from people who made it. Here's what the middle looks like."

6. **AI disruption per rung** — `ai_exposure` exists per career but not per rung. Different rungs face different AI displacement. Research not done.

7. **Cross-career transfer map** — when switching quests, what transfers between careers. Design not done.

8. **Geographic pricing multiplier** — all pricing is US/Western-centric. A simple regional multiplier would make data relevant globally. Not done.

## Gotchas discovered

1. **`business_type` in career_paths.json is NOT the same as ladder type.** All careers have `business_type: "service"` in career_paths.json (legacy field). The actual ladder type is in `careerLadders.js` via `CAREER_TO_LADDER`. Don't use `business_type` for ladder routing.

2. **SOI data shares the same value across careers in the same NAICS sector.** All 8 NAICS 71 careers show $7,865 avg net income. This is not career-specific — it's sector-level data.

3. **Rate limiting with 16+ parallel agents.** When launching enrichment agents, 16 at once hit 429 rate limits. 6-8 parallel agents is the safe maximum per wave.

4. **Experience/event playbooks had variant field names from different agent prompts.** The normalisation script renamed `pricing_benchmarks` (object) → `pricing` (string) and `unique_vs_other_experience_careers` → `unique_to_career` at the transition level. The data was preserved, just renamed.

5. **Build time increased significantly.** 2.4 MB of JSON playbook data pushed build from ~10s to ~67s. May want to lazy-load playbooks via dynamic import() rather than bundling all 33 files.

## Recommendations

1. **Start with EconomicsScreen preference fix** (bounded, 1 file change) — biggest user-facing improvement for smallest effort. When `best_source === 'playbook'`, show playbook pricing. When `best_source === 'both'`, show both with labels.

2. **Wire playbook → Ambition Game next** — this is the core integration. Each quest's career_id looks up the playbook, infers current rung from `get_paid` tier, and shows the next transition's actions as suggested tasks.

3. **Inject playbook context into Zarlo prompt** — 2nd highest leverage. When user is on the quest board talking to Zarlo, include their career's current rung + next 3 actions + pricing + common mistakes in the system prompt.

4. **Code-split the playbook data** — dynamic import() per career instead of bundling all 33 files. The `getPlaybook()` function becomes async but build time drops back to ~10s.

## Commits on this branch

```
44c8ca23 feat: 33 career rung playbooks + data confidence layer + 2 new careers
006fd2ce feat: enrich all 33 playbooks with tools, education, startup costs, hours, risk, failure patterns
```

Branch: `feat/ambition-game` — not pushed to remote.

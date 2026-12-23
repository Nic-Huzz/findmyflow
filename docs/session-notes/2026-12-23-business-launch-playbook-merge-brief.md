# Agent Brief: Business Launch × Career Playbook Merge

## Read First
1. This doc (the merge vision)
2. `docs/session-notes/2026-12-23-career-playbook-agent-brief.md` — what the playbook system is (UPDATED: dimensions + trigger map already built)
3. `~/.claude/skills/business-launch/SKILL.md` — the business launch pipeline
4. `~/.claude/skills/business-launch/references/scoring.md` — challenge chunking + scoring
5. `docs/features/niche-formula-spec.md` — full niche/position spec with data model
6. `docs/features/audience-intelligence-research.md` — SparkToro research + dimension tagging
7. `src/data/guruStackTriggerMap.js` — 26 keyword→skill entries already mapping playbook actions to 24 Guru Stack skills

## What Exists (Two Systems, Same Problem — Data Prep DONE)

### System A: Career Rung Playbooks (built Dec 22-23, FULLY ENRICHED)
33 JSON playbooks covering 46 careers. ~3MB of researched, sourced data. **All data prep is complete:**
- 1,233 actions, all tagged as `{text, courage: {people, money, business_commitment}}` — 0 untagged
- 192 transitions, all with `cumulative_months` — 0 errors
- 1,024 tools, 737 education items, 788 failure patterns, 548 source URLs
- QA audit: 0 errors, 0 warnings across all 33 files

**Gives:** Career-specific HOW. "You're a retreat facilitator at rung 1. Here are the 5-7 things successful retreat facilitators did."

### System B: Business Launch Pipeline (built Dec 22-23)
5-phase skill: Position → Offer → Revenue Architecture → SparkToro → Lead Gen. Outputs a Business Launch Card with offer architecture (attraction/core/upsell/downsell/continuity with Hormozi model types), lead gen channels, and chunked courage challenges.

**Gives:** Offer-specific WHAT. "Here's your attraction offer (Free with Consumption), your core (Continuity via Bonus), your upsell (Classic), your lead channels (from SparkToro), and your chunked action list."

### System C: Guru Stack Trigger Map (built Dec 23, COMPLETE)
`src/data/guruStackTriggerMap.js` — 26 keyword→skill entries mapping playbook action text to 24 Guru Stack skills. Functions: `getSkillsForAction(text)`, `getSkillsForTransition(careerId, transition)`, `hasSkillMatch(text)`. When a user gets "Create a landing page," the system already knows to route to `/landing-page-copy`. Includes `/niche-analysis` and `/business-launch`.

**Gives:** Automatic skill routing. "This action can be executed with help from [these skills]."

### The Gap
The playbook data is enriched and the skill routing exists, but nothing is WIRED together. No UI shows playbook actions as courage challenges. No loop_scores tracking. No merge logic combining playbook + business-launch output. No get_paid milestone seeded from playbook data.

### What Does NOT Need Building (already done)
- ~~Dimension-tag playbook actions~~ — DONE. All 1,233 actions have {people, money, business_commitment}.
- ~~Map actions to skills~~ — DONE. guruStackTriggerMap.js covers 24 skills.
- ~~Add challenge_category to actions~~ — NOT NEEDED. The playbook field structure IS the category: actions→Build/Test, tools→Setup, acquisition→System, education→master_it.
- ~~Cumulative time estimates~~ — DONE. All 192 transitions have cumulative_months.

## The Merge Vision

The user's `get_paid` milestone in the /game app should show ONE unified, chunked, dimension-tagged action list that draws from BOTH systems.

### How They Map

| Playbook field | Business Launch category | Merge logic |
|---------------|------------------------|-------------|
| `actions` (5-7 per rung) | Build + Test challenges | Playbook actions replace generic business-launch actions when career-specific version exists |
| `tools` [{name, purpose, cost, when}] | Setup challenges | Each tool becomes "Sign up for [tool]" setup task |
| `education` [{name, type, cost, time}] | Goes to `master_it` milestone | Not in get_paid — separate milestone |
| `acquisition` (where to find clients) | System challenges (lead gen) | Playbook acquisition channels validated against SparkToro channel data |
| `pricing` (what to charge per rung) | Informs Hormozi offer pricing | Playbook pricing becomes the anchor for Value Equation diagnosis |
| `failure_patterns` (stories from quitters) | MCP-only proactive warnings | Surfaced when user is about to make a known mistake |
| `startup_costs` | Informs financial planning | Feeds into CFA Level calculation |
| `hours_per_week` | Reality check on commitment | Surfaced alongside Rule of 100 commitment |
| `risk_profile` | MCP coaching context | "Here's what you lose if this doesn't work" |

### Merge Example: Retreat Facilitator

**Without merge (generic business-launch output):**
```
□ Sign up for Reddit
□ Draft your lead magnet headline
□ Write offer pitch in 3 sentences
□ Pitch to 1 person
□ Post day 1 of 100
```

**With merge (career-specific + offer-specific):**
```
SETUP:
  □ Sign up for Calendly (playbook tool, rung 0→1)
  □ Sign up for Reddit (business-launch, SparkToro channel)
  □ Create email sequence for post-event follow-up (business-launch)

BUILD:
  □ Assist at 3 established retreats (playbook action, rung 0→1)
  □ Draft lead magnet: "The Aliveness Audit" (business-launch, run /hopkins)
  □ Write offer pitch: "Monument Rave is..." in 3 sentences (business-launch, run /hormozi-offers)
  □ Price your first retreat at $75-200/person (playbook pricing)

TEST:
  □ Run a local day retreat for 8-12 people (playbook action)
  □ Pitch to 1 career transition traveller (business-launch)
  □ Give lead magnet to 5 people at next Monument Rave (business-launch)

SYSTEM:
  □ Post day 1 of 100 on r/solotravel (business-launch, SparkToro)
  □ Weekly: "Did I say something that made the old way uncomfortable?" (Loop 1 system)

MEASURE:
  □ Count QR scans at next event (business-launch)
  □ Ask 5 attendees: "Would you pay for the full-day version?" (business-launch)
  □ Track: how many retreat inquiries this month? (playbook acquisition)
```

### Deduplication Rules

When both systems generate a similar challenge:
1. **Career-specific wins over generic.** "Assist at 3 established retreats" replaces "test your offer with real people" because it's the same intent with more specificity.
2. **Business-launch adds what playbook misses.** Playbooks don't know about Hormozi offer types, SparkToro channels, lead magnets, or the 3-loop scoring system. Business-launch fills these gaps.
3. **Playbook adds what business-launch misses.** Business-launch doesn't know career-specific tools, pricing benchmarks, failure patterns, or education paths. Playbook fills these.
4. **SparkToro validates both.** If the playbook says "find clients on Instagram" but SparkToro shows the audience lives on Reddit, SparkToro wins for channel selection.

### Dimension Tagging

Both systems need dome dimension tags on every challenge. The playbook agent brief already identified this need:

**Auto-tagged** (predictable from challenge type): People, Money, Business Commitment
**User-rated** (micro-rating post-challenge): Vulnerability, Stakes, Rarity, Identity, Context
**Content sub-tags** (when challenge involves content): Content: Reel, Content: Story, Content: Post, Content: Reddit, Content: LinkedIn, Content: TikTok, Content: Newsletter, etc.

The playbook agent brief gave examples: "Contact 10 businesses in your network" = People: high, Vulnerability: medium. "Price your first project at $2,500 minimum" = Money: high, Identity: high. These need to be systematically applied across all playbook actions.

### Scoring Integration

The `loop_scores` table tracks business launch progress:

```sql
create table loop_scores (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users not null,
  quest_id uuid references quests not null,
  loop_type text not null check (loop_type in ('position', 'offer', 'flywheel')),
  score integer not null,
  axis_scores jsonb,
  data jsonb,
  awareness_bridge text,
  scored_at timestamptz default now(),
  source text default 'sparktoro'
);
```

The offer score (0-10) tracks 6 pieces at tiers 0-4 (Not started → Designed → Tested → Confirmed → Live). Playbook rung progression maps to these tiers:
- Rung 0→1 actions = advancing pieces from "Not started" to "Designed" and "Tested"
- Rung 1→2 actions = advancing from "Tested" to "Confirmed" and "Live"

### Where Things Live

| Data | Phone app (HUD) | MCP (coaching) |
|------|-----------------|----------------|
| Chunked challenges | get_paid milestone task list | Generated by /business-launch skill |
| Offer score | get_paid score display (live-updating) | Written via loop_scores table |
| Playbook actions | Pre-seeded tasks per career | Context for coaching conversations |
| Failure patterns | NOT shown | Proactive warnings |
| SparkToro data | Position score + channels | Full audience report |
| Pricing | Shown as benchmarks | Used in offer diagnosis |
| Dimension tags | Auto-tagged + micro-rating UX | Used for dome expansion |

### Skills That Assist Challenge Execution

When a user starts a Build or Setup challenge in the MCP, the relevant guru skill can generate the first draft:

| Challenge type | Skill | What it generates |
|---------------|-------|-------------------|
| Draft lead magnet headline | `/hopkins-copywriter` | Scientific headline formula |
| Write offer pitch | `/hormozi-offers` | Value Equation → one-liner |
| Draft Reddit post | `/writing-online` | Online post structure |
| Design email sequence | `/email-sequence` | Schwartz arc across emails |
| Create landing page | `/category-sales` Phase 3 | Copy routing by asset type |
| Write social content | `/social-content` | Platform-specific post |
| Negotiate with venue | `/voss-negotiation` | Tactical empathy script |

The courage challenge is never "write this from scratch." It's "the AI drafted it, now test it on a real person."

## The 3-Loop System Context

This merge feeds into the 3-Loop Business Pipeline (Obsidian: `Frameworks/3-Loop Business Pipeline.md`):

```
Loop 1: POSITION (niche score 0-27)
  Input:  /niche-analysis + /category
  System: Weekly violence, monthly languaging, quarterly SparkToro re-run

Loop 2: OFFER (offer score 0-10, 6 pieces at tiers 0-4)
  Input:  /business-launch (this skill)
  System: Weekly revenue count, monthly tier audit, quarterly offer refresh
  MERGE:  Playbook actions seed the challenges. Hormozi types label the architecture.

Loop 3: FLYWHEEL (RPM tracking)
  Input:  /strike-flywheel
  System: /flywheel-ops (weekly), /flywheel-health (monthly)
```

## Build Recommendation

### Option A: One Agent Builds the Merge
One agent reads both systems, designs the merge data model, implements the challenge generator that draws from both sources, and wires it to the get_paid milestone.

**Pro:** Single context, no coordination overhead, holistic view.
**Con:** Large scope. Needs to understand Hormozi offer types, career playbooks, SparkToro data, dimension tagging, loop scoring, and the /game UI.

### Option B: Two Agents Build Separately, Then Merge
- **Agent 1 (Playbook):** Dimension-tags all playbook actions. Adds the mapping layer (playbook field → challenge category). Creates the data access API.
- **Agent 2 (Business Launch):** Builds the challenge generator that merges playbook actions with business-launch output. Wires to loop_scores. Builds the get_paid UI.
- **Merge session:** One session that connects both, deduplicates, and tests end-to-end.

**Pro:** Parallelizable. Each agent has a focused scope.
**Con:** Coordination overhead. Risk of incompatible data shapes.

### Option C (Recommended, UPDATED): Single Agent Does Integration
Data prep (Option A's blocker) is DONE. Dimensions tagged, trigger map built, QA passed. Only integration remains.

**One agent reads:**
1. This merge brief
2. The playbook agent brief (for data shape + API surface)
3. The business-launch skill (for pipeline output shape)
4. `guruStackTriggerMap.js` (for skill routing)

**Then builds:**
1. `loop_scores` Supabase migration (table + computed columns on quests + RLS)
2. Challenge generator: merge playbook actions + business-launch output, deduplicated
3. get_paid milestone UI in /game: seeded from playbook, scored via loop_scores
4. Skill routing in MCP: when user starts a Build challenge, suggest the matched guru skill via trigger map
5. Micro-rating UX: 5 user-rated dimensions post-challenge (only on get_paid track)

**Pro:** One agent, full context, no coordination overhead. Data is clean and ready.
**Con:** Large scope — but each piece is well-defined with existing data to work from.

## Key Files

| File | What it is |
|------|-----------|
| `src/data/rungPlaybooks/*.json` | 33 career playbook files |
| `src/data/rungPlaybooks/index.js` | Playbook API surface |
| `src/data/ambitionStarters.js` | Existing milestone structure |
| `src/data/careerLadders.js` | Ladder types + CAREER_TO_LADDER mapping |
| `src/data/career_paths.json` | 46 careers with data_confidence |
| `src/data/experience_career_bridge.json` | 99 dome nodes → careers |
| `~/.claude/skills/business-launch/SKILL.md` | Business launch pipeline |
| `~/.claude/skills/business-launch/references/scoring.md` | Challenge chunking + scoring |
| `~/.claude/skills/niche-analysis/SKILL.md` | Niche scoring skill |
| `docs/features/niche-formula-spec.md` | Full spec with data model |
| `docs/features/audience-intelligence-research.md` | SparkToro research + dimension tagging |
| `src/pages/GamePage.jsx` | /game route (Home/Map/Quests/Community) |
| `src/hooks/useAmbitionMilestones.js` | Ambition milestone hook |

## SparkToro API

API key: stored in Obsidian `Business/Credentials/`. Trial accounts: 200 credits each.
Dev bundle: $500/5,000 credits (~172 full reports).
Full enrichment per report: 30 credits (report + all sections).
Caching: by NAICS + audience archetype.

## Obsidian References

- `Frameworks/3-Loop Business Pipeline.md` — the system architecture
- `Frameworks/Niche Formula - Stem x SparkToro Map.md` — scoring formula + worked example
- `Frameworks/Niche Formula - Press Play Full SparkToro Data.md` — Press Play audience data
- `Frameworks/Niche Formula - Career Transition Traveller SparkToro Data.md` — bullseye audience
- `Frameworks/Monument Rave - Three Audience Analysis.md` — three audiences mapped

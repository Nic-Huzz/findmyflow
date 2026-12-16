# Session Handoff: Career Systems Map + Game Board Design (Dec 13-15, 2026)

## What was done

### Career Systems Map POC (built, 7 tasks)
- `scripts/build-career-map-data.py` — Python pipeline parsing CSV, OEWS XLSX, SUSB XLSX, occupationEducation.json into unified JSON
- `public/data/career-map-data.json` — 831 occupations, 7,963 cross-tab rows, 20 industries, 18 size bands, computed Open Door Scores, University Tax, Industry Pay Spread
- `public/data/career-map-manual.json` — 12 RBT branch-to-industry mappings, 22 job family explainers, 20 industry descriptions (12-year-old language)
- `public/career-systems-map.html` — Standalone 1.3MB HTML with D3 circle-pack, 3 zoom levels (continents → neighborhoods → street view), dual entry (By Industry / By Human Need), 7 filters, search, stats bar, gold three-day-income default glow

### Game Board Prototypes (6 versions built, exploring the right map surface)
- `public/career-game-board-huzz.html` — Branching life paths from "today" outward (life path visual metaphor)
- `public/career-game-board-radar.html` — 8-axis dome radar with occupation-gems (rejected: too complex)
- `public/career-game-board-v3.html` — Experience-gem radar with AI-generated challenges (the one with collision detection + zoom)
- `public/career-game-board-xy.html` — People × Money 80/20 inverted scatter (clear but only 2 dims)
- `public/career-game-board-fun.html` — Fun × Brave (self-knowledge × action) scatter
- `public/career-game-board-zone.html` — Self-Actualisation 4-quadrant graph (everything clustered top-right)
- `public/career-game-board-landscape.html` — **THE WINNER**: Mountain landscape, no axes, gems sized by revenue, positioned by accessibility, real economic breakdowns on hover. Closest to TTT feel.

### Gem Generation Pipeline
- `scripts/generate-game-board-gems.py` — Generates experience-gems from dimension gaps, DIMENSION_COACHING transitions, BLS pay data, completed challenge history
- `public/data/huzz-gems.json` — 49 generated + 20 completed = 69 gems across 4 quests for user Huzz

### Framework Notes (Obsidian)
- `Frameworks/FindMyFlow Economic Guidance System.md` — Two base plates: Career Map (safety net) + Category Game (trampoline)
- `Frameworks/Career Game Board Framework.md` — TTT parallel, game mechanics, the full mapping
- `Frameworks/Structure vs Emergence - Game Board Design Principle.md` — Map shows possibilities not prescriptions, path emerges from play
- `Frameworks/Monopoly Move Framework.md` — Every gem is a Monopoly Move. 9-step creation flow. No tiers.
- Updated `Insights/Soul-Nourishing Games - North Star.md` with Economic Guidance System connection

### Design Specs
- `docs/superpowers/specs/2026-12-13-career-systems-map-design.md` — Full spec for the career map POC
- `docs/superpowers/specs/2026-12-14-career-game-board-design-direction.md` — Game board design direction with all decided elements
- `docs/superpowers/specs/2026-12-14-economic-guidance-system-brief.md` — Session handoff prompt connecting Career Map + Category Game
- `docs/superpowers/plans/2026-12-13-career-systems-map.md` — Implementation plan (7 tasks, all executed)

## Decisions made

### Career Map
1. **US-only for POC** — AU/India are industry-level only. Full occupation data is US BLS.
2. **Dual entry** (By Industry / By Human Need) — same data, two lenses via RBT branch mapping
3. **Three-day income ON by default** — the thesis IS the default view
4. **Open Door Score** (0-1) — composite accessibility metric per occupation
5. **University Tax** — 4yr tuition + lost income vs earning, shown on degree-typical occupations
6. **Many-to-many RBT branch mapping** — honest confidence levels (Healing 95%, Sleep 30%)

### Game Board
7. **The landscape metaphor wins** — no axes, no graphs. Close = accessible, far = dream, big = lucrative. Like standing at base camp looking up at a mountain of possibilities.
8. **Structure vs Emergence** — map shows all possibilities, user picks next gem based on fun + proximity + pay. Path emerges from play, visible in hindsight. No prescribed order.
9. **Two boards per user** — Financial Security Board (employed roles, BLS data) + Passion Path Board (offerings, one per quest)
10. **Game board REPLACES the current list quest board** — the list of tasks becomes a landscape of Monopoly Move gems
11. **Portrait orientation, one quest per screen, swipe between quests**

### Monopoly Move (the gem)
12. **Every gem is a Monopoly Move** — no tiers, no hierarchy, one name
13. **9-step creation flow**: Experience (what + U×S×S sharpening) → Business (KPI + Distribution + Revenue) → Body (dimensions + gut check)
14. **U×S×S is a sharpening tool, not a scoring gate** — the 3 questions extract detail that transforms generic actions into remarkable ones, and the answers shape the AI-generated gem name
15. **Business questions (KPI, Distribution, Revenue) always shown from day 1** — even "$0, free" trains the mindset
16. **Device split**: Phone app = courage challenges + game board. Claude MCP = business outcomes (funnels, revenue tracking)

### Data
17. **BLS OEWS industry-occupation matrix downloaded** — 830 occupations × 20 industries with per-industry wages
18. **Census SUSB business size data downloaded** — 2,003 NAICS industries × 26 size bands
19. **SUSB compound NAICS mismatch** — Manufacturing (31-33), Retail (44-45), Transport (48-49) have no size-band data. Known gap.
20. **Existing app flows assessed** — RemarkableFlow (U×S×S), NarrativeBuilderFlow (distribution), AccessArchitectureFlow (barriers), StrikeDesignFlow (3-pillar check) all reviewed. The Monopoly Move 9-step flow supersedes the per-gem use of these.

## In progress / next steps

### Immediate (decided, ready to build)
1. **Phone game board UI** — The landscape demo needs to become a React component at portrait orientation, replacing the current quest board. Swipe between life paths. Tap gem → bottom sheet with detail card. This is the next build session.
2. **Monopoly Move creation flow** — 9-step flow replacing WahooCreator's current steps. Needs React component + AI gem name generation endpoint.
3. **Cherry-pick career map data to main** — The 7,963-row cross-tab, build script, and manual data are on branch `worktree-career-systems-map`. Need to move to main for other features to reference.

### Medium-term (designed, needs refinement)
4. **Financial Security Board** — Uses Career Map data (BLS occupations, three-day income, Open Door Score). Different gem set from Passion Path.
5. **Gem generation from real data** — The pipeline exists but gem quality is ~60% confident. Needs: better dimension-to-offering mapping, more template variety, AI generation for gem names.
6. **Category stems → industry selector** — AI maps voice stem transcripts to NAICS industry. Earning band pulls industry-specific wages. Proven on 3 users.

### Deferred
7. **Category Multiplier** — CP's 8 differentiation levers as a skill tree. After Earning Band is validated.
8. **Career map performance** — Gold glow calculation is O(n) per industry per render. Pre-compute indices.
9. **Transition animations** — Toggle between Industry/Need views re-renders from scratch.

## Gotchas discovered

1. **CSV parsing** — `occupations_joined.csv` has commas in quoted title fields. `job_family_code` column parses incorrectly. Use `soc[:2]` for family instead.
2. **occupationEducation.json** — Dict keyed by SOC with `.00` suffix, NOT a list. Must strip suffix to match CSV SOCs.
3. **OEWS column indices** — Hardcoded (index 27 = A_MEDIAN). If BLS changes format, pipeline breaks silently. Add header validation.
4. **Subjective dimensions can't be algorithmically positioned** — People and Money are objective (measurable). Vulnerability, Stakes, Rarity, Identity are subjective (user self-rates). The landscape positions by objective dims; subjective dims are visual properties (size, brightness, glow).
5. **Fun score for generated gems is estimated** — Only completed gems have real aftertaste data. Generated gems estimate fun from quest's funLevel + dimension alignment. Decent proxy but not earned signal.

## Recommendations

1. **Build the phone game board UI next** — This is the highest-impact change. The landscape demo proves the concept. Making it a React component in the app turns it from a prototype into the product. Start with one quest, portrait orientation, tap interactions.
2. **Ship the career map data to main first** — Other features (Earning Band, Economics Screen) need the cross-tab data. Cherry-pick the data processing commits, not the HTML prototypes.
3. **Test the Monopoly Move flow with 3 real users** — The 9-step creation flow looks right on paper. Test whether the U×S×S sharpening actually transforms generic actions in practice. Watch for: do people understand "How is this YOURS?" or do they blank?

## Dead ends — don't re-explore

| Prototype | Why it was rejected |
|-----------|-------------------|
| **8-axis radar** (`career-game-board-radar.html`, `career-game-board-v3.html`) | Too complex. 8 axes is unreadable. Users can't route-plan on 8 dimensions simultaneously. |
| **People × Money XY scatter** (`career-game-board-xy.html`) | Clear route but only 2 dimensions visible. Subjective dims (vulnerability, identity) can't be positioned algorithmically. |
| **Fun × Brave scatter** (`career-game-board-fun.html`) | Good concept but Fun score for generated gems is estimated, not earned. Only completed gems have real fun data (aftertaste). |
| **Self-Actualisation 4-quadrant** (`career-game-board-zone.html`) | Everything clustered in top-right corner. The formula pushes all courage challenges to high-action/high-knowledge. No spread. |
| **Branching life paths** (`career-game-board-huzz.html`) | Linear path implies prescribed order, which contradicts the Structure vs Emergence principle. Life isn't linear. |
| **BLS occupation gems** (early radar/XY versions) | Job titles ("Software Developers") are abstract. Real offerings ("Weekly beach silent disco, 30 x $25") are actionable. The switch from occupations to offerings was the breakthrough. |

**Only look at `career-game-board-landscape.html`.** That's the visual target. Everything else is a dead experiment.

## Files on this branch

All on branch `worktree-career-systems-map` (21 commits):

```
scripts/build-career-map-data.py          — Data pipeline
scripts/generate-game-board-gems.py       — Gem generation pipeline
public/data/career-map-data.json          — Unified career data (1.3MB)
public/data/career-map-manual.json        — Branch mappings + plain English
public/data/huzz-gems.json                — Generated gems for Huzz
public/career-systems-map.html            — Career map POC (standalone)
public/career-game-board-huzz.html        — Branching life paths demo
public/career-game-board-radar.html       — Radar demo
public/career-game-board-v3.html          — Experience radar + zoom
public/career-game-board-xy.html          — People x Money 80/20
public/career-game-board-fun.html         — Fun x Brave
public/career-game-board-zone.html        — Self-Actualisation quadrants
public/career-game-board-landscape.html   — THE WINNER: mountain landscape
docs/superpowers/specs/                   — 3 spec files
docs/superpowers/plans/                   — 1 plan file
```

Source data (not in repo, at `~/Downloads/Industry Research/`):
- `occupations_joined.csv` — 831 occupations master CSV
- `oews/oesm25in4/natsector_M2025_dl.xlsx` — BLS OEWS May 2025
- `susb/us_state_naics_detailedsizes_2022.xlsx` — Census SUSB 2022
- `oews/ind_occ_matrix_by_occupation.xlsx` — Employment projections

# FindMyFlow Economic Guidance System — Exploration Brief

**Date:** 2026-12-14
**Purpose:** Connect the Career Systems Map (built) with the Category Viability Game (designed) into a unified economic guidance system. Use this prompt to explore, refine, and build.

---

## The North Star

A stranger on Instagram (@big_shaman) described exactly what we're building:

> "We'd like the world around us to morph into a wide variety of natural arenas for playful competitions that engage our instincts, develop our capacities of body and mind, and **provide a role for each member of our species that yields their unique fruit.**"

That last line is the job of this system. Two base plates make it real.

## Why This Exists (the personal story)

I worked events for years. Hard physical work, long hours, low pay. Then I learned to code and earned more money working fewer hours. The gap was absurd. Not because coding is harder, but because nobody ever showed me the full picture of what's out there, what it pays, and what it actually takes to get in. I spent years in the wrong place because I didn't have a map.

I want everyone to have that level of insight before they waste years in the wrong place. That's what this system is. A map of reality, with the doors marked open.

## The Proof (numbers that make the thesis undeniable)

The data is in. These are facts, not opinions:

- **54% of US jobs (92M people)** are in-person, no-degree, with only 4.4% AI exposure and 3.6% growth
- **Electricians:** $48K on 3 days/week. 93% don't have a degree. University tax: $252K
- **Software developers:** $166K in Tech vs $109K in Education. Same skill, 52% more pay depending on industry
- **89.4% of US firms** have under 20 people. Construction: 35% of all jobs are in small firms
- **Highest-profit solo businesses:** mental health (55% margin), consulting (50%), legal (44%), physicians (46%)
- **18% of US jobs** are at higher automation risk. **46% have less immediate change** (physical, in-person work)
- **The laptop lane without a degree:** 91 occupations, 26M jobs, $53K median, but shrinking (-2.1%) with 33% AI exposure
- **The in-person lane without a degree:** 450 occupations, 93M jobs, $46K median, growing (+3.6%), only 4.4% AI exposure

Every one of these stats is a carousel, a TikTok, a Reddit post. The data IS the marketing.

## Category Position

Nothing like this exists. Career platforms show jobs. Education platforms show courses. University comparison sites show costs. Nobody maps the whole economy through the lens of "what's actually open, what pays in 3 days, and do you really need a degree?" and then connects it to a game that helps you earn more from your passion project.

This map IS the category lightning strike for Vibe Rise.

---

## Base Plate 1: Career Systems Map (BUILT)

**Status:** POC complete on branch `worktree-career-systems-map`. Standalone HTML at `public/career-systems-map.html`.

**What it is:** A zoomable map of the entire US career landscape. The safety net. "Here's what the world pays for, here's where the jobs are, here's what it actually takes to get in."

**What it contains:**
- 831 US occupations across 20 NAICS industries (BLS OEWS May 2025, Grade A)
- 7,963 occupation-x-industry cross-tab rows showing which jobs exist in which industries and what they pay there
- Three-day income for every occupation (24hrs/week at median hourly rate) — ON by default as the map's thesis
- Education gates: hard (license required), soft (degree typical but X% get in without), none (walk in)
- `pct_workers_without_bachelors` for every occupation — the "do you really need uni?" data point
- Open Door Score (0-1): composite of accessibility, future-proofing, and earning potential per occupation
- University Tax: for degree-typical jobs, the 4-year cost of uni vs earning ($112K tuition + lost income)
- Industry pay spread: same skill pays differently in different industries (devs: $109K in Education vs $166K in Information)
- Small business reality: Census SUSB data showing 89.4% of firms have <20 employees by industry
- AI exposure per occupation (Anthropic observed use data)
- Dual entry: "By Industry" (20 NAICS sectors) or "By Human Need" (12 Rule Break Tree primal branches)
- 12 RBT branch-to-industry mapping (many-to-many with primary/secondary tags)
- 22 job family explainers + 20 industry descriptions, all in 12-year-old language

**Key data files:**
- `~/Downloads/Industry Research/occupations_joined.csv` — 831 occupations, master source
- `~/Downloads/Industry Research/oews/oesm25in4/natsector_M2025_dl.xlsx` — industry-occupation cross-tab
- `~/Downloads/Industry Research/susb/us_state_naics_detailedsizes_2022.xlsx` — business size data
- `public/data/career-map-data.json` — processed unified JSON (1.3MB)
- `public/data/career-map-manual.json` — branch mappings, plain English names
- `scripts/build-career-map-data.py` — reproducible pipeline

**Known gaps (documented in spec):**
- SUSB compound NAICS mismatch: Manufacturing (31-33), Retail (44-45), Transport (48-49) have no small business data yet
- No occupation-level plain English descriptions ("what you'd do on Monday")
- No career ladder/progression paths within families
- No transition animation between Industry/Need views
- US only

**The thesis it proves:** Most careers don't need university. You can earn a living in 3 days. The doors are more open than anyone tells you.

---

## Base Plate 2: Category Viability Game (DESIGNED, NOT BUILT)

**Status:** Design doc at `docs/superpowers/specs/2026-12-13-category-viability-game-design.md`. Intention-level. No code.

**What it is:** The trampoline. "You chose a life path. Can it pay? How do you make it pay more?" Scores each life path on its category design health and translates that into earning potential.

**Core mechanic: Score Then Earn**
- Phase 1 (Diagnostic): AI generates provisional Category Viability Score from existing path data + 5-7 questions
- Phase 2 (The Game): Weak levers generate research assignments. Strong levers unlock Lightning Strike courage challenges. Monthly re-assessment shows the arc.

**Two layers of the earning metric:**

**v1 — Earning Potential Band (build first):** Income range anchored to FMF's existing data files. User's dome experiences + career vector + business stage + location = aggregated income band showing employed ceiling, independent range, model ceiling, and living cost threshold. All 15+ data sources already exist in the codebase.

**v2 — Category Multiplier (add later):** 0.1x to 10x, driven by Category Pirates frameworks:
- Category Design Scorecard (5 areas, 40% weight)
- 8 Differentiation Levers (radar chart, 40% weight)
- Category Strategy Chessboard (3x3 grid, 20% weight)

**The game loop:**
```
Life Path created → Diagnostic → Initial Profile (ai_estimated)
  → Dashboard: earning band + multiplier + radar + chessboard
    → Weak levers → research assignments → evidence raises scores
      → Strong levers → Lightning Strike courage challenges
        → Step-change in multiplier → monthly re-assessment → arc
```

**Open questions (from the spec):**
1. CP lever-to-personal-path translation ("Manufacturing" for a yoga teacher?)
2. AI scoring quality for freeform submissions
3. Research assignment format (essays vs voice memos vs guided AI conversations)
4. Integration with existing quest system
5. Diagnostic question sufficiency (5-7 questions enough signal?)

---

## How They Connect: The Economic Guidance System

```
PHASE 1 — DISCOVERY
  Experience Dome → "What energizes you?" (12 primal human needs)

PHASE 2 — SAFETY NET (Career Systems Map)
  "Here's where those energies earn money in the existing economy."
  → Pick an industry/occupation that matches your dome
  → Three-day income shows you CAN earn enough in 3 days
  → Open Door Score shows how accessible the path is
  → Education gates show you don't need uni for most of them

PHASE 3 — TRAMPOLINE (Category Viability Game)
  "Now make YOUR path pay premium."
  → Earning Potential Band shows current vs ceiling
  → Category Multiplier shows WHY you're stuck
  → Research assignments build the weapon
  → Lightning Strike courage challenges fire it
  → Multiplier grows → income grows → safety net shrinks

THE SHIFT
  → Start: 3 days safety net, 4 days passion project
  → Middle: multiplier grows, passion income rises
  → End: passion project IS the income, safety net optional
```

**The bridge between the two systems:**

The Career Systems Map's `domeToSocMapping.js` already maps dome experiences to SOC occupation codes with career vectors (do/guide/build). This is the exact bridge:

1. User picks dome experiences (Phase 1)
2. Career Map shows matching occupations with three-day income (Phase 2)
3. User picks a life path (quest) with a career vector
4. **Category voice stems reveal the user's unique angle, and AI recommends which industry their path lives in** (Phase 2.5)
5. User confirms the industry, and the earning band updates from national median to industry-specific wages (Phase 2.5)
6. Category Game scores that path's earning potential and differentiation (Phase 3, deferred)

### Category Stems as Industry Selector (decided Dec 14, 2026)

The 4 category voice stems (`voiceStems.js`, stage "category") do double duty:
- **Qualitative:** capture the user's unique POV, contrarian angle, and vision
- **Quantitative:** identify which industry (NAICS) their path operates in

This matters because the same occupation pays very differently depending on industry (devs: $109K Education vs $166K Information). Without industry context, the earning band shows a generic national median. With it, the band becomes specific and actionable.

**The join:**
```
Dome experience → Occupation (SOC)        ← what you do
Category stems  → Industry (NAICS)         ← where you do it
SOC × NAICS     → Industry-specific wage   ← what it actually pays there
```

**UX: AI recommends, user chooses.** After the 4 category voice stems, AI analyzes the transcripts and recommends the top 2-3 industries where the user's angle would operate. User taps to confirm or browses other industries. The earning band updates based on the selected industry using the Career Map's 7,963-row cross-tab (occupation × industry wages).

**Example:** Breathwork facilitator whose stems reveal a corporate wellness angle:
- Without industry: Recreation Worker, national median $33K
- AI recommends: Professional/Technical Services (54), Healthcare (62)
- User picks Professional/Technical Services
- Earning band: $45-60K employed in that industry, plus independent rates from `experiencePricing.js`

**Data that flows between them:**
- `domeToSocMapping.js` → connects dome picks to occupations (shared)
- `blsWageData.json` → employed ceiling in earning band (Career Map provides, Category Game consumes)
- `career-map-data.json` crossTab → **industry-specific wages per occupation** (7,963 rows, the key new data)
- `career-map-manual.json` branches → **RBT branch-to-industry mapping** (many-to-many)
- `occupationEducation.json` → credential gating (shared)
- `experiencePricing.js` → independent/group/retreat pricing tiers (Category Game's earning ladder)
- `businessStages.js` → where the user is on the money model ladder (Category Game's starting position)
- `domeDimensions.js` → Dome of Safety readiness for each business model tier (gates the earning ladder)

---

## Content Engine

Every stat in the Career Map is a piece of content. The data IS the marketing. The map proves the thesis, content spreads it, the app captures people who want to act on it.

Examples that write themselves:
- "93% of electricians don't have a degree and they earn $48K working 3 days a week"
- "Software developers earn 52% more in Tech than in Education. Same skill, different industry."
- "4 years of university costs $252K when you count tuition + lost income. An apprentice electrician earns that instead of spending it."
- "89% of US businesses have fewer than 20 people. The small business economy is hiding in plain sight."
- "The safest jobs from AI? The ones where you show up in person. 93 million of them, growing 3.6%."

The Career Map is the content research. The Category Game is the product that captures the audience the content creates.

---

## Earning Preview + Economics Screen (revised Dec 16, 2026)

Two moments, one purpose: help the user make informed path decisions.

### Moment 1: Earning Preview on AI-suggested paths (inside Choose Quests)

**When:** Immediately after `suggest-life-paths` edge function returns. The AI suggests 3-6 paths. Each path shows an earning preview BEFORE the user picks which paths to pursue.

**No extra questions.** The preview is computed from data the user has already provided (dome nodes, career vectors from deep dive). Industry is auto-inferred from the path name + dome nodes via `economicCrosswalk.json`.

**What the user sees:**

Each path shows a RANGE (not a point estimate) because the industry hasn't been refined by category stems yet. The range spans from the worst-matching to best-matching SOI subsector for the dome nodes in that path. Both self-starter AND employed numbers shown so the user sees the trade-off.

```
AI found 3 paths for you:

🧘 Breathwork & Wellness Facilitation
   Self-starter: $8-30K net (depends on how you position it)
   Or get hired: $37-47K employed | No degree needed
   79% of sole props in this space are profitable
   Service business | $3.5K startup
   Covers Bali ($22K): refine after you define your angle →

🎧 Event Production & DJing
   Self-starter: $8-12K net
   Or get hired: $61-74K employed (event planner / sound tech)
   64% profitable
   Service business | low startup
   Covers Bali ($22K): tight as self-starter, comfortable if employed ⚠️

🌿 Retreat & Nature Stewardship
   Self-starter: $2-16K net (venue = asset business, facilitation = service)
   Or get hired: $37-80K employed (recreation worker → manager)
   56-79% profitable (depends on model)
   ⚠️ Venue path needs property/lease | Facilitation path: $3.5K startup
   Covers Bali ($22K): yes as facilitator, risky as venue owner

Pick the paths you want to pursue →
We'll refine these numbers after you define your unique angle.
```

**Why ranges, not point estimates:** The dome nodes map to multiple SOI subsectors (e.g. breathwork maps to both "Performing arts" at $8K net AND "Mental health practitioners" at $30K net). Without category stems, we don't know which industry the user will position in. Showing the range is honest. The stems narrow it.

**Why both self-starter and employed:** The user needs to see the trade-off at decision time. Some paths are better as employment (DJing: $74K as sound tech vs $8K as sole prop). Some are better self-started (breathwork: $30K sole prop is achievable, employed ceiling is lower at $47K). This is where the financial security vs passion path insight lands naturally without asking Q1 yet.

**Data flow:**
1. AI suggests paths (existing edge function)
2. For each path: map dome nodes → `economicCrosswalk.json` → ALL matching `soi_subsector` entries + `primary_naics` options
3. Look up SOI data for each: compute range from min to max `avg_net` across matching subsectors
4. Look up BLS employed wages for matched SOC codes from crosswalk
5. Look up gate from crosswalk: `easiest_entry.gate`
6. Look up startup from `directEntryBudgets.js` (if matching `budget_slug` exists)
7. Compare to dream location threshold from `livingCosts.js`

**What this changes:** Users pick paths with economic context, not blind. The retreat path showing "asset business, 56% profitable, $2K net" is a fundamentally different choice than seeing just the name "Retreat & Nature Stewardship."

**Edge function change:** `suggest-life-paths` returns path suggestions. A new function (or extension of the same one) enriches each path with economic data from the crosswalk + SOI files. This can be a client-side lookup (no edge function needed) since all data files are static JSON.

### Moment 2: Economics Screen (after Category Stems, before Path Definition)

**When:** After the user has picked a path, done category stems (4 voice Qs), and seen the category reveal. Now they go deeper on the economics of the path they committed to.

**4 questions that personalise the earning band:**

**Q1: Path type — "Is [quest label] your main income, or a passion project?"**
- Main income (financial security path) → leads with BLS employed wages, emphasises 3-day income
- Passion project (building on the side) → leads with SOI sole prop data + experiencePricing, emphasises "can this cover [location] costs?"
- I don't know yet → shows both side by side

**Q2: Credential check — only if `easiest_entry.gate != 'none'` in crosswalk**
- "Some roles in [industry] need a qualification. Do you have one?"
- Shows the specific credential (e.g. "Master's + state license for clinical therapy")
- Options: Yes, I have it / I'm working toward it / No, I'd go the unlicensed route
- Adjusts earning band: licensed vs unlicensed. Flags `soi_blended_note` caveat.

**Q3: Business model — "Where are you on the ladder?"**

Presented as a **progression ladder** (Nathan Barry's Ladders of Wealth Creation), not a flat list. Each rung builds on the one below. The user taps where they are NOW, sees where they're heading, and the earning band computes for their current rung.

```
THE LADDER (you climb it, you don't skip it)

  ┌─ 6. Certification         $2-5K/trainee     "Train others to deliver your method"
  ├─ 5. Membership             $27-97/mo/member  "People pay monthly to be in your world"
  ├─ 4. Digital Product        $27-197/product   "Build once, sell repeatedly"
  ├─ 3. Content                $0 (builds trust)  "Share what you know, build an audience"
  ├─ 2. Group Program          $97-497/person    "Run a program with a specific outcome"
  ├─ 1. Per Session            $20-50/person     "Charge people to attend your session"
  └─ 0. Work for Someone       $20-50/hr         "Get paid to do your craft for someone else"
  
  YOU ARE HERE: [tap to select]
  HEADING TO:  [auto-highlighted next rung]
```

Key insight (Nathan Barry): the skills from each rung transfer up. 1:1 sessions teach you what clients actually need. Group programs teach you to systematise. Digital products require you to know what works from running groups. Skipping rungs means missing the learning that makes the next rung work.

**Show relevant rungs only:** Current rung + next 2-3 rungs above. Someone at hobby stage sees: Work for Someone, Per Session, Group Program, Content. They don't see Certification (intimidating, irrelevant now). Full ladder visible on the quest card when they're ready.

Deal sizes on each rung personalised from `experiencePricing.js` for their specific experience (e.g. breathwork per session = $25-90, not generic $20-50). Revenue models from `experienceRevenueModels.js` determine which rungs are available. `domeBusinessModels.js` gates whether their comfort zone is ready for each rung.

**Q4: Frequency — adapts to the business model selected in Q3**

The question changes based on the ladder rung because "how often" means different things at different scales:

| Q3 Rung | Q4 Asks | Options |
|---------|---------|---------|
| Work for Someone | "How many days per week?" | 1, 2, 3, 4, 5 |
| Per Session / Group Program | "How many sessions per week?" | 1x, 2-3x, 4-5x, full time |
| Retreat / Events | "How many per year?" | 2, 4, 6, 12 |
| Digital Product | "How many sales per month?" | 10, 50, 100, 500 |
| Membership | "How many members?" | 10, 50, 100, 500 |
| Content | "What's your audience size?" | 1K, 10K, 100K |
| Certification | "How many trainees per year?" | 5, 10, 20, 50 |

Combined with Q3 deal size → personalised annual estimate. E.g.:
- Per session: "2x group sessions/week x 10 people x $50 = $52K/yr"
- Retreat: "4 retreats/year x 12 people x $1,500 = $72K/yr"
- Membership: "50 members x $47/mo = $28K/yr"
- Digital product: "100 sales/mo x $97 = $116K/yr"

### What the earning band shows after Q1-Q4

```
YOUR EARNING ESTIMATE
Based on 2x group breathwork sessions/week, 10 people avg:
  Year 1: $26-52K (building audience)
  Established: $52-78K (consistent attendance)
  
  vs Bali comfortable: $22K/yr ✓ covered from month 4
  vs employed alternative: $47K/yr (Recreation Worker, no degree needed)
  
  IRS reality check: 79% of sole props in this space are profitable
  Avg net: $30K (blended with licensed therapists who earn more)
  
  Startup: $3,540 | First gig: 2 months | Gate: none
  
  YOUR LADDER POSITION: Per Session → heading to Group Program
  Next rung unlocks at: People 8+, Money $100+, Vulnerability 3+ (dome gates)
```

### The full onboarding flow (revised)

```
Landing → Stage 1 (6 stems) → Archetype Reveal → Stage 2 (13 stems) →
Stage 3 (10 stems) → Experience Game → Signup →
Choose Quests:
  0. ★ "Where's the dream? Where do you want to be living?" (one tap, location picker)
  1. Select dome experiences
  2. Deep dive (formats + vectors)
  3. AI suggests paths
  4. ★ EARNING PREVIEW on each path (auto, anchored to dream location)
  5. Pick paths → create quests
→ Quest Picker (if 2+, "which one first?")
  → Category Stems (4 voice Qs for that quest)
    → Category Reveal
      → ★ ECONOMICS SCREEN (Q1-Q4, personalise the numbers)
        → Industry confirmation (AI refines from stems, user confirms)
          → Path Definition (Setup + Framing + Commitment)
            → Avatar → Download
```

**Dream location** is asked once at the start of Choose Quests (step 0). It anchors every earning preview to the life they want, not the life they have. "Covers Bali" means "this path can fund the dream."

> "Where's the dream? Where do you want to be living?"

Shows locations from `livingCosts.js` grouped visually (nomad hubs, Europe, Australasia, Americas, Asia). If user taps "I don't know yet," falls back to their current location (from signup IP or ask "Where are you now?"). The threshold still anchors the previews, just to current reality instead of the dream. They can change it later in settings.

Stored on user profile, used across all quests.

### Data sources

| Moment | Data consumed |
|--------|-------------|
| Earning Preview (auto) | `economicCrosswalk.json` → `soiSolePropData.json` / `atoSolePropData.json`, `directEntryBudgets.js`, `livingCosts.js` |
| Q1 Path type | Determines whether to lead with BLS wages or SOI + experiencePricing |
| Q2 Credential | `economicCrosswalk.json` easiest_entry/hardest_entry, `soi_blended_note` |
| Q3 Business model | `moneyModelLadder.js`, `experiencePricing.js`, `experienceRevenueModels.js`, `domeBusinessModels.js` |
| Q4 Frequency | Multiplied against Q3 deal size to compute annual estimate |
| Industry refinement | Category stem transcripts → AI → NAICS (confirmed by user) |
| Dream location | `livingCosts.js` — asked at step 0 of Choose Quests ("Where do you want to be living?"). Anchors all earning previews to the dream, not current reality. |

### DB storage

New fields on `quests` table (or new `quest_economics` table):
- `path_type`: 'financial_security' | 'passion_project' | 'unsure'
- `credential_status`: 'has_it' | 'working_on_it' | 'unlicensed_route' | null
- `business_model`: references `moneyModelLadder` level ID
- `delivery_frequency`: '1x' | '2-3x' | '4-5x' | 'full_time'
- `selected_naics`: the industry the user confirmed from AI recommendations
- `earning_estimate_low`: computed lower bound
- `earning_estimate_high`: computed upper bound
- `earning_preview_data`: jsonb snapshot of the preview shown at path selection (for analytics)

---

## What to Explore and Build Next

> **Build sequence:** Dream location → Earning preview on AI paths → Economics Screen → Earning band on quest cards. Data is done. Product is next.

### Build 1: Dream Location + Earning Preview in Choose Quests

- Add dream location picker (one tap) as step 0 of Choose Quests
- After `suggest-life-paths` returns, enrich each path with earning preview data (client-side lookup from crosswalk + SOI + directEntryBudgets + livingCosts)
- Show: industry, % profitable, avg net, business type, gate, startup cost, "covers [dream location]: ✓/✗"
- User picks paths with economic context, not blind

**Touches:** `ChooseQuestsFlow.jsx`, new `EarningPreview` component, `livingCosts.js` (for location picker UI)
**Data:** All exists. Pure client-side lookup. No edge function needed.

### Build 2: Economics Screen (Q1-Q4)

- 4 questions after category stems, before path definition
- Q1: path type (main income vs passion project)
- Q2: credential check (only if gated path)
- Q3: ladder position (Nathan Barry progression, personalised deal sizes)
- Q4: frequency (how often per week)
- Computes personalised earning estimate

**Touches:** `VoiceStemFlow.jsx` (new screen between category_reveal and path_definition), new `EconomicsScreen` component
**Data:** All exists. Pure client-side computation.

### Build 3: Edge Function (stems → industry refinement)

- After category stems recorded, AI refines the industry from transcripts
- One Claude call (Haiku 4.5). Input: 4 transcripts + quest label + vector. Output: top 2-3 NAICS
- User confirms. Earning band updates with industry-specific wages.

**Touches:** New edge function `infer-industry`, `VoiceStemFlow.jsx` (call after category processing)
**DB:** `selected_naics` on quests table

### Build 4: Earning Band on Quest Cards

- Collapsible component on QuestBoardCard
- Shows: personalised estimate (from Q3+Q4), employed alternative, IRS/ATO reality check, dream location threshold, startup cost, ladder position + next rung
- Editable: tap to change Q1-Q4 answers and recalculate

**Touches:** `QuestBoardCard.jsx`, new `EarningBand` component

### Build 5: Career Map React Route

- Move career-map-data.json from worktree to main
- React route at `/career-map` using the same data
- Experience Dome results overlay ("You Are Here" highlighting)

### Future

6. **Customer Acquisition Economics** — research + data file + UI integration. Spec at `docs/superpowers/specs/2026-12-16-customer-acquisition-economics-spec.md`.
7. **Category Multiplier (deferred)** — CP's 8 differentiation levers. Only after Earning Band validated.
8. **Game board visualisation** — landscape game board replacing list UI. Prototypes on worktree.

### The Dream

The full system looks like this to the user:

> "You love Movement and Story. Your category stems show you're solving corporate wellness through breathwork. You'd deliver group sessions 2x/week. The career map shows 47 occupations where those energies earn a living, 31 of which don't need a degree. At 2 sessions/week with 10 people at $50, you're looking at $52K/yr. You need $22K/yr in Bali. You're covered from month 4. 79% of sole props in this space are profitable. Startup cost: $3,540. No degree needed."

That's the soul-nourishing game. That's providing a role for each member that yields their unique fruit. That's the plumbing behind the dream.

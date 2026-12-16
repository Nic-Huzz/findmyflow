# Category Viability Game — Design Doc

**Date:** 2026-12-13
**Status:** Idea / Intention-level
**Location:** Inside FindMyFlow, attached to life path quests

## The Problem

FindMyFlow helps people discover life paths — career directions that emerge from their lived experiences, nervous system comfort zones, and dome experiences. But after choosing a path, there's no answer to the most practical question: **"Can this path pay for the life I want?"**

People need to know whether their life path is a category of one — something nobody can compare to, that commands premium value — or a commodity competing with thousands of others on price and hustle.

## The Premise

Category Pirates' research shows that Category Queens capture 76% of the economics in their category. "Be Different" companies see 49% stock growth vs 21% for "Compete to Win" companies. The same logic applies to personal life paths: a yoga teacher competing with every other yoga teacher earns commodity rates. A yoga teacher who has designed a category of one — with a clear POV, Superconsumers, radically different experience, and smart pricing — earns multiples more from the same domain.

The Category Viability Game scores each life path on its category design health, translates that into earning potential, and gives users a game to play: raise your Category Multiplier, raise your income.

## Core Concept: "Score Then Earn"

Two phases:

**Phase 1 — The Diagnostic (Day 1):** AI generates a provisional Category Viability Score from existing path data + 5-7 targeted questions. User gets their number immediately. The diagnostic only asks what onboarding didn't already capture.

**Phase 2 — The Game (Ongoing):** Weak levers generate research assignments. Completing research with evidence raises scores. Strong levers unlock Lightning Strike courage challenges. Courage challenges create step-changes in the Category Multiplier. Monthly re-assessment shows the arc.

---

## Section 1: The Earning Potential Model

The headline metric is the **Earning Potential Index (EPI)**, which has two parts:

### Earning Potential Band (v1 — build first)

The income range for this path, showing where the user is now and where the path can go. **This is the v1 feature.** No separate research agent needed — FMF already has the data.

#### Data sources (all existing in FMF)

| Data File | What It Provides | Confidence |
|-----------|-----------------|------------|
| `src/data/blsWageData.json` | 992 occupations, 10th-90th percentile wages, hourly + annual, employment numbers | High (BLS OES May 2025) |
| `src/data/independentEarningsData.json` | Self-employment tiers: employed → independent → established → entrepreneurial. Sources: ZipRecruiter, industry surveys (n=837-8,800) | Medium-High |
| `src/data/businessModelEarnings.json` | 8 business models with typical/ceiling ranges + time to earn. E.g., "Content: 85% earn $0, ceiling $100K-1M" | Medium (noted caveats: survivorship bias, revenue ≠ income) |
| `src/data/experiencePricing.js` | 94 experiences with 4-tier pricing (employed, per_session, group_program, workshop_retreat) + confidence % (25-90%) | Varies per experience |
| `src/data/directEntryBudgets.js` | Startup costs for 25+ experiential careers. Months to first gig, first gig rate, degree comparison | Medium |
| `src/data/livingCosts.js` | 20+ digital nomad hubs with 3 tiers (bare/comfortable/premium). E.g., Bali $950-$3,500/mo | Medium (sources cited) |
| `src/data/occupationEducation.json` | Credential gating per occupation: hard (174), soft (278), none (540) | High (O*NET 30.3) |
| `src/data/roleExperienceFingerprints.json` | 50+ corporate roles mapped to dome nodes with BLS wages embedded | High |
| `src/data/experienceIndustryMap.json` | 94 experiences → 10 industries + 8 revenue models + example roles | Medium |
| `src/data/experienceRevenueModels.js` | 11 revenue model tags per experience + content multiplier logic + consumer-primary flags | High |
| `src/data/moneyModelLadder.js` | 7-level progression: employed ($20-50/hr) → certification ($2-5K/trainee) with deal sizes + strategies | High |
| `src/data/productTypeMapping.json` | 18 product types with scalability tiers (time_bound / semi_scalable / scalable) | Medium |
| `src/data/domeToSocMapping.js` | **KEY BRIDGE FILE.** Maps every dome experience node → O*NET SOC codes with career vector (do/guide/build). E.g., "surfing" → Surf Instructor, Professional Surfer, Surf School Owner. Connects dome picks to BLS wages. 677 lines. | High (generated from O*NET) |
| `src/data/domeBusinessModels.js` | 9 business models (1:1 → certification) with minimum Dome of Safety requirements per dimension. "Are you ready for this revenue level?" gate. | High (derived from dome data) |
| `src/data/domeSkillInference.json` | 213 dome nodes → 10 PlaySkills (storytelling, teaching, coaching, performing, creating, building, etc.) with strength ratings. Feeds which revenue models are natural for the user. | Medium |
| `src/data/businessStages.js` | 5 hero stages (Hobby → Team/Scale) with current/next models + motivational framing | High |
| `src/data/tier1Challenges.js` | 4 fast-income skills (coding, design, spreadsheets, selling) with employed/freelance rates + 6-stage courage progression | High |
| `src/data/onetWorkActivities.json` | O*NET work activities mapped to dome nodes with industry-specific overrides | High (O*NET 30.3) |
| `src/data/onetDomeBridge.json` | Bridge between O*NET work activities and dome experience nodes | High |

#### How the band is calculated

```
User's life path = dome experiences + career vector + business stage + location

Band = aggregate(
  BLS wages for matched occupations,              // employed ceiling
  independentEarnings tiers for matched roles,     // independent range
  businessModelEarnings for their revenue models,  // model ceiling
  experiencePricing for their specific experiences, // deal sizes
  livingCosts for their location                   // "enough to live" threshold
)
```

#### How it shows up (v1)

> *"Your path 'Breathwork Facilitation (DO)' in Bali:*
> - *Employed: $33-47K/yr (BLS median for similar roles)*
> - *Independent entry: $30-50K/yr (per session, 90% confidence)*
> - *Established: $60-100K/yr (group programs + retreats)*
> - *Entrepreneurial: $127-200K/yr (online + certification)*
> - *You need: $1,850/mo comfortable in Bali = $22K/yr*
> - *Startup cost: $1,500 minimum, first gig in 2 months"*

The progression IS the game — the money model ladder already has 7 levels with deal sizes, strategies, and courage challenges. The user's current business stage positions them on the ladder. The game is climbing it.

#### Key data quality notes

- BLS data is national US medians — no geographic variation within US
- Independent earnings data has explicit survivorship bias caveat
- "Revenue ≠ income (25-30% taxes + expenses)" noted in source data
- Content model is bimodal: "85% earn $0" — must surface this honestly
- Living costs only cover digital nomad hubs, not all cities
- Some experiential roles have low confidence (25-45%): ecstatic dance, fire ceremony, lucid dreaming

#### What the user provides

- Current income from this path (from `income_self_reports`, or asked)
- Target income / lifestyle cost (from `livingCosts.js` for their location, or asked)
- Business stage (from Direction Bridge / `businessStages.js`)

#### Connection to existing features

The Direction Bridge (stage 8+) already shows money model data via `MoneyModelCard.jsx`. The Earning Potential Band extends this by:
1. Adding the full earning ladder (all tiers, not just current stage)
2. Adding geo-arbitrage context (what you need vs what the path can earn)
3. Adding startup cost context (what it takes to enter)
4. Adding credential gating (do you need a degree/license?)
5. Showing the gap between current income and path potential as the core game metric

### Category Multiplier (v2 — add later)

The Category Multiplier layer explains WHY a user is stuck at a particular level on the earning ladder, and WHAT to change to break through. It sits on top of the Earning Potential Band.

Driven by CP scores across three layers:

| Layer | Weight | What it measures |
|-------|--------|-----------------|
| **Category Design Scorecard** (5 areas) | 40% | Category design maturity — POV, different future, different offer, data flywheel, customer outcomes |
| **8 Differentiation Levers** (radar chart) | 40% | Where you're different and where you're generic across 8 business dimensions |
| **Category Strategy Chessboard** (3x3) | 20% | Whether you're playing "Be the Winner", "Be the Best", or "Be Different" on Product/Company/Category |

**v2 framing:** "You're at $4K/mo (Level 1 — per session). To reach Level 3 ($8-15K/mo — group programs), your biggest blocker is your Profit Model lever (2/10). Here's the research assignment to fix it."

The multiplier becomes the diagnostic for plateau-breaking, not the headline number. The headline is the money.

> **EXPLORE FURTHER (v2):** CP lever-to-personal-path translation, AI scoring quality, research assignment format. These are deferred — the Earning Potential Band is the v1 feature.

---

## Section 2: Data Model

Three concepts need to be stored:

### Category Viability Profile

Attached to each life path/quest. Holds the three-layer CP scores (Scorecard, 8 Levers, Chessboard), the computed Category Multiplier, user-reported current/target income, and provenance flags (`ai_estimated`, `self_assessed`, `evidence_backed`) per score. Versioned so progress is trackable over time.

### Evidence

Proof the user submits against specific levers — a POV statement, weird data they found, a Superconsumer testimonial, pricing proof, a Lightning Strike they executed. Each piece of evidence is AI-assessed and impacts the relevant score. This is what makes scores *earned* rather than guessed.

### Research Assignments

Structured challenges that guide users to improve weak levers. Organized in chains per lever. These live in the Category Viability dashboard, not the main quest board. They require written output to complete and are assessed by AI.

> **EXPLORE FURTHER:** Integration with the existing FMF quests table and quest board. Should Category Viability Profiles be a new table or extend the existing quests table? How do research assignments relate to the existing quest/task system? Needs a verification pass against the actual schema.

---

## Section 3: The Diagnostic Flow

### When it happens

After onboarding, once a life path exists as a quest. Either immediately after choosing paths or as a "next step" prompt on the quest board.

### The experience

Short and focused — 5-7 questions per life path. The AI already knows career vector, dome experiences, format picks, identity declaration, and fuels from onboarding. The diagnostic only asks what's MISSING for CP scoring:

- "Who else does what you do? How are you different from them?" → POV + Chessboard
- "How do people currently find and pay you?" → Distribution + Profit Model
- "What's the one thing your best clients say that no one else gets?" → Weird Data + Supers
- "How do you price this — and why?" → Price lever
- "What would someone lose by going to your competitor instead?" → Benefit + Experience

### Output

Initial Category Viability Profile — the headline multiplier, the radar chart of 8 levers, and the Chessboard position. All flagged as `ai_estimated`. Plus the gap between current income and potential.

### Tone

Not a test. A mirror. "Here's where your path stands. This isn't a grade — it's a map showing where the money is locked up."

> **EXPLORE FURTHER:** Whether these specific questions actually produce enough signal for meaningful CP lever scores. The AI's ability to map freeform answers to numerical scores needs prototyping. May need more structured questions (multiple choice) for some levers.

---

## Section 4: The Dashboard

Three layers, progressively deeper, per life path:

### Top level — The Number

Category Multiplier (e.g., 1.2x) with current vs potential earning band. Simple, clear, motivating. This is the thing you want to grow.

### Mid level — The Radar

8 Differentiation Levers visualized as a radar/spider chart. Strong levers spike outward, weak ones dip inward. Each lever is clickable to see its research assignments and submitted evidence.

The 8 Levers from Category Pirates:
1. Radically Different Benefit
2. Radically Different Brand
3. Radically Different Experience
4. Radically Different Price
5. Radically Different Manufacturing
6. Radically Different Distribution
7. Radically Different Ecosystem *(lever 7 name unconfirmed — CP mini-book is paywalled)*
8. Radically Different Profit Model

### Deep level — The Chessboard

3x3 grid: rows (Product, Company, Category) x columns (Be the Winner, Be the Best, Be Different). The goal is obvious — move every cell to "Be Different." Current position is highlighted.

### Focus Lever Recommendation

The radar shows 8 levers but doesn't tell users where to start. The dashboard highlights one **Focus Lever** — the single lever that would move the multiplier the most if improved. "Your highest-leverage move right now is your Profit Model — fixing this one lever would move your multiplier from 1.2x to 2.5x." Turns an overwhelming radar into one clear next step. Research assignments for the Focus Lever are promoted to the top.

### Magic Triangle Alignment Indicator

Separate from the lever scores, a simple traffic light shows whether Product, Business Model, and Category are pointing the same direction. CP says misalignment on any corner kills you — you can have strong levers but still be misaligned. Three states: Aligned (green) / Partially Aligned (amber) / Misaligned (red). Clicking it shows which corners are out of sync and what that means for earning potential.

### Shareable Profile Card

A visual card users can share: "I'm a 4.2x on Guided Rave Experiences" with their radar shape and top lever. This is how the product version goes viral — the diagnostic IS the lead magnet. It's also CP's own framework in action: the score becomes an Info War weapon. Users share their number, others want to know theirs. Designed for Instagram stories, LinkedIn, and DMs.

### Progress over time

Historical scores overlaid. "3 months ago your multiplier was 0.8x, now it's 2.1x." The arc is the reward.

### Comparative

Anonymous distribution across all paths in this domain. "Your Experience lever is top 15%. Your Profit Model is bottom 40%." Social proof without exposing individuals.

> **EXPLORE FURTHER:** CP's 8 Levers were written for companies. Several need reinterpretation for personal life paths. "Manufacturing" for a yoga teacher? "Data Flywheel" for a facilitator? The levers need renaming or reframing for personal paths without losing their CP meaning. Some may need to be replaced entirely. This is the highest-risk creative work in the whole design.

---

## Section 5: Research Assignments

### How they work

Each lever has a chain of 2-3 research assignments, ordered by impact. When the diagnostic flags a lever as weak, assignments for that lever become available.

Each assignment requires a written output — a POV draft, a list of Superconsumers, a pricing rationale, a competitive landscape map. AI reviews the submission and assesses whether it moves the lever score. Completing with strong evidence shifts the score from `ai_estimated` to `evidence_backed`.

### Example: POV lever at 3/10

1. "Who is your path competing with right now? List 5 alternatives your potential clients consider." → maps the competitive landscape
2. "Write the one sentence that explains why your path is DIFFERENT, not better." → drafts the POV
3. "Test it — say your POV to 3 people. Can they repeat it back?" → validates in the real world

### Connection to Courage Challenges

Research assignments are NOT courage challenges. They are the homework that builds understanding and raises lever scores quietly. When research surfaces a clear opportunity — "Your POV is sharp but untested at scale" — the system suggests a **courage challenge (Lightning Strike)** to deploy it in the real world.

The weekly courage challenge system already exists in FMF. The CP layer gives challenges sharper framing and ties them to the Category Multiplier. A courage challenge that fights on CP's 3 fronts (Info War + Air War + Ground War) is a Lightning Strike by definition.

**Research builds the weapon. The courage challenge fires it.**

> **EXPLORE FURTHER:** Will users actually do written research assignments? FMF users are on personal growth journeys — "write your competitive landscape" could feel like business school homework rather than empowering self-discovery. The framing and tone need heavy testing. May need lighter formats (voice memos, quick prompts, guided conversations with AI) instead of written essays.

> **EXPLORE FURTHER:** AI assessment quality. The system depends on AI evaluating freeform submissions (a POV statement, a pricing rationale) and producing meaningful scores. If the scoring feels arbitrary, trust collapses. Needs prototyping with real examples to calibrate.

---

## Section 6: The Game Loop

```
Onboarding → Life Path created
    → Diagnostic (5-7 questions)
        → Initial Category Viability Profile (ai_estimated)
            → Dashboard: multiplier, radar, chessboard
                → Weak levers generate research assignments
                    → Completing research raises lever scores (evidence_backed)
                        → Strong levers unlock Lightning Strike courage challenges
                            → Courage challenge = step-change in multiplier
                                → Monthly re-assessment shows the arc
                                    → Comparative data adds social proof
```

| Cadence | Activity |
|---------|----------|
| **Daily** | Check dashboard, work on a research assignment |
| **Weekly** | Courage challenge (Lightning Strike) tied to strongest-ready lever |
| **Monthly** | Re-assessment — retake diagnostic, see what moved, celebrate progress |
| **Ongoing** | Comparative rankings shift as you and others progress |

---

## CP Frameworks Used

All sourced from the Category Pirates Knowledge Brain (184 mini-books, 5 deep extractions):

| Framework | Source | Role in this design |
|-----------|--------|-------------------|
| **Category Design Scorecard** | "The Category Design Scorecard" (2021-02-18) | Top-level maturity score (5 areas, 0-10) |
| **8 Category Differentiation Levers** | "8 Category Levers" (2021-06-25) | Radar chart of differentiation depth |
| **Category Strategy Chessboard** | "The Annual Strategy Planning Trap" (2023-11-20) | Strategic position diagnostic (3x3 grid) |
| **Lightning Strikes** | Various mini-books | Courage challenge framing (Info War + Air War + Ground War) |
| **Superconsumers** | "Category Science 101" (2022-07-12) | Evidence type + lever scoring |
| **DAM the Demand** | "How To DAM The Demand" (2021-05-13) | POV lever quest chain |
| **No Ocean Strategy** | "No Ocean Strategy" (2021-10-01) | Chessboard "Be Different" framing |
| **The Magic Triangle** | "The Magic Triangle" (2021-04-22) | Product/Business Model/Category alignment check |

---

## Who This Is For

Built in three stages:

1. **Huzz (personal tool)** — Score own businesses/paths. Test the system. Refine the AI scoring.
2. **Clients (diagnostic)** — Use in strategy sessions. Client takes the diagnostic, results guide the conversation.
3. **Product (lead magnet → paid feature)** — Anyone can score their life path. Free diagnostic, paid game (research assignments, progress tracking, comparative data).

---

## Open Questions & Areas to Explore

### Critical (blocks design decisions)

1. **Earning Potential Band calculation** — How to generate credible income ranges per path type. Separate research agent needed. Without this, the money framing has no anchor.

2. **CP lever-to-personal-path translation** — "Manufacturing", "Data Flywheel", "Distribution" need reinterpretation for individuals. Some may need replacing. This is the highest-risk creative work. If the levers feel corporate rather than personal, the whole thing fails.

3. **AI scoring quality** — Can AI meaningfully assess a POV statement or pricing rationale and produce a score that feels earned, not arbitrary? Needs prototyping with real examples.

### Important (affects engagement)

4. **Research assignment format** — Will users write essays? Or do we need lighter formats — voice memos, guided AI conversations, quick prompts, photo evidence? FMF users are on growth journeys, not in business school.

5. **Integration with existing FMF quest system** — Do research assignments and category scores extend the existing quests table or sit alongside it? Needs a verification pass against the actual codebase.

6. **Diagnostic question design** — Do 5-7 freeform questions produce enough signal, or do some levers need structured (multiple choice) inputs for reliable scoring?

### Nice to have (can iterate)

7. **Comparative data cold start** — With few users, comparative rankings are meaningless. Need a threshold before showing them, or seed with synthetic benchmarks.

8. **Lever 7 name confirmation** — The CP mini-book "8 Category Levers" is paywalled. We have levers 1-6 and 8 confirmed. Lever 7 is likely "Radically Different Ecosystem" but unconfirmed.

9. **Re-assessment cadence** — Monthly is a guess. Could be too frequent (not enough changes) or too infrequent (lose momentum). Needs user testing.

# Path Economics Comparison Tool

**Date:** 2026-12-07
**Status:** Draft
**Repo:** FindMyFlow (`/Users/nichuzz/creations/Findmyflow`) on `main` branch

---

## The Insight

Most people assume "I need a degree" before they look at what that degree actually buys them. For 540 of the 992 occupations in our O*NET dataset (54%), there is no legal or practical requirement for a degree. For another 278 (28%), a degree helps but is not required. Only 174 (18%) have a hard gate where you genuinely need a specific credential.

**The reframe:** the cost of a university degree could buy the equipment, experiences, travel, and runway to start doing many "none-gate" careers directly. A $120K journalism degree vs. $120K spent on a camera, laptop, travel to 10 countries, online courses, and 2 years of living expenses while building a portfolio.

This tool shows users the full economic picture of different paths to the same career, so they make informed choices instead of defaulting to "go to uni."

## Where This Lives in the App

This is a Direction Bridge tool (Phase 2 to 3). Users hit it at stage 8+ when they are deciding what to pursue. It slots in as either:

- **Option A:** A sub-screen within the existing MoneyModelCard (Direction Card 4), since that card already shows "how to earn from this"
- **Option B:** A standalone card (Direction Card 6) that unlocks after the Money Model card is complete
- **Option C:** A standalone page at `/path-economics` accessible from the Discover tab

**Recommendation:** Option A. The Money Model card already imports `experiencePricing.js` and loads dome data. Adding a "What does the path cost?" panel before "How much can you earn?" makes the card more complete without adding another gate. The user sees: Path cost, then earning potential, then break-even.

## Connection to Role Multiplication Engine

The Role Multiplication Engine (spec: `docs/superpowers/specs/2026-12-07-role-multiplication-engine-spec.md`) generates ranked role suggestions based on the user's dome profile, skills, and business model preference. Path Economics is the next step in the pipeline. It receives a chosen role and shows the economic comparison.

### Data Flow

1. **Role Explorer card** (from the Role Multiplication Engine) lets the user browse and select roles
2. When the user picks a role, the Role Explorer passes `onetCode`, `gateTier`, and `title` to Path Economics
3. Path Economics uses these to look up the right data and render the right view

### Lookup Logic

- **If the role has an `onetCode`:** Look up `education_typical` from `occupationEducation.json` and wage data from `blsWageData.json`. These give us the traditional path cost and expected earnings.
- **If no `onetCode`:** Use `independentEarningsData.json` and `businessModelEarnings.json` for the earnings side. The education cost falls back to the SOC major group average or the user's selected path type.

### Gate Tier Drives the View

The `gateTier` from the Role Engine determines WHICH view to show:
- **"none" or "soft":** Show the full reframe. Side-by-side comparison. "What your degree money buys instead." Cumulative earnings chart showing both paths.
- **"hard":** Show the standard economics view. No reframe. Just the total cost, timeline, and expected earnings. The degree is not optional, so do not pretend it is.

This means Path Economics never needs to calculate the gate tier itself. It receives it from the Role Engine and uses it as a display switch.

## Path Types

Six categories, ordered from most structured to most independent.

### 1. Graduate/Professional (Hard Gate)

For careers that legally require specific post-graduate credentials.

| Field | Value |
|-------|-------|
| Examples | Medicine, Law, Architecture, Clinical Psychology |
| Duration | 6-12 years total (undergrad + grad + residency/articles) |
| Cost (US) | $200K-$400K total |
| Cost (AU) | $60K-$150K HECS + living |
| Time to first real income | 6-12 years |
| Gate tier | Hard. You cannot practise without the credential. |

### 2. University/College (4-Year Degree)

The default assumption most people carry. Bachelor's degree as the entry path.

| Field | Value |
|-------|-------|
| Examples | Engineering, Accounting, Teaching, Social Work |
| Duration | 3-4 years |
| Cost (US) | $80K-$200K (private) or $40K-$100K (public) |
| Cost (AU) | $20K-$50K HECS-HELP |
| Time to first real income | 3-5 years |
| Gate tier | Soft for most. Hard for some (teaching, engineering with PE license). |

### 3. Vocational/TAFE/Trade School

Practical training with hands-on skills.

| Field | Value |
|-------|-------|
| Examples | Electrician, Plumber, Chef, Massage Therapist, Dental Hygienist |
| Duration | 6 months - 3 years |
| Cost (US) | $5K-$30K |
| Cost (AU) | $1K-$15K (subsidised TAFE) |
| Time to first real income | 6-18 months |
| Gate tier | Hard for licensed trades. None/Soft for others. |

### 4. Short Certification (<6 months)

Targeted credential that signals competence without years of study.

| Field | Value |
|-------|-------|
| Examples | Personal Training cert, Real Estate license, Breathwork facilitation, Google Analytics cert, AWS Cloud cert |
| Duration | 2 weeks - 6 months |
| Cost | $500-$5,000 |
| Time to first real income | 1-6 months |
| Gate tier | None, but adds credibility signal. |

### 5. Direct Entry (Equipment + Doing)

Buy the tools, start doing the work, build a portfolio.

| Field | Value |
|-------|-------|
| Examples | Photography, Videography, Freelance writing, Event production, DJ, Workshop facilitation, Web development |
| Duration | 0 (start immediately, improve over time) |
| Cost | $1K-$20K (equipment + initial setup) |
| Time to first real income | 1-6 months |
| Gate tier | None. |

### 6. Alternative (Volunteer/Travel/Self-Directed)

Non-traditional paths that build real skills and credibility through experience.

| Field | Value |
|-------|-------|
| Examples | Overseas volunteer programs, Travel journalism, Remote freelancing while traveling, Apprenticeships, Building in public |
| Duration | 3-24 months |
| Cost | $5K-$30K (travel + living) |
| Time to first real income | 3-12 months |
| Gate tier | None. |

## Economics Per Path: What to Show

For each occupation the user is considering, the tool calculates and displays these data points.

### Investment Data

| Data Point | Source | Notes |
|------------|--------|-------|
| Total tuition/fees | Education cost dataset (to build, see Data Gaps) | By country and path type |
| Equipment/startup costs | Estimated per occupation group | What you need to actually do the work |
| Living costs during study | Country-specific baseline | Opportunity cost of not earning |
| Certification costs | Per certification registry | Short cert path only |
| Total investment | Sum of above | The number that matters |

### Earning Data (Already Available)

| Data Point | Source File | Field |
|------------|-------------|-------|
| Starting wage (25th percentile) | `blsWageData.json` | `pct_25` |
| Median wage | `blsWageData.json` | `median_annual` |
| High-end wage (90th percentile) | `blsWageData.json` | `high_90_pct` |
| Independent entry earnings | `independentEarningsData.json` | `tiers.independent_entry.range` |
| Independent established earnings | `independentEarningsData.json` | `tiers.independent_established.range` |
| Business model progression | `businessModelEarnings.json` | `progressionPaths` |
| Domain-specific pricing | `experiencePricing.js` | Per experience per model level |

### Calculated Metrics

| Metric | Formula |
|--------|---------|
| Opportunity cost | Years of study x median wage of an entry-level job in that field |
| Debt burden | Total tuition + living costs - any income during study |
| Time to first dollar | Path-specific, see Path Types above |
| Break-even point | Total investment / (annual income - what they would earn without the investment) |
| 10-year cumulative earnings | Sum earnings year 1-10, accounting for the study period as $0 |

**Important:** Use the 25th percentile wage (`pct_25`), not the median, for the "realistic starting salary." The 25th percentile is what someone actually earns early in their career. The median includes people with 20 years of experience.

## The Reframe Calculation

This is the killer feature. For any occupation where `gate_tier` is "none" or "soft", show the user what their degree money could buy instead.

### How It Works

1. User selects a career they are considering (from their quests, or searched)
2. We look up its `gate_tier` from `occupationEducation.json`
3. We look up the typical education path and its cost
4. We build the "alternative budget"

### Example: Journalism

**Traditional path:**
- 4-year Communications degree at a mid-tier US university
- Tuition: $100,000 (sticker price), but $136,200 after 10-year loan repayment at 6.53%
- Living costs: $60,000 (4 years x $15K/year)
- Total real investment: $196,200 (using loan repayment cost, not sticker price)
- Time: 4 years before first real paycheck
- Starting salary (25th percentile): $35,560 (Reporters and Correspondents, SOC 27-3022.00)
- Gate tier: **None.** No publication has ever asked to see your degree.

**What $160,000 could buy instead:**
- $3,000 camera + lenses
- $2,000 laptop
- $2,000 online courses (journalism masterclasses, writing workshops)
- $30,000 travel to 15 countries (stories to tell)
- $5,000 website + portfolio setup + self-publishing
- $3,000 conference attendance (network building)
- **$115,000 runway** (2.5 years of living expenses at $45K/year while building your portfolio and freelancing)

Time to first paid article: 2-6 months.

### Example: Retreat Facilitation (Eva's Scenario)

Eva works in sustainability, wants to run wellness retreats.

**Traditional path:**
- Master's in Wellness/Health Science
- Tuition (AU HECS): $35,000
- Opportunity cost: 2 years at current salary ($65K) = $130,000
- Total real cost: $165,000
- Gate tier: **None.** No retreat attendee checks your degree.

**What $35,000 (just the tuition) could buy instead:**
- $3,000 breathwork certification (3 months)
- $2,500 yoga teacher training (1 month intensive)
- $1,500 first aid + mental health first aid certs
- $5,000 attend 5 retreats as a participant (research)
- $3,000 venue deposit for her first retreat
- $2,000 website + booking system
- **$18,000 runway** (6 months of reduced expenses while she runs her first 3 retreats)

Time to first paid retreat: 4-8 months. `experiencePricing.js` shows breathwork retreats at $500-$2,000/person. 10 people at $1,000 = $10,000 gross from her first retreat.

### Example: Architecture (Hard Gate)

**Traditional path:**
- 5-year Architecture degree + 2-year internship + licensing exam
- Gate tier: **Hard.** Registered architect license is legally required.
- No reframe offered. The degree IS the path.

**What the tool shows instead:**
"Architecture requires a registered license. This degree is not optional. Here is what the full path costs and what you can expect to earn." Then shows the standard economics: total cost, time, 25th percentile starting wage ($54,120 for Architects, SOC 17-1011.00), and 10-year trajectory.

## Gate Tier Messaging

The gate tier drives what the user sees.

### Hard Gate (174 occupations)

Header: "This career requires a specific credential"
Body: "To work as a [title], you need [license/degree]. There is no shortcut, and that is okay. Here is what the full investment looks like."
Show: Standard path economics only. No reframe.
Badge: Red lock icon.

### Soft Gate (278 occupations)

Header: "Most people in this field have a degree, but it is not required"
Body: "About [X]% of [title] professionals have a [education_typical]. But employers care more about [what matters: portfolio, experience, results]. Here are your options."
Show: Side-by-side comparison. Traditional vs. Alternative. The reframe calculation.
Badge: Yellow unlock icon.

### No Gate (540 occupations)

Header: "You do not need a degree for this"
Body: "There is no educational requirement for [title]. Here is what to invest in instead."
Show: The full reframe. What your degree money buys you in the direct-entry path. Equipment, certs, experiences, runway.
Badge: Green open icon.

## How AI Changes the Math

This whole tool started with "skills that could be amplified by AI to work remotely." AI fundamentally changes the gate calculation for soft-gate careers. It is turning soft gates into no gates in practice, even if the O*NET data has not caught up yet.

### What AI Does to Soft-Gate Careers

For soft-gate careers, AI tools now let people produce professional-grade work from day 1:

- **Marketing:** AI generates copy, designs, and campaigns. No degree needed to produce professional output. A 22-year-old with ChatGPT and Canva can produce work that took a marketing graduate 2 years of training to match.
- **Data Analysis:** AI writes SQL, creates visualizations, and interprets data. The degree taught you to do what AI now does in seconds. The valuable skill is asking the right questions, not writing the query.
- **Software Development:** AI writes code, debugs, and deploys. A bootcamp graduate using Cursor or Claude Code ships faster than many CS graduates did 5 years ago. The gap between "self-taught + AI" and "CS degree" is shrinking every quarter.
- **Consulting:** AI generates frameworks, research, and presentations. Experience plus AI tools produces higher quality deliverables than an MBA alone. McKinsey's value was always the thinking, not the slide-making.
- **Design:** AI generates mockups, brand guides, and layouts. Taste plus AI tools beats a design degree for client-ready output. The degree taught craft that AI now handles. The irreplaceable part is creative judgment.

### What to Show Per Occupation

For each soft-gate occupation in the comparison UI, show:

"Without AI, the typical ramp-up to professional-quality [deliverable] takes X years. With AI tools, you can produce professional-grade [deliverable] from month 1."

Examples:
- Marketing Coordinator: "Without AI, 2-3 years to produce campaign-quality copy. With AI, professional copy from week 1."
- Junior Data Analyst: "Without AI, 1-2 years to write production SQL. With AI, complex queries from day 1."
- Junior Developer: "Without AI, 6-12 months to ship production code. With AI, deployable code from month 1."

### Where This Does NOT Apply

- **Hard-gate careers:** AI cannot give you a medical license or a law degree. These gates are legal, not skill-based.
- **Most none-gate careers:** They are already accessible. AI helps but does not change the gate status.
- **Physical trades:** AI cannot wire a house or fix plumbing. These are hard-gate for a reason.

### The Implication

The 278 "soft" occupations in our dataset are rapidly shifting toward "none" in practice. A soft-gate career is one where "most people have a degree, but it is not required." AI is making the degree even less relevant by closing the skill gap that the degree used to fill. The degree gave you skills. AI gives you those same skills for $20/month.

This does not mean degrees are worthless. They provide networks, structure, and signaling. But the ROI calculation changes dramatically when the skill component, the biggest justification for the cost, can be replaced by tools that cost less than one week of tuition.

## Country-Specific Education Costs

### Australia

| Band | 2026 Annual Contribution | Fields |
|------|-------------------------|--------|
| Band 1 | $4,124 | Nursing, Education, Clinical Psychology, Languages |
| Band 2 | $8,301 | Maths, Statistics, Science, Health, Architecture, IT (priority) |
| Band 3 | $11,800 | Law, Accounting, Commerce, Economics |
| Band 4 | $16,044 | Humanities, Communications, Social Studies |

TAFE: $0-$15,000 depending on subsidy. Many cert III/IV courses are free under state programs.

Living costs (student): $22,000-$30,000/year in a capital city.

**Source:** Australian Government Department of Education, HECS-HELP contribution amounts.

### United States

| Type | Average Annual Tuition (2025) | 4-Year Total |
|------|------------------------------|--------------|
| Public in-state | $11,260 | $45,040 |
| Public out-of-state | $23,630 | $94,520 |
| Private nonprofit | $43,350 | $173,400 |
| Community college (2-year) | $3,990 | $7,980 |

Federal loan interest rate (2025-26): 6.53% for undergrad.

Living costs (student): $12,000-$20,000/year depending on location.

**Source:** NCES IPEDS, College Scorecard. Rates from Federal Student Aid.

### Time-Value of Money: The Real Cost of Borrowing

The spec mentions the 6.53% federal loan rate but every calculation must actually use it. A $100K degree does not cost $100K. It costs what you actually pay back.

```javascript
// Real cost of a $100K degree financed over 10 years at 6.53%
const monthlyRate = 0.0653 / 12
const months = 120
const monthlyPayment = 100000 * monthlyRate / (1 - Math.pow(1 + monthlyRate, -months))
// = $1,135/month
const totalPaid = 1135 * 120
// = $136,200
// Real cost: $136,200, not $100,000
```

For a $200K private university degree: monthly payment of $2,270, total repaid $272,400. That is an extra $72,400 on top of the sticker price.

**AU HECS-HELP note:** HECS is indexed to CPI, not interest-bearing. Currently ~3.5% indexation rate. This is significantly cheaper than US loans, but still adds up. A $45K HECS debt indexed at 3.5% for 8 years before full repayment becomes ~$58K in real terms. The calculations should use the CPI indexation rate for AU, not the US federal loan rate.

**All reframe examples and cumulative earnings calculations must use the total repaid amount, not the sticker tuition price.** This makes the reframe even more dramatic.

### United Kingdom (Stretch)

| Type | Annual Tuition | 3-Year Total |
|------|---------------|--------------|
| Home students (England) | GBP 9,250 | GBP 27,750 |
| International | GBP 15,000-38,000 | GBP 45,000-114,000 |

Plan 2 loan repayment threshold: GBP 27,295/year.

### New Zealand (Stretch)

Fees-free first year for domestic students. Remaining years: NZD 6,000-8,000/year.

## Data Structures

### New File: `src/data/educationCosts.js`

```javascript
export const EDUCATION_COSTS = {
  AU: {
    hecs_bands: {
      1: { annual: 4124, label: 'Nursing, Education, Languages' },
      2: { annual: 8301, label: 'Maths, Science, Health, IT' },
      3: { annual: 11800, label: 'Law, Accounting, Commerce' },
      4: { annual: 16044, label: 'Humanities, Communications' },
    },
    tafe: { range: [0, 15000], label: 'TAFE / Vocational' },
    living_annual: 26000,
    currency: 'AUD',
  },
  US: {
    tuition: {
      public_in_state: { annual: 11260 },
      public_out_state: { annual: 23630 },
      private_nonprofit: { annual: 43350 },
      community_college: { annual: 3990 },
    },
    federal_loan_rate: 0.0653,
    living_annual: 16000,
    currency: 'USD',
  },
  UK: {
    tuition: {
      home: { annual: 9250 },
      international: { range: [15000, 38000] },
    },
    living_annual: 12500,
    currency: 'GBP',
    degree_years: 3,
  },
  NZ: {
    tuition: {
      domestic: { annual: 7000, first_year_free: true },
    },
    living_annual: 18000,
    currency: 'NZD',
  },
}

// Map education_typical from occupationEducation.json to a path type
export const EDUCATION_TO_PATH = {
  "Doctoral or professional degree": 'graduate_professional',
  "Master's degree": 'university',
  "Post-baccalaureate certificate": 'graduate_professional',
  "Bachelor's degree": 'university',
  "Associate's degree": 'vocational',
  "Postsecondary non-degree award": 'short_cert',
  "Some college courses": 'short_cert',
  "High school diploma or equivalent": 'direct_entry',
  "No formal education credential": 'direct_entry',
}
```

### New File: `src/data/directEntryBudgets.js`

Equipment and startup costs per occupation group. These are estimates that can be crowd-sourced over time.

**Personalization from dome profile:** The user's dome tells us what they value. Each budget item can be tagged with dome node IDs it relates to. Items matching the user's `vibe_rise` or `fun` nodes get promoted to the top of the list and highlighted. Items that do not match get dimmed or collapsed under a "More options" toggle. This makes the "what your money buys" list feel personal, not generic.

For example, if a journalism budget includes both "travel to 10 countries" and "investigative research subscriptions," and the user's dome lights up on "travel" and "writing," the travel line item gets promoted. If their dome lights up on "investigation" and "data," the research subscriptions come first instead.

```javascript
// Keyed by SOC major group (first 2 digits) or specific SOC code
// Each item can include dome_nodes: string[] for personalization
export const DIRECT_ENTRY_BUDGETS = {
  // Media and Communication (27-xxxx)
  '27-3022': {  // Reporters / Journalists
    equipment: [
      { item: 'Camera + lenses', cost: 3000, dome_nodes: ['photography', 'videography'] },
      { item: 'Laptop', cost: 2000, dome_nodes: [] },
      { item: 'Audio recorder', cost: 300, dome_nodes: ['podcasting', 'music-production'] },
    ],
    certs: [
      { item: 'Online journalism courses', cost: 2000, dome_nodes: ['writing'] },
    ],
    experiences: [
      { item: 'Travel to 10 countries', cost: 20000, dome_nodes: ['travel', 'cultural-exploration'] },
      { item: 'Conference attendance (3)', cost: 3000, dome_nodes: ['networking', 'public-speaking'] },
      { item: 'Data journalism subscriptions', cost: 1500, dome_nodes: ['data-analysis', 'research'] },
    ],
    total_non_runway: 31800,
    notes: 'No publication checks for degrees. Portfolio and published work matters.',
  },
  // Fitness and Recreation (39-90xx)
  '39-9031': {  // Fitness Trainers
    equipment: [
      { item: 'Basic gym equipment', cost: 1500 },
      { item: 'Phone/camera for content', cost: 1000 },
    ],
    certs: [
      { item: 'Personal training cert (NASM/ACE)', cost: 800 },
      { item: 'First aid cert', cost: 200 },
      { item: 'Specialty cert (nutrition, etc)', cost: 500 },
    ],
    experiences: [
      { item: 'Train under 3 coaches (shadowing)', cost: 1500 },
    ],
    total_non_runway: 5500,
    notes: 'Cert is technically not legally required but strongly expected. Insurance often requires it.',
  },
  // ... more occupation groups
}
```

### Extending Existing Data

No changes to `occupationEducation.json` or `blsWageData.json`. They already contain everything needed for the earning side. The gate tier and education level drive the path comparison logic.

## UI Concept

### Within MoneyModelCard (Recommended Placement)

Add a new step BEFORE the current stage selector:

**Step 0 (new): Path Economics**
- User sees their quest's matched occupation (from AI suggestions or manual search)
- Gate tier badge prominently displayed
- For none/soft gate: side-by-side cards showing Traditional vs. Direct Entry
- Reframe calculation with itemised "what your money buys instead"
- Country selector (AU/US, with UK/NZ as stretch)

**Step 1 (existing): Business Stage**
- Unchanged

**Step 2 (existing): Money Models**
- Unchanged, but now contextualised by the path the user chose in Step 0

### Visual Layout

```
┌─────────────────────────────────────────────┐
│  🟢 You don't need a degree for this        │
│                                              │
│  Retreat Facilitator                         │
│  Gate: None                                  │
│                                              │
│  ┌─── Path A ────┐  ┌─── Path B ────────┐  │
│  │ University     │  │ Direct Entry      │  │
│  │                │  │                    │  │
│  │ 2-year Master  │  │ Certs + equipment │  │
│  │ $35,000 HECS   │  │ $12,000 total     │  │
│  │ 2 years        │  │ 4 months          │  │
│  │ $0 earned      │  │ earning by month 5│  │
│  │                │  │                    │  │
│  │ Total real     │  │ Leftover from     │  │
│  │ cost: $165K    │  │ $35K: $23,000     │  │
│  │ (inc. lost     │  │ = 8 months runway │  │
│  │  wages)        │  │                    │  │
│  └────────────────┘  └────────────────────┘  │
│                                              │
│  What $35,000 buys you instead:              │
│  ✓ Breathwork cert         $3,000            │
│  ✓ Yoga teacher training   $2,500            │
│  ✓ First aid certs         $1,500            │
│  ✓ Attend 5 retreats       $5,000            │
│  ✓ Venue deposit           $3,000            │
│  ✓ Website + booking       $2,000            │
│  ✓ 6 months runway        $18,000            │
│                                              │
│            [ Continue to earnings → ]         │
└─────────────────────────────────────────────┘
```

For hard-gate careers, skip the comparison. Show a single panel:

```
┌─────────────────────────────────────────────┐
│  🔴 This career requires a specific license  │
│                                              │
│  Architect                                   │
│  Gate: Hard (Registered license required)    │
│                                              │
│  What the full path costs:                   │
│  Degree (5 years)         $85,000            │
│  Internship (2 years)     $0 (you earn)      │
│  Licensing exam           $1,500             │
│  Living costs             $110,000           │
│  Total                    $196,500           │
│                                              │
│  First real income: Year 7                   │
│  Starting salary (25th pct): $54,120         │
│  Break-even vs. no degree: Year 14           │
│                                              │
│  This degree is not optional. But knowing    │
│  the full cost helps you plan.               │
│                                              │
│            [ Continue to earnings → ]         │
└─────────────────────────────────────────────┘
```

## Connecting to Existing Data

### Occupation Matching

Users arrive with quests that map to dome experiences (from ChooseQuestsFlow). The matching chain:

1. Quest has `branch` (e.g., "Movement"), `career_vector` (e.g., "guide"), and `format_picks` (e.g., ["breathwork"])
2. `experienceRevenueModels.js` maps dome labels to revenue model tags
3. `experiencePricing.js` maps dome labels to domain-specific deal sizes
4. **New:** `occupationEducation.json` maps SOC codes to gate tiers and education requirements
5. **New:** `blsWageData.json` maps SOC codes to wage data

The missing link: mapping dome experience labels to SOC codes. This already partially exists in `independentEarningsData.json` via the `onetProxy` field (e.g., "breathwork-facilitator" maps to SOC "39-9032.00"). We need to extend this mapping to cover all 94 dome experiences, or at least the most common ones.

### Suggested Approach

Create a new field in the quest data model: `matched_soc_codes: string[]`. When the AI suggests life paths in `suggest-life-paths`, it also suggests 1-3 SOC codes for each path. These get stored on the quest and used by the Path Economics tool.

Alternatively, build a simple lookup: dome experience label to SOC code(s). This is a manual mapping exercise but more reliable than AI suggestion.

## Cumulative Earnings Comparison

The old break-even formula (`total_investment / (income_with - income_without)`) breaks for soft-gate careers. When a Marketing Manager with a degree earns roughly the same as one without, the denominator shrinks toward zero and produces absurd break-even periods like 847 years. That is not useful.

Instead, we model two cumulative earnings paths over 10 years and find the crossover point (if one exists).

### The Two Paths

```
For each year 0-10:

  Path A (degree):
    cumulative = sum of (wage_per_year[i] - loan_payment_per_year[i])
    Years 0-3: wage = 0 or part-time only (~$8K/year)
    Years 4+: wage = pct_25 from blsWageData, rising 3%/year
    Loan payment: calculated from total tuition at federal rate (see Time-Value section below)

  Path B (direct entry):
    cumulative = sum of (wage_per_year[i])
    Year 0: wage = 0 (setup, buying equipment, getting certified)
    Years 1+: wage = entry_independent from independentEarningsData, rising 5%/year

  Crossover point = year where Path A cumulative > Path B cumulative (if ever)
```

### How Gate Tier Changes the Picture

**Hard-gate careers:** Crossover typically happens around year 10-15. The degree eventually pays off because `income_without` is literally $0. You cannot work as a doctor without the credential. The investment is large but the alternative is "not being a doctor at all."

**Soft-gate careers:** Crossover may NEVER happen within a 10-year window. The direct-entry person was earning the whole time, and the wage difference between "degree holder" and "no degree" is small. A Marketing Manager (11-2021.00) earns $123,020 at the 25th percentile. Someone who built their way up without a degree earns in a similar range. The degree cost $120K+ and 4 years of zero income. That gap is hard to close.

**None-gate careers:** No crossover. The degree is pure cost. A photographer with a $120K photography degree earns the same as one who spent $13K on equipment and started shooting.

### UI: Two-Line Chart

Show this as a simple line chart in the comparison UI. Two lines:
- **Path A (degree):** starts negative (debt accumulating, no income), crosses zero around year 5-6, then climbs
- **Path B (direct entry):** starts at zero, dips slightly for equipment costs, then climbs from year 1

The x-axis is years (0-10). The y-axis is cumulative net earnings. Where the lines cross is the break-even point. If they never cross within 10 years, say so: "In 10 years, the direct-entry path is ahead by $X."

The visual makes the argument instantly. No formula needed. Users see two lines and immediately understand which path puts more money in their pocket over time.

### Fallback for Missing Data

If we do not have `independentEarningsData` for a specific occupation, use the 25th percentile wage from `blsWageData` as the direct-entry wage too, but start it from year 1 instead of year 4. This still shows the opportunity cost of 3-4 years of zero income during study.

## User Scenarios

### Scenario 1: Jake, 28, wants to be a photographer

Jake is at stage 8. His quests include photography (from dome: "Photography," career vector: "do").

Path Economics shows:
- Gate tier: **None** (Photographers, SOC 27-4021.00)
- BLS median: $40,500. 25th percentile: $29,550.
- Typical education: "High school diploma or equivalent"
- Traditional path: $120K photography degree. 4 years. Break-even: never (the degree does not increase wages for photographers).
- Direct entry: $8K camera + lens + $2K laptop + $1K website + $2K workshops = $13K. Start shooting paid gigs in month 2-3.
- Reframe: "$120K degree money = $13K equipment + $107K runway (nearly 3 years of full-time portfolio building)."

### Scenario 2: Eva, 32, wants to run sustainability retreats

Eva's quests include breathwork facilitation and retreat hosting (dome: multiple wellness nodes, career vector: "guide").

Path Economics shows:
- Gate tier: **None** (Recreation Workers, SOC 39-9032.00)
- Independent earnings from `independentEarningsData.json`: entry $20K-$60K, established $60K-$150K
- Domain pricing from `experiencePricing.js`: $500-$2,000/person retreat
- Traditional path: 2-year Master's in Wellness. $35K HECS + $130K opportunity cost.
- Direct entry: $12K in certs + experiences. First retreat in 4-8 months.
- Reframe: "$35K tuition = all the certs you need + venue deposit + 6 months runway."

### Scenario 3: Priya, 25, wants to be a doctor

Priya is at stage 8. Her quest is medicine (career vector: "do").

Path Economics shows:
- Gate tier: **Hard** (Physicians, SOC 29-1210 series)
- No reframe. No comparison cards.
- Shows: 10-12 year path, total cost $250K-$400K, starting salary $65K (resident), attending salary median $229K+.
- Message: "Medicine requires a specific degree and license. This path is long, but the earning potential is among the highest."
- Break-even: approximately year 15-18 from start.

### Scenario 4: Tom, 35, considering web development

Tom's quests include web dev (dome: "Coding/programming," career vector: "do").

Path Economics shows:
- Gate tier: **None** (Web Developers, SOC 15-1254.00)
- 25th percentile: $49,540. Median: $80,730.
- Traditional path: 4-year CS degree. $80K-$200K.
- Short cert: Bootcamp 3-6 months. $10K-$15K.
- Direct entry: Self-taught with $500 in courses + portfolio projects. $0 to $500.
- Reframe: "$100K degree money = $15K bootcamp + $85K runway (nearly 2 years to build projects and freelance)."

## What is Buildable Now vs. Needs Research

### Buildable Now (we have the data)

- Gate tier badges and messaging for all 992 occupations (from `occupationEducation.json`)
- Wage comparison for all 992 occupations (from `blsWageData.json`)
- Independent earnings data for experiential roles (from `independentEarningsData.json`)
- Business model progression paths (from `businessModelEarnings.json`)
- Domain-specific pricing for 94 dome experiences (from `experiencePricing.js`)
- AU HECS band costs (published, stable data)
- US average tuition costs (published, stable data)

### Needs Research / Manual Work

| Data Gap | Effort | Priority |
|----------|--------|----------|
| Equipment/startup costs per occupation group | Medium. Needs manual research per SOC group. Start with the 20 most common dome-to-career paths. | High |
| Dome experience to SOC code mapping | Medium. 94 dome experiences to map. Some already exist via `independentEarningsData.json` onetProxy field. | High |
| Competitiveness data (applicants per position) | Hard. BLS has employment counts but not applicant data. Would need LinkedIn or Indeed API data. | Low, defer |
| UK and NZ education costs | Easy. Published data. | Low |
| Alternative path success stories | Medium. Need real examples for credibility. Could source from Reddit, podcasts, user interviews. | Medium, for content layer |
| Field-specific HECS band mapping | Easy. Map SOC codes to AU HECS contribution bands. Published. | Medium |

## The "Life Experience Loan" Concept

Nic's provocative idea: what if financial institutions offered "experience loans" instead of only student loans?

- $20,000 loan to travel and build a photography portfolio vs. $20,000 toward a photography degree
- $15,000 to attend 10 retreats + get certified vs. $15,000 for one semester of wellness studies
- $10,000 for equipment + a year of coworking membership vs. $10,000 for two semesters of business school

### This Already Exists (Partially)

Income Share Agreements (ISAs) already work for coding bootcamps. Lambda School (now BloomTech) pioneered the model. Others followed: Springboard, Thinkful, App Academy. The structure is simple: pay nothing upfront, pay back a percentage of your income once you are earning above a threshold (typically 10-17% of income above $50K, capped at 2-3x the tuition).

The extension to "experience funding" is natural. Someone funds $15K of retreat certifications plus travel. The facilitator pays back 10% of retreat income until $20K is repaid (or a time cap of 5 years, whichever comes first). The funder gets a return. The facilitator gets a career without upfront debt.

### Why Vibe Rise Could Be the Platform

We already have three of the four things a funder needs to assess risk:

1. **Dome profiles** tell us what the person wants to do and how much experience they already have
2. **Gate tiers** prove that no degree is needed for this career path, which removes the "but they should just go to uni" objection
3. **Earnings data** from `blsWageData.json`, `independentEarningsData.json`, and `experiencePricing.js` prove the ROI of the direct-entry path

The missing piece is **track record data**. As users complete quests and report income through the Weekly Review, we build a dataset of "people who took the direct-entry path and what they earned." That dataset is what makes the ISA model fundable.

### V1 vs V3+

**V1 (now):** Content and marketing angle only. The comparison calculator is a lead magnet. The content series ("What your degree money could actually buy") drives social sharing. The CTA at the end of Path Economics: "Imagine if you could borrow for experiences, not just degrees. Share this with someone who needs to hear it."

**V2 (later):** Partnership angle. Connect with fintech companies already experimenting with non-traditional education funding. Provide them our gate tier data and earnings projections as underwriting signals.

**V3+ (potential business model):** Vibe Rise becomes the platform that connects funders with experience-seekers. We handle the matching (dome profiles to career paths), the risk assessment (gate tiers and earnings data), and the tracking (quest completion and income reporting). We take a platform fee on funded experiences. This is not a small idea. It is worth noting here as a long-term possibility, not building toward now.

## Implementation Plan

### Phase 1: Gate Tier Display (1-2 days)

Add gate tier badges and messaging to MoneyModelCard. When a user opens the Money Model card, before showing business stages, show the occupation's gate tier with the appropriate message. Use the occupation matched to their quest. If no SOC code is mapped, show a "search for your career" input that fuzzy-matches against `occupationEducation.json` titles.

**Files to change:**
- `src/components/direction/MoneyModelCard.jsx` (add Step 0)
- `src/components/direction/MoneyModelCard.css` (gate badge styles)

**Files to create:**
- `src/data/educationCosts.js` (country-specific cost data)

**Files to read:**
- `src/data/occupationEducation.json` (gate tiers, education levels)
- `src/data/blsWageData.json` (wage data)

### Phase 2: Side-by-Side Comparison (2-3 days)

Build the two-column comparison for none/soft gate occupations. Traditional vs. Direct Entry. Include the basic reframe calculation. Country selector for AU and US.

**Files to create:**
- `src/components/direction/PathEconomics.jsx` (comparison UI)
- `src/components/direction/PathEconomics.css`
- `src/lib/pathEconomicsEngine.js` (calculation logic)

### Phase 3: Reframe Budget Builder (2-3 days)

Build the itemised "what your money buys instead" panel. Start with the top 20 dome-to-career paths. Each needs a manually curated equipment + cert + experience list.

**Files to create:**
- `src/data/directEntryBudgets.js` (equipment/cert/experience lists per occupation group)

### Phase 4: Occupation Matching (1-2 days)

Wire quest data to SOC codes. Either extend the AI suggestion edge function to include SOC codes, or build a manual mapping from dome labels to SOC codes.

**Files to change:**
- `supabase/functions/suggest-life-paths/index.ts` (add SOC code suggestion)
- Or create `src/data/domeToSocMapping.js` (manual lookup)

### Total: 6-10 days of focused work

---

## Open Questions

1. **Country detection:** Auto-detect user's country from IP/locale, or always ask? Probably ask, since many Vibe Rise users are expats.
2. **Currency conversion:** Show everything in USD with local equivalents, or show in the user's currency? Probably user's currency with USD as the reference.
3. **Occupation search:** If the user's quest does not map to a specific SOC code, do we let them search freely? The 992-occupation dataset is comprehensive enough for fuzzy search.
4. **Soft gate nuance:** Some soft-gate careers (like Software Engineering) have very different dynamics depending on the company. Big Tech cares about degrees more than startups. Do we surface this nuance, or keep it simple? Recommendation: keep it simple, add nuance as tooltips later.
5. **Sharing:** This tool is inherently shareable (people love comparing paths). Build a share card early? The existing radar share pattern could be reused.

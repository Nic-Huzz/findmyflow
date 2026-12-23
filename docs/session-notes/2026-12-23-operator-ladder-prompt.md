# Prompt: Build Operator Ladder — 5th Career Ladder Type

## Context

Read these docs FIRST:
1. `docs/session-notes/2026-12-23-career-playbook-agent-brief.md` — full data layer context
2. `src/data/rungPlaybooks/index.js` — API surface and existing playbook structure
3. `src/data/careerLadders.js` — existing 4 ladder types (service, experience, event, creator)
4. `src/data/rungPlaybooks/retreat-facilitator.json` — example of a fully enriched playbook (the gold standard)

## Why this matters

The app currently has 4 ladder types covering solopreneur-to-founder paths. But a large segment of users will pursue an OPERATOR path — buying into an existing system (franchise, license, dealership) and scaling it. This is fundamentally different:

| Dimension | Solopreneur ladders | Operator ladder |
|-----------|-------------------|----------------|
| Brand | Build your own | Use someone else's |
| System | Invent the process | Follow the playbook |
| Risk profile | Low start, high uncertainty | High start ($100K-500K), lower uncertainty |
| Courage signature | Identity + vulnerability heavy | Money + business_commitment heavy |
| Scaling path | Productize yourself | Replicate units |
| Revenue ceiling | Limited by personal leverage | Limited by capital + territory |

**Key insight: franchise operators trade identity courage for financial courage.** They skip the "who am I?" question but face the "can I afford this?" question immediately. This inversion creates a fundamentally different dome growth pattern.

## Architecture decision: Career-agnostic operator ladder

**DO NOT create separate careers per industry (wellness-franchise, fitness-franchise, food-franchise).** Instead:

Build **1 operator ladder type + 1 generic playbook** that works for ANY franchise, with an `industry_modifier` that pulls pricing/tools/education from EXISTING solopreneur career playbooks:

- The Joint (wellness) → modifier pulls context from `massage-therapist.json` pricing + tools
- F45 (fitness) → modifier pulls from `personal-trainer.json`
- Subway (food) → modifier pulls from `chef-caterer.json`

This avoids data duplication and creates combinatorial power. The operator playbook covers the BUSINESS of operating (hiring, unit economics, territory, financing), while the industry modifier covers the DOMAIN knowledge.

```javascript
// How it works in code:
const operatorPlaybook = getPlaybook('franchise-operator')     // generic operator actions
const industryContext = getPlaybook('massage-therapist')         // domain-specific pricing/tools
// UI combines both: operator actions + industry pricing/education
```

## The commitment spectrum

Don't just cover full franchises. Build a spectrum of operator models, each with different courage profiles:

| Model | Example | Franchise fee | Royalty | Commitment | Identity cost |
|-------|---------|--------------|---------|------------|--------------|
| **License** | Zumba instructor ($225 + $40/mo) | $200-500 | $30-50/mo | Low (cancel anytime) | Zero |
| **Dealership/affiliate** | Silent disco rental, equipment dealer | $1-10K | Revenue share | Medium (inventory) | Low |
| **Business-in-a-box** | Pre-built systems without brand lock-in | $5-25K | None | Medium (buy once) | Low |
| **Single-unit franchise** | The Joint, Subway | $20-50K | 5-7% ongoing | HIGH (10-year agreement) | Low |
| **Area development** | Multi-unit rights for a territory | $50-200K | 5-7% ongoing | VERY HIGH (multi-year buildout schedule) | Low |
| **Master franchise** | Country/region rights, you sell sub-franchises | $200K-2M | Split royalties | EXTREME (you become a mini-franchisor) | Medium |

The playbook should cover all 6 levels, not just single-unit franchise. Each level maps to a different rung on the operator ladder.

## Existing operator-adjacent data already in the playbooks

Don't start from zero. These existing playbooks already contain operator/franchise data at their top rungs:

- `retreat-facilitator.json` Rung 5→6: We Breathe Success 40% revenue share licensing model, Catherine Kontos ICF certification franchise ($3,997/trainee)
- `dance-instructor.json` Rung 5→6: Zumba certification ($225 + $40/mo, 100K+ instructors worldwide)
- `animal-trainer.json` Rung 5→6: Tip Top K9 franchise ($612K avg unit revenue, $150K+ investment)
- `massage-therapist.json` Rung 5→6: Massage Envy ($1.21M avg unit revenue), Hand & Stone ($1.33M)
- `yoga-instructor.json` Rung 5→6: Brett Larkin 4,000+ certified teachers

Extract these data points and use them as the bridge between "top of solopreneur ladder" and "bottom of operator ladder."

## What to build

### 1. Add Operator Ladder to careerLadders.js

```javascript
operator: {
  label: 'Operator Ladder',
  tagline: 'The system is the instrument.',
  description: 'Buy a proven model, then scale it.',
  rungs: ['research', 'first_unit', 'manager_hired', 'second_unit', 'multi_unit', 'regional', 'portfolio'],
  rungNotes: {
    research: 'Due diligence, FDD analysis, territory scouting',
    first_unit: 'Single location, owner-operator',
    manager_hired: 'Step out of daily ops',
    second_unit: 'Prove you can replicate',
    multi_unit: '3-5 locations, area developer',
    regional: '5-10+ units, corporate relationship',
    portfolio: 'Multiple brands, real estate play',
  },
  breakpoint: { from: 'first_unit', to: 'manager_hired', insight: 'Stop working IN the business, start working ON it' },
}
```

### 2. Build ONE career-agnostic operator playbook

Create `src/data/rungPlaybooks/franchise-operator.json` with the same schema as all other playbooks PLUS these operator-specific fields:

**Standard fields per transition (same 14 as solopreneur playbooks):**
- `actions` — array of {text, courage: {people, money, business_commitment, capital_partners}}  ← NOTE: 4th dimension
- `common_mistakes`, `time_estimate`, `acquisition`, `pricing`, `unique_to_career`
- `tools`, `education`, `startup_costs`, `hours_per_week`, `risk_profile`, `failure_patterns`

**Operator-specific fields per transition:**
- `funding_options` — how to FUND this rung. SBA 7(a) structure, franchisor financing, personal guarantee requirements, working capital reserves. This is the #1 question franchise operators have that solopreneurs don't.
- `exit_value` — what your asset is worth if you sell at this rung. "At Rung 4 (multi-unit), your territory is worth 3-5x EBITDA ($500K-2M)." Franchise operators think about resale value; solopreneurs rarely do.
- `commitment_spectrum_level` — which level of the commitment spectrum this rung primarily operates at (license → dealership → business-in-a-box → single-unit → area-development → master-franchise)

**Top-level operator-specific:**
- `solopreneur_comparison` — for each rung, a one-line comparison to the equivalent solopreneur rung. "Rung 1 (franchise): $250K invested, $1.2M revenue, 15% margins, proven system. Rung 1 (solopreneur): $0 invested, $3-15K revenue, 90% margins, unproven."
- `industry_modifier_note` — explains that this playbook is generic and should be combined with industry-specific playbooks for domain context

### 3. 4th pre-tagged courage dimension: capital_partners

Operator actions have a dimension that solopreneur actions don't: **convincing other people to give you money or share risk.** This isn't the same as `people` (customers).

```json
"courage": {
  "people": 2,
  "money": 5,
  "business_commitment": 5,
  "capital_partners": 4
}
```

Scale for `capital_partners`:
- 0 = self-funded, no one else involved
- 1 = spouse/family approval needed
- 2 = friends & family investment
- 3 = bank loan (SBA, commercial)
- 4 = angel investor / private partner
- 5 = institutional capital / multi-investor

This dimension ONLY applies to the operator ladder. Solopreneur playbooks keep 3 dimensions.

### 4. Franchise vs solopreneur decision framework

Build a comparison data structure that the UI can render when a user is choosing between paths:

```json
{
  "dome_node": "sub-bodywork-1960",
  "solopreneur_path": {
    "career_id": "massage-therapist",
    "ladder": "experience",
    "startup_cost": "$500-2,500",
    "time_to_first_dollar": "weeks",
    "year_1_income": "$20-40K",
    "year_3_income": "$50-100K",
    "identity_courage": "HIGH — you are the brand",
    "financial_courage": "LOW — minimal upfront"
  },
  "operator_path": {
    "career_id": "franchise-operator",
    "industry_modifier": "massage-therapist",
    "franchise_examples": ["Massage Envy", "Hand & Stone", "Elements Massage"],
    "ladder": "operator",
    "startup_cost": "$250-500K",
    "time_to_first_dollar": "months",
    "year_1_income": "$80-150K (but paying back investment)",
    "year_3_income": "$150-300K (multi-unit)",
    "identity_courage": "LOW — brand exists",
    "financial_courage": "VERY HIGH — $250K+ at risk"
  }
}
```

This should be generated for every dome node where both paths exist. The bridge already maps dome → solopreneur career. Add a second mapping: dome → franchise category.

### 5. Research sources

**Case studies (mix of industries + commitment levels):**

| Level | Case study | Why |
|-------|-----------|-----|
| License | Zumba, Les Mills | Lowest commitment, existing in our data |
| Dealership | Silent disco rental (Huzz's business!) | Personal case study available |
| Business-in-a-box | Kajabi templates, Shopify stores | Pre-built but unbranded |
| Single-unit | **The Joint Chiropractic** (primary case study), Massage Envy | Full FDD data available |
| Area development | Orangetheory multi-unit operators | How 1→5 units works |
| Master franchise | Anytime Fitness international | Country-level rights |

**Research angles:**
- FDD economics: Item 7 (costs), Item 19 (earnings), royalty structures
- Multi-unit operator interviews: how people went from 1 to 5 to 10+ units
- Franchise failure patterns: r/franchise, Unhappy Franchisee blog, FTC complaints
- Franchise financing: SBA 7(a) loans, franchisor financing, working capital requirements
- The manager transition: when and how to hire your first GM (the hardest rung transition)
- Territory strategy: how to evaluate territory rights, area development agreements
- Exit/resale economics: franchise resale multiples by industry and unit count

**Subreddits for failure patterns:**
- r/franchise — franchise owner stories, due diligence questions
- r/smallbusiness — multi-location scaling challenges
- r/Entrepreneur — franchise vs starting from scratch debates
- r/ChickFilA, r/subway — specific franchise experiences
- Franchise-specific forums and Unhappy Franchisee

### 6. The Joint specific research

Primary case study. Research:
- The Joint FDD Item 19 (actual unit economics)
- Average ramp to breakeven (typically 12-18 months)
- Multi-unit economics (how margins improve at 2, 3, 5 units)
- The manager hire transition (when AUV supports a GM salary)
- Territory strategy (how multi-unit operators select adjacent territories)
- The Joint's membership model (unlimited adjustments at $69-79/mo)
- Comparison: owning a Joint franchise vs being a solo chiropractor
- Resale value: what a Joint unit sells for on the secondary market

### 7. Wire into existing systems

**careerLadders.js:** Add operator ladder definition + CAREER_TO_LADDER entry for 'franchise-operator'

**career_paths.json:** Add ONE career entry:
```json
{
  "id": "franchise-operator",
  "label": "Franchise Operator",
  "ladder_type": "operator",
  "career_type": "direct",
  "speed_to_rung_2": "slow",
  "monetisation_quadrant": "worth_investing",
  "barrier_gate": "hard",
  "data_confidence": {
    "bls_wage": "low",
    "bls_note": "No SOC code for franchise operators. BLS tracks the industry employees, not the owner.",
    "soi_income": "low",
    "soi_note": "SOI captures the industry average, not the franchise unit economics.",
    "playbook_pricing": "high",
    "best_source": "playbook"
  }
}
```

**experience_career_bridge.json:** Add franchise-operator as SECONDARY to relevant dome nodes (bodywork, fitness, food, etc.). Always secondary — solopreneur path is primary.

**rungPlaybooks/index.js:** Add import + PLAYBOOKS entry.

### 8. Courage dimension expectations

| Rung | people | money | business_commitment | capital_partners |
|------|--------|-------|-------------------|-----------------|
| 0→1 Research | 2 (advisors, brokers) | 1 (FDD costs) | 2 (months of research) | 2 (spouse/family buy-in) |
| 1→2 First unit | 3 (staff, customers) | 5 ($100-500K) | 5 (10-year agreement) | 3-4 (bank loan) |
| 2→3 Manager hired | 2 (1 key hire) | 3 (GM salary) | 3 (ongoing payroll) | 1 (self-funded from ops) |
| 3→4 Second unit | 2 (new staff) | 4 ($100-300K) | 4 (area development) | 3 (additional financing) |
| 4→5 Multi-unit | 3 (management team) | 5 ($500K-1M total) | 5 (multi-year buildout) | 4 (investor or partner) |
| 5→6 Regional | 4 (corporate relationship) | 5 ($1M+) | 5 (years, major) | 4-5 (institutional) |
| 6→7 Portfolio | 4 (multi-brand) | 5 ($2M+) | 5 (empire) | 5 (fund structure) |

Note the FLAT HIGH profile: money and commitment are maxed from Rung 1 and stay there. This is the opposite of solopreneur ladders where courage ramps gradually. The operator ladder's courage is front-loaded.

## Effort estimate

- Research: 3-4 hours (Firecrawl for FDD data, Reddit for failure patterns, commitment spectrum)
- Build playbook: 1-2 hours (follow existing schema + operator-specific fields)
- Build franchise vs solopreneur comparison framework: 1 hour
- Add to careerLadders.js + career_paths.json + bridge: 30 min
- Wire into index.js: 5 min
- Total: ~6 hours in one session

## Success criteria

1. A user who picks bodywork dome nodes sees BOTH "Massage Therapist" (solopreneur) and "Franchise Operator" (operator) as career options, with a clear comparison of the courage/economics tradeoff
2. The operator playbook has the same quality as solopreneur playbooks: real unit economics from FDD data, real failure stories from r/franchise, real tools and funding options
3. The commitment spectrum is represented: from Zumba license ($225) to master franchise ($2M), so users can find their comfort level
4. The Joint Chiropractic is a detailed case study within the playbook showing actual numbers at each rung
5. The `capital_partners` dimension is tagged on every operator action, capturing the unique courage of convincing others to fund your vision
6. Exit values per rung answer "what's this worth if I sell?" — the question solopreneurs never ask but operators always do

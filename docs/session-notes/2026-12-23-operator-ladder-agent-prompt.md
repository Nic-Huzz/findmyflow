# Agent Prompt: Build Operator Ladder for FindMyFlow

You're ENRICHING the operator ladder playbook for FindMyFlow, a personal development app at `/Users/nichuzz/creations/Findmyflow`. The app helps burnt-out professionals discover career paths and build courage to pursue them.

**IMPORTANT: The operator ladder skeleton is ALREADY built.** Another session added `careerLadders.js` operator definition, `franchise-operator` to `career_paths.json`, bridge entries, and `rungPlaybooks/index.js` wiring. The `franchise-operator.json` playbook file EXISTS but needs research enrichment to match the quality of the other 33 playbooks.

**Current state (Dec 23, 2026):**
- 34 playbook files covering 47 careers across 5 ladder types
- Every transition has 16+ fields: actions (with courage dims), tools, education, startup_costs, hours_per_week, risk_profile, failure_patterns, cumulative_months, pricing, common_mistakes, acquisition, time_estimate, unique_to_career
- `guruStackTriggerMap.js` maps playbook actions to 24 Guru Stack skills
- All data QA'd: 0 errors, 0 warnings, 1,233 actions tagged, 198 transitions with cumulative_months
- Build passes on `feat/ambition-game` branch (7 commits, not pushed)

## Step 0: Load full context

Read these files in this exact order. Do not skip any.

1. `/Users/nichuzz/creations/Findmyflow/docs/session-notes/2026-12-23-next-session-prompt.md` — latest session state, what's built, what needs building, branch state
2. `/Users/nichuzz/creations/Findmyflow/docs/session-notes/2026-12-23-operator-ladder-prompt.md` — the FULL spec for what to build, architecture decisions, research sources, schema, courage dimensions, success criteria
3. `/Users/nichuzz/creations/Findmyflow/src/data/rungPlaybooks/retreat-facilitator.json` — the gold standard playbook. Your operator playbook must match this quality and structure.
4. `/Users/nichuzz/creations/Findmyflow/src/data/rungPlaybooks/franchise-operator.json` — the EXISTING skeleton to enrich
5. `/Users/nichuzz/creations/Findmyflow/src/data/careerLadders.js` — 5 ladder types including operator (already added)
6. `/Users/nichuzz/creations/Findmyflow/src/data/career_paths.json` — 47 careers including franchise-operator (already added)
7. `/Users/nichuzz/creations/Findmyflow/src/data/rungPlaybooks/index.js` — already wires franchise-operator

The operator ladder prompt (file 2) has the FULL spec including:
- Architecture decision: 1 career-agnostic playbook + industry modifiers (NOT separate careers per industry)
- Commitment spectrum: license → dealership → business-in-a-box → franchise → area dev → master franchise
- 4th courage dimension: `capital_partners` (operator-only, 0-5 scale)
- Operator-specific fields: `funding_options`, `exit_value`, `commitment_spectrum_level` per transition
- The Joint Chiropractic as the primary case study
- Franchise vs solopreneur decision framework
- Existing operator-adjacent data already in the playbooks to reference

## Step 1: Research

Research these in parallel using web search:

**Primary case study — The Joint Chiropractic:**
- FDD Item 19 (unit economics, AUV)
- Franchise fee, buildout costs, total investment range
- Breakeven timeline
- Multi-unit economics (2, 3, 5 unit margins)
- Manager hire threshold (when AUV supports a GM salary)
- Membership model ($69-79/mo unlimited adjustments)
- Territory strategy for multi-unit operators
- Resale value / secondary market pricing

**Comparison case studies (1-2 data points each):**
- Massage Envy (compare to our massage-therapist solopreneur playbook)
- F45 / Orangetheory (compare to personal-trainer playbook)
- Chick-fil-A (operator selection model)
- Subway (high failure rate cautionary tale)

**Commitment spectrum examples:**
- Zumba instructor license ($225 + $40/mo) — already in our dance-instructor playbook
- Tip Top K9 franchise ($612K avg unit revenue) — already in our animal-trainer playbook
- Silent disco headset rental (dealership model)

**Failure patterns:**
- Search r/franchise, r/smallbusiness, r/Entrepreneur for franchise failure stories
- Search Unhappy Franchisee for specific complaints
- Look for multi-unit operator burnout stories
- Look for manager-hire failure patterns (the hardest transition)

**Franchise financing:**
- SBA 7(a) loan terms for franchises
- Franchisor financing options
- Working capital requirements by industry
- Personal guarantee implications

## Step 2: Build the playbook

Create `/Users/nichuzz/creations/Findmyflow/src/data/rungPlaybooks/franchise-operator.json`

**Follow the schema from the operator ladder prompt (file 2) EXACTLY.** The playbook has:

**6 transitions** (0_to_1 through 5_to_6) mapping to:
- research → first_unit
- first_unit → manager_hired
- manager_hired → second_unit
- second_unit → multi_unit
- multi_unit → regional
- regional → portfolio

**Per transition — standard fields (same as all playbooks):**
- `rung_from`, `rung_to`
- `actions` — array of {text, courage: {people, money, business_commitment, capital_partners}}. NOTE: 4 dimensions, not 3.
- `common_mistakes` — 5-6 per transition
- `time_estimate` — with named case study evidence
- `acquisition` — how to find/grow customers at this rung
- `pricing` — unit economics at this rung
- `unique_to_career` — what makes franchise ops different from solopreneur at this stage
- `tools` — array of {name, purpose, cost, when}
- `education` — array of {name, type, cost, time, note}
- `startup_costs` — budget breakdown with line items
- `hours_per_week` — time commitment with activity split
- `risk_profile` — what you lose if this rung fails
- `failure_patterns` — 3-5 stories from r/franchise, each = story + (Pattern: label)

**Per transition — operator-specific fields:**
- `funding_options` — string. How to fund this rung (SBA, franchisor financing, cash, partners)
- `exit_value` — string. What your asset is worth if you sell at this rung
- `commitment_spectrum_level` — string. Which commitment level this rung primarily operates at

**Top-level fields:**
- `career_id`: "franchise-operator"
- `ladder_type`: "operator"
- `sources` — named sources with credibility markers
- `source_urls` — real, verifiable URLs
- `unique_vs_other_careers` — 3-5 sentences on how operator path differs from solopreneur
- `pricing_benchmarks` — unit economics, breakeven, multi-unit margins
- `solopreneur_comparison` — per-rung one-line comparison to equivalent solopreneur stage
- `commitment_spectrum` — object describing all 6 levels (license through master franchise) with examples and courage profiles
- `industry_modifier_note` — explains this playbook is generic and should combine with industry-specific playbooks

**Courage dimensions — 4 pre-tagged (not 3):**
```
people: 0=solo, 1=1-2, 2=3-10, 3=10-30, 4=30-100, 5=100+
money: 0=free, 1=<$100, 2=$100-500, 3=$500-2K, 4=$2-10K, 5=$10K+
business_commitment: 0=reversible, 1=hours, 2=days/weeks, 3=months/public, 4=legal/lease/hire, 5=years/major
capital_partners: 0=self-funded, 1=spouse/family approval, 2=friends & family money, 3=bank loan, 4=angel/private partner, 5=institutional capital
```

## Step 3: Wire into the app

**careerLadders.js** — add operator ladder definition + CAREER_TO_LADDER entry:
```javascript
'franchise-operator': 'operator',
```

**career_paths.json** — add ONE career entry for franchise-operator with data_confidence (see spec for exact shape)

**experience_career_bridge.json** — add franchise-operator as SECONDARY strength to relevant dome nodes:
- Bodywork/massage nodes (sub-bodywork-1960, etc.)
- Fitness/movement nodes
- Food/cooking nodes
- Any node where a franchise equivalent exists

Always SECONDARY — solopreneur path stays primary.

**rungPlaybooks/index.js** — add import + PLAYBOOKS entry

## Step 4: Build the comparison framework

Create `/Users/nichuzz/creations/Findmyflow/src/data/franchiseComparison.js` (or add to existing file) with a data structure mapping dome nodes to both paths:

```javascript
export const FRANCHISE_COMPARISONS = {
  'sub-bodywork-1960': {
    solopreneur: { career_id: 'massage-therapist', startup: '$500-2,500', year1: '$20-40K', courage: 'identity heavy' },
    operator: { franchise_examples: ['Massage Envy', 'Hand & Stone'], startup: '$250-500K', year1: '$80-150K (repaying)', courage: 'money heavy' }
  },
  // ... for each dome node where both paths exist
}
```

## Step 5: Verify

- Run `npx vite build --mode consumer` — must pass
- Verify JSON is valid for the new playbook
- Verify careerLadders.js exports the operator ladder
- Verify getLadderForCareer('franchise-operator') returns 'operator'
- Verify getPlaybook('franchise-operator') returns the playbook
- Verify the bridge has franchise-operator entries

## Quality bar

The retreat-facilitator playbook is 43KB with 8 sources, 26 URLs, and deeply researched per-rung data. Your operator playbook should be at LEAST that size and quality. The Joint Chiropractic should be as well-documented as Catherine Kontos is in the retreat playbook — real numbers, real unit economics, real failure stories.

Do NOT produce a generic "how to buy a franchise" guide. Produce a researched, numbered, sourced playbook that a franchise operator can use as their actual roadmap, with the same level of practitioner evidence as the solopreneur playbooks.

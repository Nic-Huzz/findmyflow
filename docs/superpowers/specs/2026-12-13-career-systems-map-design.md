# Career Systems Map — Design Spec

**Date:** 2026-12-13
**Status:** Design approved, ready for implementation planning
**Deliverable:** Standalone HTML proof-of-concept (like `public/rule-break-tree.html`)

## Vision

A zoomable, interactive map of the entire US career landscape that serves as the evidence base for an alternative to university. The map shows where the jobs are, what they pay, what it actually takes to get in (spoiler: often not a degree), and whether you can earn a living working three days a week.

**Master motivation:** Create an alternate education pathway. Map the corporate matrix so FindMyFlow can guide people from a place of confidence and knowledge, not guesswork. Informed by the founder's own experience: working hard for little money in events, then working less for more in coding. Bringing that level of insight to everyone.

**Two entry points, one map:**
- **By Industry** — conventional groupings (Healthcare, Construction, Tech, etc.) sized by employment
- **By Human Need** — Rule Break Tree primal branches (Healing, Shelter, Tools, etc.) showing why these industries exist

Both views render the same underlying occupation data. Toggle between them.

## Data Architecture

### Layer 1 — Industries (the map's terrain)

20 NAICS sectors from BLS OEWS May 2025 data. Each industry carries:

| Field | Source | Grade |
|-------|--------|-------|
| NAICS code + title | OEWS | A |
| Total employment | OEWS (aggregated) | A |
| Firm count by size band (26 bands from <5 to 5000+) | Census SUSB 2022 | A |
| Employment by size band | Census SUSB 2022 | A |
| Revenue by size band | Census SUSB 2022 | A |
| Primary RBT branch | Manual mapping (to create) | Manual |
| Secondary RBT branches (0-2) | Manual mapping (to create) | Manual |
| Plain English name | To create | Manual |
| Plain English explainer (12-year-old language) | To create | Manual |

**The 20 NAICS sectors:**

| NAICS | Sector | Employment (OEWS May 2025) |
|-------|--------|-------------------|
| 11 | Agriculture, Forestry, Fishing and Hunting | 413K |
| 21 | Mining, Quarrying, and Oil and Gas Extraction | 570K |
| 22 | Utilities | 598K |
| 23 | Construction | 8.3M |
| 31-33 | Manufacturing | 12.7M |
| 42 | Wholesale Trade | 6.0M |
| 44-45 | Retail Trade | 15.5M |
| 48-49 | Transportation and Warehousing | 7.4M |
| 51 | Information | 2.9M |
| 52 | Finance and Insurance | 6.3M |
| 53 | Real Estate and Rental and Leasing | 2.4M |
| 54 | Professional, Scientific, and Technical Services | 10.8M |
| 55 | Management of Companies and Enterprises | 2.8M |
| 56 | Administrative and Support Services | 9.1M |
| 61 | Educational Services | 13.9M |
| 62 | Health Care and Social Assistance | 24.0M |
| 71 | Arts, Entertainment, and Recreation | 2.8M |
| 72 | Accommodation and Food Services | 14.3M |
| 81 | Other Services | 4.5M |
| 99 | Government (non-school, non-hospital) | 10.2M |

### Layer 2 — Occupations (the people on the map)

831 occupations from the master CSV (`occupations_joined.csv`), cross-referenced with the BLS OEWS industry-occupation matrix (8,527 rows) so each occupation appears in every industry it exists in with per-industry employment counts and wages.

**Per occupation:**

| Field | Source | Grade |
|-------|--------|-------|
| SOC code + title | CSV | A |
| Job family code (22 families) | CSV | A |
| Employment total | CSV | A |
| Employment per industry | OEWS natsector | A |
| Median wage + percentiles (p10/p25/p75/p90) | CSV | A |
| Per-industry median wage | OEWS natsector | A |
| Three-day income (24hrs/week at median hourly) | CSV | B |
| Typical entry education | CSV | A |
| % workers without bachelor's degree | CSV | A |
| Full education breakdown (HS/college/associate/BA/MA/PhD) | CSV | A |
| Education gate tier (hard/soft/none) | occupationEducation.json | B |
| Work experience needed | CSV | A |
| On-the-job training | CSV | A |
| AI observed exposure (0-1) | CSV (Anthropic) | B |
| Laptop score (0-1) | CSV (Dingel & Neiman) | B |
| Self-employment rate | CSV | A |
| Growth projection 2025-2035 | CSV | A |
| Annual openings | CSV | A |
| Occupational transfer rate | CSV | B |
| Labor force exit rate | CSV | B |

### Layer 3 — RBT Branches (the alternative lens)

12 primal branches from the Rule Break Tree. Each links to industries via many-to-many mapping with primary/secondary/tertiary tags.

**Branch-to-Industry mapping (many-to-many, honest confidence levels):**

| RBT Branch | Primary Industries | Secondary Industries | Confidence |
|-----------|-------------------|---------------------|-----------|
| **Healing** | Healthcare (62) | Educational Services (61) | 95% |
| **Nourishment** | Agriculture (11), Accommodation/Food (72) | Manufacturing (31-33 food processing subset) | 95% |
| **Shelter** | Construction (23) | Real Estate (53), Utilities (22) | 90% |
| **Tools** | Information (51), Manufacturing (31-33) | Professional/Technical (54) | 85% |
| **Movement** | Transportation (48-49) | Arts/Recreation (71 sports subset) | 80% |
| **Threat** | Government (99 defense/law) | Administrative (56 security subset) | 80% |
| **Story** | Information (51 media subset) | Educational Services (61), Arts (71) | 70% |
| **Fire** | Mining (21), Utilities (22) | Construction (23 energy subset) | 70% |
| **Bonds** | Healthcare (62 social work subset) | Accommodation/Food (72), Other Services (81) | 60% |
| **Status** | Retail (44-45) | Other Services (81 personal care subset) | 55% |
| **Play** | Arts/Recreation (71) | Information (51 gaming subset) | 50% |
| **Sleep** | Accommodation/Food (72 lodging subset) | — | 30% |

**Note:** Some industries appear in multiple branches. This is correct — a hotel (72) serves Sleep + Bonds + Nourishment. Manufacturing (31-33) serves Tools + Nourishment + Status depending on what's being made. The mapping is honest about this overlap.

**Industries that span multiple branches get secondary/tertiary branch colors in the visualization.**

### Computed Metrics

**Open Door Score (0-1)** — One number per occupation answering: "How accessible and sustainable is this career path for someone without a degree?"

```
open_door = (pct_without_bachelors / 100)
          × (gate == 'none' ? 1.0 : gate == 'soft' ? 0.7 : 0.2)
          × (growth > 0 ? 1.0 : 0.5)
          × (1 - ai_exposure)
          × (three_day_income >= 45000 ? 1.0 : three_day_income / 45000)
```

Computed from existing columns during data processing. Enables sorting the entire map by "most open doors." High open_door score = accessible, future-proof, pays a living.

**University Tax** — For every degree-typical occupation, compute:

```
uni_years = 4
avg_tuition_per_year = 28000  // national average, all institutions
uni_cost = uni_years × avg_tuition_per_year  // ~$112K
lost_income = uni_years × comparable_no_degree_median_wage
university_tax = uni_cost + lost_income
```

Displayed at Level 3 as: "4 years of university = ~$112K tuition + $186K you could have earned. Total cost: $298K." Uses the median wage of similar no-degree occupations in the same family as the lost income baseline.

**Industry Pay Spread** — From the OEWS cross-tab, the same occupation pays differently in different industries. Per occupation, store the min/max/spread across industries where it exists. Displayed at Level 3 as a visual range showing: "Software developers: $109K in Education to $166K in Information."

### Cross-cutting Families

The 22 BLS job families group occupations by what type of work you do. Five families appear in virtually every industry:

| Family Code | Family | Treatment |
|------------|--------|-----------|
| 11 | Management | "Transferable" badge |
| 13 | Business and Financial Operations | "Transferable" badge |
| 15 | Computer and Mathematical | "Transferable" badge |
| 41 | Sales and Related | "Transferable" badge |
| 43 | Office and Administrative Support | "Transferable" badge |

These get a visual "transferable" marker in the map, signaling to the user: "this skill works in any industry."

### Small Business Reality Layer

Census SUSB 2022 data provides firm count, employment, payroll, and receipts by industry and size band. Key insight: 89.4% of US firms have under 20 employees, but they employ only 16.2% of workers. This varies dramatically by industry.

**Per industry, the map shows:**
- % of firms that are small (<20 employees)
- % of jobs in small firms
- The gap between firm count and job count (visual bar)
- Average pay at small vs large firms (from SUSB payroll data)

**Industries where small business dominates employment:**

| Industry | Firms <20 (%) | Jobs <20 (%) |
|----------|--------------|-------------|
| Other Services | 93.8% | 47.8% |
| Agriculture | 93.5% | 40.7% |
| Construction | 91.9% | 35.0% |
| Real Estate | 96.0% | 34.2% |
| Professional/Technical | 93.4% | 23.4% |
| Arts/Recreation | 88.0% | 19.2% |
| Accommodation/Food | 77.7% | 19.7% |

## Visual Design

### Metaphor: Google Maps for Careers

A 12-year-old understands a map you zoom into. Tap to explore. Big things get bigger and reveal what's inside.

### Theme

- Dark background (consistent with FMF bioluminescent theme)
- Purple (#5e17eb) to Gold (#E9A23B) gradient for brand accents
- CSS custom properties from theme-tokens.css where applicable

### Color System

**Education gates (traffic light, universally understood):**
- Green (#22c55e) = "Walk in" — no gate, no degree needed
- Amber (#f59e0b) = "Soft gate" — degree typical but X% get in without one
- Red (#ef4444) = "Hard gate" — license or degree legally required

**Three-day income highlight:**
- Gold ring/glow (#E9A23B) on occupations paying $45K+ on 24hrs/week

**AI exposure:**
- Cool blue gradient (low = calm, high = electric)

**RBT branch colors:**
- Reuse existing colors from `public/rule-break-tree.html`

**Accessibility:** Education gates must have shapes/icons in addition to color (checkmark, warning triangle, lock) for colorblind users.

### First Open — The Moment of Possibility

When someone opens the map for the first time, they see:

1. The full map fades in with **three-day income ON by default** — every occupation that pays a living in 3 days already glows gold. The map is lit up with possibility from the first second.
2. A single line of text at the top: **"Every circle is a world where people work. Bigger = more people. Gold = you can earn a living in 3 days. Tap any world to explore."**
3. The text fades after 5 seconds or on first interaction, whichever comes first.

This frames the entire experience around the thesis: there are more open doors than you think.

### Zoom Level 1 — Continents (all the way out)

**Toggle at top:** "By Industry" | "By Human Need"

**By Industry view:**
- ~20 rounded regions on a dark canvas
- Size = total employment (Healthcare is biggest, Mining is smallest)
- Color = primary RBT branch color (subtle)
- Gold glow intensity on each region = proportion of occupations that hit the three-day income threshold
- Label = Plain English name + employment count
- Hover/tap = brief explainer tooltip

**By Human Need view:**
- Same regions, re-arranged so industries cluster around their primary RBT branch
- Branch labels at the center of each cluster
- Connecting lines between industries that share secondary branches
- Smooth animation when toggling between views

**Bottom stats bar (can be collapsed):**
- Total jobs visible: 170M
- Median pay: $51K
- Don't need a degree: X%
- In small business: 16.2%
- Average AI exposure: X%

### Zoom Level 2 — Neighborhoods (tap an industry)

The industry expands to fill most of the canvas. Other industries shrink to the edges.

**Contents:**
1. **Industry header**: Plain English name, total employment, brief explainer
2. **Business size breakdown**: Visual bar showing "89% of firms have <20 people, but they only employ X% of workers here"
3. **Occupation clusters**: Grouped by job family within the industry
   - Each cluster = one job family (e.g., "Management", "Healthcare practitioners", "Support staff")
   - Within each cluster, occupations sorted by employment (biggest first) or by Open Door Score when that filter is active
   - Education gate color on each occupation node
   - Gold ring on three-day-income occupations
   - "Transferable" badge on cross-cutting families
   - Top 5-10 occupations shown per cluster, rest collapsed with "+N more" expansion
4. **Small business callout**: If >20% of jobs are in small firms, highlight this: "1 in 3 people here work in a business with under 20 people"

### Zoom Level 3 — Street View (tap an occupation)

Full detail card for one occupation, in plain English:

```
ELECTRICIAN                              Open Door: 0.82 ●●●●○
"You install, fix, and maintain electrical systems in
buildings, factories, and homes."

💰 Pay: $30/hr ($46K - $77K range)
📅 3-day income: $37,440/year
🎓 Education: High school + apprenticeship
   → 93% of electricians don't have a bachelor's degree
   🟢 No degree required (but you need a license after training)
🤖 AI exposure: Very low (1.3% of tasks)
💻 Remote: No — this is hands-on work
📈 Growing: 8.3% more jobs by 2035
🏢 Self-employed: 7.9%
📊 Annual openings: 48,900

SKIP UNI, START EARNING:
While a university student spends 4 years and ~$112K on tuition,
an apprentice electrician earns ~$140K in those same 4 years.
Total difference: $252K in your pocket, not theirs.

WHERE ELECTRICIANS WORK (and what they pay):
Construction ████████████████░░░░ 65%  $29/hr
Government   ████░░░░░░░░░░░░░░░░ 12%  $33/hr
Manufacturing ███░░░░░░░░░░░░░░░░░ 8%  $31/hr
...and 5 more industries
→ Same skill, different pay. Government pays 14% more
  than construction for the same work.

SMALL BUSINESS:
In construction, 35% of all jobs are in firms
with under 20 people. Many electricians work for
small contractors or run their own business.
```

**Key design principles for Level 3:**
- Write so a 12-year-old would understand
- Never use jargon (SOC codes, NAICS, percentiles)
- Lead with what you'd actually DO on Monday
- The `pct_workers_without_bachelors` number is the hero stat
- Three-day income is prominently featured
- Show industry distribution with per-industry pay (from OEWS cross-tab)
- "Skip Uni" section shown for degree-typical occupations (university tax calculation)
- Industry pay spread highlighted with a plain English callout ("Same skill, different pay")
- Open Door Score shown as a 5-dot indicator at the top

## Interaction Model

### Navigation
- **Tap/click** a region to zoom in. **Back button** or click empty space to zoom out.
- **Search bar** at top: type "electrician" or "healthcare" and jump straight to it. Fuzzy match against occupation titles and industry names.
- **Toggle**: "By Industry" ↔ "By Human Need" re-arranges the same data with smooth animation.

### Filters
Filter pills below the toggle. These **dim** non-matching occupations rather than hiding them (so you always see the full landscape).

| Filter | What it does |
|--------|-------------|
| 🥇 3-day income | Highlight occupations paying $45K+ on 24hrs/week — **ON by default** |
| 🟢 No degree needed | Highlight soft-gate and no-gate occupations |
| 🤖 Low AI risk | Highlight occupations with <10% AI exposure |
| 🏠 Work from laptop | Highlight occupations with laptop score >0.5 |
| 👤 Freelance friendly | Highlight occupations with >15% self-employment |
| 📈 Growing fast | Highlight occupations with >5% growth projection |
| 🚪 Most open doors | Sort occupations by Open Door Score (highest first) |

Multiple filters can be active simultaneously (AND logic). "Most open doors" re-sorts rather than dims.

### Search
- Fuzzy match against occupation titles and plain English descriptions
- Results appear as a dropdown, clicking jumps to that occupation at Level 3
- Also matches industry names and RBT branch names (jumps to Level 1 or 2)

### Bottom Stats Bar
Aggregated stats for whatever zoom level you're at. Updates dynamically:
- At Level 1: total economy stats
- At Level 2: stats for the selected industry
- At Level 3: stats for the selected occupation
- When filters active: stats recalculate to show filtered subset

Collapsible on mobile to save space.

## Data Files

### Input files (already available)

| File | Location | Format | Rows |
|------|----------|--------|------|
| Master occupations | `~/Downloads/Industry Research/occupations_joined.csv` | CSV | 831 |
| OEWS industry-occupation matrix | `~/Downloads/Industry Research/oews/oesm25in4/natsector_M2025_dl.xlsx` | XLSX | 16,387 (8,527 detailed) |
| SUSB business size by industry | `~/Downloads/Industry Research/susb/us_state_naics_detailedsizes_2022.xlsx` | XLSX | ~15K |
| SUSB sector employment sizes | `~/Downloads/Industry Research/susb/us_naicssector_emplsize_2022.xlsx` | XLSX | ~250 |
| Education gates | `src/data/occupationEducation.json` | JSON | 992 |
| Experience Dome config | `src/lib/experienceDomeConfig.js` | JS | 77 nodes |
| Dome-to-SOC bridge | `src/data/domeToSocMapping.js` | JS | 77 nodes |
| RBT visualization | `public/rule-break-tree.html` | HTML | 12 branches |
| BLS wage data | `src/data/blsWageData.json` | JSON | 992 |
| Alternative education research | `~/Downloads/Industry Research/Alternative education research bundle.md` | MD | — |
| Industries by stage | `~/Downloads/Industry Research/Industries by stage of development.md` | MD | — |
| BLS employment projections | `~/Downloads/Industry Research/oews/ind_occ_matrix_by_occupation.xlsx` | XLSX | ~830 |

### Files to create during implementation

| File | Purpose | Format |
|------|---------|--------|
| RBT branch-to-industry mapping | Many-to-many mapping with primary/secondary tags | JSON |
| Industry plain English names + explainers | 20 industries, 12-year-old language | JSON |
| Job family plain English names + explainers | 22 families, 12-year-old language | JSON |
| Occupation plain English descriptions | 831 one-liners on "what you'd do on Monday" | JSON |
| Processed cross-tab (occupation × industry) | Pre-joined for the HTML, includes per-industry wages | JSON |
| Processed SUSB size data | Per-industry size breakdown | JSON |
| Open Door Scores | Computed score (0-1) per occupation | Embedded in occupation JSON |
| University Tax calculations | Per degree-typical occupation: cost vs earning comparison | Embedded in occupation JSON |
| Industry pay spread | Per occupation: min/max/best/worst industry wages | Embedded in cross-tab JSON |

### Data processing pipeline

Pre-process all XLSX/CSV into a single embedded JSON blob for the standalone HTML:

1. Parse `occupations_joined.csv` → occupation records
2. Parse OEWS `natsector_M2025_dl.xlsx` → occupation-industry cross-tab (detailed rows only), extracting per-industry employment AND wages
3. Parse SUSB detailed sizes → per-industry size bands (US-only, sector-level)
4. Join education gates from `occupationEducation.json`
5. Compute **Open Door Score** per occupation (formula in Computed Metrics section)
6. Compute **University Tax** per degree-typical occupation (4yr tuition + lost income vs earning)
7. Compute **Industry Pay Spread** per occupation (min/max/best/worst industry from cross-tab)
8. Add RBT branch mapping
9. Add plain English fields
10. Embed as `const DATA = { industries, occupations, crossTab, sizeBands, branches }` in the HTML

## Deliverable

**Single standalone HTML file:** `public/career-systems-map.html`

- Self-contained (D3.js loaded from CDN, all data embedded)
- Works in any modern browser
- Mobile-responsive (touch zoom)
- Consistent with FMF brand (dark bioluminescent theme, purple-gold gradient)
- Can be shared as a link, used in presentations, embedded in content
- Performance: aggregate data at zoom level 1, load detail on zoom (lazy rendering)

## Future Integration (not in POC)

- **"You Are Here" overlay**: User's Experience Dome results highlight matching branches/industries
- **Quest connection**: Occupation data feeds into quest creation ("You picked electrician. Here's the path.")
- **Multi-country**: Add AU, India, etc. using the existing country-stage research data
- **Career ladders**: Within-family progression paths (help desk → sysadmin → IT manager)
- **Alternative pathway stories**: Real examples of people who entered without degrees
- **Business builder connection**: Link occupations to the money model system and business stages
- **Occupation × business size cross-tab**: If Census publishes this granularity in future

## Relationship to FindMyFlow

This map is the "corporate matrix reality" that FindMyFlow helps people navigate. The Experience Dome shows what energizes you. The map shows where that energy can earn a living. The Direction Bridge (Phase 2→3) connects the two.

The map also serves the category strategy: Vibe Rise is "aliveness, gamified." The map is the proof that you don't need to follow the default path. It's the red pill for career choice — here's how the matrix actually works, and here are the doors that are actually open.

## Known Limitations

- US data only (AU/India are industry-level, no occupation detail)
- No occupation × business size cross-tab (can say "35% of construction jobs are small business" but not "35% of electricians work in small firms")
- RBT branch mapping is manual and some branches are low-confidence (Sleep at 30%, Play at 50%)
- "Plain English descriptions" for 831 occupations will need AI generation + manual review
- BLS data is May 2025; SUSB is 2022. No real-time updates.
- Education gate data doesn't capture apprenticeship/bootcamp/self-taught routes explicitly
- The `pct_workers_without_bachelors` column is the best proxy for "do you really need a degree" but doesn't explain how those people got in

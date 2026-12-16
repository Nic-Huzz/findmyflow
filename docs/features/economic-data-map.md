# Economic Guidance System — Data Map

**Created:** 2026-12-14
**Purpose:** How all economic data sources connect. The single reference for understanding which file provides what, how they join, and what flows where.

## The Join Keys

Five identifier systems exist across the data files. The crosswalk bridges them all.

```
DOME NODE ID          EXPERIENCE LABEL         ROLE SLUG              SOC CODE              NAICS CODE
(exp-surfing)         (Yoga)                   (yoga-teacher)         (25-3021.00)          (62)
     |                     |                        |                      |                    |
     |   economicCrosswalk.json bridges ALL FIVE     |                      |                    |
     +---------------------+------------------------+----------------------+--------------------+
```

| System | Example | Used by |
|--------|---------|---------|
| Dome node ID | `sub-flexibility-1893` | voiceStems.js, domeToSocMapping.js, experienceIndustryMap.json |
| Experience label | `'Yoga'` | experiencePricing.js, experienceRevenueModels.js |
| Role slug | `'yoga-teacher'` | directEntryBudgets.js, independentEarningsData.json |
| SOC code | `'25-3021.00'` | blsWageData.json, domeToSocMapping.js, career-map-data.json |
| NAICS code | `'62'` | soiSolePropData.json, atoSolePropData.json, careerMapQualByNaics.json |

## Data Flow: User Journey → Earning Potential Band

```
USER INPUT                          DATA LOOKUP                         OUTPUT
─────────────                       ───────────                         ──────

1. Dome picks                   →   domeToSocMapping.js              →  Matched occupations (SOC codes)
   (exp-surfing, sub-breathwork)     economicCrosswalk.json              Matched pricing labels
                                                                         Matched budget slugs

2. Category voice stems (4 Qs)  →   AI edge function (Haiku 4.5)    →  Recommended NAICS industries
   "The problem nobody solves..."    + career-map-manual.json branches   (top 2-3 with reasons)

3. User confirms industry       →   Stored on quest as               →  selected_naics
   (taps AI recommendation)          selected_naics

4. Economics Screen Q1          →   Determines data layer priority   →  path_type
   "Main income or passion?"         BLS wages first vs SOI first       (financial_security / passion_project)

5. Economics Screen Q2          →   economicCrosswalk.json           →  credential_status
   "Do you have this qual?"          easiest_entry / hardest_entry      (has_it / working_on_it / unlicensed)
   (only if gate != 'none')          soi_blended_note caveat

6. Economics Screen Q3          →   moneyModelLadder.js              →  business_model
   "How would you deliver?"          experiencePricing.js                (per_session / group / retreat / content)
                                     experienceRevenueModels.js
                                     domeBusinessModels.js (readiness)

7. Economics Screen Q4          →   Q3 deal size × frequency         →  delivery_frequency
   "How often per week?"             × assumed group size                earning_estimate_low/high

8. Location                     →   livingCosts.js                   →  living_threshold
   (from path definition)            Country routing (see below)         Monthly/annual target
```

## The Earning Potential Band Assembly

```
┌─ EMPLOYED (BLS, Grade A, US only)
│  Source: blsWageData.json (992 occupations)
│         career-map-data.json crossTab (7,963 industry×occupation rows)
│  Join:  SOC code from domeToSocMapping → BLS wage
│         SOC × selected_naics → industry-specific wage from crossTab
│  Shows: median wage, p10-p90 range, three-day income, industry pay spread
│
├─ QUALIFICATIONS (O*NET + BLS, Grade A)
│  Source: careerMapQualByNaics.json (20 NAICS sectors)
│         occupationEducation.json (992 occupations, gate tiers)
│         economicCrosswalk.json (easiest_entry / hardest_entry per node)
│  Join:  selected_naics → qualification profile
│         dome_id → specific gate for this path
│  Shows: % no degree, gate distribution, self-employment rate, AI exposure
│
├─ SELF-STARTER (IRS/ATO, Grade A)
│  Source: soiSolePropData.json (151 US subsectors, NAICS)
│         atoSolePropData.json (527 AU rows, ANZSIC → NAICS)
│  Join:  selected_naics → SOI subsector
│         soi_subsector name from economicCrosswalk.json
│  Shows: avg gross, avg net, % profitable, avg profit if profitable
│         business_type (service/asset/hybrid)
│         soi_blended_note caveat if applicable
│
├─ INDEPENDENT RATES (Industry research, Medium confidence)
│  Source: experiencePricing.js (94 experiences, 4 tiers)
│         independentEarningsData.json (5 roles, session rates + tiers)
│  Join:  pricing_label from economicCrosswalk.json
│         indie_earnings_slug from crosswalk (onetProxy → SOC)
│  Shows: per-session, group, retreat pricing for their specific experience
│
├─ BUSINESS MODEL PROGRESSION
│  Source: moneyModelLadder.js (7 levels, deal sizes + strategies)
│         businessModelEarnings.json (8 models, typical/ceiling ranges)
│         domeBusinessModels.js (dome readiness gates per model)
│         businessStages.js (5 stages, current/next models)
│  Join:  business_model from Economics Screen Q3
│         career_vector from quest (do/guide/build)
│  Shows: current level, next level, deal size progression, courage challenges
│
├─ STARTUP COST
│  Source: directEntryBudgets.js (24 roles, itemized)
│  Join:  budget_slug from economicCrosswalk.json
│  Shows: equipment, certs, months to first gig, degree comparison
│
├─ PERSONALISED ESTIMATE
│  Source: Computed from Q3 (business model) × Q4 (frequency)
│  Join:  experiencePricing deal size × frequency × assumed group size
│  Shows: "2x group sessions/week × 10 people × $50 = $52K/yr"
│
└─ LIVING COST THRESHOLD
   Source: livingCosts.js (20+ locations, 3 tiers)
   Join:  User's location from path definition
   Shows: bare/comfortable/premium monthly cost, annual target
          "You need $22K/yr in Bali. You're covered from month 4."
```

## Country Routing

The user's **earning market** determines which dataset, not their nationality. A European in Bali charging USD uses US data. An Australian in Melbourne uses AU data.

```
User's earning market          →  SOI dataset              →  Currency
─────────────────────              ───────────                 ────────
US / USD online                    soiSolePropData.json        USD
Australia                          atoSolePropData.json        AUD
UK (future)                        hmrcSolePropData.json       GBP (not yet downloaded)
Nomad / international / USD        soiSolePropData.json        USD (default)
Europe (EUR pricing)               soiSolePropData.json        USD (proxy until EU data sourced)
```

**How earning market is determined:**
1. livingCosts.js location → if AU location, use ATO data
2. If no location yet, ask in Economics Screen or default to USD
3. User can override ("I sell to US clients from Bali" → use US data)

**NAICS bridging:**
- US (IRS): native NAICS codes
- AU (ATO): ANZSIC codes with `naics_equivalent` field (17/20 high confidence)
- UK (HMRC, future): SIC codes, will need SIC-to-NAICS bridge
- The crosswalk always uses NAICS. Country-specific files have their own code + a NAICS equivalent.

## File Inventory

### Grade A (Government data, actual tax returns / employment surveys)

| File | Source | Country | Rows | Key fields | Currency |
|------|--------|---------|------|-----------|----------|
| `soiSolePropData.json` | IRS Statistics of Income, Tax Year 2023 | US | 151 | returns, avg_gross, avg_net, pct_profitable, business_type | USD |
| `atoSolePropData.json` | ATO Taxation Statistics, Tax Year 2023-24 | AU | 527 | individuals, avg_gross, avg_expenses, avg_net, margin_pct, business_type | AUD |
| `blsWageData.json` | BLS OEWS May 2025 | US | 992 | median_annual, hourly, p10/p25/p75/p90, employment | USD |
| `career-map-data.json` | BLS OEWS + O*NET + Census SUSB | US | 831 occs + 7,963 crossTab | wages, gates, openDoor, uniTax, paySpread, threeDayIncome | USD |
| `careerMapQualByNaics.json` | Aggregated from career-map-data.json | US | 20 | avg_pct_no_bachelors, gate_distribution, avg_self_employed_pct, avg_ai_exposure | — |
| `occupationEducation.json` | O*NET 31.0 | US | 992 | gate_tier, license_required, education_typical | — |

### Medium Confidence (Industry research, surveys, aggregated sources)

| File | Source | Rows | Key fields |
|------|--------|------|-----------|
| `experiencePricing.js` | Researched Aug-Sep 2026 | 94 | employed, per_session, group_program, workshop_retreat (25-90% confidence per entry) |
| `independentEarningsData.json` | ZipRecruiter, ICF/PwC, PTDC, BarBend | 5 | session rates, 4 earning tiers, data quality notes |
| `directEntryBudgets.js` | Industry research 2026 | 24 | equipment, certs, months_to_first_gig, first_gig_rate |
| `businessModelEarnings.json` | Industry estimates | 8 | typical/ceiling ranges, time to earn, risk, freedom |
| `livingCosts.js` | Nomad List, Expatistan, Numbeo 2026 | 20+ | bare_minimum, comfortable, premium (monthly USD) |

### Framework / Static Config (High confidence but not data-sourced)

| File | Purpose | Rows |
|------|---------|------|
| `moneyModelLadder.js` | 7-level progression with deal sizes + strategies | 7 |
| `businessStages.js` | 5 hero stages (Hobby → Team/Scale) | 5 |
| `domeBusinessModels.js` | Dome readiness gates per business model | 9 |
| `experienceRevenueModels.js` | 11 revenue model tags per experience + content multiplier | 94 |
| `experienceIndustryMap.json` | Custom industry taxonomy per dome node | 58 |
| `domeToSocMapping.js` | Dome node → SOC occupation codes with career vectors | 95 nodes → 284 SOCs |

### Bridge / Index Files

| File | Purpose |
|------|---------|
| `economicCrosswalk.json` v1.3 | Master bridge: 95 dome nodes → all 5 identifier systems. Includes pricing confidence, blended caveats, easiest/hardest entry gates, content_business flags. |
| `economicGuidanceIndex.json` | Branch → SOI sector mapping, experience overrides, country routing, data source registry. |
| `career-map-manual.json` | RBT branch → NAICS industry mapping (many-to-many), industry descriptions. |

## Data Quality Summary

```
WHAT WE KNOW WITH CERTAINTY (Grade A):
  - What employed people earn per occupation (BLS, 992 occupations)
  - What employed people earn per occupation PER INDUSTRY (BLS crossTab, 7,963 rows)
  - What US sole proprietors gross and net per industry (IRS, 151 subsectors)
  - What AU sole traders gross and net per industry (ATO, 527 rows)
  - What credentials each occupation requires (O*NET, 992 occupations)
  - How accessible each career is without a degree (BLS % without bachelor's)

WHAT WE KNOW WITH MEDIUM CONFIDENCE:
  - Session/group/retreat rates per experience (experiencePricing, 25-90% per entry)
  - Startup costs for 24 experiential careers (directEntryBudgets)
  - Living costs in 20+ locations (livingCosts)
  - Independent earning tiers for 5 roles (independentEarningsData)

WHAT WE DON'T KNOW:
  - Independent earnings for most experiential roles (only 5 of 94 have tier data)
  - Time to sustainable profitability (only "months to first gig" for 24 roles)
  - Business failure/survival rates per niche
  - Content creator economics beyond "85% earn $0" (bimodal, unpredictable)
  - UK/EU sole proprietor data (HMRC exists, not downloaded)
  - Non-US employed wage data (BLS is US only)
  - Occupation-level small business data (Census SUSB is industry-level only)
```

# Role Multiplication Engine

**Date:** 2026-12-07
**Status:** Design spec, not yet built
**Location:** Phase 2-3 Direction Bridge (stage 8+), extends the Multiplication Reveal card
**Key idea:** PlaySkill x Experience Node x Business Model = Specific Role

---

## Problem

The app knows three things about a user:
1. **What they love doing** (Experience Dome ratings: vibe_rise, fun, pressure, bored)
2. **What they're good at** (PlaySkill XP from courage challenges: 10 categories, 43 place-makes)
3. **How they want to earn** (business model preference from MoneyModelCard)

Right now, the Multiplication Reveal (Card 3 in the Direction Bridge) shows "You're a natural [skill] for people who [problem]" and points toward broad career categories. It does not generate specific role suggestions.

The user picks "Surfing" as a top experience, has high "Teaching" skill XP, and prefers "per_session" income. The system should say: "Surf Instructor. No gate, you can start this week. Typical: $40-80/hr."

That is what this engine does. It multiplies the three inputs together to produce ranked, concrete roles with wage data and gate tiers.

---

## The Multiplication Formula

```
Role = Experience Node + PlaySkill + Business Model
```

Same experience, different outputs depending on the other two inputs:

| Experience | PlaySkill | Business Model | Role | Gate |
|-----------|-----------|----------------|------|------|
| Surfing | Teaching | per_session | Surf Instructor | none |
| Surfing | Building | product | Surfboard Shaper / Brand Owner | none |
| Surfing | Creating | content_audience | Surf Content Creator | none |
| Surfing | Designing | per_session | Surf Resort Designer | soft |
| Yoga | Teaching | membership | Studio Owner / Online Yoga Teacher | none |
| Yoga | Coaching | package_program | Yoga Therapist | soft |
| Yoga | Connecting | per_session | Retreat Organiser | none |
| Coding | Building | employed | Software Engineer | soft |
| Coding | Teaching | digital_product | Coding Bootcamp Creator | none |
| Coding | Designing | per_session | UX Engineer / Freelance Dev | soft |
| Photography | Storytelling | content_audience | Documentary Photographer | none |
| Photography | Teaching | group_program | Photography Workshop Leader | none |
| Photography | Designing | project_fees | Commercial Photographer | none |

**Career vectors map to PlaySkill clusters:**
- **Do** = Creating, Building, Designing, Performing (you do the thing)
- **Guide** = Teaching, Coaching, Connecting, Speaking Up (you help others do the thing)
- **Build** = Leading, Building, Connecting (you build a business around the thing)
- **Hobby** = any skill, but business model = none (keep it personal)

---

## Data Model

### Input 1: User's Top Dome Experiences

Source: `experience_dome_ratings` table, filtered to `ns_state = 'vibe_rise'` or `'fun'`.

Each rating also has a `want_paid` boolean. This is the user explicitly saying "I want to earn money from THIS experience." It is the strongest signal in the system because it is a direct, conscious declaration of intent, not an inference.

Each rating maps to a node from `src/data/voiceStems.js` EXPERIENCE_ACTIVITIES (~100 nodes). Each node has an `id` (like `exp-surfing`), a `label` (like `Surfing`), and a `branch` (like `movement`).

We also need the node's industry and revenue model data from `src/data/experienceIndustryMap.json`. This maps node IDs to industries, revenue models, and example roles.

**What already exists:**
- `experienceIndustryMap.json` has ~94 node mappings with `exampleRoles` arrays
- `experienceRevenueModels.js` tags each experience label with intrinsic revenue model types
- `experiencePricing.js` has domain-specific deal sizes for each experience
- `experience_dome_ratings.want_paid` boolean on each rating (migration: `20261104000001_experience_dome_want_paid.sql`)

**What's missing:** These files list example roles but do not cross-reference them against PlaySkills or business models. The roles are flat strings, not structured objects. The runtime composition approach (see below) solves this without a giant static table.

### Input 2: User's PlaySkill Profile

Source: `user_skill_progress` table (skill_id, xp, level). Already fetched by `directionEngine.js > getTopSkills()`.

The 10 skill categories from `playSkillTaxonomyV2.json`:
- storytelling, teaching, coaching, performing, creating, building, designing, leading, connecting, speaking_up

Each has 3-5 place-makes (sub-skills) that describe how the user expresses that skill.

### Input 3: User's Business Model Preference

Source: `direction_reveals` table where `reveal_type = 'moneyModel'`. The MoneyModelCard (Card 4) already captures which business stage the user picks.

The 7 business models from `businessModelEarnings.json`:
- employed, per_session, group_program, digital_product, membership, content_audience, certification

Plus `retainer_hybrid` as an eighth option.

### Output: Role Suggestion

```typescript
interface RoleSuggestion {
  id: string                    // e.g. 'surf-instructor'
  title: string                 // e.g. 'Surf Instructor'
  experienceNodeId: string      // e.g. 'exp-surfing'
  experienceLabel: string       // e.g. 'Surfing'
  primarySkill: string          // e.g. 'teaching'
  businessModel: string         // e.g. 'per_session'
  careerVector: string          // 'do' | 'guide' | 'build' | 'hobby'

  // Gate tier from occupationEducation.json
  gateTier: 'none' | 'soft' | 'hard'
  gateReason: string            // e.g. 'No credential required'
  educationTypical: string      // e.g. 'No formal education' or 'Bachelor's degree'
  onetCode: string | null       // e.g. '25-3021.00' (for linking to BLS data)

  // Earnings
  wageMedian: number | null     // from blsWageData.json if employed
  wageRange: [number, number] | null  // low10, high90
  independentRange: [number, number] | null  // from independentEarningsData.json
  domainDealSize: string | null // from experiencePricing.js (e.g. '$40-80/hr')
  businessModelEarnings: {      // from businessModelEarnings.json
    typical: [number, number]
    ceiling: [number, number]
  } | null

  // Match quality
  matchScore: number            // 0-100, how well the three inputs align
  matchReasons: string[]        // e.g. ['Top dome experience', 'Strongest skill', 'Preferred model']
}
```

---

## Runtime Composition (No Giant Static Table)

The original plan was a 300-600 entry `roleMultiplicationTable.json`. That is wrong. We already have the data spread across 4 existing files. The job is to JOIN them at runtime, not duplicate them into a fifth file.

### What already exists

| File | What it has | Key |
|------|-------------|-----|
| `experienceIndustryMap.json` | ~94 experiences with `exampleRoles` arrays, industries | node ID (`exp-surfing`) |
| `occupationEducation.json` | 992 occupations, gate tiers, education typical | O*NET code |
| `blsWageData.json` | Median wages, wage ranges | O*NET code |
| `experiencePricing.js` | Domain-specific deal sizes per experience | label (`'Surfing'`) |
| `experienceRevenueModels.js` | Revenue model tags per experience | label (`'Surfing'`) |

### The only new data file: `src/data/domeToSocMapping.js`

A THIN mapping from dome experience node IDs to 1-3 SOC/O*NET codes each. This is roughly ~100 entries, one per experience. It connects the dome world to the occupation world.

```javascript
// src/data/domeToSocMapping.js
// Maps dome experience node IDs → O*NET codes for occupation data lookups.
// Each experience maps to 1-3 most relevant occupations.
// Experiences with no mapping get AI-generated suggestions at runtime.

export const DOME_TO_SOC = {
  'exp-surfing': ['39-9032.00'],           // Recreation Workers
  'sub-flexibility-1893': ['39-9031.00'],  // Exercise Trainers (Yoga)
  'exp-breathwork': [],                     // No SOC match, independent only
  'exp-photography': ['27-4021.00'],       // Photographers
  'sub-strength-2000': ['39-9031.00'],     // Exercise Trainers (CrossFit)
  'exp-cooking': ['35-1011.00', '35-2014.00'], // Chefs + Cooks
  'exp-coding': ['15-1252.00', '15-1256.00'],  // Software Devs + Web Devs
  // ... ~100 total entries
}
```

### How runtime composition works

At render time, the engine joins the data:

```javascript
function composeRoleSuggestions(nodeId, topSkills, preferredModel) {
  // 1. Get example roles from experienceIndustryMap
  const industryData = experienceIndustryMap[nodeId]
  const exampleRoles = industryData?.exampleRoles || []

  // 2. Get SOC codes for this experience
  const socCodes = DOME_TO_SOC[nodeId] || []

  // 3. For each SOC code, pull gate tier + wages
  const occupationData = socCodes.map(code => ({
    ...occupationEducation[code],
    wages: blsWageData[code],
    code
  }))

  // 4. Get domain pricing via label lookup
  const label = getExperienceLabel(nodeId)  // utility function, see below
  const dealSize = experiencePricing[label]
  const revenueModels = experienceRevenueModels[label]

  // 5. Compose role suggestions by joining all the above
  // Each exampleRole gets enriched with occupation data, pricing, and gate tier
  // Skill alignment and business model matching happen here too
}
```

### When SOC mapping is empty

Many experiential roles (breathwork facilitator, retreat organiser, content creator) have no O*NET equivalent. When `DOME_TO_SOC[nodeId]` returns `[]`:

- Gate tier defaults to `'none'` (no credential needed, which is usually correct for these roles)
- Earnings come from `experiencePricing.js` deal sizes and `businessModelEarnings.json`
- AI fills in a personalised description and first-step suggestion

This is better than inventing fake SOC mappings. These roles genuinely have no gatekeeper.

---

## Role Generation Logic

### Step 1: Gather User Data

```javascript
// Already available from directionEngine.js
const topExperiences = await getVibeRiseExperiences(userId, 10)  // top 10 dome nodes
// Each experience object includes: { nodeId, label, nsState, wantPaid }
// wantPaid comes from experience_dome_ratings.want_paid boolean
const topSkills = await getTopSkills(userId, 3)                   // top 3 skills
const moneyModelPref = await getMoneyModelPreference(userId)      // from direction_reveals
```

### Step 2: Find Matching Roles (Runtime Composition)

For each top experience, compose a role suggestion by joining data from 4 existing files:

```javascript
import { DOME_TO_SOC } from '../data/domeToSocMapping'
import { getExperienceLabel } from '../lib/experienceLabelLookup'
import experienceIndustryMap from '../data/experienceIndustryMap.json'
import occupationEducation from '../data/occupationEducation.json'
import blsWageData from '../data/blsWageData.json'
import { EXPERIENCE_PRICING } from '../data/experiencePricing'
import { EXPERIENCE_REVENUE_MODELS } from '../data/experienceRevenueModels'

function findMatchingRoles(topExperiences, topSkills, preferredModel) {
  const matches = []

  for (const exp of topExperiences) {
    // 1. Get example roles from experienceIndustryMap (already has role names)
    const industryEntry = experienceIndustryMap[exp.nodeId]
    const exampleRoles = industryEntry?.exampleRoles || []

    // 2. Get SOC codes for occupation data
    const socCodes = DOME_TO_SOC[exp.nodeId] || []
    const occupations = socCodes
      .map(code => ({
        code,
        ...(occupationEducation[code] || {}),
        wages: blsWageData[code] || null
      }))

    // 3. Get label-based data
    const label = getExperienceLabel(exp.nodeId)
    const dealSize = label ? EXPERIENCE_PRICING[label] : null
    const revenueModels = label ? EXPERIENCE_REVENUE_MODELS[label] : null

    // 4. For each example role, build a RoleSuggestion
    for (const roleName of exampleRoles) {
      // Find the best matching occupation (if any)
      const bestOccupation = occupations[0] || null

      const role = {
        title: roleName,
        experienceNodeId: exp.nodeId,
        experienceLabel: label,
        gateTier: bestOccupation?.gateTier || 'none',
        gateReason: bestOccupation?.educationTypical || 'No credential required',
        onetCode: bestOccupation?.code || null,
        wageMedian: bestOccupation?.wages?.median || null,
        domainDealSize: dealSize,
        revenueModels: revenueModels,
        // Skill and model matching happens in scoring
        skills: industryEntry?.relevantSkills || [],
        businessModels: revenueModels?.models || []
      }

      const score = calculateMatchScore(exp, role, topSkills, preferredModel)
      matches.push({ ...role, matchScore: score })
    }
  }

  return deduplicateAndSort(matches)
}
```

### Step 3: Score Each Match

Five scoring factors, max 100 points. `want_paid` is the highest single bonus because the user explicitly said "I want to earn from this."

| Factor | Points | Why |
|--------|--------|-----|
| want_paid = true | 25 | User explicitly said they want to earn from this experience. Strongest signal. |
| Experience resonance | 20 max | vibe_rise = 20, fun = 15. How much they love it. |
| Skill alignment | 25 max | Top skill = 25, second = 15, third = 8. How good they are at the work this role needs. |
| Business model match | 20 max | Exact match = 20, compatible = 10, no preference = 12. How they want to earn. |
| Gate tier bonus | 10 max | none = 10, soft = 3, hard = 0. How quickly they can start. |

Experiences where `want_paid = false` still appear, they just rank lower (missing 25 points).

```javascript
function calculateMatchScore(experience, role, topSkills, preferredModel) {
  let score = 0

  // want_paid: strongest signal (25pts)
  // User explicitly said "I want to earn from this experience"
  if (experience.wantPaid) score += 25

  // Experience resonance (vibe_rise = 20pts, fun = 15pts)
  score += experience.nsState === 'vibe_rise' ? 20 : 15

  // Skill alignment (top skill = 25pts, second = 15pts, third = 8pts)
  for (let i = 0; i < topSkills.length; i++) {
    if (role.skills.includes(topSkills[i].id)) {
      score += [25, 15, 8][i]
      break  // only count best match
    }
  }

  // Business model match (exact = 20pts, compatible = 10pts)
  if (preferredModel && role.businessModels[0] === preferredModel) {
    score += 20
  } else if (preferredModel && role.businessModels.includes(preferredModel)) {
    score += 10
  } else if (!preferredModel) {
    score += 12  // no preference yet, neutral
  }

  // Gate tier bonus (none = 10pts, soft = 3pts, hard = 0pts)
  score += role.gateTier === 'none' ? 10 : role.gateTier === 'soft' ? 3 : 0

  return score  // max 100
}
```

### Step 4: Return Top Roles

Return 5-8 roles, grouped by gate tier for the UI:
- **Start now** (gate = none): roles you could begin this month
- **Short path** (gate = soft): roles where you need some training or experience, but no legal credential
- **Long path** (gate = hard): roles requiring formal degrees or licenses

---

## Gate Tier Integration

Data source: `src/data/occupationEducation.json` (992 occupations from O*NET 31.0).

**Distribution:** 540 "none" (54%), 278 "soft" (28%), 174 "hard" (18%).

### How it shapes the UI

The gate tier is the single most important filter for burnt-out professionals. Someone in The Crack (stage 7-8) needs to see "you can do THIS right now" not "here's a career that takes 6 years of medical school."

**UI hierarchy:**

1. **Green section: "Start this week"** (gate = none)
   - No formal credential needed
   - Show domain-specific pricing from `experiencePricing.js`
   - CTA: "Create a courage challenge for this"

2. **Yellow section: "Build toward this"** (gate = soft)
   - Typical education/training shown (from `occupationEducation.json > education_typical`)
   - Time estimate (from `experience_required`)
   - CTA: "Add this as a quest"

3. **Grey section: "Dream big"** (gate = hard)
   - License/degree required
   - Show BLS median wage as motivation
   - Flagged clearly: "Requires [specific credential]"
   - CTA: "Explore related roles" (find none/soft gate alternatives in the same experience)

**Example for someone who loves Healing experiences + has Coaching skill:**

| Role | Gate | Why | Earnings |
|------|------|-----|----------|
| Breathwork Facilitator | none | Cert in 2 weeks | $50-150/session |
| Life Coach | none | No license needed | $75-300/session |
| Yoga Teacher | soft | 200hr YTT typical | $50-100/class |
| Massage Therapist | hard | State license required | $51K median |
| Psychologist | hard | Doctorate + license | $92K median |

### Role-to-occupation linking

Each experience's SOC codes from `domeToSocMapping.js` link to occupation data. When a SOC code exists, we can look up:
- Gate tier and gate reason from `occupationEducation.json`
- Wage data from `blsWageData.json`
- Job zone (1-5 complexity scale) from `occupationEducation.json`

When no O*NET code exists (many independent/creator roles), we fall back to:
- `independentEarningsData.json` for earnings ranges
- `businessModelEarnings.json` for model-level earnings
- `experiencePricing.js` for domain-specific deal sizes

---

## Connection to Existing Direction Bridge

### Current flow (5 cards, `DirectionSection.jsx`)

1. Life Map Review
2. Problem Motivation
3. **Multiplication Reveal** (Skill x Problem = broad direction)
4. Money Model (business stage + model preference)
5. First Income

### Where the Role Engine fits

**Option A: Extend Multiplication Reveal (Card 3)**

Add a "Beat 5" to the existing 4-beat reveal in `MultiplicationReveal.jsx`. After showing "Your skill x your problem = this direction", show specific roles generated by the engine. The user taps through roles and picks 1-3 that feel right.

This keeps the reveal dramatic and progressive, but Card 3 gets heavier.

**Option B: New Card between Cards 3 and 4 (recommended)**

Insert a new card "Your Roles" between Multiplication Reveal and Money Model. This makes sense because:
- The Multiplication Reveal gives the broad direction (skill x problem)
- The Role Engine gives the specific roles (skill x experience x model)
- The Money Model card then shows how to earn from the chosen role

The sequence becomes:
1. Life Map Review
2. Problem Motivation
3. Multiplication Reveal (broad direction)
4. **Role Explorer (NEW)** (specific roles from the multiplication engine)
5. Money Model (how to earn from chosen role)
6. First Income

**Data flow:**
- Card 3 saves top skills and problem categories to `direction_reveals`
- Card 4 (new) reads those plus dome data, runs the multiplication engine, saves chosen roles to `direction_reveals` with `reveal_type = 'roles'`
- Card 5 (Money Model) reads chosen roles and shows relevant business models and pricing

### Changes to `DirectionSection.jsx`

```javascript
const CARDS = [
  { id: 'lifeMapReview', label: 'Review your life story', icon: '...' },
  { id: 'problemMotivation', label: 'What drives you', icon: '...' },
  { id: 'multiplication', label: 'Your direction', icon: '...' },
  { id: 'roleExplorer', label: 'Your roles', icon: '...' },      // NEW
  { id: 'moneyModel', label: 'How to earn from this', icon: '...' },
  { id: 'firstIncome', label: 'The first dollar', icon: '...' },
]
```

### New DB entry

`direction_reveals` upsert with `reveal_type = 'roles'`:

```json
{
  "reveal_data": {
    "selectedRoles": [
      {
        "roleId": "surf-instructor",
        "title": "Surf Instructor",
        "gateTier": "none",
        "matchScore": 85
      }
    ],
    "allSuggestions": 8,
    "topExperience": "exp-surfing",
    "topSkill": "teaching"
  }
}
```

---

## Connection to Path Economics

After the user picks roles in the Role Explorer card, the NEXT card should show path economics for those roles. The Role Explorer passes `onetCode` and `gateTier` to the Path Economics tool.

See full spec: `docs/superpowers/specs/2026-12-07-path-economics-comparison-spec.md`

### How the two cards connect

The Role Explorer (Card 4) saves chosen roles with their `onetCode` and `gateTier` to `direction_reveals`. The Path Economics card (Card 5, or integrated into Money Model) reads those values and shows the full economic picture.

### Gate-specific framing

The gate tier changes the entire conversation:

**none-gate roles:** "You can start this now. Here's what to invest in instead of a degree." Show: equipment costs, marketing costs, first 3 months runway. Compare against the $50K-$200K a degree would cost. The money you save IS your startup capital.

**soft-gate roles:** "Most people get a degree for this, but here's the alternative path." Show: certification options (cost + time), apprenticeship routes, portfolio-based entry. Compare the 6-month cert path vs the 4-year degree path. Both lead to the same job.

**hard-gate roles:** "This requires [specific credential]. Here's what the full path costs." Show: degree cost, time, expected starting salary, break-even year. Be honest. If the ROI is bad, say so. If there is a related none-gate role that pays similarly, suggest it.

### Data flow

```
Role Explorer (Card 4)
  → saves: { roleId, onetCode, gateTier, matchScore }
  → to: direction_reveals (reveal_type = 'roles')

Path Economics (Card 5 or Money Model extension)
  → reads: onetCode from chosen roles
  → looks up: occupationEducation.json (education cost, time)
  → looks up: blsWageData.json (wage data)
  → computes: ROI, break-even, alternative paths
```

---

## AI Component

### Question: Data-driven matching vs AI generation?

**Recommendation: Data-driven first, AI polish second.**

The runtime composition handles the core matching. For 90% of users, the existing `exampleRoles` from `experienceIndustryMap.json` enriched with occupation data will cover their top experiences well enough.

**Where AI adds value:**

1. **"Your Unique Position" combination suggestion** (the most important AI call). When a user picks 2+ roles, Claude generates a combination that merges them into a category of one. This is the headline feature of the Role Explorer. Combinations create categories, not competition (Category Pirates). The prompt sends: selected roles, dome profile, life story context. Claude returns: a 2-3 sentence description of the combined offering, why this combination is unique, and a concrete first step.

2. **Personalised role descriptions** (edge function). After the data engine picks 5-8 roles, send them to Claude with the user's dome profile, skill profile, and life story context. Claude writes 1-2 sentence descriptions that feel personal, not generic.

3. **Gap-filling for unmapped experiences.** When `DOME_TO_SOC` returns an empty array and `experienceIndustryMap` has no example roles, Claude suggests roles based on the experience + skill combination. This covers niche experiences that the static data does not.

4. **"What would this look like for you?" micro-prompt.** After a user selects a role, a small AI call generates a concrete first step: "Your first surf lesson could be this Saturday at [local beach]. You'd charge $50 and need a board, some sunscreen, and one willing friend."

### Edge function: `suggest-roles`

```typescript
// supabase/functions/suggest-roles/index.ts

// Input: user's top experiences, skills, selected roles, dome profile, life story
// Output: personalised descriptions + "Your Unique Position" combination

// Step 1: Run the data-driven matching engine (same logic as client-side)
// Step 2: If fewer than 3 matches, ask Claude to suggest roles for unmapped experiences
// Step 3: For top 5 matches, ask Claude to write 1-2 sentence personal descriptions
// Step 4: If 2+ roles selected, generate the "Your Unique Position" combination
// Step 5: Return combined results
```

**When to call the edge function vs client-side:**
- Client-side: Initial matching and scoring (fast, no network delay). Uses runtime composition of existing data files.
- Edge function call 1: Personalised descriptions and gap-filling (called after user sees initial results)
- Edge function call 2: "Your Unique Position" combination (called after user picks 2+ roles, before showing Screen 2)

This means the Role Explorer card loads instantly with data-driven matches, then enriches them with AI descriptions after a brief delay (similar to how `suggest-life-paths` works in ChooseQuestsFlow). The combination suggestion loads as the user transitions from Screen 1 to Screen 2.

---

## Data Gaps and Build Plan

### Gap 1: The domeToSocMapping.js file

**What's needed:** `src/data/domeToSocMapping.js` with ~100 entries mapping dome node IDs to SOC/O*NET codes.

**Build approach:**

Phase 1 (map): For each of the ~94 EXPERIENCE_ACTIVITIES nodes, find the closest 1-3 O*NET codes from `occupationEducation.json`. Many experiential roles (breathwork, retreats, content creation) have no match. Leave those as empty arrays. Estimated: ~60 of 94 will have at least one SOC match.

Phase 2 (validate): Cross-check each SOC mapping against the `exampleRoles` in `experienceIndustryMap.json`. If the SOC code describes a totally different job than the example roles, fix it.

Phase 3 (AI backfill): For experiences with empty SOC arrays, the suggest-roles edge function generates role suggestions on the fly. No static data needed.

### Gap 2: Node ID Reconciliation (SOLVED)

The canonical IDs are `voiceStems.js` EXPERIENCE_ACTIVITIES IDs (`exp-surfing`, `sub-flexibility-1893`). These are what gets stored in `experience_dome_ratings.node_id`.

`experienceIndustryMap.json` uses the SAME IDs (they were built from the same source).

`experienceRevenueModels.js` and `experiencePricing.js` use LABELS (like `'Surfing'`). The bridge is a simple utility function that extracts the label from EXPERIENCE_ACTIVITIES:

```javascript
// src/lib/experienceLabelLookup.js
import { EXPERIENCE_ACTIVITIES } from '../data/voiceStems'

// Build lookup once: { 'exp-surfing': 'Surfing', 'sub-flexibility-1893': 'Yoga / stretching', ... }
const LABEL_MAP = Object.fromEntries(
  EXPERIENCE_ACTIVITIES.map(a => [a.id, a.label])
)

export function getExperienceLabel(nodeId) {
  return LABEL_MAP[nodeId] || null
}
```

No new data file needed. The EXPERIENCE_ACTIVITIES array already has both the ID and the label. This function lets you look up label-based data files (`experiencePricing`, `experienceRevenueModels`) using a node ID.

### Gap 3: Independent/Creator Role Earnings

`independentEarningsData.json` currently covers ~15 roles (breathwork, fitness, music, etc.). Many experiential roles are missing. For roles with no SOC match and no independent earnings data, the engine falls back to `experiencePricing.js` deal sizes and `businessModelEarnings.json` model-level ranges. If those are also missing, the AI edge function generates an estimate.

### Gap 4: Skill-to-Role Mapping Validation

The 10 PlaySkill categories are broad. "Teaching" maps to many roles, but "Connecting" maps to fewer obvious ones. Some combinations (e.g., Fishing + Designing + Membership) may have no real-world role. The engine handles this gracefully: if `experienceIndustryMap` has no example roles for an experience, and no SOC codes match the user's skills, the engine simply returns fewer results and the AI gap-filler generates suggestions.

---

## Example User Flow

**User: Sarah, 31, burnt out from corporate marketing. Stage 8.**

**Her data:**
- Dome vibe_rise: Yoga, Breathwork, Vulnerable Conversation, Retreats, Hiking
- Dome fun: Photography, Travel, Cooking
- want_paid = true: Breathwork, Yoga, Retreats (she explicitly flagged these three)
- Top skills: Teaching (L3), Coaching (L2), Connecting (L1)
- Business model preference: per_session (from MoneyModelCard)
- Problem motivation: "people stuck in jobs they hate" (from ProblemMotivation card)

Notice Breathwork gets the top score (90) because it has vibe_rise (20pts) + want_paid (25pts) + skill match (25pts) + model match (20pts). Hiking also has vibe_rise but NOT want_paid, so it scores lower (78).

**She opens the Role Explorer card:**

Screen 1: Role list with gate tiers.

**Start now** (green)
- **Breathwork Facilitator** (Breathwork + Teaching + per_session). Score: 90. "No licence needed. A 2-week certification gets you started. Typical: $90-250/session private, $25-90/person group."
- **Retreat Organiser** (Retreats + Connecting + per_session). Score: 82. "No credential needed. Book a venue, design the schedule, invite 10 people. $2,500-6,000 gross per weekend."
- **Hiking Guide** (Hiking + Teaching + per_session). Score: 78. "No formal training required. $40-80/person for a guided hike."

**Build toward this** (yellow)
- **Yoga Teacher** (Yoga + Teaching + per_session). Score: 85. "Most studios want a 200-hour training (3-6 months). $50-100/class after that."
- **Life Coach** (Vulnerable Conversation + Coaching + per_session). Score: 80. "No legal requirement, but ICF certification helps credibility. 6-12 months. $75-300/session."

**Dream big** (grey)
- **Counsellor / Therapist** (Vulnerable Conversation + Coaching + per_session). Score: 65. "Requires Master's degree + license. 3-5 years. Median $53K employed, $80-150/session independent."

Sarah picks Breathwork Facilitator and Retreat Organiser. Saved to `direction_reveals`.

Screen 2: **"Your Unique Position"** (the headline feature, shown immediately after picking 2+ roles).

This is Category of One thinking (Category Pirates). Combinations create categories, not competition. Someone who combines Breathwork + Retreat Hosting + Hiking has a unique offering that nobody else has. That is the whole point.

AI-generated: "You run breathwork retreats in nature. Weekend retreats with hiking + breathwork + vulnerable sharing circles. That is 3 of your top 5 experiences in one offer. Nobody else is doing exactly this combination."

This is NOT an afterthought. It is the most valuable thing the Role Explorer produces. Individual roles are commodities. The combination is the competitive advantage.

**She taps "Add as a quest"**, which creates a new quest in the quest board.

---

## Component Architecture

### New files

| File | Purpose |
|------|---------|
| `src/data/domeToSocMapping.js` | Thin mapping: dome node IDs to 1-3 SOC codes (~100 entries) |
| `src/lib/experienceLabelLookup.js` | Utility: `getExperienceLabel(nodeId)` for label-based lookups |
| `src/lib/roleMultiplicationEngine.js` | Runtime composition, matching, and scoring logic |
| `src/components/direction/RoleExplorer.jsx` | The Direction Bridge card UI |
| `src/components/direction/RoleExplorer.css` | Styles |
| `supabase/functions/suggest-roles/index.ts` | AI personalisation + combination generation |

### Modified files

| File | Change |
|------|--------|
| `src/components/direction/DirectionSection.jsx` | Add roleExplorer to CARDS array |
| `src/lib/directionEngine.js` | Add `getVibeRiseExperiences()` and `getMoneyModelPreference()` helpers |
| `src/components/direction/MoneyModelCard.jsx` | Optionally read chosen roles to personalise model suggestions |

### Key dependency

The Role Explorer card reads data from Cards 1-3 (life story, problems, skills). It does NOT require the Money Model card to be completed first. This means the Direction Bridge card ordering becomes:

```
1. Life Map Review    ─┐
2. Problem Motivation  │ sequential (must complete in order)
3. Multiplication      │
4. Role Explorer      ─┘
5. Money Model        ─┐ unlocked after 1-4 done
6. First Income       ─┘
```

---

## Implementation Plan

### Sprint 1: Data mapping + utilities (no UI)

1. Build `src/data/domeToSocMapping.js`. For each of the ~94 EXPERIENCE_ACTIVITIES nodes, find the closest 1-3 O*NET codes from `occupationEducation.json`. Leave empty arrays for experiences with no match.
2. Build `src/lib/experienceLabelLookup.js` with `getExperienceLabel(nodeId)`.
3. Add `relevantSkills` tags to `experienceIndustryMap.json` entries (which PlaySkill fits each experience's example roles).
4. Manual review: verify SOC mappings make sense for the top 20 most-rated experiences.

### Sprint 2: Engine logic (no UI)

1. Build `roleMultiplicationEngine.js` with `findMatchingRoles()` (runtime composition) and `calculateMatchScore()` (with want_paid as 25pt signal)
2. Add `getVibeRiseExperiences()` to `directionEngine.js`, including `want_paid` in the returned objects
3. Write unit tests: given mock user data, verify correct roles are returned and scored
4. Test edge cases: user with no skill XP, user with only 1 dome experience, user with no model preference, user with want_paid on 3 experiences

### Sprint 3: UI card

1. Build `RoleExplorer.jsx` with the 3-tier layout (start now / build toward / dream big)
2. Screen 1: role list with gate tiers. Screen 2: "Your Unique Position" combination (shown after picking 2+ roles, this is the main event)
3. Wire into `DirectionSection.jsx` as Card 4
4. Save chosen roles to `direction_reveals`
5. Dark theme, bioluminescent styling consistent with `/7-day-challenge`

### Sprint 4: AI enrichment

1. Build `suggest-roles` edge function
2. After data-driven results load, call edge function for personalised role descriptions
3. Build the "Your Unique Position" combination generator. When user picks 2+ roles, call the edge function to generate their category-of-one combination. This is the headline feature.
4. Build gap-filling: for experiences with no SOC mapping and no example roles, AI generates suggestions
5. Wire chosen roles into MoneyModelCard for personalised model suggestions

---

## Open Questions

1. **How many roles should a user pick?** Suggested: 1-3. More than 3 dilutes focus. Fewer than 1 means the engine did not find a good match (trigger AI fallback).

2. **Should gate = hard roles even be shown?** They could discourage. But hiding them removes information. Recommendation: show them collapsed/grey, clearly labelled, with a link to the none/soft alternatives.

3. **Should the engine factor in the user's current job?** If `quests.is_current_job = true`, the engine could boost roles adjacent to their current field. Deferred for V2.

4. **Should roles link to real job boards?** Deferred. Focus on internal quest creation first.

5. **How do we handle the content multiplier?** `experienceRevenueModels.js` says if the user has content creation rated Vibe Rise, `ad_sponsorship` unlocks for all experiences. The role engine should respect this: if the user loves making Reels AND surfing, "Surf Content Creator" should rank higher even if `creating` is not their top skill.

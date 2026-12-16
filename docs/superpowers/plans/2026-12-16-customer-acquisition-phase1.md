# Customer Acquisition Economics — Phase 1 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Create the acquisition benchmark data layer and surface "How others fill sessions" on Quest cards, so users see stage-appropriate channel recommendations for their life path.

**Architecture:** Static JSON benchmark file + config module maps quest experiences → industry → channels. QuestBoardCard gets a new collapsed section showing channel recommendations gated by hero stage. MCP tool exposes benchmarks for Claude Doc dashboard (Phase 2+).

**Tech Stack:** React 18, Supabase (read-only for hero stage via `user_stage_progress.current_journey_level`), existing data files (`economicCrosswalk.json`, `experiencePricing.js`, `domeDimensions.js`), CSS custom properties from `theme-tokens.css`

**Verified codebase facts (Dec 16):**
- Hero stage = `user_stage_progress.current_journey_level` (integer 0-12). Checked via `heroStageChecker.js` line 32.
- QuestBoardCard does NOT receive heroStage as a prop. LevelTab.jsx renders it at line 636 without passing stage. Must be added.
- `quest_experiences` rows have: `quest_id`, `user_id`, `label`, `status`, `sort_order`. NO `node_id` or `dome_id` field — experiences are created from AI-suggested project names, not dome node IDs.
- `economicCrosswalk.json` structure: `{ _meta, nodes: [ { dome_id, dome_branch, primary_naics, ... } ] }`. Field is `dome_id` NOT `dome_node_id`, and `dome_branch` NOT `branch`.
- `business_model` does NOT exist on quest objects. Economics Screen not built yet.
- App uses `@heroicons/react` for icons, NOT emojis (per icon replacement spec).

**Spec:** `docs/superpowers/specs/2026-12-16-customer-acquisition-economics-spec.md`
**Research:** `docs/research/customer-acquisition-benchmarks.md` (2,437 lines, 100+ graded sources)

## Global Constraints

- Never hardcode CSS colors — use `var()` from `theme-tokens.css`
- CSS scoped to parent class (`.quest-board-card .acquisition-channels {}`)
- No em dashes in user-facing copy
- Write so a 12-year-old would understand
- Bioluminescent dark theme on `/7-day-challenge` route
- Fixed bottom buttons: `max-width: 480px` + `env(safe-area-inset-bottom)`
- Import dimensions from `src/data/domeDimensions.js`, never redefine inline
- Import taxonomy lookups from `src/lib/wheelTaxonomy.js`

---

### Task 1: Create `customerAcquisitionBenchmarks.json`

**Files:**
- Create: `src/data/customerAcquisitionBenchmarks.json`

**Interfaces:**
- Consumes: Research doc at `docs/research/customer-acquisition-benchmarks.md` (Sections 1-21)
- Produces: `benchmarks[productType][channel]` — object with `cpc`, `cpa`, `cvr`, `roas`, `grade`, `source`, `notes` per channel per product type. Also `benchmarks._meta` with grading scale and last-updated date.

**Structure:**

- [ ] **Step 1: Create the JSON file with product type keys**

```json
// src/data/customerAcquisitionBenchmarks.json
{
  "_meta": {
    "version": "1.0.0",
    "lastUpdated": "2026-12-16",
    "gradingScale": {
      "A": "Government/institutional, n>10,000",
      "B": "Large surveys n>1,000, platform-published",
      "C": "Aggregated platform data, n=100-1,000",
      "D": "Small surveys n<100, blog posts",
      "E": "Anecdotal, estimated, outdated 3+ years",
      "F": "Unverifiable or conflict of interest"
    }
  },
  "oneToOneService": {
    "label": "1:1 Service (coaching, consulting, therapy)",
    "channels": {
      "referrals": {
        "effectiveness": 0.46,
        "effectivenessLabel": "46% of wellness businesses cite as most effective",
        "effectivenessSource": "Mindbody 2025, n=1,421",
        "grade": "B",
        "costType": "free",
        "notes": "Referred clients have 16-25% higher LTV (Schmitt/Wharton, n=10,000). 72% of clients never asked for referral (Hinge, n=523)."
      },
      "instagramOrganic": {
        "effectiveness": 0.63,
        "effectivenessLabel": "63% cite Instagram as most effective marketing channel",
        "effectivenessSource": "Mindbody 2025, n=1,421",
        "grade": "B",
        "costType": "free",
        "reachPerPost": "41,700 wellness avg (lowest of all industries)",
        "effectivenessRate": "12.4% (above 11.6% all-industry avg)",
        "notes": "Wellness content is effective per impression but has lowest reach. Problem is distribution, not quality."
      },
      "googleLocalSeo": {
        "effectiveness": 0.42,
        "effectivenessLabel": "42% cite Google/SEO as effective",
        "effectivenessSource": "Mindbody 2025, n=1,421",
        "grade": "B",
        "costType": "free",
        "localSearchVolume": "Life coach near me: 14,800/mo; Therapist near me: 368,000-550,000/mo",
        "reviewsForThreePack": "20-30 for professional services",
        "notes": "29.4% of healthcare leads come from local search (single largest channel)."
      },
      "email": {
        "effectiveness": 0.21,
        "effectivenessLabel": "21% cite email as effective",
        "effectivenessSource": "Mindbody 2025, n=1,421",
        "grade": "B",
        "costType": "free",
        "openRate": "48.07% for coaching (above avg)",
        "automatedVsBroadcast": "3.4x higher conversion for automated sequences",
        "notes": "Welcome sequence to discovery call: 3-8% within 30 days."
      },
      "metaAds": {
        "effectiveness": 0.08,
        "effectivenessLabel": "Only 8% cite paid ads as most effective",
        "effectivenessSource": "Mindbody 2025, n=1,421",
        "grade": "B",
        "costType": "paid",
        "cpc": { "low": 0.36, "median": 0.62, "high": 0.75, "source": "Madgicx Oct 2026", "grade": "C" },
        "cpm": { "low": 4.27, "median": 15.64, "high": 26.60, "source": "Madgicx Oct 2026", "grade": "C" },
        "ctr": { "low": 0.0122, "median": 0.0297, "high": 0.05, "source": "Madgicx Oct 2026", "grade": "C" },
        "cpaCoaching": { "low": 80, "median": 250, "high": 1000, "source": "AdCow $190K spend", "grade": "D" },
        "roasWellness": { "value": 2.8, "source": "Benchmarketing.org", "grade": "C" },
        "minimumViableBudget": 300,
        "notes": "Viable at $300/mo for local coaches (30-37 leads at $8-10 CPL). Full click-to-client rate: 0.6-0.8% median."
      },
      "events": {
        "effectiveness": null,
        "effectivenessLabel": "Not separately measured in Mindbody survey",
        "grade": "A-",
        "costType": "low",
        "showUpRatePaid": 0.78,
        "showUpRateFree": 0.63,
        "conversionDefault": 0.20,
        "showUpSource": "Eventtia, n=11,709 events",
        "notes": "Workshop to paid conversion: 15-25% (Grade D, practitioner estimates). Up to 60% of sales happen in follow-up, not live."
      }
    },
    "industrySpecific": {
      "coaching": {
        "channelMix": { "referrals": 0.41, "networking": 0.27, "websiteSeo": 0.12, "social": 0.09, "paidAds": 0.04 },
        "channelMixSource": "ICF 2023 (secondary citation)",
        "channelMixGrade": "C",
        "acquisitionIsTopChallenge": 0.64,
        "acquisitionSource": "ICF 2025, n=10,035",
        "nonBillableTimeRatio": 0.65,
        "nonBillableSource": "ICF 2025 (coaches recover 35% of hourly rate as actual income)",
        "nonBillableGrade": "A"
      },
      "healthWellness": {
        "channelMix": { "instagram": 0.63, "wordOfMouth": 0.46, "facebook": 0.42, "googleSeo": 0.42, "email": 0.21, "paidAds": 0.08, "tiktok": 0.07 },
        "channelMixSource": "Mindbody 2025, n=1,421",
        "channelMixGrade": "B"
      }
    },
    "clv": {
      "singleProgram": { "low": 2000, "high": 4000, "grade": "D" },
      "longTermRetainer": { "low": 8000, "high": 15000, "grade": "D" },
      "cacBenchmark": { "paidAds": { "low": 200, "high": 500 }, "referral": { "low": 50, "high": 150 }, "grade": "D" },
      "paybackMonths": { "low": 1, "high": 3, "grade": "D" },
      "clvCacRatio": { "low": 5, "high": 8 }
    }
  }
}
```

This shows the structure for ONE product type. The full file will have all 8 Round 1 product types with this structure. I'll extract each product type's data from the research doc sections.

- [ ] **Step 2: Populate remaining 7 product types**

Using the same structure, populate:
- `oneManyService` — classes, workshops, group sessions
- `groupProgram` — cohort-based, 4-8 weeks
- `membership` — recurring community
- `selfPacedCourse` — automated delivery
- `digitalProduct` — ebook, template, toolkit
- `physicalProduct` — ecommerce
- `contentMedia` — podcast, newsletter, YouTube

Pull every number from the research doc (Sections 1-21). Every field must have a `grade` and `source`. If no data exists for a channel x product type combination, set `effectiveness: null` with `notes: "No data found"`.

- [ ] **Step 3: Add industry overlay data**

Add an `industries` top-level key with per-industry channel effectiveness data for industries beyond coaching/wellness:

```json
{
  "industries": {
    "coaching": { /* from ICF */ },
    "wellnessStudio": { /* from Mindbody */ },
    "creativeFreelance": { /* from Zenfolio/The Knot */ },
    "travelTours": { /* from ATTA/Viator */ },
    "foodExperience": { /* from Toast */ },
    "djingMusic": { /* from Pete Tong/IMS */ },
    "retreatLeader": { /* from Retreat Guru */ },
    "psychedelic": { /* from clinic marketing data */ },
    "communityBuilder": { /* from Circle */ },
    "contentCreator": { /* from CreatorIQ/HypeAuditor */ }
  }
}
```

Each industry entry has: `channelMix` (which channels, what %), `channelMixSource`, `channelMixGrade`, and any industry-specific metrics (e.g., OTA commissions for travel, platform fees for community).

- [ ] **Step 4: Validate JSON is parseable**

```bash
node -e "const d = require('./src/data/customerAcquisitionBenchmarks.json'); console.log(Object.keys(d).length, 'top-level keys'); console.log(Object.keys(d.oneToOneService.channels).length, 'channels for 1:1 service')"
```

Expected: `10 top-level keys` (8 product types + industries + _meta), `6 channels for 1:1 service`

- [ ] **Step 5: Commit**

```bash
git add src/data/customerAcquisitionBenchmarks.json
git commit -m "feat: add customer acquisition benchmarks JSON (100+ graded sources, 8 product types, 10 industries)"
```

---

### Task 2: Create `acquisitionConfig.js`

**Files:**
- Create: `src/data/acquisitionConfig.js`

**Interfaces:**
- Consumes: `heroStageChecker.js` stage numbers (7-12), `economicCrosswalk.json` dome-to-NAICS mapping
- Produces: `getUnlockedChannels(heroStage)` → array of channel keys. `getIndustryForQuest(questExperiences, crosswalk)` → industry key. `CHANNEL_DISPLAY_ORDER` constant. `CHANNEL_LABELS` constant. `LOCKED_CHANNEL_MESSAGES` constant.

- [ ] **Step 1: Create the config file with channel unlock map**

```javascript
// src/data/acquisitionConfig.js

/**
 * Acquisition channel configuration.
 * Maps hero stages to unlocked channels, provides display labels,
 * and routes quest experiences to industry-specific benchmarks.
 *
 * Related: docs/superpowers/specs/2026-12-16-customer-acquisition-economics-spec.md
 */

// Hero stage → unlocked acquisition channels
// Based on spec: Stage 7 = referrals only → Stage 11 = all channels
export const CHANNEL_UNLOCK_MAP = {
  7:  ['referrals'],
  8:  ['referrals', 'instagramOrganic', 'googleLocalSeo'],
  9:  ['referrals', 'instagramOrganic', 'googleLocalSeo', 'email', 'events', 'marketplaces'],
  10: ['referrals', 'instagramOrganic', 'googleLocalSeo', 'email', 'events', 'marketplaces', 'metaAds', 'googleAds'],
  11: ['referrals', 'instagramOrganic', 'googleLocalSeo', 'email', 'events', 'marketplaces', 'metaAds', 'googleAds', 'coldOutreach', 'partnerships'],
  12: ['referrals', 'instagramOrganic', 'googleLocalSeo', 'email', 'events', 'marketplaces', 'metaAds', 'googleAds', 'coldOutreach', 'partnerships'],
}

export const CHANNEL_DISPLAY_ORDER = [
  'referrals', 'instagramOrganic', 'googleLocalSeo', 'email',
  'events', 'marketplaces', 'metaAds', 'googleAds', 'coldOutreach', 'partnerships'
]

export const CHANNEL_LABELS = {
  referrals: 'Referrals',
  instagramOrganic: 'Instagram (organic)',
  googleLocalSeo: 'Google / Local SEO',
  email: 'Email',
  events: 'Events / Workshops',
  marketplaces: 'Marketplace Platforms',
  metaAds: 'Paid Ads (Meta)',
  googleAds: 'Paid Ads (Google)',
  coldOutreach: 'Cold Outreach',
  partnerships: 'Partnerships',
}

export const LOCKED_CHANNEL_MESSAGES = {
  metaAds: 'Unlocks at Stage 10. Focus on referrals and content first. Only 8% of wellness businesses use paid ads as their primary channel.',
  googleAds: 'Unlocks at Stage 10. Build your organic presence first.',
  coldOutreach: 'Unlocks at Stage 11. Best for B2B services above $3K deal size.',
  partnerships: 'Unlocks at Stage 11. Build your audience first, then collaborate.',
  email: 'Unlocks at Stage 9. Start collecting emails once you have paying clients.',
  events: 'Unlocks at Stage 9. Host your first free workshop to test your offer.',
  marketplaces: 'Unlocks at Stage 9. List on platforms where your audience already searches.',
}

/**
 * Returns array of unlocked channel keys for a given hero stage.
 * Stages below 7 get no channels (pre-income).
 */
export function getUnlockedChannels(heroStage) {
  if (heroStage < 7) return []
  const stage = Math.min(heroStage, 12)
  return CHANNEL_UNLOCK_MAP[stage] || []
}

/**
 * Maps a quest's experiences to the best-matching industry key.
 *
 * IMPORTANT: quest_experiences rows do NOT have dome node IDs — they have
 * AI-generated project labels (e.g., "Silent Disco Events", "Breathwork Journey").
 * We use keyword matching on the label to infer industry, since there's no
 * direct dome_id on quest_experiences.
 *
 * If the quest has a `branch` field (text[]), that's more reliable.
 *
 * @param {Object} quest - Quest object (may have `branch` text[] field)
 * @param {Array} questExperiences - From quest_experiences table (have `label` field)
 * @returns {string} Industry key matching customerAcquisitionBenchmarks.json industries
 */

// Quest branch values → industry mapping
// quests.branch is a text[] set during ChooseQuestsFlow
const BRANCH_TO_INDUSTRY = {
  'movement': 'wellnessStudio',
  'bonds': 'coaching',
  'healing': 'coaching',
  'story': 'contentCreator',
  'play': 'wellnessStudio',
  'nourishment': 'foodExperience',
  'sleep': 'coaching',
  'fire': null,
  'status': 'contentCreator',
  'shelter': null,
}

// Keyword patterns in quest_experience labels → industry
// Used as fallback when quest.branch is not set
const LABEL_INDUSTRY_PATTERNS = [
  { pattern: /dj|silent disco|club|rave|music event/i, industry: 'djingMusic' },
  { pattern: /retreat|ceremony|sacred/i, industry: 'retreatLeader' },
  { pattern: /surf|climb|hik|trek|adventure|outdoor|ski|dive/i, industry: 'travelTours' },
  { pattern: /tour|travel|guide|excursion/i, industry: 'travelTours' },
  { pattern: /psychedelic|psilocybin|ketamine|plant medicine|ayahuasca/i, industry: 'psychedelic' },
  { pattern: /cook|supper|food|farm.to.table|bak/i, industry: 'foodExperience' },
  { pattern: /community|co.?living|circle|membership/i, industry: 'communityBuilder' },
  { pattern: /photo|design|video|film|creative/i, industry: 'creativeFreelance' },
  { pattern: /content|youtube|podcast|newsletter|tiktok|instagram/i, industry: 'contentCreator' },
  { pattern: /yoga|pilates|fitness|gym|crossfit|bootcamp/i, industry: 'wellnessStudio' },
  { pattern: /breath|sound.?bath|reiki|healing|energy|somatic/i, industry: 'coaching' },
  { pattern: /coach|consult|mentor|therap/i, industry: 'coaching' },
]

export function getIndustryForQuest(quest, questExperiences) {
  // 1. Try quest.branch first (most reliable — set during ChooseQuestsFlow)
  const branches = quest?.branch // text[] e.g. ['movement', 'healing']
  if (branches && branches.length > 0) {
    const votes = {}
    for (const b of branches) {
      const ind = BRANCH_TO_INDUSTRY[b.toLowerCase()]
      if (ind) votes[ind] = (votes[ind] || 0) + 1
    }
    const sorted = Object.entries(votes).sort((a, b) => b[1] - a[1])
    if (sorted.length > 0) return sorted[0][0]
  }

  // 2. Fall back to keyword matching on experience labels
  if (questExperiences && questExperiences.length > 0) {
    const votes = {}
    for (const exp of questExperiences) {
      const label = exp.label || ''
      for (const { pattern, industry } of LABEL_INDUSTRY_PATTERNS) {
        if (pattern.test(label)) {
          votes[industry] = (votes[industry] || 0) + 1
          break // first match wins per experience
        }
      }
    }
    const sorted = Object.entries(votes).sort((a, b) => b[1] - a[1])
    if (sorted.length > 0) return sorted[0][0]
  }

  // 3. Default
  return 'coaching'
}
```

- [ ] **Step 2: Verify imports work**

```bash
node -e "
const { getUnlockedChannels, getIndustryForQuest, CHANNEL_LABELS } = require('./src/data/acquisitionConfig.js');
console.log('Stage 7:', getUnlockedChannels(7));
console.log('Stage 10:', getUnlockedChannels(10));
console.log('Labels:', Object.keys(CHANNEL_LABELS).length);
console.log('Industry (no quest):', getIndustryForQuest(null, []));
console.log('Industry (yoga quest):', getIndustryForQuest({ branch: ['movement'] }, []));
console.log('Industry (retreat label):', getIndustryForQuest(null, [{ label: 'Breathwork Retreat' }]));
"
```

Expected: Stage 7 = `['referrals']`, Stage 10 = 8 channels, 10 labels, default industry = `coaching`, yoga = `wellnessStudio`, retreat label = `retreatLeader`

- [ ] **Step 3: Commit**

```bash
git add src/data/acquisitionConfig.js
git commit -m "feat: add acquisition config — channel unlock map, industry routing, display labels"
```

---

### Task 3: Create `AcquisitionChannels` component

**Files:**
- Create: `src/components/AcquisitionChannels.jsx`
- Create: `src/styles/acquisition-channels.css`

**Interfaces:**
- Consumes: `getUnlockedChannels(stage)`, `getIndustryForQuest(quest, experiences)`, `CHANNEL_LABELS`, `LOCKED_CHANNEL_MESSAGES`, `CHANNEL_DISPLAY_ORDER` from Task 2. `customerAcquisitionBenchmarks.json` from Task 1. `@heroicons/react/24/solid` for icons.
- Produces: `<AcquisitionChannels quest={quest} experiences={[]} heroStage={n} productType="oneToOneService" />` — renders the "How others fill sessions" section.

- [ ] **Step 1: Create the CSS file**

```css
/* src/styles/acquisition-channels.css */

.acquisition-channels {
  margin-top: 12px;
  border-top: 1px solid var(--border-light);
  padding-top: 12px;
}

.acquisition-channels__header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  cursor: pointer;
  padding: 8px 0;
}

.acquisition-channels__title {
  font-size: 13px;
  font-weight: 600;
  color: var(--text-secondary);
  letter-spacing: 0.03em;
  text-transform: uppercase;
}

.acquisition-channels__toggle {
  font-size: 12px;
  color: var(--text-muted);
  transition: transform 0.2s ease;
}

.acquisition-channels__toggle.open {
  transform: rotate(180deg);
}

.acquisition-channels__list {
  display: flex;
  flex-direction: column;
  gap: 8px;
  padding-top: 8px;
}

.acquisition-channels__item {
  display: flex;
  align-items: flex-start;
  gap: 10px;
  padding: 10px 12px;
  border-radius: 10px;
  background: var(--bg-muted);
}

.acquisition-channels__item.locked {
  opacity: 0.5;
}

.acquisition-channels__icon {
  font-size: 16px;
  margin-top: 2px;
  flex-shrink: 0;
}

.acquisition-channels__content {
  flex: 1;
  min-width: 0;
}

.acquisition-channels__name {
  font-size: 14px;
  font-weight: 600;
  color: var(--text-primary);
}

.acquisition-channels__detail {
  font-size: 12px;
  color: var(--text-secondary);
  margin-top: 2px;
  line-height: 1.4;
}

.acquisition-channels__locked-msg {
  font-size: 11px;
  color: var(--text-muted);
  font-style: italic;
  margin-top: 4px;
}

.acquisition-channels__source {
  font-size: 10px;
  color: var(--text-faint);
  margin-top: 6px;
}
```

- [ ] **Step 2: Create the component**

```jsx
// src/components/AcquisitionChannels.jsx
import { useState, useMemo } from 'react'
import benchmarks from '../data/customerAcquisitionBenchmarks.json'
import {
  getUnlockedChannels,
  getIndustryForQuest,
  CHANNEL_LABELS,
  CHANNEL_DISPLAY_ORDER,
  LOCKED_CHANNEL_MESSAGES,
} from '../data/acquisitionConfig'
import {
  UserGroupIcon, DevicePhoneMobileIcon, MagnifyingGlassIcon,
  EnvelopeIcon, CalendarDaysIcon, BuildingStorefrontIcon,
  CurrencyDollarIcon, LockClosedIcon, MegaphoneIcon, HandRaisedIcon,
} from '@heroicons/react/24/solid'
import '../styles/acquisition-channels.css'

const CHANNEL_ICONS = {
  referrals: UserGroupIcon,
  instagramOrganic: DevicePhoneMobileIcon,
  googleLocalSeo: MagnifyingGlassIcon,
  email: EnvelopeIcon,
  events: CalendarDaysIcon,
  marketplaces: BuildingStorefrontIcon,
  metaAds: CurrencyDollarIcon,
  googleAds: CurrencyDollarIcon,
  coldOutreach: MegaphoneIcon,
  partnerships: HandRaisedIcon,
}

export default function AcquisitionChannels({
  quest = null,
  experiences = [],
  heroStage = 7,
  productType = 'oneToOneService',
}) {
  const [expanded, setExpanded] = useState(false)

  const unlocked = useMemo(() => getUnlockedChannels(heroStage), [heroStage])
  const industry = useMemo(
    () => getIndustryForQuest(quest, experiences),
    [quest, experiences]
  )

  // Get product-type benchmarks
  const productBenchmarks = benchmarks[productType]?.channels || {}

  // Get industry-specific channel mix if available
  const industryData = benchmarks.industries?.[industry] || null

  // Build channel list: unlocked first (sorted by effectiveness), then locked
  const channels = useMemo(() => {
    const items = CHANNEL_DISPLAY_ORDER.map(key => {
      const isUnlocked = unlocked.includes(key)
      const channelData = productBenchmarks[key]
      const effectiveness = channelData?.effectiveness
      const industryEffectiveness = industryData?.channelMix?.[key]

      return {
        key,
        label: CHANNEL_LABELS[key],
        isUnlocked,
        effectiveness: industryEffectiveness || effectiveness,
        effectivenessLabel: channelData?.effectivenessLabel,
        effectivenessSource: channelData?.effectivenessSource,
        grade: channelData?.grade,
        costType: channelData?.costType,
        notes: channelData?.notes,
        lockedMessage: LOCKED_CHANNEL_MESSAGES[key],
      }
    })

    // Sort: unlocked first (by effectiveness desc), then locked
    const unlockedItems = items
      .filter(i => i.isUnlocked)
      .sort((a, b) => (b.effectiveness || 0) - (a.effectiveness || 0))
    const lockedItems = items.filter(i => !i.isUnlocked)

    return [...unlockedItems, ...lockedItems]
  }, [unlocked, productBenchmarks, industryData])

  // Don't render if no channels at all (pre-stage-7)
  if (channels.length === 0) return null

  const unlockedCount = channels.filter(c => c.isUnlocked).length

  return (
    <div className="acquisition-channels">
      <div
        className="acquisition-channels__header"
        onClick={() => setExpanded(!expanded)}
      >
        <span className="acquisition-channels__title">
          How others fill sessions ({unlockedCount} channels)
        </span>
        <span className={`acquisition-channels__toggle ${expanded ? 'open' : ''}`}>
          &#9660;
        </span>
      </div>

      {expanded && (
        <div className="acquisition-channels__list">
          {channels.map(ch => (
            <div
              key={ch.key}
              className={`acquisition-channels__item ${ch.isUnlocked ? '' : 'locked'}`}
            >
              <span className="acquisition-channels__icon">
                {ch.isUnlocked
                  ? (() => { const Icon = CHANNEL_ICONS[ch.key]; return Icon ? <Icon style={{ width: 16, height: 16 }} /> : null })()
                  : <LockClosedIcon style={{ width: 14, height: 14, color: 'var(--text-muted)' }} />
                }
              </span>
              <div className="acquisition-channels__content">
                <div className="acquisition-channels__name">
                  {ch.label}
                  {ch.costType === 'free' && (
                    <span style={{ color: 'var(--color-success)', fontSize: 11, marginLeft: 6 }}>
                      free
                    </span>
                  )}
                  {ch.costType === 'paid' && (
                    <span style={{ color: 'var(--text-muted)', fontSize: 11, marginLeft: 6 }}>
                      paid
                    </span>
                  )}
                </div>
                {ch.isUnlocked && ch.effectivenessLabel && (
                  <div className="acquisition-channels__detail">
                    {ch.effectivenessLabel}
                  </div>
                )}
                {!ch.isUnlocked && ch.lockedMessage && (
                  <div className="acquisition-channels__locked-msg">
                    {ch.lockedMessage}
                  </div>
                )}
                {ch.isUnlocked && ch.effectivenessSource && (
                  <div className="acquisition-channels__source">
                    Source: {ch.effectivenessSource} (Grade {ch.grade})
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
```

- [ ] **Step 3: Verify component renders in isolation**

Temporarily import in any page to verify it renders without errors:

```bash
npm run dev
```

Navigate to a page, add `<AcquisitionChannels heroStage={9} productType="oneToOneService" />` temporarily, verify it renders the channel list with 6 unlocked channels at stage 9.

- [ ] **Step 4: Commit**

```bash
git add src/components/AcquisitionChannels.jsx src/styles/acquisition-channels.css
git commit -m "feat: AcquisitionChannels component — stage-gated channel recommendations with industry routing"
```

---

### Task 4: Wire into QuestBoardCard

**Files:**
- Modify: `src/components/QuestBoardCard.jsx`

**Interfaces:**
- Consumes: `<AcquisitionChannels>` from Task 3. User's hero stage from `user_stage_progress` (already loaded in parent). Quest experiences from `quest_experiences` (already loaded as `experiences` prop).
- Produces: Quest card now shows "How others fill sessions" section when expanded and hero stage >= 7.

- [ ] **Step 1: Read QuestBoardCard.jsx to find the insertion point**

Read the component. Find where the expanded body renders after the project cards / completed tasks section. The AcquisitionChannels component goes at the bottom of the expanded card body, after all project/task content.

- [ ] **Step 2: Add heroStage prop to QuestBoardCard and pass from LevelTab**

QuestBoardCard does NOT currently receive heroStage. Two changes needed:

**In LevelTab.jsx (~line 636):** The hero stage is available as `currentLevel` (from the level navigation state) or needs to be fetched. Add it to the QuestBoardCard render:

First, check what `currentLevel` represents in LevelTab. If it's the zone assessment level (1-8), it's NOT the hero stage. The hero stage is `current_journey_level` from `user_stage_progress`. LevelTab already queries this table at line 577.

Add a state variable at the top of LevelTab if not present:
```javascript
const [heroStage, setHeroStage] = useState(0)
```

In the existing `user_stage_progress` query (around line 577), capture the value:
```javascript
// Add to existing useEffect that queries user_stage_progress
const { data: stageData } = await supabase
  .from('user_stage_progress')
  .select('current_journey_level')
  .eq('user_id', userId)
  .maybeSingle()
setHeroStage(stageData?.current_journey_level || 0)
```

Then pass to QuestBoardCard at line 636:
```jsx
<QuestBoardCard
  key={q.id}
  quest={q}
  tasks={questTasks[q.id] || []}
  experiences={questExperiences[q.id] || []}
  userId={userId}
  heroStage={heroStage}
  onUpdate={() => { loadQuests(); onRefreshPoints?.() }}
  weeklyFocusId={weeklyFocusId}
  onPickWeeklyFocus={saveWeeklyFocus}
  radarProgress={radarProgress[q.id] || null}
  radarAliveness={radarAliveness[q.id] || null}
/>
```

- [ ] **Step 3: Import and render AcquisitionChannels in QuestBoardCard**

At the top of QuestBoardCard.jsx, add:
```javascript
import AcquisitionChannels from './AcquisitionChannels'
```

Add `heroStage = 0` to the destructured props:
```javascript
export default function QuestBoardCard({
  quest,
  tasks,
  experiences = [],
  userId,
  heroStage = 0,  // <-- add this
  onUpdate,
  // ... rest of existing props
})
```

In the expanded body, after the last existing section (completed tasks or add-challenge input), add:

```jsx
{/* Acquisition channels - shows how others fill sessions */}
{heroStage >= 7 && (
  <AcquisitionChannels
    quest={quest}
    experiences={experiences}
    heroStage={heroStage}
    productType="oneToOneService"
  />
)}
```

Note: `productType` is hardcoded to `oneToOneService` for now because the Economics Screen (which would set business_model on the quest) is not built yet. When Economics Screen ships, replace with `quest.business_model || 'oneToOneService'`.

- [ ] **Step 3: Test manually**

```bash
npm run dev
```

Navigate to `/7-day-challenge` → Paths tab. Find a quest card. Verify:
1. "How others fill sessions" header appears at bottom of expanded card
2. Clicking header expands/collapses the channel list
3. Channels are sorted by effectiveness (highest first)
4. Locked channels show greyed with lock icon and message
5. Free channels show green "free" label
6. Source citations appear below each channel

- [ ] **Step 4: Commit**

```bash
git add src/components/QuestBoardCard.jsx
git commit -m "feat: wire acquisition channels into quest card — stage-gated 'How others fill sessions'"
```

---

### Task 5: Build passes + visual polish

**Files:**
- Possibly modify: `src/styles/acquisition-channels.css` (dark theme adjustments)
- Possibly modify: `src/components/AcquisitionChannels.jsx` (edge cases)

**Interfaces:**
- Consumes: Everything from Tasks 1-4
- Produces: Production-ready feature passing build with no errors

- [ ] **Step 1: Run production build**

```bash
npm run build
```

Fix any build errors (missing imports, unused variables, etc.)

- [ ] **Step 2: Test edge cases**

Test these scenarios manually:
1. **New user (stage < 7):** No acquisition channels section should appear
2. **Stage 7 user:** Only "Referrals" channel shown
3. **Stage 10 user:** Meta Ads and Google Ads now unlocked
4. **Quest with no experiences:** Should fall back to 'coaching' industry default
5. **Quest with mixed experiences:** Industry should resolve to the dominant primal
6. **Dark theme:** Verify colors use CSS variables correctly on `/7-day-challenge`

- [ ] **Step 3: Fix any issues found**

Address visual/functional issues. Ensure CSS scoping (`.acquisition-channels .item` not bare `.item`).

- [ ] **Step 4: Final commit**

```bash
git add -A
git commit -m "fix: acquisition channels edge cases and dark theme polish"
```

---

## Deferred (not in this plan)

- **Economics Screen (4 questions):** The earning estimate calculation requires the Economics Screen to be built first. That's a separate plan.
- **MCP tools:** Exposing benchmarks via MCP for Claude Doc dashboard — Phase 2 plan.
- **Referral compounding system:** Phase 4 separate plan.
- **Acquisition tracking UX:** Phase 2 (Supabase table + "How did they find you?" flow).
- **Dome-integrated nudges:** Phase 3 (requires tracking data from Phase 2).
- **Non-billable time display:** Requires Economics Screen. Add to that plan.

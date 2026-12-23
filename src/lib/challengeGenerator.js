/**
 * Challenge Generator — merges career playbook actions + business-launch output
 * into one deduplicated, categorized, dimension-tagged task list.
 *
 * Categories: SETUP, BUILD, TEST, SYSTEM, MEASURE
 *
 * Deduplication rules (from merge brief):
 *   1. Career-specific wins over generic (same intent, more specificity)
 *   2. Business-launch adds what playbook misses (offer types, SparkToro, lead magnets, 3-loop scoring)
 *   3. Playbook adds what business-launch misses (career tools, pricing, failure patterns, education)
 *   4. SparkToro validates both (channel selection)
 *
 * Usage:
 *   import { generateChallenges } from './challengeGenerator'
 *   const challenges = generateChallenges({
 *     careerId: 'retreat-facilitator',
 *     transition: '0_to_1',
 *     businessLaunchOutput: { ... }, // optional, from /business-launch skill
 *     sparktoroChannels: ['reddit', 'instagram'], // optional
 *   })
 */

import { getPlaybook } from '../data/rungPlaybooks/index'
import { getSkillsForAction } from '../data/guruStackTriggerMap'

// ── Category classification ──

const SETUP_KEYWORDS = [
  'sign up', 'set up', 'create account', 'install', 'register',
  'get certified', 'certification', 'insurance', 'license',
  'equipment', 'tool', 'software', 'platform', 'website',
  'calendly', 'stripe', 'booking page', 'crm',
]

const TEST_KEYWORDS = [
  'run your first', 'test', 'pilot', 'trial', 'mvp',
  'pitch to', 'give to', 'ask', 'survey', 'interview',
  'pre-sell', 'pre-sale', 'validate',
]

const SYSTEM_KEYWORDS = [
  'weekly', 'monthly', 'daily', 'post day', 'rule of 100',
  'routine', 'cadence', 'recurring', 'track', 'measure',
  'follow-up', 'follow up', 'nurture', 'automate',
]

const MEASURE_KEYWORDS = [
  'count', 'how many', 'track', 'measure', 'score',
  'conversion', 'retention', 'revenue this', 'inquiries',
  'would you pay', 'feedback',
]

/**
 * Classify a challenge text into a category.
 * BUILD is the default for actions that don't match other categories.
 */
function classifyChallenge(text) {
  const lower = text.toLowerCase()

  if (SETUP_KEYWORDS.some(kw => lower.includes(kw))) return 'setup'
  if (MEASURE_KEYWORDS.some(kw => lower.includes(kw))) return 'measure'
  if (TEST_KEYWORDS.some(kw => lower.includes(kw))) return 'test'
  if (SYSTEM_KEYWORDS.some(kw => lower.includes(kw))) return 'system'
  return 'build'
}

// ── Deduplication ──

/**
 * Check if two challenge texts are semantically similar enough to deduplicate.
 * Uses keyword overlap heuristic — not perfect but good enough for structured data.
 */
function isSimilarIntent(textA, textB) {
  const wordsA = new Set(textA.toLowerCase().replace(/[^a-z0-9\s]/g, '').split(/\s+/).filter(w => w.length > 3))
  const wordsB = new Set(textB.toLowerCase().replace(/[^a-z0-9\s]/g, '').split(/\s+/).filter(w => w.length > 3))

  if (wordsA.size === 0 || wordsB.size === 0) return false

  let overlap = 0
  for (const w of wordsA) {
    if (wordsB.has(w)) overlap++
  }

  const smaller = Math.min(wordsA.size, wordsB.size)
  // If 50%+ of the smaller set's words appear in both, consider similar
  return overlap / smaller >= 0.5
}

// ── Business Launch template challenges ──
// These are the generic challenges the business-launch skill would output.
// Career-specific playbook actions replace these when they overlap.

const BUSINESS_LAUNCH_TEMPLATES = {
  setup: [
    { text: 'Sign up for your best acquisition channel', source: 'business_launch' },
    { text: 'Create email sequence for post-event follow-up', source: 'business_launch' },
  ],
  build: [
    { text: 'Draft your lead magnet headline', source: 'business_launch', suggestedSkills: ['hopkins-copywriter'] },
    { text: 'Write your offer pitch in 3 sentences', source: 'business_launch', suggestedSkills: ['hormozi-offers'] },
    { text: 'Design your attraction offer (free or cheap thing that gets strangers to try you)', source: 'business_launch', suggestedSkills: ['hormozi-offers'] },
  ],
  test: [
    { text: 'Pitch your offer to 1 real person', source: 'business_launch' },
    { text: 'Give your lead magnet to 5 people', source: 'business_launch' },
  ],
  system: [
    { text: 'Post day 1 of your Rule of 100', source: 'business_launch' },
    { text: 'Weekly check: did you say something that made the old way uncomfortable?', source: 'business_launch' },
  ],
  measure: [
    { text: 'Ask 5 people: would you pay for this?', source: 'business_launch' },
    { text: 'Track: how many inquiries this month?', source: 'business_launch' },
  ],
}

// ── Main generator ──

/**
 * Generate a merged, deduplicated, categorized challenge list.
 *
 * @param {object} options
 * @param {string} options.careerId - Career ID from career_paths.json
 * @param {string} [options.transition='0_to_1'] - Rung transition key
 * @param {object} [options.businessLaunchOutput] - Output from /business-launch skill (optional)
 * @param {string[]} [options.sparktoroChannels] - Validated channels from SparkToro (optional)
 * @returns {{ setup: Challenge[], build: Challenge[], test: Challenge[], system: Challenge[], measure: Challenge[] }}
 *
 * Challenge shape:
 *   { text, source, category, courage, suggestedSkills, sortOrder }
 */
export function generateChallenges({
  careerId,
  transition = '0_to_1',
  businessLaunchOutput = null,
  sparktoroChannels = null,
}) {
  const result = {
    setup: [],
    build: [],
    test: [],
    system: [],
    measure: [],
  }

  const playbook = getPlaybook(careerId)
  const trans = playbook?.rung_transitions?.[transition]

  // ── Step 1: Seed from playbook actions ──
  if (trans?.actions) {
    for (const action of trans.actions) {
      const text = typeof action === 'string' ? action : action.text
      if (!text) continue

      const courage = typeof action === 'object' ? action.courage : null
      const category = classifyChallenge(text)
      const skills = getSkillsForAction(text)

      result[category].push({
        text: truncateText(text),
        fullText: text,
        source: 'playbook',
        category,
        courage: courage || null,
        suggestedSkills: skills.map(s => s.skill),
        sortOrder: result[category].length,
      })
    }
  }

  // ── Step 2: Seed playbook tools as SETUP challenges ──
  if (trans?.tools) {
    for (const tool of trans.tools) {
      const name = tool.name || ''
      if (!name) continue

      const text = `Sign up for ${name}`
      const purpose = tool.purpose ? ` (${tool.purpose})` : ''
      const cost = tool.cost ? ` (${tool.cost})` : ''

      result.setup.push({
        text: truncateText(`${text}${purpose}${cost}`),
        fullText: `${text}${purpose}${cost}`,
        source: 'playbook',
        category: 'setup',
        courage: null,
        suggestedSkills: [],
        sortOrder: result.setup.length,
      })
    }
  }

  // ── Step 3: Seed playbook acquisition as SYSTEM challenges ──
  if (trans?.acquisition) {
    const acqItems = Array.isArray(trans.acquisition)
      ? trans.acquisition
      : (typeof trans.acquisition === 'object' ? Object.values(trans.acquisition).flat() : [])

    for (const item of acqItems) {
      const text = typeof item === 'string' ? item : (item.text || item.channel || '')
      if (!text) continue

      // SparkToro validation: if we have channels, skip playbook channels not validated
      if (sparktoroChannels && sparktoroChannels.length > 0) {
        const channelLower = text.toLowerCase()
        const isChannelClaim = ['instagram', 'reddit', 'facebook', 'linkedin', 'tiktok', 'youtube', 'twitter', 'pinterest']
          .some(ch => channelLower.includes(ch))
        if (isChannelClaim) {
          const validated = sparktoroChannels.some(sch => channelLower.includes(sch.toLowerCase()))
          if (!validated) continue // SparkToro says audience isn't here
        }
      }

      result.system.push({
        text: truncateText(text),
        fullText: text,
        source: 'playbook',
        category: 'system',
        courage: null,
        suggestedSkills: getSkillsForAction(text).map(s => s.skill),
        sortOrder: result.system.length,
      })
    }
  }

  // ── Step 4: Merge business-launch challenges ──
  // Use custom output if provided, otherwise use templates
  const blChallenges = businessLaunchOutput?.challenges || BUSINESS_LAUNCH_TEMPLATES

  for (const [category, items] of Object.entries(blChallenges)) {
    if (!result[category]) continue

    for (const item of items) {
      const text = typeof item === 'string' ? item : (item.text || '')
      if (!text) continue

      // Dedup rule 1: skip if a career-specific version exists
      const isDuplicate = result[category].some(
        existing => existing.source === 'playbook' && isSimilarIntent(existing.text, text)
      )
      if (isDuplicate) continue

      // Also check other categories for cross-category duplicates
      const crossDuplicate = Object.values(result).some(catItems =>
        catItems.some(existing => existing.source === 'playbook' && isSimilarIntent(existing.text, text))
      )
      if (crossDuplicate) continue

      const skills = item.suggestedSkills || getSkillsForAction(text).map(s => s.skill)

      result[category].push({
        text: truncateText(text),
        fullText: text,
        source: 'business_launch',
        category,
        courage: item.courage || null,
        suggestedSkills: skills,
        sortOrder: result[category].length,
      })
    }
  }

  // ── Step 5: Add SparkToro-specific channel challenges ──
  if (sparktoroChannels && sparktoroChannels.length > 0) {
    for (const channel of sparktoroChannels) {
      const channelText = `Post content on ${channel} (validated by audience data)`
      const alreadyHas = Object.values(result).some(catItems =>
        catItems.some(item => item.text.toLowerCase().includes(channel.toLowerCase()))
      )
      if (!alreadyHas) {
        result.system.push({
          text: channelText,
          fullText: channelText,
          source: 'sparktoro',
          category: 'system',
          courage: { people: 1, money: 0, business_commitment: 1 },
          suggestedSkills: getSkillsForAction(channelText).map(s => s.skill),
          sortOrder: result.system.length,
        })
      }
    }
  }

  return result
}

/**
 * Flatten the categorized challenge map into a sorted array.
 * Order: setup → build → test → system → measure
 */
export function flattenChallenges(challengeMap) {
  const order = ['setup', 'build', 'test', 'system', 'measure']
  const flat = []
  for (const cat of order) {
    const items = challengeMap[cat] || []
    for (const item of items) {
      flat.push(item)
    }
  }
  return flat
}

/**
 * Convert a challenge list into milestone_tasks upsert rows.
 * Used by ambitionService.seedPlaybookTasks to seed from the generator.
 */
export function challengesToTaskRows(challengeMap, milestoneId) {
  const flat = flattenChallenges(challengeMap)
  return flat.map((ch, i) => ({
    milestone_id: milestoneId,
    trunk_type: ch.category === 'setup' ? 'tools' : 'learning',
    label: ch.text.length > 80 ? ch.text.slice(0, 77) + '...' : ch.text,
    task_type: 'setup',
    gem_value: ch.category === 'setup' ? 5 : 8,
    sort_order: i,
    source: ch.source,
    challenge_category: ch.category,
    courage_tags: ch.courage || null,
    suggested_skills: ch.suggestedSkills?.length > 0 ? ch.suggestedSkills : null,
  }))
}

// ── Offer Score computation ──

/**
 * Compute the offer score from 6 pieces at tiers 0-4.
 * Pieces: Grand Slam, Attraction, Upsell, Downsell, Continuity, Lead Flow.
 * Score = sum / 24, normalized to 0-10.
 *
 * @param {object} pieces - { grandSlam: 0-4, attraction: 0-4, upsell: 0-4, downsell: 0-4, continuity: 0-4, leadFlow: 0-4 }
 * @returns {number} 0-10
 */
export function computeOfferScore(pieces) {
  const vals = [
    pieces.grandSlam || 0,
    pieces.attraction || 0,
    pieces.upsell || 0,
    pieces.downsell || 0,
    pieces.continuity || 0,
    pieces.leadFlow || 0,
  ]
  const sum = vals.reduce((a, b) => a + b, 0)
  return Math.round((sum / 24) * 10)
}

/**
 * Map offer piece labels to the learning task labels in MILESTONE_STARTERS.
 * Used to auto-compute offer score from milestone task completion state.
 */
export const OFFER_PIECE_LABELS = {
  grandSlam: 'Core offer with a price on it',
  attraction: 'Attraction offer',
  upsell: 'Upsell offer',
  downsell: 'Downsell offer',
  continuity: 'Continuity offer',
  leadFlow: 'Best customer acquisition channel identified',
}

/**
 * Compute offer score from milestone tasks (auto-detect tier from completion state).
 *
 * @stub — Currently assigns tier 1 for any completed task. Tiers 2-4 require
 * checking linked monopoly_move data (revenue, recurring status) which needs
 * a Supabase query. Full implementation deferred until offer loop is wired.
 *
 * Tier mapping (future):
 *   0 = Not started (task not completed)
 *   1 = Designed (task completed, no move)
 *   2 = Tested (move exists, no revenue)
 *   3 = Confirmed (move exists + revenue > 0)
 *   4 = Live (move exists + recurring revenue)
 */
export function computeOfferScoreFromTasks(learningTasks) {
  const pieces = {}
  for (const [pieceKey, label] of Object.entries(OFFER_PIECE_LABELS)) {
    const task = learningTasks.find(t => t.label === label)
    if (!task) {
      pieces[pieceKey] = 0
    } else if (!task.completed_at) {
      pieces[pieceKey] = 0
    } else {
      // Completed = at least "Designed" (tier 1). MoveCreator data upgrades this.
      pieces[pieceKey] = 1
    }
  }
  return computeOfferScore(pieces)
}

// ── Helpers ──

function truncateText(text, max = 120) {
  if (text.length <= max) return text
  // Truncate at sentence boundary if possible
  const truncated = text.slice(0, max)
  const lastPeriod = truncated.lastIndexOf('.')
  if (lastPeriod > max * 0.6) return truncated.slice(0, lastPeriod + 1)
  return truncated.slice(0, max - 3) + '...'
}

// ── Category display config ──

export const CHALLENGE_CATEGORIES = {
  setup: { label: 'Setup', icon: '🔧', description: 'Tools and accounts to get started' },
  build: { label: 'Build', icon: '🏗️', description: 'Create the core pieces of your business' },
  test: { label: 'Test', icon: '🧪', description: 'Try it with real people' },
  system: { label: 'System', icon: '🔄', description: 'Recurring actions that compound' },
  measure: { label: 'Measure', icon: '📊', description: 'Track what matters' },
}

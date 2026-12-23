/**
 * Guru Stack Trigger Map
 *
 * Connects career playbook actions to Guru Stack automation skills.
 * When a user reaches an action in their career playbook, this map
 * identifies which Guru Stack skill can help them execute it.
 *
 * Skills live at ~/.claude/skills/<skill-name>/
 * Playbook actions are {text, courage} objects in rungPlaybooks/*.json
 *
 * Usage:
 *   import { getSkillsForAction, getSkillsForTransition } from './guruStackTriggerMap'
 *   const skills = getSkillsForAction('Create a simple booking page and collect deposits')
 *   // => [{ skill: 'landing-page-copy', description: '...', ... }]
 */

// ---------------------------------------------------------------------------
// Keyword → Skill mapping
// ---------------------------------------------------------------------------

export const GURU_TRIGGER_MAP = [
  // --- Landing pages, booking pages, websites ---
  {
    keywords: ['landing page', 'booking page', 'sales page', 'offer page', 'simple page', 'personal site', 'portfolio site'],
    skill: 'landing-page-copy',
    description: 'Write landing page copy that converts visitors into buyers',
    rung_relevance: ['0_to_1', '1_to_2', '2_to_3'],
  },
  {
    keywords: ['sales page', 'long-form sales', 'sales letter'],
    skill: 'sales-page',
    description: 'Write a sales page using awareness diagnosis and story structure',
    rung_relevance: ['1_to_2', '2_to_3', '3_to_4'],
  },

  // --- Offer design, pricing, packaging ---
  {
    keywords: [
      'offer', 'package', 'pricing', 'price', 'VIP', 'premium tier', 'bundle',
      'three-tier', 'triple threat', 'coaching package', 'transformation journey',
      'productized', 'fixed-price offer', 'fixed price', 'tiered access',
      'annual membership', 'membership platform', 'retainer',
    ],
    skill: 'hormozi-offers',
    description: 'Design your offer structure, pricing tiers, bonuses, and guarantee',
    rung_relevance: ['0_to_1', '1_to_2', '2_to_3', '3_to_4', '4_to_5'],
  },
  {
    keywords: [
      'revenue model', 'upsell', 'downsell', 'continuity', 'recurring revenue',
      'maintenance plan', 'care plan', 'subscription', 'lifetime value',
      'revenue share', 'royalt', 'license fee', 'annual renewal',
    ],
    skill: 'hormozi-models',
    description: 'Design your revenue architecture: upsells, downsells, and recurring models',
    rung_relevance: ['1_to_2', '2_to_3', '4_to_5', '5_to_6'],
  },

  // --- Lead generation, client acquisition ---
  {
    keywords: [
      'lead magnet', 'free guide', 'free download', 'free resource', 'free workshop',
      'free webinar', 'free trial', 'free mini', 'free sample', 'waitlist',
      'acquisition', 'get your first client', 'find client', 'attract client',
      'warm outreach', 'outreach', 'cold email',
    ],
    skill: 'hormozi-leads',
    description: 'Build your lead generation system: magnets, outreach, and funnels',
    rung_relevance: ['0_to_1', '1_to_2', '2_to_3', '3_to_4'],
  },

  // --- Email sequences, newsletters, nurture ---
  {
    keywords: [
      'email list', 'email sequence', 'email campaign', 'welcome sequence',
      'nurture sequence', 'newsletter', 'email subscriber', 'email marketing',
      'mailing list', 'email nurture', 'automated sequence', 'drip',
      'What Happens Next', 'pre-retreat email', 'post-retreat email',
      'alumni email', 'launch sequence',
    ],
    skill: 'email-sequence',
    description: 'Write email sequences that nurture leads and drive sales',
    rung_relevance: ['0_to_1', '1_to_2', '2_to_3', '3_to_4', '4_to_5'],
  },

  // --- Sales copy, persuasion, messaging ---
  {
    keywords: [
      'write copy', 'sales copy', 'conversion copy', 'ad copy',
      'headline', 'pitch', 'one-line pitch', 'proposal',
      'testimonial', 'case study', 'before/after', 'results portfolio',
    ],
    skill: 'hopkins-copywriter',
    description: 'Write persuasive copy grounded in tested principles',
    rung_relevance: ['0_to_1', '1_to_2', '2_to_3', '3_to_4'],
  },

  // --- Positioning, niche, personal monopoly ---
  {
    keywords: [
      'niche', 'positioning', 'position yourself', 'specific person',
      'specific modality', 'personal monopoly', 'signature method',
      'named method', 'brand identity', 'brand name', 'your framework',
      'intellectual property', 'unique angle', 'differentiat',
    ],
    skill: 'godin-positioning',
    description: 'Define your positioning so the right people find you',
    rung_relevance: ['0_to_1', '1_to_2', '2_to_3'],
  },
  {
    keywords: [
      'category', 'category of one', 'category design',
      'personal monopoly', 'thought leader',
    ],
    skill: 'category',
    description: 'Design your category so you are the only option, not the best option',
    rung_relevance: ['2_to_3', '3_to_4', '4_to_5'],
  },

  // --- Story-based marketing ---
  {
    keywords: [
      'story', 'transformation story', 'brand story', 'narrative',
      'hero journey', 'participant story', 'client story',
      'before and after', 'origin story', 'signature experience',
    ],
    skill: 'miller-storybrand',
    description: 'Structure your marketing message as a story your audience sees themselves in',
    rung_relevance: ['1_to_2', '2_to_3', '3_to_4'],
  },

  // --- Persuasion triggers ---
  {
    keywords: [
      'scarcity', 'urgency', 'social proof', 'authority', 'trust',
      'commitment', 'reciprocity', 'persuasion', 'influence',
      'founding member', 'early-bird', 'early bird', 'limited',
    ],
    skill: 'cialdini-persuasion',
    description: 'Apply persuasion principles to your offer and marketing',
    rung_relevance: ['1_to_2', '2_to_3', '3_to_4', '4_to_5'],
  },

  // --- Awareness level diagnosis ---
  {
    keywords: [
      'awareness', 'audience awareness', 'market sophistication',
      'cold audience', 'warm audience', 'problem aware', 'solution aware',
      'unaware', 'most aware',
    ],
    skill: 'schwartz-awareness',
    description: 'Diagnose where your audience is on the awareness scale and write accordingly',
    rung_relevance: ['0_to_1', '1_to_2', '2_to_3', '3_to_4'],
  },

  // --- Content creation and strategy ---
  {
    keywords: [
      'content', 'YouTube', 'podcast', 'blog', 'documenting',
      'behind-the-scenes', 'short-form', 'Instagram Reel', 'TikTok',
      'YouTube channel', 'content series', 'content calendar',
      'repurpose', 'publish consistently', 'weekly upload',
    ],
    skill: 'social-content',
    description: 'Plan and write social media content that builds your audience',
    rung_relevance: ['2_to_3', '3_to_4', '4_to_5'],
  },

  // --- Ads and paid promotion ---
  {
    keywords: [
      'Meta ad', 'Facebook ad', 'Instagram ad', 'paid ad', 'paid promotion',
      'ad copy', 'ad variation', 'advertising', 'boost', 'sponsor',
      'paid media', 'retarget',
    ],
    skill: 'meta-ads',
    description: 'Create and manage Meta ads to fill your events, programs, or offers',
    rung_relevance: ['1_to_2', '2_to_3', '3_to_4'],
  },

  // --- SEO and organic discovery ---
  {
    keywords: [
      'SEO', 'search engine', 'Google rank', 'organic traffic',
      'keyword', 'search volume', 'discoverability',
    ],
    skill: 'seo',
    description: 'Optimise your content and pages to get found through search',
    rung_relevance: ['2_to_3', '3_to_4', '4_to_5'],
  },

  // --- Niche analysis and market validation ---
  {
    keywords: [
      'validate demand', 'market research', 'test demand', 'pre-sell',
      'pre-sale', 'survey', 'niche selection', 'niche market',
      'market segment', 'competition', 'competitive',
    ],
    skill: 'niche-analysis',
    description: 'Validate your niche and score the market opportunity',
    rung_relevance: ['0_to_1', '1_to_2', '2_to_3'],
  },

  // --- Negotiation ---
  {
    keywords: [
      'negotiate', 'negotiation', 'venue deal', 'venue relationship',
      'contract', 'agreement', 'deposit schedule', 'payment terms',
      'revenue-share', 'commission', 'split', 'guarantee',
    ],
    skill: 'voss-negotiation',
    description: 'Negotiate venue deals, contracts, and partnerships using tactical empathy',
    rung_relevance: ['0_to_1', '1_to_2', '2_to_3'],
  },

  // --- Course and certification creation ---
  {
    keywords: [
      'course', 'certification', 'train the', 'teacher training',
      'curriculum', 'teachable', 'kajabi', 'thinkific',
      'digital product', 'online course', 'self-paced',
      'cohort', 'mentorship program', 'swipe file', 'template pack',
    ],
    skill: 'hormozi-offers',
    description: 'Structure your course or certification as an irresistible offer',
    rung_relevance: ['3_to_4', '4_to_5', '5_to_6'],
  },

  // --- Business launch (comprehensive) ---
  {
    keywords: [
      'launch', 'business launch', 'go full-time', 'quit my job',
      'first revenue', 'startup cost',
    ],
    skill: 'business-launch',
    description: 'Build a complete launch plan from positioning through first revenue',
    rung_relevance: ['0_to_1'],
  },

  // --- Advertising copy (quick local one-off) ---
  {
    keywords: [
      'flyer', 'event flyer', 'promo material', 'marketing material',
      'graphic', 'print ad',
    ],
    skill: 'ogilvy-advertising',
    description: 'Write advertising that grabs attention and drives action',
    rung_relevance: ['0_to_1', '1_to_2', '2_to_3'],
  },

  // --- Referral programs ---
  {
    keywords: [
      'referral', 'refer a friend', 'word of mouth', 'alumni network',
      'bring a friend', 'referral incentive', 'referral program',
    ],
    skill: 'hormozi-leads',
    description: 'Design a referral system that turns clients into your sales team',
    rung_relevance: ['1_to_2', '2_to_3', '3_to_4', '4_to_5'],
  },

  // --- Writing for the web (articles, blogs, long-form) ---
  {
    keywords: [
      'blog post', 'article', 'long-form', 'writing online',
      'thought leadership', 'guest post',
    ],
    skill: 'writing-online',
    description: 'Write online articles and thought leadership that build authority',
    rung_relevance: ['3_to_4', '4_to_5'],
  },

  // --- Leverage audit (scaling decisions) ---
  {
    keywords: [
      'hire', 'first hire', 'subcontract', 'delegate', 'team',
      'agency', 'scale', 'scaling', 'leverage', 'systemiz', 'systemis',
      'SOP', 'operating procedure', 'documented process',
    ],
    skill: 'leverage-audit',
    description: 'Audit where to apply leverage: who to hire, what to automate, what to cut',
    rung_relevance: ['4_to_5', '5_to_6'],
  },

  // --- Landing page (Hormozi style) ---
  {
    keywords: [
      'booking page', 'registration page', 'sign-up page', 'checkout page',
      'buy without talking', 'buy without a call',
    ],
    skill: 'hormozi-landing-page',
    description: 'Build a landing page using the Hormozi cheat sheet principles',
    rung_relevance: ['0_to_1', '1_to_2', '2_to_3'],
  },

  // --- Strike flywheel (marketing engine) ---
  {
    keywords: [
      'flywheel', 'marketing engine', 'inbound', 'content engine',
      'audience-building engine', 'content to offer pipeline',
    ],
    skill: 'strike-flywheel',
    description: 'Diagnose which Lightning Strike ignites your marketing flywheel',
    rung_relevance: ['2_to_3', '3_to_4', '4_to_5'],
  },

  // --- Category + Sales (end-to-end positioning to offer) ---
  {
    keywords: [
      'personal monopoly', 'only option', 'signature retreat',
      'named method', 'named framework', 'your method',
    ],
    skill: 'category-sales',
    description: 'Position your business as a category of one, then build the offer to match',
    rung_relevance: ['2_to_3', '3_to_4', '4_to_5', '5_to_6'],
  },
]


// ---------------------------------------------------------------------------
// Lookup functions
// ---------------------------------------------------------------------------

/**
 * Find all Guru Stack skills relevant to a given action text.
 * Returns matches sorted by keyword relevance (most keyword hits first).
 *
 * @param {string} actionText - The action.text from a playbook action
 * @returns {Array<{skill: string, description: string, rung_relevance: string[], matchCount: number, matchedKeywords: string[]}>}
 */
export function getSkillsForAction(actionText) {
  if (!actionText || typeof actionText !== 'string') return []

  const lower = actionText.toLowerCase()
  const seen = new Set() // dedupe by skill name
  const results = []

  for (const entry of GURU_TRIGGER_MAP) {
    const matched = entry.keywords.filter(kw => lower.includes(kw.toLowerCase()))
    if (matched.length > 0 && !seen.has(entry.skill)) {
      seen.add(entry.skill)
      results.push({
        skill: entry.skill,
        description: entry.description,
        rung_relevance: entry.rung_relevance,
        matchCount: matched.length,
        matchedKeywords: matched,
      })
    }
  }

  // Sort by number of keyword matches (most relevant first)
  results.sort((a, b) => b.matchCount - a.matchCount)
  return results
}

/**
 * Find all Guru Stack skills relevant to any action in a specific
 * career + transition combination.
 *
 * @param {string} careerId - Career ID from career_paths.json (e.g. 'retreat-facilitator')
 * @param {string} transition - Transition key (e.g. '0_to_1', '1_to_2')
 * @param {object} [playbooks] - Optional playbooks map; falls back to dynamic import
 * @returns {Array<{skill: string, description: string, rung_relevance: string[], actionIndices: number[]}>}
 */
export function getSkillsForTransition(careerId, transition, playbooks) {
  // Callers must pass the playbooks map (from rungPlaybooks/index.js)
  if (!playbooks) return []

  const playbook = playbooks[careerId]
  if (!playbook) return []

  const trans = playbook.rung_transitions?.[transition]
  if (!trans || !trans.actions) return []

  const skillMap = new Map() // skill -> { ...entry, actionIndices }

  trans.actions.forEach((action, idx) => {
    const text = typeof action === 'string' ? action : action.text
    if (!text) return

    const matches = getSkillsForAction(text)
    for (const match of matches) {
      if (skillMap.has(match.skill)) {
        skillMap.get(match.skill).actionIndices.push(idx)
      } else {
        skillMap.set(match.skill, {
          skill: match.skill,
          description: match.description,
          rung_relevance: match.rung_relevance,
          actionIndices: [idx],
        })
      }
    }
  })

  // Sort by how many actions reference this skill (most useful first)
  return Array.from(skillMap.values()).sort(
    (a, b) => b.actionIndices.length - a.actionIndices.length
  )
}

/**
 * Quick check: does this action text trigger any Guru Stack skill?
 *
 * @param {string} actionText
 * @returns {boolean}
 */
export function hasSkillMatch(actionText) {
  if (!actionText || typeof actionText !== 'string') return false
  const lower = actionText.toLowerCase()
  return GURU_TRIGGER_MAP.some(entry =>
    entry.keywords.some(kw => lower.includes(kw.toLowerCase()))
  )
}

/**
 * Get all unique skill names referenced in the trigger map.
 * Useful for validating that all skills actually exist.
 *
 * @returns {string[]}
 */
export function getAllSkillNames() {
  return [...new Set(GURU_TRIGGER_MAP.map(e => e.skill))]
}

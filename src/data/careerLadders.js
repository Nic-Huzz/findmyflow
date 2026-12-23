/**
 * careerLadders.js — Per-career business model ladders
 *
 * 5 ladder types (Experience, Service, Creator, Event, Operator) with a shared pool of 22 rungs.
 * Each career from career_paths.json maps to exactly one ladder type.
 * The universal ladder in moneyModelLadder.js is the fallback for unmapped careers.
 *
 * Source of truth: Obsidian Frameworks/Four Career Ladders.md
 * Research: 740 people across 17 careers validated these 4 patterns (Dec 2026)
 */

// ── Shared rung pool (15 rungs) ──
export const LADDER_RUNGS = [
  { id: 'employed',          label: 'Work for Someone',   dealSize: '$20-50/hr' },
  { id: 'per_session',       label: 'Per Session',         dealSize: '$20-50/person' },
  { id: 'coaching_package',  label: 'Coaching Package',    dealSize: '$500-3K' },
  { id: 'group_program',     label: 'Group Program',       dealSize: '$97-497/person' },
  { id: 'freelance_project', label: 'Freelance Project',   dealSize: '$500-5K' },
  { id: 'retainer',          label: 'Retainer Client',     dealSize: '$1-5K/mo' },
  { id: 'productized',       label: 'Productized Service', dealSize: '$97-497/mo fixed' },
  { id: 'ticket_event',      label: 'Ticketed Event',      dealSize: '$30-80/head' },
  { id: 'venue_series',      label: 'Venue Residency',     dealSize: '$1-5K/event' },
  { id: 'content',           label: 'Content',             dealSize: '$0 (builds reach)' },
  { id: 'digital_product',   label: 'Digital Product',     dealSize: '$27-197' },
  { id: 'membership',        label: 'Membership',          dealSize: '$27-97/mo' },
  { id: 'agency',            label: 'Agency / Team',       dealSize: '$5-20K/mo' },
  { id: 'certification',     label: 'Certification',       dealSize: '$2K-5K/trainee' },
  { id: 'returns_capital',   label: 'Returns on Capital',  dealSize: 'variable' },
  // Ecommerce ladder rungs
  { id: 'marketplace_seller',    label: 'Marketplace Seller',    dealSize: '$15-50/unit' },
  { id: 'own_store',             label: 'Own Store',              dealSize: '$30-80 AOV' },
  { id: 'wholesale',             label: 'Wholesale Accounts',     dealSize: '$200-2K/order' },
  { id: 'production_systemised', label: 'Production Systemised',  dealSize: '$5-15K/mo' },
  { id: 'multi_channel',         label: 'Multi-Channel Brand',    dealSize: '$15-50K/mo' },
  { id: 'brand_owner',           label: 'Brand Owner',            dealSize: '$50K+/mo' },
  // Operator ladder rungs
  { id: 'research',          label: 'Due Diligence',       dealSize: '$0 (research phase)' },
  { id: 'first_unit',        label: 'First Unit',          dealSize: '$400-800K/yr revenue' },
  { id: 'manager_hired',     label: 'Manager Hired',       dealSize: '$400-800K/yr (semi-absentee)' },
  { id: 'second_unit',       label: 'Second Unit',         dealSize: '$800K-1.5M/yr combined' },
  { id: 'multi_unit',        label: 'Multi-Unit (3-5)',    dealSize: '$1.5-4M/yr combined' },
  { id: 'regional',          label: 'Regional (5-10+)',    dealSize: '$4-10M/yr combined' },
  { id: 'portfolio',         label: 'Portfolio Operator',  dealSize: '$10M+/yr multi-brand' },
]

// Index for fast lookup
const RUNG_BY_ID = {}
LADDER_RUNGS.forEach(r => { RUNG_BY_ID[r.id] = r })

// ── 5 ladder types ──
// Array order = progression order. Breakpoint = the key transition where you stop trading time for money.
export const CAREER_LADDERS = {
  service: {
    label: 'Service Ladder',
    tagline: 'Your skill is the instrument.',
    description: 'Deliver work, then productize it.',
    rungs: ['employed', 'freelance_project', 'retainer', 'productized', 'content', 'digital_product', 'agency'],
    rungNotes: {
      employed: 'Working for someone else',
      freelance_project: 'Per-project client work',
      retainer: 'Recurring client relationships',
      productized: 'Fixed scope, fixed price',
      content: 'Newsletter, YouTube, podcast',
      digital_product: 'Courses, templates, tools',
      agency: 'Team delivers, you manage',
    },
    breakpoint: { from: 'retainer', to: 'productized', insight: 'Stop selling hours, start selling outcomes' },
  },
  experience: {
    label: 'Experience Ladder',
    tagline: 'Your body is the instrument.',
    description: 'Build a practice, then scale it.',
    rungs: ['employed', 'per_session', 'coaching_package', 'group_program', 'content', 'membership', 'certification'],
    rungNotes: {
      employed: 'Teaching at a studio or gym',
      per_session: 'Your own classes or privates',
      coaching_package: 'Premium 1:1 or small group',
      group_program: 'Cohorts, challenges, workshops',
      content: 'YouTube, social, podcast',
      membership: 'App, platform, community',
      certification: 'Train others in your method',
    },
    breakpoint: { from: 'per_session', to: 'content', insight: 'Build audience that unlocks membership + certification' },
  },
  creator: {
    label: 'Creator Ladder',
    tagline: 'Attention is the instrument.',
    description: 'Build an audience, then monetize it.',
    rungs: ['content', 'digital_product', 'coaching_package', 'membership', 'certification'],
    rungNotes: {
      content: 'Start here. Audience is the product.',
      digital_product: 'Package knowledge for your audience',
      coaching_package: 'Sell time to your audience',
      membership: 'Recurring access to you',
      certification: 'Train others in your niche',
    },
    breakpoint: { from: 'content', to: 'digital_product', insight: 'Stop giving everything free, start packaging' },
  },
  event: {
    label: 'Event Ladder',
    tagline: 'The venue + crowd is the instrument.',
    description: 'Fill a room, then own the venue.',
    rungs: ['employed', 'ticket_event', 'venue_series', 'content', 'membership', 'certification'],
    rungNotes: {
      employed: 'Working someone else\'s events',
      ticket_event: 'Your own events',
      venue_series: 'Becoming THE venue or brand',
      content: 'Document and amplify',
      membership: 'Community around the events',
      certification: 'Export your method',
    },
    breakpoint: { from: 'ticket_event', to: 'venue_series', insight: 'Stop renting, start owning the brand or space' },
  },
  ecommerce: {
    label: 'Ecommerce Ladder',
    tagline: 'The product is the instrument.',
    description: 'Sell one thing, then build a brand around it.',
    rungs: ['marketplace_seller', 'own_store', 'wholesale', 'production_systemised', 'multi_channel', 'content', 'brand_owner'],
    rungNotes: {
      marketplace_seller: 'Sell on Etsy, Amazon, or at markets. The platform finds buyers.',
      own_store: 'Your own website. You own the customer and the margin.',
      wholesale: 'B2B orders to shops, studios, event companies. Predictable reorders.',
      production_systemised: 'Batch production, assistants, or manufacturing. You stop making every unit.',
      multi_channel: 'DTC + marketplace + wholesale running together. Brand, not just product.',
      content: 'Document the craft, build audience. Unlocks digital products and licensing.',
      brand_owner: 'Manufacturing outsourced, team runs ops. You own the brand.',
    },
    breakpoint: { from: 'wholesale', to: 'production_systemised', insight: 'Stop making every unit yourself. Systemise production or outsource it.' },
  },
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
  },
}

// ── Career → ladder type mapping (all 47 careers from career_paths.json) ──
export const CAREER_TO_LADDER = {
  // Operator careers (1) — franchise / license / dealership
  'franchise-operator':         'operator',

  // Service careers (16) — project_fees / retainer / wage dominant
  'freelance-web-developer':    'service',
  'freelance-copywriter':       'service',
  'social-media-manager':       'service',
  'content-strategist':         'service',
  'video-editor':               'service',
  'virtual-bookkeeper':         'service',
  'data-analyst':               'service',
  'graphic-designer':           'service',
  'ux-ui-designer':             'service',
  'market-research-analyst':    'service',
  'automation-consultant':      'service',
  'interior-designer':          'service',
  'photographer':               'service',
  'carpenter-builder':          'service',
  'financial-analyst':          'service',
  'game-designer':              'service',

  // Experience careers (11) — session_fees / coaching dominant
  'online-tutor':               'experience',
  'sports-coach':               'experience',
  'yoga-instructor':            'experience',
  'personal-trainer':           'experience',
  'dance-instructor':           'experience',
  'massage-therapist':          'experience',
  'animal-trainer':             'experience',
  'childcare-provider':         'experience',
  'talk-therapist':             'experience',
  'clinical-psychologist':      'experience',
  'retreat-facilitator':        'experience',
  'permaculture-farmer':        'experience',

  // Service (new)
  'ecommerce-maker':            'ecommerce',

  // Creator careers (13) — content-first, audience-gated revenue
  'general-content-creator':          'creator',
  'sleep-content-creator':            'creator',
  'film-movie-content-creator':       'creator',
  'food-nutrition-content-creator':   'creator',
  'dating-advice-content-creator':    'creator',
  'book-literary-content-creator':    'creator',
  'sports-commentary-creator':        'creator',
  'nature-wellness-content-creator':  'creator',
  'travel-nomad-content-creator':     'creator',
  'family-parenting-content-creator': 'creator',
  'social-skills-content-creator':    'creator',
  'self-published-author':            'creator',
  'music-producer':                   'creator',

  // Event careers (4) — ticket_sales / venue dominant
  'event-producer':  'event',
  'dj':              'event',
  'travel-guide':    'event',
  'chef-caterer':    'event',
}

/**
 * Get the ladder for a career ID.
 * Returns the full ladder object with expanded rung data + per-ladder descriptions.
 *
 * @param {string} careerId - Career ID from career_paths.json
 * @returns {{ type: string, label: string, tagline: string, description: string, breakpoint: object, rungs: Array<{id, label, dealSize, note}> } | null}
 */
export function getLadderForCareer(careerId) {
  const ladderType = CAREER_TO_LADDER[careerId]
  if (!ladderType) return null

  const ladder = CAREER_LADDERS[ladderType]
  if (!ladder) return null

  return {
    type: ladderType,
    label: ladder.label,
    tagline: ladder.tagline,
    description: ladder.description,
    breakpoint: ladder.breakpoint,
    rungs: ladder.rungs.map(id => {
      const rung = RUNG_BY_ID[id]
      if (!rung) return null
      return { ...rung, note: ladder.rungNotes?.[id] || '' }
    }).filter(Boolean),
  }
}

/**
 * Get a rung by its ID.
 * @param {string} rungId
 * @returns {{ id: string, label: string, dealSize: string } | null}
 */
export function getRungById(rungId) {
  return RUNG_BY_ID[rungId] || null
}

/**
 * Get all career IDs on a given ladder type.
 * @param {'service'|'experience'|'creator'|'event'|'operator'} ladderType
 * @returns {string[]}
 */
export function getCareersByLadder(ladderType) {
  return Object.entries(CAREER_TO_LADDER)
    .filter(([, type]) => type === ladderType)
    .map(([id]) => id)
}

/**
 * careerLadders.js — Per-career business model ladders
 *
 * 4 ladder types (Experience, Service, Creator, Event) with a shared pool of 15 rungs.
 * Each career from career_paths.json maps to exactly one ladder type.
 * The universal ladder in moneyModelLadder.js is the fallback for unmapped careers.
 *
 * Spec: docs/superpowers/specs/2026-12-22-merged-onboarding-spec.md section 8.2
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
]

// Index for fast lookup
const RUNG_BY_ID = {}
LADDER_RUNGS.forEach(r => { RUNG_BY_ID[r.id] = r })

// ── 4 ladder types ──
export const CAREER_LADDERS = {
  experience: {
    label: 'Experience Ladder',
    description: 'Build a practice, then scale it.',
    rungs: ['employed', 'per_session', 'coaching_package', 'group_program', 'content', 'membership', 'certification'],
  },
  service: {
    label: 'Service Ladder',
    description: 'Deliver work, then productize it.',
    rungs: ['employed', 'freelance_project', 'retainer', 'productized', 'content', 'digital_product', 'agency'],
  },
  creator: {
    label: 'Creator Ladder',
    description: 'Build an audience, then monetize it.',
    rungs: ['content', 'digital_product', 'coaching_package', 'membership', 'certification'],
  },
  event: {
    label: 'Event Ladder',
    description: 'Fill a room, then own the venue.',
    rungs: ['employed', 'ticket_event', 'venue_series', 'content', 'membership', 'certification'],
  },
}

// ── Career → ladder type mapping (all 44 careers from career_paths.json) ──
export const CAREER_TO_LADDER = {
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

  // Experience careers (12) — session_fees / coaching dominant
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
  'chef-caterer':               'experience',

  // Creator careers (13) — content-type careers + content-first direct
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

  // Event careers (3) — ticket_sales / venue dominant
  'event-producer':  'event',
  'dj':              'event',
  'travel-guide':    'event',
}

/**
 * Get the ladder for a career ID.
 * Returns the full ladder object with expanded rung data.
 *
 * @param {string} careerId - Career ID from career_paths.json
 * @returns {{ type: string, label: string, description: string, rungs: Array<{id, label, dealSize}> } | null}
 */
export function getLadderForCareer(careerId) {
  const ladderType = CAREER_TO_LADDER[careerId]
  if (!ladderType) return null

  const ladder = CAREER_LADDERS[ladderType]
  if (!ladder) return null

  return {
    type: ladderType,
    label: ladder.label,
    description: ladder.description,
    rungs: ladder.rungs.map(id => RUNG_BY_ID[id]).filter(Boolean),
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

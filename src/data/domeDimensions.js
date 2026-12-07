/**
 * domeDimensions.js — Central definitions for Dome of Safety
 *
 * Single source of truth for:
 * - 8 NS comfort zone dimensions (replaces old EXPANSION_DIMENSIONS in WahooCreator)
 * - Body-based difficulty scale (for prediction error measurement)
 * - Courage score calculation
 * - Gap calculation (prediction error)
 *
 * Imported by: WahooCreator, QuestBoardCard, ProgressTab, DomeOfSafety,
 *              GroanCompletionModal, useDomeData, domeBusinessModels
 */

// ── 8 Dome Dimensions ──────────────────────────────────────────────

export const DOME_DIMENSIONS = [
  {
    id: 'people',
    label: 'People',
    icon: '👥',
    question: 'How many people participated (or if not relevant, watching)?',
    dreamQuestion: 'How many people do you want participating per experience?',
    type: 'numeric',
    tiers: [1, 10, 50, 100, 250, 500, 1000, 10000],
    maxLevel: 8,
    inputType: 'number',
    placeholder: 'How many people?',
    growthType: 'business',
  },
  {
    id: 'money',
    label: 'Money',
    icon: '💰',
    question: 'How much did you ask someone to pay?',
    dreamQuestion: 'How much do you want to earn per experience or per month?',
    type: 'numeric',
    tiers: [0, 100, 250, 500, 1000, 2500, 5000, 10000, 25000, 50000],
    maxLevel: 10,
    inputType: 'money',
    placeholder: 'Amount charged?',
    growthType: 'business',
  },
  {
    id: 'vulnerability',
    label: 'Vulnerability',
    icon: '💜',
    question: 'How visible were you?',
    startQuestion: 'How visible are you on this path?',
    dreamQuestion: 'How visible would you need to be?',
    type: 'qualitative',
    maxLevel: 5,
    levels: [
      { level: 1, label: 'Not visible yet', description: 'Haven\'t put myself out there' },
      { level: 2, label: 'Behind the scenes', description: 'Name attached but behind structure' },
      { level: 3, label: 'Face on screen', description: 'On camera but behind a screen' },
      { level: 4, label: 'Face in person', description: 'In person, people can see you' },
      { level: 5, label: 'Nothing to hide behind', description: 'No professional context, just you' },
    ],
    growthType: 'personal',
  },
  {
    id: 'stakes',
    label: 'Stakes',
    icon: '⚖️',
    question: 'What was at risk?',
    dreamQuestion: 'What would you need to put on the line?',
    type: 'qualitative',
    maxLevel: 4,
    levels: [
      { level: 1, label: 'Nothing to lose', description: 'Haven\'t put anything on the line yet' },
      { level: 2, label: 'Ego on the line', description: 'Embarrassment, rejection, small money lost' },
      { level: 3, label: 'Real consequences', description: 'Reputation, meaningful money, relationship strained' },
      { level: 4, label: 'Major bet', description: 'Significant money, career move, hard to undo' },
    ],
    growthType: 'life',
  },
  {
    id: 'rarity',
    label: 'Rarity',
    icon: '✦',
    question: 'How much did you stand out?',
    startQuestion: 'How comfortable are you walking this path?',
    dreamQuestion: 'How different is what you\'re doing from the norm?',
    type: 'qualitative',
    maxLevel: 5,
    levels: [
      { level: 1, label: 'Not at all', description: 'I haven\'t started' },
      { level: 2, label: 'A bit unusual', description: 'My peers would get it, most people wouldn\'t' },
      { level: 3, label: 'Noticeably different', description: 'People noticed' },
      { level: 4, label: 'Very rare', description: 'Almost nobody does this' },
      { level: 5, label: 'I might be the only one', description: 'Nobody\'s done this before' },
    ],
    growthType: 'personal',
  },
  {
    id: 'identity',
    label: 'Identity',
    icon: '🪞',
    question: 'How different was this from who you used to be?',
    startQuestion: 'How much have you changed on this path so far?',
    dreamQuestion: 'How much would you need to change to live this ambition?',
    type: 'qualitative',
    maxLevel: 5,
    levels: [
      { level: 1, label: 'Same old me', description: 'I haven\'t started' },
      { level: 2, label: 'A small shift', description: 'Slightly out of character' },
      { level: 3, label: 'People would be surprised', description: 'My friends would say "that\'s not like you"' },
      { level: 4, label: 'I barely recognize myself', description: 'I surprised even myself' },
      { level: 5, label: 'Old me would be terrified of this', description: 'Living a life the old you could only dream of' },
    ],
    growthType: 'personal',
  },
  {
    id: 'context',
    label: 'Context',
    icon: '🧭',
    question: 'How far outside your comfort zone were the conditions?',
    startQuestion: 'How familiar are the conditions on this path?',
    dreamQuestion: 'How unfamiliar would the conditions be?',
    type: 'qualitative',
    maxLevel: 5,
    // Context = ALL surrounding conditions: physical place, platform, format, support structure, delivery method.
    // NOT just geography. A new platform or format counts as unfamiliar context.
    levels: [
      { level: 1, label: 'Not at all', description: 'Haven\'t left familiar territory' },
      { level: 2, label: 'One new thing', description: 'Mostly familiar, one new variable' },
      { level: 3, label: 'Half and half', description: 'Some things familiar, some not' },
      { level: 4, label: 'Mostly unfamiliar', description: 'Multiple new factors stacking' },
      { level: 5, label: 'Everything was new', description: 'Different place, people, norms, no safety net' },
    ],
    growthType: 'business',
  },
  {
    id: 'business_commitment',
    label: 'Business',
    icon: '📈',
    question: 'How deep are you in building a business?',
    dreamQuestion: 'How far do you dream of building this?',
    type: 'qualitative',
    maxLevel: 5,
    levels: [
      { level: 1, label: 'Not charging yet', description: 'Doing it for fun or for others, but not for money' },
      { level: 2, label: 'First revenue', description: 'You\'ve charged someone, at least once' },
      { level: 3, label: 'Repeatable income', description: 'Regular clients or customers, it works' },
      { level: 4, label: 'Full-time', description: 'This is your livelihood' },
      { level: 5, label: 'Team / scale', description: 'Other people depend on this business' },
    ],
    growthType: 'commitment',
  },
]

// ── Dimension → Value Inference (Values Assist in Healing Flow Step 5) ────

export const DIMENSION_VALUES = {
  people: { value: 'Connection', description: 'Impact, being heard, reaching people' },
  money: { value: 'Building', description: 'Investing in yourself and what you\'re creating' },
  vulnerability: { value: 'Authenticity', description: 'Being seen as you really are' },
  stakes: { value: 'Commitment', description: 'Betting on yourself, putting skin in the game' },
  rarity: { value: 'Originality', description: 'Creating your own path, not following the script' },
  identity: { value: 'Becoming', description: 'Growing into someone new, reinventing yourself' },
  context: { value: 'Adventure', description: 'Expanding your world, leaving the familiar' },
  business_commitment: { value: 'Purpose', description: 'Making it real, building something that matters' },
}

// ── Per-Dimension Coaching (injected into AI challenge prompt) ──────

export const DIMENSION_COACHING = {
  people: {
    principle: 'You can reach more people by promoting harder, but the unlock most people miss is changing the format. A different offer shape naturally attracts more people.',
    directions: {
      '1→10': 'Move from solo to group',
      '10→50': 'Move from private to public',
      '50→100': 'Borrow an existing audience',
      '100→250': 'Make it recurring',
      '250→500': 'Change the container to fit more',
      '500→1000': 'Decouple yourself from delivery',
      '1000→10000': 'Let a medium or platform do the scaling',
    },
  },
  money: {
    principle: 'You can charge more by raising your price, but the unlock most people miss is changing what you offer. A different offer shape unlocks a higher price naturally.',
    directions: {
      '0→100': 'Break the free barrier. Charge anything.',
      '100→250': 'Attach a clear outcome to what you sell',
      '250→500': 'Bundle multiple touchpoints into one offer',
      '500→1000': 'Add a premium tier or deeper access',
      '1000→2500': 'Serve a group at a higher commitment level',
      '2500→5000': 'Go deeper with fewer people',
      '5000→10000': 'Sell the result, not the time',
      '10000→25000': 'Access bigger budgets (B2B, corporate, licensing)',
      '25000→50000': 'Equity, partnerships, or institutional scale',
    },
  },
  vulnerability: {
    principle: 'Expand who sees you, starting where it is easiest. Strangers first, then friends, then family, then screen, then in person. The people closest to you are the scariest audience.',
    directions: {
      '1→2': 'Share with strangers online or a community you don\'t know',
      '2→3': 'Tell close friends. Invite them in.',
      '3→4': 'Show up on a screen. Let people see your face.',
      '4→5': 'Show up live and in person. No screen to hide behind.',
    },
  },
  stakes: {
    principle: 'Listen to your body, not your head. Your biggest breakthroughs come with the highest stakes when your body screams "hell yes." The coaching is not "take bigger risks" but "find what your body is already saying yes to and bet on that."',
    directions: {
      '1→2': 'Notice what your body says hell yes to, even if your head says no',
      '2→3': 'Bet on the hell yes. Put something real on the line for it.',
      '3→4': 'Go all in on what your body has been screaming about',
    },
  },
  rarity: {
    principle: 'Don\'t try to be different. Take what you already enjoy and change the part that bores you. Rarity is a byproduct of following your own excitement, not a strategy.',
    directions: {
      '1→2': 'Take something you already do and change one thing that excites you more',
      '2→3': 'Combine your interests in a way that feels fun, not strategic',
      '3→4': 'Keep following what excites you until nobody can compare you to anyone',
      '4→5': 'Name what you\'ve created. You\'ve defined something new.',
    },
  },
  identity: {
    principle: 'You don\'t decide to become someone new. You stop overriding who you already are. Keep doing the things that light you up and the identity shift happens as a consequence.',
    directions: {
      '1→2': 'Do one thing that lights you up that the old you would have dismissed',
      '2→3': 'Let the things you love change how you describe yourself',
      '3→4': 'Stop apologising for who you\'re becoming',
      '4→5': 'The old you would be terrified and proud of who you are now',
    },
  },
  context: {
    principle: 'Don\'t change everything at once. Change one variable at a time: location, audience, format, tools. Use collaborations, partnerships, and pop-ups to test unfamiliar conditions without building from scratch.',
    directions: {
      '1→2': 'Change one variable. New platform, new room, new tool.',
      '2→3': 'Stack a second variable. Collaboration or partnership in a new setting.',
      '3→4': 'Operate somewhere you have no existing network. Pop-up in a new pond.',
      '4→5': 'Multiple new variables at once with no safety net.',
    },
  },
  business_commitment: {
    principle: 'Protect what you love by giving away what you don\'t. Each level is about keeping more of the work that lights you up and finding others to handle what drains you but matters.',
    directions: {
      '1→2': 'Charge for the part you love doing',
      '2→3': 'Systematise the parts you don\'t love so they repeat without you',
      '3→4': 'Delegate enough that the work you love IS the job',
      '4→5': 'Build a team around your strengths, not around your weaknesses',
    },
  },
}

/**
 * Infer top values from a user's dome data.
 * Looks at which dimensions the user pushes most frequently.
 *
 * @param {Object} dimensionCounts - { dimId: count } from completed challenges
 * @param {number} topN - how many values to return (default 3)
 * @returns {{ value: string, description: string, dimension: string, count: number }[]}
 */
export function inferValues(dimensionCounts, topN = 3) {
  if (!dimensionCounts) return []
  return Object.entries(dimensionCounts)
    .filter(([dimId]) => DIMENSION_VALUES[dimId])
    .sort((a, b) => b[1] - a[1])
    .slice(0, topN)
    .map(([dimId, count]) => ({
      ...DIMENSION_VALUES[dimId],
      dimension: dimId,
      count,
    }))
}

// ── Body-Based Difficulty Scale (Prediction Error) ──────────────────

export const DIFFICULTY_SCALE = [
  { level: 1, label: 'Relaxed', description: 'Nothing changes in my body', icon: '😌' },
  { level: 2, label: 'Alert', description: 'I notice something but it\'s manageable', icon: '👀' },
  { level: 3, label: 'Butterflies', description: 'My stomach or chest tightens', icon: '🦋' },
  { level: 4, label: 'Racing', description: 'Heart rate up, hard to think straight', icon: '💓' },
  { level: 5, label: 'Frozen', description: 'I want to run or shut down', icon: '🥶' },
]

// ── Helpers ──────────────────────────────────────────────────────────

/**
 * Look up a dimension by ID.
 * Returns undefined for unknown IDs (backwards compat with old dimensions).
 */
export function getDimensionById(id) {
  return DOME_DIMENSIONS.find(d => d.id === id)
}

/**
 * For numeric dimensions (people, money): convert a raw number to a tier level.
 * Uses the same pattern as creatorGamification.js getAxisTier.
 * Returns 0 if below minimum tier.
 *
 * Example: getNumericTier('people', 50) → 5
 *          getNumericTier('money', 200) → 6
 */
export function getNumericTier(dimensionId, rawValue) {
  const dim = getDimensionById(dimensionId)
  if (!dim || dim.type !== 'numeric' || rawValue == null) return 0
  if (rawValue <= 0) return 0
  for (let i = dim.tiers.length - 1; i >= 0; i--) {
    if (rawValue >= dim.tiers[i]) return i + 1
  }
  return 0
}

/**
 * Calculate courage score for a single challenge.
 *
 * Formula: sum(level / maxLevel) for each tagged dimension.
 * Each dimension contributes 0 to 1.0. Max possible = 8.0.
 *
 * For numeric dimensions, the raw value is converted to a tier first.
 *
 * @param {Object} dimensionValues - { people: 50, vulnerability: 4, stakes: 3, ... }
 * @returns {number} Courage score (0 to 8.0)
 */
export function calculateCourageScore(dimensionValues) {
  if (!dimensionValues || typeof dimensionValues !== 'object') return 0

  let score = 0
  for (const [dimId, value] of Object.entries(dimensionValues)) {
    const dim = getDimensionById(dimId)
    if (!dim) continue

    let level
    if (dim.type === 'numeric') {
      level = getNumericTier(dimId, value)
    } else {
      level = value
    }

    score += Math.min(level, dim.maxLevel) / dim.maxLevel
  }

  return Math.round(score * 100) / 100 // round to 2 decimal places
}

/**
 * Calculate prediction error gap.
 * Positive gap = the action was easier than predicted (learning happened).
 * Zero or negative = prediction was accurate or it was harder than expected.
 *
 * @param {number} predicted - 1-5
 * @param {number} experienced - 1-5
 * @returns {number} Gap (0 to 4, clamped to non-negative)
 */
export function calculateGap(predicted, experienced) {
  if (predicted == null || experienced == null) return null
  return Math.max(0, predicted - experienced)
}

/**
 * Get the difficulty scale label for a level.
 * @param {number} level - 1-5
 * @returns {{ label: string, icon: string } | null}
 */
export function getDifficultyLabel(level) {
  return DIFFICULTY_SCALE.find(d => d.level === level) || null
}

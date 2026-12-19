/**
 * Default starter tasks seeded per milestone type.
 * Spec: sections 3.1-4.6
 * Each milestone has 'core' (tier tracks) and 'tools' (setup tasks).
 * 'learning' is TBC (personalised from second call) — not seeded here.
 */
export const MILESTONE_STARTERS = {
  get_paid: {
    core: [
      { label: 'Single sale', task_type: 'tier', tier_thresholds: [1, 100, 1000, 10000], gem_value: 10, sort_order: 0 },
      { label: 'Monthly income', task_type: 'tier', tier_thresholds: [500, 1000, 3000, 6000], gem_value: 10, sort_order: 1 },
      { label: 'Business model', task_type: 'tier', tier_thresholds: [1, 2, 3, 4], gem_value: 10, sort_order: 2 },
      { label: 'Revenue split', task_type: 'tier', tier_thresholds: [25, 50, 75, 100], gem_value: 10, sort_order: 3 },
      { label: 'Runway', task_type: 'tier', tier_thresholds: [1, 3, 6, 12], gem_value: 10, sort_order: 4 },
      { label: 'Capital leverage', task_type: 'tier', tier_thresholds: [1, 2, 3, 4], gem_value: 10, sort_order: 5 },
    ],
    tools: [
      { label: 'Set up CRM', task_type: 'setup', gem_value: 5, sort_order: 0 },
      { label: 'Build landing page', task_type: 'setup', gem_value: 5, sort_order: 1 },
      { label: 'Create first ad', task_type: 'setup', gem_value: 5, sort_order: 2 },
    ],
  },
  master_it: {
    core: [
      { label: 'Sessions delivered', task_type: 'tier', tier_thresholds: [3, 5, 10, 25, 50, 100], gem_value: 10, sort_order: 0 },
      { label: 'Size of experience', task_type: 'tier', tier_thresholds: [1, 5, 20, 100], gem_value: 10, sort_order: 1 },
      { label: '3% improvement inputs', task_type: 'tier', tier_thresholds: [5, 10, 25, 50], gem_value: 10, sort_order: 2 },
      { label: 'Labor leverage', task_type: 'tier', tier_thresholds: [1, 2, 3, 4], gem_value: 10, sort_order: 3 },
      { label: 'Code leverage', task_type: 'tier', tier_thresholds: [1, 2, 3, 4], gem_value: 10, sort_order: 4 },
    ],
    tools: [
      { label: 'Equipment', task_type: 'setup', gem_value: 5, sort_order: 0 },
    ],
  },
  be_it: {
    core: [
      { label: 'Recognition', task_type: 'tier', tier_thresholds: [1, 2, 3, 4, 5], gem_value: 10, sort_order: 0 },
      { label: 'Media leverage', task_type: 'tier', tier_thresholds: [1, 2, 3, 4], gem_value: 10, sort_order: 1 },
      { label: 'Accountability cadence', task_type: 'tier', tier_thresholds: [1, 4, 8, 16], gem_value: 10, sort_order: 2 },
      { label: 'Inbound ratio', task_type: 'tier', tier_thresholds: [1, 2, 3], gem_value: 10, sort_order: 3 },
    ],
    tools: [
      { label: 'Instagram bio', task_type: 'setup', gem_value: 5, sort_order: 0 },
      { label: 'Content strategy', task_type: 'setup', gem_value: 5, sort_order: 1 },
      { label: 'Personal style items', task_type: 'setup', gem_value: 5, sort_order: 2 },
    ],
  },
  live_there: {
    core: [
      { label: 'Afford it', task_type: 'tier', tier_thresholds: [1, 2, 3], gem_value: 10, sort_order: 0 },
      { label: 'Time there', task_type: 'tier', tier_thresholds: [1, 2, 3], gem_value: 10, sort_order: 1 },
      { label: 'Branches in range', task_type: 'tier', tier_thresholds: [1, 3, 5], gem_value: 10, sort_order: 2 },
    ],
    tools: [
      { label: 'Visa', task_type: 'setup', gem_value: 5, sort_order: 0 },
      { label: 'Find house', task_type: 'setup', gem_value: 5, sort_order: 1 },
    ],
  },
  live_well: {
    core: [
      { label: 'Nourishment', task_type: 'tier', tier_thresholds: [1, 3, 5], gem_value: 10, sort_order: 0 },
      { label: 'Movement', task_type: 'tier', tier_thresholds: [1, 3, 5], gem_value: 10, sort_order: 1 },
      { label: 'Sleep', task_type: 'tier', tier_thresholds: [1, 3, 5], gem_value: 10, sort_order: 2 },
      { label: 'Bonds', task_type: 'tier', tier_thresholds: [1, 3, 5], gem_value: 10, sort_order: 3 },
      { label: 'Leisure', task_type: 'tier', tier_thresholds: [1, 3, 5], gem_value: 10, sort_order: 4 },
    ],
    tools: [
      { label: 'Receipt Score tool', task_type: 'setup', gem_value: 5, sort_order: 0 },
      { label: 'Wearable connection', task_type: 'setup', gem_value: 5, sort_order: 1 },
    ],
  },
  regulate: {
    core: [],
    tools: [
      { label: 'ADAC exercise', task_type: 'setup', gem_value: 5, sort_order: 0 },
      { label: 'Triple Warmer exercise', task_type: 'setup', gem_value: 5, sort_order: 1 },
      { label: 'Garbage Can exercise', task_type: 'setup', gem_value: 5, sort_order: 2 },
    ],
  },
}

/**
 * Icons for each core tier track (used in Quests tab).
 * Key = track label, value = SVG path data for an 18px icon.
 */
export const TRACK_ICONS = {
  'Single sale': '💰',
  'Monthly income': '📊',
  'Business model': '🏗️',
  'Revenue split': '⚖️',
  'Runway': '🛫',
  'Capital leverage': '🏦',
  'Sessions delivered': '🎯',
  'Size of experience': '👥',
  '3% improvement inputs': '📈',
  'Labor leverage': '🤝',
  'Code leverage': '💻',
  'Recognition': '👁️',
  'Media leverage': '📡',
  'Accountability cadence': '📅',
  'Inbound ratio': '🧲',
  'Afford it': '💵',
  'Time there': '📍',
  'Branches in range': '🌿',
  'Nourishment': '🥗',
  'Movement': '🏃',
  'Sleep': '😴',
  'Bonds': '💞',
  'Leisure': '🎮',
}

/**
 * Display config per milestone type.
 */
export const MILESTONE_CONFIG = {
  get_paid: {
    label: 'Get Paid',
    color: '#FFB800',    // gold — referenced in map too
    colorVar: 'var(--accent-gold)',
    description: 'Money making',
    matrixCode: 'Worth = Productivity',
  },
  master_it: {
    label: 'Master It',
    color: '#E040FB',    // magenta
    colorVar: 'var(--accent-primary-light)',
    description: 'Delivered experiences',
    matrixCode: 'Emotions = Unsafe',
  },
  be_it: {
    label: 'Be It',
    color: '#FF3CAC',    // pink
    colorVar: 'var(--color-pink, #FF3CAC)',
    description: 'Identity',
    matrixCode: 'Visibility = Risk',
  },
  live_there: {
    label: 'Live There',
    color: '#00D4AA',    // teal
    colorVar: 'var(--color-teal, #00D4AA)',
    description: 'Place',
    matrixCode: 'Safety = Sameness',
  },
  live_well: {
    label: 'Live Well',
    color: '#00BCD4',    // cyan
    colorVar: 'var(--color-cyan, #00BCD4)',
    description: '5 branches in healthy range',
    matrixCode: 'Worth = Productivity',
  },
  regulate: {
    label: 'Regulate',
    color: '#7C4DFF',    // deep purple
    colorVar: 'var(--accent-primary-light)',
    description: 'Nervous system state',
    matrixCode: null,
  },
}

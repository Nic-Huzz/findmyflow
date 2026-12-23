// src/components/game/gameQuestUtils.js
// Utility functions and constants extracted from GameQuests.jsx

import { MILESTONE_STARTERS } from '../../data/ambitionStarters'

// Tracks the user picks manually (all others are auto-reinforced from move data)
export const MANUAL_TRACKS = new Set([
  'Business model',
  'Revenue split',
  'Capital leverage',
  'Labor leverage',
  'Code leverage',
  'Inbound ratio',
  'Time there',
])

// Human-readable tier labels for manual tracks (index = tier_thresholds index)
export const MANUAL_TIER_LABELS = {
  'Business model': ['Employed', 'Per Session', 'Group', 'Digital Product'],
  'Revenue split': ['0% leveraged', '25% leveraged', '50% leveraged', '75%+ leveraged'],
  'Capital leverage': ['Self-funded', 'Small investment ($1-5K)', 'Revenue-funded', 'Investor or partner money'],
  'Labor leverage': ['Solo', 'Contractors', 'Team with initiative', 'Runs without you'],
  'Code leverage': ['No code leverage', 'AI app supports me', "I've built custom tools", 'AI agents executing'],
  'Inbound ratio': ['You chase', '50/50', 'Opportunities find you'],
  'Time there': ['Trial week', '3 months', 'Based there'],
}

// Map milestone_type (snake_case) → data-milestone attribute (kebab-case)
export const TYPE_TO_ATTR = {
  be_it:      'be-it',
  master_it:  'master-it',
  get_paid:   'get-paid',
  live_there: 'live-there',
  live_well:  'live-well',
  regulate:   'regulate',
}

// Map milestone_type → swim card color class
export const TYPE_TO_COLOR_CLASS = {
  be_it:      'pink',
  master_it:  'magenta',
  get_paid:   'gold',
  live_there: 'teal',
  live_well:  'cyan',
  regulate:   'purple',
}

// Circumference for gem ring (r=23 in a 54x54 SVG)
export const GEM_RING_CIRCUMFERENCE = 2 * Math.PI * 23 // ≈ 144.51

// Circumference for drill gem ring (r=16 in a 40x40 SVG)
export const DRILL_RING_CIRCUMFERENCE = 2 * Math.PI * 16 // ≈ 100.53

// Category order for grouped display
export const CATEGORY_ORDER = ['setup', 'build', 'test', 'system', 'measure']

// Look up learning item metadata from MILESTONE_STARTERS (not DB)
export function getLearningMeta(milestoneType, taskLabel) {
  const starters = MILESTONE_STARTERS[milestoneType]?.learning || []
  return starters.find(s => s.label === taskLabel) || null
}

// Find the equivalent learning task on a different quest's milestone
export function findLearningTaskOnQuest(ambition, targetQuestId, milestoneType, taskLabel) {
  const milestone = ambition.milestones.find(
    m => m.quest_id === targetQuestId && m.milestone_type === milestoneType
  )
  if (!milestone) return null
  const tasks = ambition.getTasksForMilestone(milestone.id)
  return tasks.find(t => t.trunk_type === 'learning' && t.label === taskLabel) || null
}

// Compute overall task progress for a milestone (0–100)
export function computeProgress(milestoneId, getTasksForMilestone) {
  const all = getTasksForMilestone(milestoneId)
  if (all.length === 0) return 0
  const done = all.filter(t => {
    if (t.task_type === 'setup') return !!t.completed_at
    if (t.task_type === 'tier') return (t.current_tier || 0) > 0
    return false
  }).length
  return Math.round((done / all.length) * 100)
}

// Compute tier progress percent for a single tier task
export function getTierProgressPct(task) {
  if (!task || task.task_type !== 'tier') return 0
  const thresholds = task.tier_thresholds || []
  if (thresholds.length === 0) return 0
  return Math.round(((task.current_tier || 0) / thresholds.length) * 100)
}

// Get the display value for a tier track
export function getTierValueLabel(task) {
  if (!task) return ''
  if (task.task_type === 'tier') {
    const thresholds = task.tier_thresholds || []
    const tier = task.current_tier || 0
    const val = thresholds[tier - 1]
    if (val === undefined && tier === 0) {
      return `0/${thresholds.length}`
    }
    return val !== undefined ? String(val) : `${tier}/${thresholds.length}`
  }
  if (task.task_type === 'setup') return task.completed_at ? 'Done' : ''
  return ''
}

// Get the total gem count for a milestone from tasks
export function getGemCount(tasks) {
  return tasks.reduce((sum, t) => {
    if (t.task_type === 'setup' && t.completed_at) return sum + (t.gem_value || 5)
    if (t.task_type === 'tier') {
      const tier = t.current_tier || 0
      return sum + tier * (t.gem_value || 10)
    }
    return sum
  }, 0)
}

// Get max gem count for a milestone from tasks
export function getMaxGems(tasks) {
  return tasks.reduce((sum, t) => {
    if (t.task_type === 'setup') return sum + (t.gem_value || 5)
    if (t.task_type === 'tier') {
      const thresholds = t.tier_thresholds || []
      return sum + thresholds.length * (t.gem_value || 10)
    }
    return sum
  }, 0)
}

// Find the first incomplete setup task label for Next CTA
export function getNextSetupLabel(setupTasks) {
  const next = setupTasks.find(t => !t.completed_at)
  return next ? next.label : null
}

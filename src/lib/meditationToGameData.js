// src/lib/meditationToGameData.js
// Merges meditation extraction results into the game data model.
// Uses existing ambitionService for milestone + standard starter seeding.
// Adds: personalised tasks, locks, ghost moves, quest row updates.

import { supabase } from './supabaseClient'
import { seedMilestonesForQuest } from './ambitionService'

/**
 * Fetch the milestone map (type -> id) for a quest's 4 per-path milestones.
 * Assumes seedMilestonesForQuest has already been called.
 */
async function getMilestoneMap(userId, questId) {
  const { data, error } = await supabase
    .from('ambition_milestones')
    .select('id, milestone_type')
    .eq('user_id', userId)
    .eq('quest_id', questId)

  if (error || !data) return {}
  const map = {}
  for (const row of data) {
    map[row.milestone_type] = row.id
  }
  return map
}

/**
 * Insert personalised tasks for a milestone (learning, tools from extraction).
 * Uses the existing UNIQUE(milestone_id, trunk_type, label) constraint to skip duplicates.
 */
async function insertPersonalisedTasks(milestoneId, tasks) {
  if (!tasks || tasks.length === 0) return

  const rows = tasks.map((t, i) => ({
    milestone_id: milestoneId,
    trunk_type: t.trunk_type || 'learning',
    label: t.label,
    task_type: t.task_type || 'setup',
    tier_thresholds: t.tier_thresholds || null,
    sort_order: 100 + i, // after standard starters (which use 0-10 range)
  }))

  const { error } = await supabase
    .from('milestone_tasks')
    .insert(rows)

  // Ignore unique constraint violations (duplicate tasks from re-runs)
  if (error && !error.message?.includes('duplicate')) {
    console.warn('Personalised task insert failed:', error.message)
  }
}

/**
 * Create locks for a milestone from extraction data.
 */
async function createLocks(milestoneId, locks) {
  if (!locks || locks.length === 0) return

  const rows = locks.map(lock => ({
    milestone_id: milestoneId,
    lock_type: lock.lock_type || 'inside',
    belief_text: lock.beliefText || lock.belief_text || null,
    protective_voice: lock.protectiveVoice || lock.protective_voice || null,
    matrix_code: lock.matrixCode || lock.matrix_code || null,
  }))

  const { error } = await supabase
    .from('milestone_locks')
    .insert(rows)

  if (error) console.warn('Lock creation failed:', error.message)
}

/**
 * Create ghost monopoly moves from extraction data.
 * Uses monopoly_moves.description (NOT NULL), is_ghost (boolean), source (enum).
 */
async function createGhostMoves(userId, questId, ghostSeeds) {
  if (!ghostSeeds || ghostSeeds.length === 0) return

  const rows = ghostSeeds.map(seed => ({
    user_id: userId,
    quest_id: questId,
    description: seed.label,
    is_ghost: true,
    source: 'ai_generated',
    trunk_tags: seed.trunkTags || ['master_it'],
  }))

  const { error } = await supabase
    .from('monopoly_moves')
    .insert(rows)

  if (error) console.warn('Ghost move creation failed:', error.message)
}

/**
 * Map inside locks to the correct milestones based on matrix code.
 */
function mapLocksToMilestones(insideLocks) {
  const codeToMilestone = {
    visibility_risk: 'be_it',
    safety_sameness: 'live_there',
    emotions_unsafe: 'master_it',
    worth_productivity: 'get_paid',
  }

  const result = {} // milestoneType -> locks[]
  for (const lock of (insideLocks || [])) {
    const milestoneType = lock.milestone || codeToMilestone[lock.matrixCode] || 'be_it'
    if (!result[milestoneType]) result[milestoneType] = []
    result[milestoneType].push({ ...lock, lock_type: 'inside' })
  }
  return result
}

/**
 * Map outside locks (threat list) to locks format.
 */
function mapThreatsToLocks(threatList) {
  return (threatList || []).map(threat => ({
    lock_type: 'outside',
    beliefText: `${threat.person}: "${threat.reaction}"`,
    protectiveVoice: null,
    matrixCode: null,
  }))
}

/**
 * Main merge function. Takes extraction results and creates all game data.
 *
 * @param {string} userId
 * @param {string} questId
 * @param {{ callA: object, callB: object, callC: object }} extractionResults
 */
export async function mergeExtractionToGame(userId, questId, extractionResults) {
  const { callA, callB, callC } = extractionResults

  // 1. Update quest row with big ambition + identity declaration
  const questUpdates = {}
  if (callA?.bigAmbition) questUpdates.big_ambition = callA.bigAmbition
  if (callA?.iAmDeclaration) questUpdates.identity_declaration = callA.iAmDeclaration

  if (Object.keys(questUpdates).length > 0) {
    await supabase
      .from('quests')
      .update(questUpdates)
      .eq('id', questId)
  }

  // 2. Seed milestones + standard starter tasks (idempotent, uses ambitionService)
  await seedMilestonesForQuest(userId, questId)

  // 3. Fetch milestone IDs for personalised additions
  const milestoneMap = await getMilestoneMap(userId, questId)

  // 4. Add personalised tasks on top of standard starters
  // Be It: identity items as tools + some education gaps
  const beItTasks = [
    ...(callA?.identityItems || []).map(item => ({
      trunk_type: 'tools',
      label: item,
      task_type: 'setup',
    })),
    ...(callC?.educationGaps || []).slice(0, 2).map(gap => ({
      trunk_type: 'learning',
      label: gap,
      task_type: 'setup',
    })),
  ]
  if (milestoneMap.be_it) {
    await insertPersonalisedTasks(milestoneMap.be_it, beItTasks)
  }

  // Master It: tools gaps + remaining education gaps
  const masterItTasks = [
    ...(callC?.toolsGaps || []).map(tool => ({
      trunk_type: 'tools',
      label: tool,
      task_type: 'setup',
    })),
    ...(callC?.educationGaps || []).slice(2).map(gap => ({
      trunk_type: 'learning',
      label: gap,
      task_type: 'setup',
    })),
  ]
  if (milestoneMap.master_it) {
    await insertPersonalisedTasks(milestoneMap.master_it, masterItTasks)
  }

  // 5. Create locks
  // Inside locks from Call C (mapped to milestones by matrix code)
  const insideLockMap = mapLocksToMilestones(callC?.insideLocks)
  for (const [milestoneType, locks] of Object.entries(insideLockMap)) {
    if (milestoneMap[milestoneType]) {
      await createLocks(milestoneMap[milestoneType], locks)
    }
  }

  // Outside locks from Call B threat list (primarily on Be It)
  const outsideLocks = mapThreatsToLocks(callB?.threatList)
  if (milestoneMap.be_it && outsideLocks.length > 0) {
    await createLocks(milestoneMap.be_it, outsideLocks)
  }

  // Inside locks from loss items (grief, split across Be It and Master It)
  const lossLocks = (callB?.lossItems || []).map(item => ({
    lock_type: 'inside',
    beliefText: `Letting go of: ${item}`,
  }))
  if (milestoneMap.be_it && lossLocks.length > 0) {
    await createLocks(milestoneMap.be_it, lossLocks.slice(0, 2))
  }
  if (milestoneMap.master_it && lossLocks.length > 2) {
    await createLocks(milestoneMap.master_it, lossLocks.slice(2))
  }

  // 6. Create ghost monopoly moves from daily activities
  await createGhostMoves(userId, questId, callB?.ghostGemSeeds)

  return {
    milestoneMap,
    personalisedTaskCount: beItTasks.length + masterItTasks.length,
    lockCount: (callC?.insideLocks?.length || 0) + outsideLocks.length + lossLocks.length,
    ghostMoveCount: callB?.ghostGemSeeds?.length || 0,
  }
}

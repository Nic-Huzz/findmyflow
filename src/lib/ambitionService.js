import { supabase } from './supabaseClient'
import { MILESTONE_STARTERS } from '../data/ambitionStarters'

const PER_PATH_TYPES = ['be_it', 'live_there', 'master_it', 'get_paid']
const GLOBAL_TYPES = ['live_well', 'regulate']

/**
 * Seed milestones + standard starter tasks for a quest.
 * Idempotent — safe to call multiple times (upserts).
 */
export async function seedMilestonesForQuest(userId, questId) {
  for (const type of PER_PATH_TYPES) {
    const { data: ms, error } = await supabase
      .from('ambition_milestones')
      .upsert(
        { user_id: userId, quest_id: questId, milestone_type: type },
        { onConflict: 'user_id,milestone_type,quest_id' }
      )
      .select('id')
      .single()

    if (error || !ms) continue
    await seedTasksForMilestone(ms.id, type)
  }
}

/**
 * Seed global milestones (live_well, regulate). Call once per user.
 * Note: Cannot use upsert for NULL quest_id — PostgreSQL treats NULLs as distinct
 * in UNIQUE constraints. The partial unique index prevents duplicates at DB level,
 * but Supabase's onConflict won't match it. So we check existence first.
 */
export async function seedGlobalMilestones(userId) {
  for (const type of GLOBAL_TYPES) {
    // Check if already exists
    const { data: existing } = await supabase
      .from('ambition_milestones')
      .select('id')
      .eq('user_id', userId)
      .eq('milestone_type', type)
      .is('quest_id', null)
      .maybeSingle()

    let milestoneId
    if (existing) {
      milestoneId = existing.id
    } else {
      const { data: ms, error } = await supabase
        .from('ambition_milestones')
        .insert({ user_id: userId, quest_id: null, milestone_type: type })
        .select('id')
        .single()
      if (error || !ms) continue
      milestoneId = ms.id
    }

    await seedTasksForMilestone(milestoneId, type)
  }
}

async function seedTasksForMilestone(milestoneId, type) {
  const starters = MILESTONE_STARTERS[type]
  if (!starters) return

  for (const trunk of ['core', 'tools']) {
    const items = starters[trunk] || []
    for (const item of items) {
      await supabase.from('milestone_tasks').upsert({
        milestone_id: milestoneId,
        trunk_type: trunk,
        label: item.label,
        task_type: item.task_type,
        tier_thresholds: item.tier_thresholds || null,
        gem_value: item.gem_value,
        sort_order: item.sort_order,
      }, { onConflict: 'milestone_id,trunk_type,label' })
    }
  }
}

/**
 * Compute the tier level from a count and a thresholds array.
 * tier_thresholds = [t1, t2, t3, t4] — reaching t1 earns tier 1, etc.
 */
function computeTier(currentCount, thresholds) {
  if (!thresholds || thresholds.length === 0) return 0
  let tier = 0
  for (let i = 0; i < thresholds.length; i++) {
    if (currentCount >= thresholds[i]) tier = i + 1
    else break
  }
  return tier
}

/**
 * Increment a tier task's current_count and recalculate current_tier.
 * For 'size' tracks (Size of experience), we set to max rather than add.
 * Returns the updated task row or null on failure.
 */
async function incrementTierTask(taskId, increment, { useMax = false, currentCount = 0 } = {}) {
  const { data: task } = await supabase
    .from('milestone_tasks')
    .select('current_count, tier_thresholds')
    .eq('id', taskId)
    .single()

  if (!task) return null

  const newCount = useMax
    ? Math.max(task.current_count, increment)
    : task.current_count + increment

  const newTier = computeTier(newCount, task.tier_thresholds)

  const { data } = await supabase
    .from('milestone_tasks')
    .update({ current_count: newCount, current_tier: newTier, updated_at: new Date().toISOString() })
    .eq('id', taskId)
    .select()
    .single()

  return data
}

/**
 * Reinforcement engine — fires after a monopoly_move is saved.
 *
 * Rules (spec §6.5):
 *   revenue_actual > 0  → Get Paid: increment "Single sale" by revenue, increment "Monthly income" by revenue
 *   people_actual > 0   → Master It: increment "Sessions delivered" by 1, set "Size of experience" to max(current, people_actual)
 *   trunk_tags includes 'be_it' → Be It: increment "Accountability cadence" by 1
 *
 * Updates move.reinforced_task_ids with the list of tasks that were updated.
 */
export async function reinforceFromMove(move, userId) {
  if (!move || !userId) return []

  // 1. Fetch milestones for this quest
  const { data: milestones } = await supabase
    .from('ambition_milestones')
    .select('id, milestone_type')
    .eq('user_id', userId)
    .eq('quest_id', move.quest_id)

  if (!milestones || milestones.length === 0) return []

  const milestoneByType = {}
  for (const ms of milestones) {
    milestoneByType[ms.milestone_type] = ms.id
  }

  const reinforcedIds = []

  // Helper: find a task row by milestone type + label
  async function findTask(milestoneType, label) {
    const milestoneId = milestoneByType[milestoneType]
    if (!milestoneId) return null
    const { data } = await supabase
      .from('milestone_tasks')
      .select('id, current_count, tier_thresholds, task_type')
      .eq('milestone_id', milestoneId)
      .eq('label', label)
      .maybeSingle()
    return data
  }

  // 2. revenue_actual > 0 → Get Paid tracks
  if (move.revenue_actual > 0) {
    const singleSaleTask = await findTask('get_paid', 'Single sale')
    if (singleSaleTask) {
      // "Single sale" tracks the highest single revenue ever — use max
      const updated = await incrementTierTask(singleSaleTask.id, move.revenue_actual, {
        useMax: true,
        currentCount: singleSaleTask.current_count,
      })
      if (updated) reinforcedIds.push(singleSaleTask.id)
    }

    const monthlyIncomeTask = await findTask('get_paid', 'Monthly income')
    if (monthlyIncomeTask) {
      // "Monthly income" accumulates — add revenue
      const updated = await incrementTierTask(monthlyIncomeTask.id, move.revenue_actual)
      if (updated) reinforcedIds.push(monthlyIncomeTask.id)
    }
  }

  // 3. people_actual > 0 → Master It tracks
  if (move.people_actual > 0) {
    const sessionsTask = await findTask('master_it', 'Sessions delivered')
    if (sessionsTask) {
      const updated = await incrementTierTask(sessionsTask.id, 1)
      if (updated) reinforcedIds.push(sessionsTask.id)
    }

    const sizeTask = await findTask('master_it', 'Size of experience')
    if (sizeTask) {
      // "Size of experience" tracks the largest group ever — use max
      const updated = await incrementTierTask(sizeTask.id, move.people_actual, {
        useMax: true,
        currentCount: sizeTask.current_count,
      })
      if (updated) reinforcedIds.push(sizeTask.id)
    }
  }

  // 4. trunk_tags includes 'be_it' → Be It: accountability cadence
  if (Array.isArray(move.trunk_tags) && move.trunk_tags.includes('be_it')) {
    const accountabilityTask = await findTask('be_it', 'Accountability cadence')
    if (accountabilityTask) {
      const updated = await incrementTierTask(accountabilityTask.id, 1)
      if (updated) reinforcedIds.push(accountabilityTask.id)
    }
  }

  // 5. Store reinforced task IDs on the move
  if (reinforcedIds.length > 0) {
    await supabase
      .from('monopoly_moves')
      .update({ reinforced_task_ids: reinforcedIds, updated_at: new Date().toISOString() })
      .eq('id', move.id)
  }

  return reinforcedIds
}

/**
 * Toggle a setup task's completion state.
 * Returns the updated task.
 */
export async function toggleSetupTask(taskId) {
  const { data: task } = await supabase
    .from('milestone_tasks')
    .select('completed_at')
    .eq('id', taskId)
    .single()

  if (!task) return null

  const newVal = task.completed_at ? null : new Date().toISOString()
  const { data } = await supabase
    .from('milestone_tasks')
    .update({ completed_at: newVal, updated_at: new Date().toISOString() })
    .eq('id', taskId)
    .select()
    .single()

  return data
}

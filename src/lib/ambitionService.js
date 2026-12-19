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

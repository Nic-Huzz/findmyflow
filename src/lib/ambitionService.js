import { supabase } from './supabaseClient'
import { MILESTONE_STARTERS } from '../data/ambitionStarters'
import { LIVING_COSTS } from '../data/livingCosts'
import { getPlaybook } from '../data/rungPlaybooks/index'
import { CAREER_TO_LADDER } from '../data/careerLadders'
import { generateChallenges, challengesToTaskRows, computeOfferScoreFromTasks, OFFER_PIECE_LABELS } from './challengeGenerator'

const PER_PATH_TYPES = ['master_it', 'get_paid']
const GLOBAL_TYPES = ['live_well', 'regulate', 'be_it', 'live_there']

/**
 * Seed milestones + standard starter tasks for a quest.
 * If careerId is provided, also seeds career-specific playbook tasks.
 * Idempotent — safe to call multiple times (upserts).
 */
export async function seedMilestonesForQuest(userId, questId, careerId) {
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
    if (careerId) {
      await seedPlaybookTasks(ms.id, type, careerId)
    }
  }

  // Track career progress for peer matching
  if (careerId) {
    const ladderType = CAREER_TO_LADDER[careerId] || 'service'
    await supabase.from('user_career_progress').upsert({
      user_id: userId,
      quest_id: questId,
      career_id: careerId,
      current_rung: 'employed',
      ladder_type: ladderType,
      updated_at: new Date().toISOString(),
    }, { onConflict: 'user_id,quest_id' })
  }
}

/**
 * Seed global milestones (live_well, regulate, be_it, live_there). Call once per user.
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

  for (const trunk of ['core', 'tools', 'learning']) {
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
 * Seed career-specific tasks from rung playbooks using the challenge generator.
 * For get_paid: generates merged playbook + business-launch challenges, categorized
 *   into SETUP/BUILD/TEST/SYSTEM/MEASURE with courage tags + skill suggestions.
 * For master_it: seeds playbook education items.
 * Uses first transition (0_to_1) as default starting point.
 * Sort orders start at 100 to sit after generic starters.
 */
async function seedPlaybookTasks(milestoneId, milestoneType, careerId) {
  const playbook = getPlaybook(careerId)
  if (!playbook) return

  // Find the first available transition
  const transitionKey = playbook.rung_transitions?.['0_to_1']
    ? '0_to_1'
    : playbook.rung_transitions?.['1_to_2']
      ? '1_to_2'
      : Object.keys(playbook.rung_transitions || {})[0]
  if (!transitionKey) return

  const transition = playbook.rung_transitions[transitionKey]

  if (milestoneType === 'get_paid') {
    // Use the challenge generator for merged, deduplicated, categorized challenges
    const challengeMap = generateChallenges({
      careerId,
      transition: transitionKey,
    })

    const taskRows = challengesToTaskRows(challengeMap, milestoneId)

    for (let i = 0; i < taskRows.length; i++) {
      const row = taskRows[i]
      await supabase.from('milestone_tasks').upsert({
        milestone_id: row.milestone_id,
        trunk_type: row.trunk_type,
        label: row.label,
        task_type: row.task_type,
        gem_value: row.gem_value,
        sort_order: 100 + i,
        source: row.source,
        challenge_category: row.challenge_category,
        courage_tags: row.courage_tags,
        suggested_skills: row.suggested_skills,
      }, { onConflict: 'milestone_id,trunk_type,label' })
    }
  }

  if (milestoneType === 'master_it') {
    // Learning trunk: playbook education items (unchanged)
    const education = transition.education || []
    for (let i = 0; i < education.length; i++) {
      const edu = education[i]
      const name = edu.name || ''
      if (!name) continue
      const label = name.length > 80 ? name.slice(0, 77) + '...' : name
      await supabase.from('milestone_tasks').upsert({
        milestone_id: milestoneId,
        trunk_type: 'learning',
        label,
        task_type: 'setup',
        gem_value: 5,
        sort_order: 100 + i,
        source: 'playbook',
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

  // 1. Fetch milestones for this quest AND global milestones
  const { data: questMilestones } = await supabase
    .from('ambition_milestones')
    .select('id, milestone_type')
    .eq('user_id', userId)
    .eq('quest_id', move.quest_id)

  const { data: globalMilestones } = await supabase
    .from('ambition_milestones')
    .select('id, milestone_type')
    .eq('user_id', userId)
    .is('quest_id', null)

  const allMilestones = [...(questMilestones || []), ...(globalMilestones || [])]
  if (allMilestones.length === 0) return []

  const milestoneByType = {}
  for (const ms of allMilestones) {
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
      // Monthly income = sum of all revenue_actual for this quest this month
      const now = new Date()
      const monthStart = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-01`
      const { data: monthMoves } = await supabase
        .from('monopoly_moves')
        .select('revenue_actual')
        .eq('user_id', userId)
        .eq('quest_id', move.quest_id)
        .gt('revenue_actual', 0)
        .gte('created_at', monthStart)

      const monthlyTotal = (monthMoves || []).reduce((sum, m) => sum + (m.revenue_actual || 0), 0)
      await supabase
        .from('milestone_tasks')
        .update({
          current_count: monthlyTotal,
          current_tier: computeTier(monthlyTotal, monthlyIncomeTask.tier_thresholds),
          updated_at: new Date().toISOString(),
        })
        .eq('id', monthlyIncomeTask.id)
      reinforcedIds.push(monthlyIncomeTask.id)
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

  // 3b. KPI hit or smashed → Master It: 3% improvement inputs
  if (move.kpi_post_score && move.kpi_post_score >= 2) {
    const improvementTask = await findTask('master_it', '3% improvement inputs')
    if (improvementTask) {
      const updated = await incrementTierTask(improvementTask.id, 1)
      if (updated) reinforcedIds.push(improvementTask.id)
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

  // 4b. Experience post-score → Be It: Recognition
  if (move.experience_post_score) {
    const recognitionTask = await findTask('be_it', 'Recognition')
    if (recognitionTask) {
      // Map post-score (1-3) to tier thresholds: 1→tier1, 2→tier3, 3→tier5
      const scoreToCount = { 1: 1, 2: 3, 3: 5 }
      const newCount = scoreToCount[move.experience_post_score] || 1
      // Only upgrade, never downgrade
      if (newCount > (recognitionTask.current_count || 0)) {
        await supabase
          .from('milestone_tasks')
          .update({
            current_count: newCount,
            current_tier: computeTier(newCount, recognitionTask.tier_thresholds),
            updated_at: new Date().toISOString(),
          })
          .eq('id', recognitionTask.id)
        reinforcedIds.push(recognitionTask.id)
      }
    }
  }

  // 4c. Distribution post-score → Be It: Media leverage
  if (move.distribution_post_score) {
    const mediaTask = await findTask('be_it', 'Media leverage')
    if (mediaTask) {
      // Map post-score (1-3) to tier thresholds: 1→tier1, 2→tier3, 3→tier4
      const scoreToCount = { 1: 1, 2: 3, 3: 4 }
      const newCount = scoreToCount[move.distribution_post_score] || 1
      if (newCount > (mediaTask.current_count || 0)) {
        await supabase
          .from('milestone_tasks')
          .update({
            current_count: newCount,
            current_tier: computeTier(newCount, mediaTask.tier_thresholds),
            updated_at: new Date().toISOString(),
          })
          .eq('id', mediaTask.id)
        reinforcedIds.push(mediaTask.id)
      }
    }
  }

  // 5. revenue_actual > 0 → Live There: Afford it (income vs location cost)
  if (move.revenue_actual > 0) {
    const affordTask = await findTask('live_there', 'Afford it')
    if (affordTask) {
      // Sum all revenue this month across ALL quests (Afford it is global)
      const now = new Date()
      const monthStart = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-01`
      const { data: allMonthMoves } = await supabase
        .from('monopoly_moves')
        .select('revenue_actual')
        .eq('user_id', userId)
        .gt('revenue_actual', 0)
        .gte('created_at', monthStart)

      const monthlyTotal = (allMonthMoves || []).reduce((sum, m) => sum + (m.revenue_actual || 0), 0)
      // Pull location cost from user's dream_location, fallback to Bali
      const { data: questRow } = await supabase
        .from('quests').select('dream_location').eq('user_id', userId)
        .eq('status', 'active').eq('is_current_job', false)
        .not('dream_location', 'is', null).limit(1).maybeSingle()
      const loc = questRow?.dream_location || 'bali'
      const locationCost = LIVING_COSTS[loc]?.tiers?.comfortable?.total || 1500
      let affordLevel = 1
      if (monthlyTotal >= locationCost * 2) affordLevel = 3
      else if (monthlyTotal >= locationCost) affordLevel = 2

      if (affordLevel !== (affordTask.current_count || 0)) {
        await supabase
          .from('milestone_tasks')
          .update({
            current_count: affordLevel,
            current_tier: computeTier(affordLevel, affordTask.tier_thresholds),
            updated_at: new Date().toISOString(),
          })
          .eq('id', affordTask.id)
        reinforcedIds.push(affordTask.id)
      }
    }
  }

  // 6. Store reinforced task IDs on the move
  if (reinforcedIds.length > 0) {
    await supabase
      .from('monopoly_moves')
      .update({ reinforced_task_ids: reinforcedIds, updated_at: new Date().toISOString() })
      .eq('id', move.id)
  }

  return reinforcedIds
}

/**
 * Set a manual tier task's current_count directly (for user-picked tiers).
 * Recomputes current_tier from tier_thresholds.
 * Returns the updated task.
 */
export async function setTierLevel(taskId, newCount) {
  const { data: task } = await supabase
    .from('milestone_tasks')
    .select('tier_thresholds')
    .eq('id', taskId)
    .single()

  if (!task) return null

  const newTier = computeTier(newCount, task.tier_thresholds)

  const { data } = await supabase
    .from('milestone_tasks')
    .update({
      current_count: newCount,
      current_tier: newTier,
      updated_at: new Date().toISOString(),
    })
    .eq('id', taskId)
    .select()
    .single()

  return data
}

/**
 * Compute "Branches in range" for the Live There milestone.
 * Counts how many of the 5 Live Well branches are currently green.
 *
 * Thresholds (from research):
 *   Nourishment: receipt score 70+ (4-week rolling avg)
 *   Movement: daily slide 70+ (7-day avg)
 *   Sleep: 5+ of 7 days "woke rested without alarm" (7-day)
 *   Bonds: 3+ hours/day in person (7-day avg)
 *   Leisure: play share 70+ (7-day avg)
 *
 * All branches use value 0-100 except Sleep (0 or 1 per day) and Bonds (hours).
 * "In range" = green band.
 */
export async function computeBranchesInRange(userId) {
  // Fetch recent check-ins per branch
  const sevenDaysAgo = new Date()
  sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 6)
  const cutoff7 = sevenDaysAgo.toISOString().split('T')[0]

  const fourWeeksAgo = new Date()
  fourWeeksAgo.setDate(fourWeeksAgo.getDate() - 27)
  const cutoff28 = fourWeeksAgo.toISOString().split('T')[0]

  // Nourishment uses 4-week window, everything else uses 7-day
  const { data: allCheckins } = await supabase
    .from('branch_checkins')
    .select('branch, value, checkin_date')
    .eq('user_id', userId)
    .gte('checkin_date', cutoff28)
    .order('checkin_date', { ascending: true })

  if (!allCheckins || allCheckins.length === 0) return 0

  const byBranch = {}
  for (const c of allCheckins) {
    if (!byBranch[c.branch]) byBranch[c.branch] = []
    byBranch[c.branch].push(c)
  }

  let inRange = 0

  // Nourishment: 4-week avg of receipt scores, green at 70+
  const nourishment = byBranch['nourishment'] || []
  if (nourishment.length > 0) {
    const avg = nourishment.reduce((s, c) => s + (c.value || 0), 0) / nourishment.length
    if (avg >= 70) inRange++
  }

  // Movement: 7-day avg of daily slide (0-100), green at 70+
  const movement = (byBranch['movement'] || []).filter(c => c.checkin_date >= cutoff7)
  if (movement.length > 0) {
    const avg = movement.reduce((s, c) => s + (c.value || 0), 0) / movement.length
    if (avg >= 70) inRange++
  }

  // Sleep: count of "yes" days (value = 1) in last 7, green at 5+
  const sleep = (byBranch['sleep'] || []).filter(c => c.checkin_date >= cutoff7)
  if (sleep.length > 0) {
    const yesCount = sleep.filter(c => c.value >= 1).length
    if (yesCount >= 5) inRange++
  }

  // Bonds: 7-day avg of hours (value = hours), green at 3+
  const bonds = (byBranch['bonds'] || []).filter(c => c.checkin_date >= cutoff7)
  if (bonds.length > 0) {
    const avg = bonds.reduce((s, c) => s + (c.value || 0), 0) / bonds.length
    if (avg >= 3) inRange++
  }

  // Leisure: 7-day avg of play share (0-100), green at 70+
  const leisure = (byBranch['leisure'] || []).filter(c => c.checkin_date >= cutoff7)
  if (leisure.length > 0) {
    const avg = leisure.reduce((s, c) => s + (c.value || 0), 0) / leisure.length
    if (avg >= 70) inRange++
  }

  // Update the "Branches in range" milestone task
  const { data: liveThereMs } = await supabase
    .from('ambition_milestones')
    .select('id')
    .eq('user_id', userId)
    .eq('milestone_type', 'live_there')
    .is('quest_id', null)
    .maybeSingle()

  if (!liveThereMs) return inRange

  const { data: task } = await supabase
    .from('milestone_tasks')
    .select('id, current_count, tier_thresholds')
    .eq('milestone_id', liveThereMs.id)
    .eq('label', 'Branches in range')
    .maybeSingle()

  if (task && inRange !== (task.current_count || 0)) {
    await supabase
      .from('milestone_tasks')
      .update({
        current_count: inRange,
        current_tier: computeTier(inRange, task.tier_thresholds),
        updated_at: new Date().toISOString(),
      })
      .eq('id', task.id)
  }

  return inRange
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

/**
 * Save dimension ratings on a milestone task (micro-rating UX).
 * Called after completing a get_paid track challenge.
 * @param {string} taskId
 * @param {object} ratings - { vulnerability: 1-5, stakes: 1-5, rarity: 1-5, identity: 1-5, context: 1-5 }
 */
export async function saveDimensionRatings(taskId, ratings) {
  const { data } = await supabase
    .from('milestone_tasks')
    .update({
      dimension_ratings: ratings,
      updated_at: new Date().toISOString(),
    })
    .eq('id', taskId)
    .select()
    .single()

  return data
}

/**
 * Write a loop score to the loop_scores table.
 * The DB trigger auto-syncs to quest computed columns.
 * @param {string} userId
 * @param {string} questId
 * @param {'position'|'offer'|'flywheel'} loopType
 * @param {number} score
 * @param {object} [axisScores] - Per-axis breakdown
 * @param {object} [data] - Raw data snapshot
 * @param {string} [source='manual']
 */
export async function writeLoopScore(userId, questId, loopType, score, axisScores = null, data = null, source = 'manual') {
  const { data: row, error } = await supabase
    .from('loop_scores')
    .insert({
      user_id: userId,
      quest_id: questId,
      loop_type: loopType,
      score,
      axis_scores: axisScores,
      data,
      source,
    })
    .select()
    .single()

  if (error) console.error('writeLoopScore error:', error)
  return row
}

/**
 * Fetch the latest loop scores for a quest.
 * @param {string} userId
 * @param {string} questId
 * @returns {Promise<{position: number|null, offer: number|null, flywheel: number|null}>}
 */
export async function getLoopScores(userId, questId) {
  const { data: scores } = await supabase
    .from('loop_scores')
    .select('loop_type, score, scored_at')
    .eq('user_id', userId)
    .eq('quest_id', questId)
    .order('scored_at', { ascending: false })

  const result = { position: null, offer: null, flywheel: null }
  if (!scores) return result

  // Take the latest score per loop type
  for (const s of scores) {
    if (result[s.loop_type] === null) {
      result[s.loop_type] = s.score
    }
  }
  return result
}

/**
 * Seed loop scores (0/0/0) for a quest if none exist yet.
 * Called on first visit so the LoopScoreBar always renders.
 * Returns true if scores were seeded, false if they already existed.
 */
export async function seedLoopScoresIfNeeded(userId, questId) {
  if (!userId || !questId) return false

  const { data: existing } = await supabase
    .from('loop_scores')
    .select('id')
    .eq('user_id', userId)
    .eq('quest_id', questId)
    .limit(1)

  if (existing && existing.length > 0) return false

  // Seed all three loops at 0
  for (const loopType of ['position', 'offer', 'flywheel']) {
    await supabase.from('loop_scores').insert({
      user_id: userId,
      quest_id: questId,
      loop_type: loopType,
      score: 0,
      source: 'seed',
    })
  }
  return true
}

/**
 * Recompute offer score from the current state of get_paid learning tasks.
 * Finds the get_paid milestone for a quest, reads all learning tasks,
 * checks the 6 offer pieces, computes the score, and writes to loop_scores.
 *
 * Call this after toggling a get_paid learning task.
 */
export async function recomputeOfferScore(userId, questId) {
  if (!userId || !questId) return null

  // Find the get_paid milestone for this quest
  const { data: milestone } = await supabase
    .from('ambition_milestones')
    .select('id')
    .eq('user_id', userId)
    .eq('quest_id', questId)
    .eq('milestone_type', 'get_paid')
    .maybeSingle()

  if (!milestone) return null

  // Fetch all learning tasks for this milestone
  const { data: tasks } = await supabase
    .from('milestone_tasks')
    .select('label, completed_at, trunk_type')
    .eq('milestone_id', milestone.id)
    .eq('trunk_type', 'learning')

  if (!tasks) return null

  // Compute offer score from the 6 offer piece tasks
  const score = computeOfferScoreFromTasks(tasks)

  // Build axis_scores breakdown for visibility
  const axisScores = {}
  for (const [pieceKey, label] of Object.entries(OFFER_PIECE_LABELS)) {
    const task = tasks.find(t => t.label === label)
    axisScores[pieceKey] = task?.completed_at ? 1 : 0
  }

  // Write the new score
  return writeLoopScore(userId, questId, 'offer', score, axisScores, null, 'auto')
}

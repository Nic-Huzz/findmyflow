import { supabase } from './supabaseClient'
import { postFeedEvent } from './communityFeed'
import { JOURNEY_CHAPTERS, isChapterTransition } from '../data/journeyChapters'

/**
 * Checks if a user qualifies for a hero stage graduation.
 * Returns { from, to, stageData } if graduated, or null if no change.
 *
 * Designed to be called on Challenge.jsx mount.
 * CASCADES: advances to the highest qualifying stage in one pass.
 *
 * Stage triggers:
 *   2: First NS check-in OR 1+ completed challenge
 *   3: 10+ dome ticks OR essence completed OR 1+ quest
 *   4: Essence Mirror + avatar
 *   5: Choose Quests completed (1+ quest created)
 *   6: 5+ courage challenges completed
 *   7: First healing flow started
 *   8: 3+ healing outcomes + 20+ courage completed
 *   9: First income > 0 (income_self_reports)
 *   10: 3+ months income > 0
 *   11: Income >= expenses target
 *   12: Self-declared (deferred)
 */
export async function checkHeroGraduation(userId) {
  const { data: stageData } = await supabase
    .from('user_stage_progress')
    .select('current_journey_level, essence_mirror_completed, hero_avatar_url, persona, expenses_target_cents')
    .eq('user_id', userId)
    .maybeSingle()

  const currentStage = stageData?.current_journey_level || 0

  // Fetch all the data we need in parallel (one round trip)
  const [
    { count: nsCount },
    { count: domeCount },
    { count: questCount },
    { count: courageCount },
    { count: healingCount },
    { count: patternCount },
    { count: incomeCount },
    { data: essenceProfile },
  ] = await Promise.all([
    supabase.from('nervous_system_checkins').select('id', { count: 'exact', head: true }).eq('user_id', userId),
    supabase.from('experience_dome_ratings').select('id', { count: 'exact', head: true }).eq('user_id', userId),
    supabase.from('quests').select('id', { count: 'exact', head: true }).eq('user_id', userId).eq('status', 'active'),
    supabase.from('groan_challenges').select('id', { count: 'exact', head: true }).eq('user_id', userId).eq('status', 'completed'),
    supabase.from('healing_intentions').select('id', { count: 'exact', head: true }).eq('user_id', userId).not('outcome', 'is', null),
    supabase.from('pattern_healing_responses').select('id', { count: 'exact', head: true }).eq('user_id', userId).eq('healing_stage', 'recognised'),
    supabase.from('income_self_reports').select('id', { count: 'exact', head: true }).eq('user_id', userId).gt('amount_cents', 0),
    supabase.from('lead_flow_profiles').select('essence_archetype, custom_essence_name').eq('user_id', userId).maybeSingle(),
  ])

  const hasEssence = stageData?.essence_mirror_completed && stageData?.hero_avatar_url
  const totalHealing = (healingCount || 0) + (patternCount || 0)

  // Cascade: find the highest stage this user qualifies for
  let highestQualified = currentStage

  // →2: First NS check-in OR any completed challenge (catches users who skipped check-in)
  if (highestQualified < 2 && ((nsCount || 0) > 0 || (courageCount || 0) > 0)) highestQualified = 2

  // →3: 10+ dome ticks OR essence done OR 1+ quest (catches users who skipped the dome)
  if (highestQualified < 3 && ((domeCount || 0) >= 10 || hasEssence || (questCount || 0) > 0)) highestQualified = 3

  // →4: Essence Mirror + avatar
  if (highestQualified < 4 && hasEssence) highestQualified = 4

  // →5: 1+ active quest
  if (highestQualified < 5 && (questCount || 0) > 0) highestQualified = 5

  // →6: 5+ courage challenges completed
  if (highestQualified < 6 && (courageCount || 0) >= 5) highestQualified = 6

  // →7: 1+ healing with outcome (requires stage 6 already reached)
  if (highestQualified >= 6 && highestQualified < 7 && totalHealing > 0) highestQualified = 7

  // →8: 3+ healing outcomes + 20+ courage
  if (highestQualified < 8 && totalHealing >= 3 && (courageCount || 0) >= 20) highestQualified = 8

  // →9: First income > 0
  if (highestQualified < 9 && (incomeCount || 0) > 0) highestQualified = 9

  // →10: 3+ months income > 0
  if (highestQualified < 10 && (incomeCount || 0) >= 3) highestQualified = 10

  // →11: Income >= expenses target
  if (highestQualified < 11 && stageData?.expenses_target_cents > 0) {
    const { data: latest } = await supabase.from('income_self_reports')
      .select('amount_cents').eq('user_id', userId)
      .order('month_year', { ascending: false }).limit(1).maybeSingle()
    if (latest?.amount_cents > 0 && latest.amount_cents >= stageData.expenses_target_cents) highestQualified = 11
  }

  // Stage 12: Self-declared (deferred)

  const newStage = highestQualified > currentStage ? highestQualified : null

  // If graduated, update the stage (upsert to handle missing rows)
  if (newStage !== null && newStage > currentStage) {
    try {
      await supabase
        .from('user_stage_progress')
        .upsert({
          user_id: userId,
          current_journey_level: newStage,
          conversations_logged: stageData?.conversations_logged || 0,
        }, { onConflict: 'user_id' })
    } catch {
      // ignore upsert errors
    }

    // Post chapter-aware events to community feed
    // Find which step this hero stage corresponds to
    let stepInfo = null
    for (const chapter of JOURNEY_CHAPTERS) {
      const step = chapter.steps.find(s => s.heroStage === newStage)
      if (step) {
        stepInfo = { chapter, step }
        break
      }
    }

    // Post step completion
    if (stepInfo) {
      postFeedEvent(
        userId,
        'chapter_step',
        stepInfo.step.name,
        `Stage ${stepInfo.chapter.circleStage}: ${stepInfo.chapter.name}`,
        { circleStage: stepInfo.chapter.circleStage, chapterName: stepInfo.chapter.name, stepName: stepInfo.step.name, stepDesc: stepInfo.step.desc }
      )
    }

    // Post chapter graduation if crossing a boundary (Search→Challenge at 6, Challenge→Breakthrough at 8)
    const chapterTransition = isChapterTransition(currentStage, newStage)
    if (chapterTransition) {
      const chapter = JOURNEY_CHAPTERS.find(c => c.id === chapterTransition)
      if (chapter) {
        postFeedEvent(
          userId,
          'chapter_graduation',
          `Entered Stage ${chapter.circleStage}: ${chapter.name}`,
          chapter.tagline,
          { circleStage: chapter.circleStage, chapterName: chapter.name, tagline: chapter.tagline }
        )
      }
    }

    // Mystery box: hero stage milestones
    if (newStage === 4 || newStage === 7 || newStage === 9) {
      import('./mysteryBoxes').then(m => {
        const tier = newStage === 9 ? 'legendary' : newStage === 7 ? 'gold' : 'gold'
        m.earnMysteryBox(userId, `hero_stage_${newStage}`, tier)
      }).catch(() => {})
    }

    return {
      from: currentStage,
      to: newStage,
      stageData: {
        ...stageData,
        essence_name: essenceProfile?.custom_essence_name || essenceProfile?.essence_archetype || null,
      },
    }
  }

  return null
}

import { supabase } from './supabaseClient'
import { postFeedEvent } from './communityFeed'
import { JOURNEY_CHAPTERS, isChapterTransition } from '../data/journeyChapters'

/**
 * Checks if a user qualifies for a hero stage graduation.
 * Returns { from, to, stageData } if graduated, or null if no change.
 *
 * Designed to be called on Challenge.jsx mount. Cheap queries (~50ms).
 * Only advances ONE stage per call — subsequent mounts catch further graduations.
 *
 * Stage triggers (see docs/features/experience-dome-full-system-reference.md):
 *   2: First NS check-in
 *   3: Dome completed (10+ ticks)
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
    .select('current_journey_level, essence_mirror_completed, hero_avatar_url, persona')
    .eq('user_id', userId)
    .maybeSingle()

  const currentStage = stageData?.current_journey_level || 0
  let newStage = null

  // →2: First NS check-in
  if (currentStage < 2) {
    const { count } = await supabase
      .from('nervous_system_checkins')
      .select('id', { count: 'exact', head: true })
      .eq('user_id', userId)
    if (count > 0) newStage = 2
  }

  // 2→3: Dome completed (10+ experience ticks)
  if (currentStage === 2) {
    const { count } = await supabase
      .from('experience_dome_ratings')
      .select('id', { count: 'exact', head: true })
      .eq('user_id', userId)
    if (count >= 10) newStage = 3
  }

  // 3→4: Essence Mirror completed + hero avatar generated
  if (currentStage === 3) {
    if (stageData?.essence_mirror_completed && stageData?.hero_avatar_url) {
      newStage = 4
    }
  }

  // 4→5: Choose Quests completed (1+ quest created)
  if (currentStage === 4) {
    const { count } = await supabase
      .from('quests')
      .select('id', { count: 'exact', head: true })
      .eq('user_id', userId)
      .eq('status', 'active')
    if (count > 0) newStage = 5
  }

  // 5→6: 5+ courage challenges completed
  if (currentStage === 5) {
    const { count } = await supabase
      .from('groan_challenges')
      .select('id', { count: 'exact', head: true })
      .eq('user_id', userId)
      .eq('status', 'completed')
    if (count >= 5) newStage = 6
  }

  // 6→7: First healing flow started
  if (currentStage === 6) {
    const { count } = await supabase
      .from('healing_intentions')
      .select('id', { count: 'exact', head: true })
      .eq('user_id', userId)
    if (count > 0) newStage = 7
  }

  // 7→8: 3+ healing flows with outcome + 20+ courage completed
  // Healing = per-task healing_intentions + pattern-level voice healing
  if (currentStage === 7) {
    const [{ count: healingCount }, { count: patternCount }, { count: courageCount }] = await Promise.all([
      supabase
        .from('healing_intentions')
        .select('id', { count: 'exact', head: true })
        .eq('user_id', userId)
        .not('outcome', 'is', null),
      supabase
        .from('pattern_healing_responses')
        .select('id', { count: 'exact', head: true })
        .eq('user_id', userId)
        .eq('healing_stage', 'recognised'),
      supabase
        .from('groan_challenges')
        .select('id', { count: 'exact', head: true })
        .eq('user_id', userId)
        .eq('status', 'completed'),
    ])
    if ((healingCount + patternCount) >= 3 && courageCount >= 20) newStage = 8
  }

  // 8→9: First income reported > 0
  if (currentStage === 8) {
    const { count } = await supabase
      .from('income_self_reports')
      .select('id', { count: 'exact', head: true })
      .eq('user_id', userId)
      .gt('amount_cents', 0)
    if (count > 0) newStage = 9
  }

  // 9→10: 3+ months with income > 0
  if (currentStage === 9) {
    const { count } = await supabase
      .from('income_self_reports')
      .select('id', { count: 'exact', head: true })
      .eq('user_id', userId)
      .gt('amount_cents', 0)
    if (count >= 3) newStage = 10
  }

  // 10→11: Income >= expenses target (expenses_target_cents UI deferred to stage 10 scope)
  if (currentStage === 10) {
    const [{ data: latest }, { data: stage }] = await Promise.all([
      supabase.from('income_self_reports')
        .select('amount_cents').eq('user_id', userId)
        .order('month_year', { ascending: false }).limit(1).maybeSingle(),
      supabase.from('user_stage_progress')
        .select('expenses_target_cents').eq('user_id', userId).maybeSingle(),
    ])
    if (latest?.amount_cents > 0 && stage?.expenses_target_cents > 0
        && latest.amount_cents >= stage.expenses_target_cents) {
      newStage = 11
    }
  }

  // Stage 12: Self-declared + threshold (deferred)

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
      stageData,
    }
  }

  return null
}

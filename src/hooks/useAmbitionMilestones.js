import { useState, useEffect, useCallback, useRef } from 'react'
import { supabase } from '../lib/supabaseClient'
import { seedMilestonesForQuest, seedGlobalMilestones, toggleSetupTask, setTierLevel, computeBranchesInRange, getLoopScores, saveDimensionRatings, seedLoopScoresIfNeeded, recomputeOfferScore } from '../lib/ambitionService'
import { hapticLight } from '../lib/haptics'

export default function useAmbitionMilestones(userId) {
  const [milestones, setMilestones] = useState([])
  const [tasks, setTasks] = useState([])
  const [locks, setLocks] = useState([])
  const [quests, setQuests] = useState([])
  const [loopScores, setLoopScores] = useState({ position: null, offer: null, flywheel: null })
  const [launchOutputs, setLaunchOutputs] = useState([])
  const [selectedQuestId, setSelectedQuestIdRaw] = useState(() => {
    try { return localStorage.getItem('ambition_selected_quest') || null } catch { return null }
  })
  const [loading, setLoading] = useState(true)
  const [seeded, setSeeded] = useState(false)
  const hasAutoSelected = useRef(false)
  const togglingRef = useRef(new Set())

  const setSelectedQuestId = useCallback((id) => {
    setSelectedQuestIdRaw(id)
    try { if (id) localStorage.setItem('ambition_selected_quest', id); else localStorage.removeItem('ambition_selected_quest') } catch {}
  }, [])

  // Fetch all quests for path picker
  const fetchQuests = useCallback(async () => {
    if (!userId) return
    const { data } = await supabase
      .from('quests')
      .select('id, label, skill_tags, big_ambition, big_ambition_unlocked, career_id')
      .eq('user_id', userId)
      .eq('status', 'active')
      .eq('is_current_job', false)
      .order('created_at', { ascending: true })
    setQuests(data || [])
    // Auto-select: use saved quest if still valid, otherwise first quest
    if (!hasAutoSelected.current && data?.length > 0) {
      let saved = null
      try { saved = localStorage.getItem('ambition_selected_quest') } catch {}
      if (saved && data.some(q => q.id === saved)) {
        setSelectedQuestIdRaw(saved)
      } else {
        setSelectedQuestId(data[0].id)
      }
      hasAutoSelected.current = true
    }
  }, [userId, setSelectedQuestId])

  // Fetch milestones, tasks, locks (sequential: milestones first, then tasks/locks using IDs)
  const fetchAll = useCallback(async () => {
    if (!userId) return
    setLoading(true)

    // Step 1: fetch milestones
    const { data: ms } = await supabase
      .from('ambition_milestones').select('*').eq('user_id', userId)

    const milestoneIds = (ms || []).map(m => m.id)

    // Step 2: fetch tasks + locks in parallel using milestone IDs
    if (milestoneIds.length > 0) {
      const [{ data: ts }, { data: ls }] = await Promise.all([
        supabase.from('milestone_tasks').select('*').in('milestone_id', milestoneIds),
        supabase.from('milestone_locks').select('*').in('milestone_id', milestoneIds),
      ])
      setTasks(ts || [])
      setLocks(ls || [])
    } else {
      setTasks([])
      setLocks([])
    }

    // Fetch business launch outputs (all quests, filtered in component)
    const { data: lo } = await supabase
      .from('business_launch_outputs')
      .select('quest_id, phase, status, output, updated_at')
      .eq('user_id', userId)
    setLaunchOutputs(lo || [])

    setMilestones(ms || [])
    setLoading(false)
  }, [userId])

  // Initial load: fetch quests, then milestones
  useEffect(() => {
    if (!userId) return
    fetchQuests().then(() => fetchAll())
  }, [userId, fetchQuests, fetchAll])

  // Seed milestones for quests that don't have them yet (on first load)
  useEffect(() => {
    if (!userId || seeded || loading || quests.length === 0) return
    const questIds = new Set(milestones.filter(m => m.quest_id).map(m => m.quest_id))
    const unseeded = quests.filter(q => !questIds.has(q.id))

    // Check if all 4 global types exist (live_well, regulate, be_it, live_there)
    const globalTypes = new Set(milestones.filter(m => !m.quest_id).map(m => m.milestone_type))
    const EXPECTED_GLOBALS = 4 // live_well, regulate, be_it, live_there — count matches GLOBAL_TYPES in ambitionService.js
    const missingGlobals = globalTypes.size < EXPECTED_GLOBALS

    // Also check for quests that have career_id but no playbook tasks yet
    // (career_id was set after milestones were already seeded)
    const needsPlaybook = quests.filter(q => {
      if (!q.career_id || unseeded.some(u => u.id === q.id)) return false
      const questMilestones = milestones.filter(m => m.quest_id === q.id)
      const getPaidMs = questMilestones.find(m => m.milestone_type === 'get_paid')
      if (!getPaidMs) return false
      const hasPbTasks = tasks.some(t => t.milestone_id === getPaidMs.id && t.source === 'playbook')
      return !hasPbTasks
    })

    if (unseeded.length > 0 || missingGlobals || needsPlaybook.length > 0) {
      (async () => {
        for (const q of unseeded) {
          await seedMilestonesForQuest(userId, q.id, q.career_id || null)
        }
        for (const q of needsPlaybook) {
          // Re-run seed which upserts milestones and adds playbook tasks
          await seedMilestonesForQuest(userId, q.id, q.career_id)
        }
        if (missingGlobals) {
          await seedGlobalMilestones(userId)
        }
        setSeeded(true)
        await fetchAll()
      })()
    } else {
      setSeeded(true)
    }
  }, [userId, quests, milestones, tasks, loading, seeded, fetchAll])

  // Compute "Branches in range" once on load (auto-track for Live There)
  const branchesComputed = useRef(false)
  useEffect(() => {
    if (!userId || !seeded || branchesComputed.current) return
    branchesComputed.current = true
    computeBranchesInRange(userId).then(() => fetchAll())
  }, [userId, seeded]) // eslint-disable-line react-hooks/exhaustive-deps

  // Fetch loop scores when selected quest changes (seed 0/0/0 on first visit)
  const seedingRef = useRef(false)
  useEffect(() => {
    if (!userId || !selectedQuestId) {
      setLoopScores({ position: null, offer: null, flywheel: null })
      return
    }
    let cancelled = false
    ;(async () => {
      if (!seedingRef.current) {
        seedingRef.current = true
        await seedLoopScoresIfNeeded(userId, selectedQuestId)
        seedingRef.current = false
      }
      if (cancelled) return
      const scores = await getLoopScores(userId, selectedQuestId)
      if (!cancelled) setLoopScores(scores)
    })()
    return () => { cancelled = true; seedingRef.current = false }
  }, [userId, selectedQuestId])

  // Toggle a setup task (guarded against rapid double-tap)
  // After toggle, recompute offer score if this is a get_paid quest task
  const handleToggleTask = useCallback(async (taskId) => {
    if (togglingRef.current.has(taskId)) return Promise.resolve()
    togglingRef.current.add(taskId)
    hapticLight()
    await toggleSetupTask(taskId)
    await fetchAll()

    // Recompute offer score if the toggled task belongs to a get_paid milestone
    if (userId && selectedQuestId) {
      await recomputeOfferScore(userId, selectedQuestId)
      const scores = await getLoopScores(userId, selectedQuestId)
      setLoopScores(scores)
    }

    togglingRef.current.delete(taskId)
  }, [fetchAll, userId, selectedQuestId])

  const handleSetTierLevel = useCallback(async (taskId, newCount) => {
    hapticLight()
    await setTierLevel(taskId, newCount)
    await fetchAll()
  }, [fetchAll])

  const handleSaveDimensionRatings = useCallback(async (taskId, ratings) => {
    hapticLight()
    await saveDimensionRatings(taskId, ratings)
    await fetchAll()
  }, [fetchAll])

  // Helper: get milestones for the selected quest (per-path + global)
  const getActiveMilestones = useCallback(() => {
    if (!selectedQuestId) return milestones.filter(m => !m.quest_id) // globals only
    return [
      ...milestones.filter(m => m.quest_id === selectedQuestId),
      ...milestones.filter(m => !m.quest_id),
    ]
  }, [milestones, selectedQuestId])

  // Helper: get tasks for a specific milestone
  const getTasksForMilestone = useCallback((milestoneId) => {
    return tasks.filter(t => t.milestone_id === milestoneId).sort((a, b) => a.sort_order - b.sort_order)
  }, [tasks])

  // Helper: get locks for a specific milestone
  const getLocksForMilestone = useCallback((milestoneId) => {
    return locks.filter(l => l.milestone_id === milestoneId)
  }, [locks])

  return {
    milestones, tasks, locks, quests, loading, loopScores, launchOutputs,
    selectedQuestId, setSelectedQuestId,
    getActiveMilestones, getTasksForMilestone, getLocksForMilestone,
    toggleTask: handleToggleTask,
    setTierLevel: handleSetTierLevel,
    saveDimensionRatings: handleSaveDimensionRatings,
    refresh: fetchAll,
  }
}

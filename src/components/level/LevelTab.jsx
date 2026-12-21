/**
 * LevelTab.jsx
 *
 * Main template component for rendering any level from config.
 * Composes: SweetSpotGraph, ZoneDiagnosis, DeepDiveCard,
 * BossFightCard, MilestoneCard, ProgressBars.
 *
 * Phase 4: all state is local/placeholder. Phase 5 will wire to DB.
 *
 * Created: 2026-03-27
 */

import { useState, useEffect, useCallback, useRef, useMemo } from 'react'
import { useNavigate } from 'react-router-dom'
import { supabase } from '../../lib/supabaseClient'
import { getWeekStartLocal } from '../../lib/dateUtils'
import { hapticLight } from '../../lib/haptics'
import { useAuth } from '../../auth/AuthProvider'
import { DOME_DIMENSIONS, getNumericTier } from '../../data/domeDimensions'
import confetti from 'canvas-confetti'
import { getLevelConfig, LEVEL_CONFIG } from './LevelConfig'
import { STATES, STATE_META } from '../LifePathMap/lifePaths'
import QuestBoardCard from '../QuestBoardCard'
import { getCareerMatches, QUADRANT_META } from '../../lib/careerMatchEngine'
import DeepDiveCard from './DeepDiveCard'
import BossFightCard from './BossFightCard'
import MilestoneCard from './MilestoneCard'
import MilestoneCommitModal from './MilestoneCommitModal'
import MilestoneReflectModal from './MilestoneReflectModal'
import ProgressBars from './ProgressBars'
import SweetSpotGraph from './SweetSpotGraph'
import useCapacityScore from '../../hooks/useCapacityScore'
import JourneyGraphPopup from '../JourneyGraphPopup'
import WeeklyFocus from './WeeklyFocus'
import './WeeklyFocus.css'
import './LevelTab.css'
import FinancialSecurityCard from '../FinancialSecurityCard'

export default function LevelTab({ currentLevel = 1, maxUnlockedLevel = null, userId = null, capacityRefresh = 0, onRefreshPoints = null, onLevelChange = null, onNavigateTab = null, onGraduate = null }) {
  const { user } = useAuth()
  const navigate = useNavigate()
  // maxUnlockedLevel is the user's actual journey level from DB. currentLevel is which level they're viewing.
  const unlockedLevel = maxUnlockedLevel ?? currentLevel
  const config = getLevelConfig(currentLevel)

  // Quadrant score data (Safety x Expression)
  const scoreData = useCapacityScore(userId, capacityRefresh)

  // DB-backed zone state (reads from user_level_progress if available)
  const [selectedZone, setSelectedZone] = useState(null)
  const [boss, setBoss] = useState(null)
  const [zoneLoaded, setZoneLoaded] = useState(false)
  const [hasEssenceAvatar, setHasEssenceAvatar] = useState(false)
  const [hasLifeMap, setHasLifeMap] = useState(false)
  const [hasCareerClarity, setHasCareerClarity] = useState(false)
  const [showJourney, setShowJourney] = useState(false)

  const [hasPeopleMatching, setHasPeopleMatching] = useState(false)
  const [hasHealingCompass, setHasHealingCompass] = useState(false)
  const [hasPlaylistUpdate, setHasPlaylistUpdate] = useState(false)
  const [hasFlowDeepDive, setHasFlowDeepDive] = useState({}) // generic tracker for flow-based deep dives
  const [hasWoundMap, setHasWoundMap] = useState(false)
  const [hasLifePaths, setHasLifePaths] = useState(false)
  const [hasCareerAlignment, setHasCareerAlignment] = useState(false)
  const [lifePathCareers, setLifePathCareers] = useState([]) // careers from life_path_sessions
  const [lifePathCurrentState, setLifePathCurrentState] = useState(null)
  const [lifePathSafety, setLifePathSafety] = useState(0)
  // showPathMap removed — now navigates to /quest-map

  // Quest board state
  const [quests, setQuests] = useState([])
  const [questTasks, setQuestTasks] = useState({}) // { questId: [tasks] }
  const [questExperiences, setQuestExperiences] = useState({}) // { questId: [experiences] }
  const [showAddQuest, setShowAddQuest] = useState(false)
  const [showExploreMenu, setShowExploreMenu] = useState(false)
  const [addQuestLabel, setAddQuestLabel] = useState('')
  const [addQuestState, setAddQuestState] = useState(null)
  const [addQuestSaving, setAddQuestSaving] = useState(false)
  const [skillLevelPicker, setSkillLevelPicker] = useState(null) // { questId, skills: ['performing', ...] }
  const [addQuestCareerId, setAddQuestCareerId] = useState(null) // career_id from life paths dropdown
  const [addQuestCustom, setAddQuestCustom] = useState(false) // true = typing new path, false = picked from dropdown
  const [activeStruggle, setActiveStruggle] = useState(null) // which struggle pill is open
  const [matrixData, setMatrixData] = useState(null) // { actionScore, clarityPct, zone, total }
  const [hasCurrentJob, setHasCurrentJob] = useState(false)
  const [hasDomeData, setHasDomeData] = useState(false)

  // Radar progress data for quest tiles
  const [radarProgress, setRadarProgress] = useState({}) // { questId: { dimId: maxLevel } }
  const [radarAliveness, setRadarAliveness] = useState({}) // { questId: { baseline, latest } }

  const activePathQuests = useMemo(() =>
    quests.filter(q => q.status === 'active' && q.label !== 'Healing Work' && !q.is_bridge_job && q.path_type !== 'financial_security'),
  [quests])

  // Weekly focus state (lifted from WeeklyFocus — shared with QuestBoardCard)
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const WEEK_KEY = useMemo(() => 'weekly_focus_challenge_' + getWeekStartLocal(), [])
  const [weeklyFocusId, setWeeklyFocusId] = useState(null)
  const [weeklyFocusCompleted, setWeeklyFocusCompleted] = useState(false)

  useEffect(() => {
    const stored = localStorage.getItem(WEEK_KEY)
    if (stored) {
      try {
        const parsed = JSON.parse(stored)
        setWeeklyFocusId(parsed.taskId)
        setWeeklyFocusCompleted(!!parsed.completed)
      } catch { /* ignore */ }
    }
  }, [WEEK_KEY])

  // Sync: if focused task was completed via QuestBoardCard, mark completed
  useEffect(() => {
    if (!weeklyFocusId || weeklyFocusCompleted) return
    for (const q of quests) {
      const task = (questTasks[q.id] || []).find(t => t.id === weeklyFocusId)
      if (task?.done) {
        localStorage.setItem(WEEK_KEY, JSON.stringify({ taskId: weeklyFocusId, completed: true }))
        setWeeklyFocusCompleted(true)
        break
      }
    }
  }, [weeklyFocusId, weeklyFocusCompleted, quests, questTasks, WEEK_KEY])

  const saveWeeklyFocus = useCallback((taskId) => {
    localStorage.setItem(WEEK_KEY, JSON.stringify({ taskId, completed: false }))
    setWeeklyFocusId(taskId)
    setWeeklyFocusCompleted(false)
    hapticLight()
  }, [WEEK_KEY])

  const clearWeeklyFocus = useCallback(() => {
    localStorage.removeItem(WEEK_KEY)
    setWeeklyFocusId(null)
    setWeeklyFocusCompleted(false)
  }, [WEEK_KEY])

  // Load matrix data (Action Score + Clarity)
  useEffect(() => {
    if (!userId) return
    import('../../lib/scoreUtilities').then(async (m) => {
      const [actionResult, clarityPct] = await Promise.all([
        m.calculateActionScore(userId),
        m.calculateClarityScore(userId),
      ])
      const zone = m.getZone(actionResult.score, clarityPct)
      setMatrixData({ actionScore: actionResult.score, clarityPct, zone, total: actionResult.total, aligned: actionResult.aligned })
    }).catch(err => console.warn('Matrix data load error:', err))
  }, [userId])
  const [courageCount, setCourageCount] = useState(0) // all-time completed courage challenges
  const [unlockExplainer, setUnlockExplainer] = useState(null) // 'courage' | 'healing' | null
  const [hasCuriosityCompass, setHasCuriosityCompass] = useState(false)
  const [hasHealingCompletion, setHasHealingCompletion] = useState(false)
  const [hasPlaylistCompletion, setHasPlaylistCompletion] = useState(false)
  const [hasPlaySkills, setHasPlaySkills] = useState(false)
  const [hasWahoos, setHasWahoos] = useState(false)
  const [tuneDaysDone, setTuneDaysDone] = useState(0)
  const [courageDone, setCourageDone] = useState(0)
  const [healingDone, setHealingDone] = useState(0)

  // Milestone state
  const [milestoneCommitment, setMilestoneCommitment] = useState(null)
  const [milestoneCompleted, setMilestoneCompleted] = useState(false)
  const [showCommitModal, setShowCommitModal] = useState(false)
  const [showReflectModal, setShowReflectModal] = useState(false)
  const [graduatedTo, setGraduatedTo] = useState(null)

  // Load quests + tasks
  const loadQuests = useCallback(async () => {
    if (!userId) return
    const { data: questData } = await supabase
      .from('quests')
      .select('*')
      .eq('user_id', userId)
      .order('sort_order', { ascending: true })
    if (questData) {
      setQuests(questData)
      setHasCurrentJob(questData.some(q => q.is_current_job))
      // Load tasks + experiences for all quests
      const questIds = questData.map(q => q.id)
      // Fetch courage count in parallel with tasks
      supabase.from('groan_challenges')
        .select('id', { count: 'exact', head: true })
        .eq('user_id', userId)
        .eq('status', 'completed')
        .then(({ count }) => setCourageCount(count || 0))

      if (questIds.length > 0) {
        const [taskRes, expRes] = await Promise.all([
          supabase.from('quest_tasks').select('*').in('quest_id', questIds).order('sort_order', { ascending: true }),
          supabase.from('quest_experiences').select('*').in('quest_id', questIds).order('sort_order', { ascending: true }),
        ])
        if (taskRes.data) {
          const grouped = {}
          taskRes.data.forEach(t => {
            if (!grouped[t.quest_id]) grouped[t.quest_id] = []
            grouped[t.quest_id].push(t)
          })
          setQuestTasks(grouped)
        }
        if (expRes.data) {
          const grouped = {}
          expRes.data.forEach(e => {
            if (!grouped[e.quest_id]) grouped[e.quest_id] = []
            grouped[e.quest_id].push(e)
          })
          setQuestExperiences(grouped)
        }

        // Load radar progress: cumulative dimension levels from completed courage challenges
        const groanIds = (taskRes.data || []).filter(t => t.groan_challenge_id).map(t => t.groan_challenge_id)
        const questByGroan = {}
        ;(taskRes.data || []).forEach(t => { if (t.groan_challenge_id) questByGroan[t.groan_challenge_id] = t.quest_id })

        const progressMap = {}
        if (groanIds.length > 0) {
          const { data: groanData } = await supabase
            .from('groan_challenges')
            .select('id, dimension_values, completed_at')
            .in('id', groanIds)
            .eq('status', 'completed')

          // Compute dynamic ceiling from earliest challenge
          const allDates = (groanData || []).map(g => g.completed_at).filter(Boolean)
          const firstDate = allDates.length > 0 ? allDates.reduce((min, d) => d < min ? d : min) : null
          const ceiling = firstDate
            ? 100 * Math.max(1, Math.ceil((Date.now() - new Date(firstDate).getTime()) / 86400000 / 365))
            : 100

          // Cumulative SUM per dimension per quest
          const cumulativeMap = {}
          groanData?.forEach(g => {
            if (!g.dimension_values) return
            const qId = questByGroan[g.id]
            if (!qId) return
            if (!cumulativeMap[qId]) cumulativeMap[qId] = {}
            for (const [dimId, rawVal] of Object.entries(g.dimension_values)) {
              const dim = DOME_DIMENSIONS.find(d => d.id === dimId)
              if (!dim) continue
              const val = dim.type === 'numeric' && rawVal > dim.maxLevel ? getNumericTier(dimId, rawVal) : rawVal
              if (!val || val <= 0) continue
              cumulativeMap[qId][dimId] = (cumulativeMap[qId][dimId] || 0) + val
            }
          })

          // Convert to 0-1 ratios
          for (const qId of Object.keys(cumulativeMap)) {
            progressMap[qId] = {}
            for (const [dimId, pts] of Object.entries(cumulativeMap[qId])) {
              progressMap[qId][dimId] = Math.min(pts / ceiling, 1.0)
            }
          }
        }
        setRadarProgress(progressMap)

        // Load aliveness snapshots for radar
        const { data: snapRows } = await supabase
          .from('quest_aliveness_snapshots')
          .select('quest_id, snapshot_type, scores, created_at')
          .eq('user_id', userId)
          .in('quest_id', questIds)
          .order('created_at', { ascending: false })

        const alivenessMap = {}
        if (snapRows?.length) {
          for (const qId of questIds) {
            const questSnaps = snapRows.filter(r => r.quest_id === qId)
            const baseline = questSnaps.find(r => r.snapshot_type === 'baseline')?.scores ?? null
            const latestCheckin = questSnaps.find(r => r.snapshot_type === 'checkin')?.scores ?? null
            if (baseline || latestCheckin) {
              alivenessMap[qId] = { baseline, latest: latestCheckin }
            }
          }
        }
        setRadarAliveness(alivenessMap)
      }
    }
  }, [userId])

  const handleWeeklyFocusComplete = useCallback(() => {
    localStorage.setItem(WEEK_KEY, JSON.stringify({ taskId: weeklyFocusId, completed: true }))
    setWeeklyFocusCompleted(true)
    loadQuests()
    onRefreshPoints?.()
  }, [WEEK_KEY, weeklyFocusId, loadQuests, onRefreshPoints])

  // Add quest
  const handleAddQuest = async () => {
    if (!addQuestLabel.trim() || !addQuestState || addQuestSaving) return
    // Prevent duplicate quest labels
    if (quests.some(q => q.label.toLowerCase() === addQuestLabel.trim().toLowerCase() && q.status === 'active')) return
    setAddQuestSaving(true)
    try {
      const { data: newQuest, error } = await supabase.from('quests').insert({
        user_id: userId,
        label: addQuestLabel.trim(),
        career_id: addQuestCareerId || null,
        predicted_state: addQuestState,
        status: 'active',
        sort_order: quests.length,
      }).select('id, label').single()
      if (error) console.error('Add quest error:', error)
      else {
        // Auto-tag skills then show level picker
        if (newQuest) {
          import('../../lib/questSkillTagger').then(async (m) => {
            const tags = await m.tagQuestSkills(newQuest.id, newQuest.label)
            if (tags?.skill_tags?.length) {
              setSkillLevelPicker({ questId: newQuest.id, skills: tags.skill_tags })
              // Reverse link: update matching clusters
              import('../../lib/clusterQuestLinker').then(linker =>
                linker.linkNewQuestToClusters(userId, newQuest.id, tags.skill_tags)
              )
            }
          })
        }
        // Award 2 RP for adding a quest
        await supabase.from('quest_completions').insert({
          user_id: userId,
          quest_id: `quest_created_${Date.now()}`,
          quest_category: 'Quests',
          quest_type: 'Practice',
          points_earned: 2,
          challenge_day: 0,
          project_id: null,
        })
        setAddQuestLabel('')
        setAddQuestState(null)
        setAddQuestCareerId(null)
        setShowAddQuest(false)
        setAddQuestCustom(false)
        loadQuests()
      }
    } catch (e) { console.error('Add quest error:', e) }
    setAddQuestSaving(false)
  }

  useEffect(() => {
    if (!userId) {
      setZoneLoaded(true)
      return
    }
    // Load zone + milestone data
    supabase
      .from('user_level_progress')
      .select('zone_diagnosis_zone, zone_diagnosis_boss, milestone_commitment, milestone_completed')
      .eq('user_id', userId)
      .eq('current_level', currentLevel)
      .maybeSingle()
      .then(({ data }) => {
        if (data) {
          setSelectedZone(data.zone_diagnosis_zone)
          setBoss(data.zone_diagnosis_boss)
          setMilestoneCommitment(data.milestone_commitment || null)
          setMilestoneCompleted(data.milestone_completed || false)
        } else {
          setMilestoneCommitment(null)
          setMilestoneCompleted(false)
        }
        setZoneLoaded(true)
      })
      .catch(() => setZoneLoaded(true))
    // Check if hero avatar photo exists (from essence mirror)
    supabase
      .from('lead_flow_profiles')
      .select('custom_essence_image')
      .eq('user_id', userId)
      .order('created_at', { ascending: false })
      .limit(1)
      .then(({ data }) => {
        if (data?.[0]?.custom_essence_image) {
          setHasEssenceAvatar(true)
        }
      })
    // Check if life map completed
    supabase
      .from('flow_sessions')
      .select('id')
      .eq('user_id', userId)
      .eq('flow_type', 'life_map')
      .eq('status', 'completed')
      .limit(1)
      .then(({ data }) => {
        if (data?.length > 0) setHasLifeMap(true)
      })
    // Check if career clarity quiz completed
    supabase
      .from('quiz_results')
      .select('id')
      .eq('user_id', userId)
      .limit(1)
      .then(({ data }) => {
        if (data?.length > 0) setHasCareerClarity(true)
      })
    // Check if career alignment completed
    supabase
      .from('career_alignments')
      .select('id')
      .eq('user_id', userId)
      .limit(1)
      .then(({ data }) => {
        if (data?.length > 0) setHasCareerAlignment(true)
      })
    // Check if people matching completed (saved favourites in localStorage)
    try {
      const savedPeople = localStorage.getItem('findmyflow_saved_people')
      if (savedPeople && JSON.parse(savedPeople).length > 0) setHasPeopleMatching(true)
    } catch (e) { /* ignore parse errors */ }
    // Check if playlist update completed (has identify_topics rows from life_map source)
    supabase
      .from('nikigai_clusters')
      .select('id')
      .eq('user_id', userId)
      .eq('step_id', 'identify_topics')
      .limit(1)
      .then(({ data }) => {
        if (data?.length > 0) setHasPlaylistUpdate(true)
      })
    // Check if healing compass completed
    supabase
      .from('healing_compass_responses')
      .select('id')
      .eq('user_id', userId)
      .limit(1)
      .then(({ data }) => {
        if (data?.length > 0) setHasHealingCompass(true)
      })
    // Check flow-based deep dives (matrix_codes, nervous_system, limiting_belief_rewire)
    supabase
      .from('quest_completions')
      .select('quest_id')
      .eq('user_id', userId)
      .in('quest_id', ['recognise_shadow_work', 'nervous_system_map', 'limiting_belief_rewire'])
      .then(({ data }) => {
        if (data) {
          const completed = {}
          data.forEach(d => { completed[d.quest_id] = true })
          setHasFlowDeepDive(completed)
        }
      })
    // Check if wound map completed (4 stage selections)
    supabase
      .from('journey_onboarding_selections')
      .select('id')
      .eq('user_id', userId)
      .then(({ data }) => {
        if (data?.length >= 4) {
          setHasWoundMap(true)
        }
      })
    // Check if life paths session exists (must have careers tagged)
    if (user?.email) {
      supabase
        .from('life_path_sessions')
        .select('id, careers, current_career, current_state, safety')
        .eq('client_email', user.email)
        .order('updated_at', { ascending: false })
        .limit(1)
        .maybeSingle()
        .then(({ data }) => {
          if (data?.careers?.length) {
            setHasLifePaths(true)
            setLifePathCareers(data.careers)
            if (data.current_state) setLifePathCurrentState(data.current_state)
            setLifePathSafety(data.safety ?? 0)
          }
        })
    }
    // Load quests + tasks
    loadQuests()
    // Check dome data (for empty state: "Find Your Path" vs "Start discovering")
    supabase.from('experience_dome_ratings').select('id', { count: 'exact', head: true }).eq('user_id', userId)
      .then(({ count }) => setHasDomeData((count || 0) > 0))
    // Check if playskills exist (from /get-started, curiosity compass, or PlaySkillPicker)
    supabase
      .from('nikigai_clusters')
      .select('id, step_id')
      .eq('user_id', userId)
      .eq('cluster_type', 'skills')
      // No step_id filter — picks up skills from PlaySkillPicker, Life Map, etc.
      .then(({ data }) => {
        if (data?.length > 0) {
          if (data.some(d => d.step_id === 'get_started')) setHasPlaySkills(true)
          if (data.some(d => d.step_id === 'curiosity_compass')) setHasCuriosityCompass(true)
        }
      })
    // Check if wahoos identified (Wahoo Discovery flow or quick-add)
    supabase
      .from('groan_challenges')
      .select('id')
      .eq('user_id', userId)
      .in('status', ['active', 'completed'])
      .limit(1)
      .then(({ data }) => {
        if (data?.length > 0) setHasWahoos(true)
      })
    // Check if any healing quest has been completed
    supabase
      .from('quest_completions')
      .select('id')
      .eq('user_id', userId)
      .eq('quest_category', 'Healing')
      .limit(1)
      .then(({ data }) => {
        if (data?.length > 0) setHasHealingCompletion(true)
      })
    // Load tune day dates + courage challenge progress for current level
    supabase
      .from('user_level_progress')
      .select('healing_day_dates, courage_challenge_ids, healing_quest_ids')
      .eq('user_id', userId)
      .eq('current_level', currentLevel)
      .maybeSingle()
      .then(({ data }) => {
        if (data?.healing_day_dates?.length) {
          setTuneDaysDone(data.healing_day_dates.length)
        }
        if (data?.courage_challenge_ids?.length) {
          setCourageDone(data.courage_challenge_ids.length)
        }
        if (data?.healing_quest_ids?.length) {
          setHealingDone(data.healing_quest_ids.length)
        }
      })
    // Check if topic identifier has been completed (nikigai_clusters with identify_topics)
    supabase
      .from('nikigai_clusters')
      .select('id')
      .eq('user_id', userId)
      .eq('step_id', 'identify_topics')
      .limit(1)
      .then(({ data }) => {
        if (data?.length > 0) {
          setHasPlaylistCompletion(true)
        }
      })
  }, [userId, currentLevel, user?.email])

  const levelQuests = [
    ...(config.zones ? [{ label: 'Zone Diagnosis', done: !!selectedZone }] : []),
    ...(config.deepDive ? [{ label: config.deepDive.name, done:
      config.deepDive.id === 'life_paths' ? hasLifePaths
      : config.deepDive.id === 'hero_avatar' ? hasEssenceAvatar
      : config.deepDive.id === 'life_map' ? hasLifeMap
      : config.deepDive.id === 'healing_compass' ? hasHealingCompass
      : config.deepDive.id === 'career_clarity' ? hasCareerClarity
      : hasFlowDeepDive[config.deepDive.id] || false
    }] : []),
    ...(config.extraQuests || []).map(q => ({
      label: q.name,
      done: q.id === 'hero_avatar' ? hasEssenceAvatar
        : q.id === 'wound_map' ? hasWoundMap
        : q.id === 'curiosity_compass' ? hasCuriosityCompass
        : q.id === 'find_wahoos' ? (hasWahoos || hasPlaySkills || hasCuriosityCompass)
        : q.id === 'healing_task' ? hasHealingCompletion
        : q.id === 'playlist_challenge' ? (config.courageCount > 0 ? courageDone >= config.courageCount : hasPlaylistCompletion)
        : q.id === 'healing_challenge' ? (config.courageCount > 0 ? healingDone >= config.courageCount : false)
        : q.id === 'people_matching' ? hasPeopleMatching
        : false,
    })),
    ...(boss ? [{ label: 'Boss Fight', done: false }] : []),
    ...(config.milestone ? [{ label: 'Milestone', done: milestoneCompleted }] : []),
    { label: 'Tune Days', done: tuneDaysDone >= (config.tuneDaysRequired || 14) },
  ]
  const questsCompleted = levelQuests.filter(q => q.done).length
  const allQuestsDone = levelQuests.length > 0 && questsCompleted === levelQuests.length

  // Auto-graduate to next level when all quests complete
  // Guard: wait for zone data to load before evaluating (prevents race condition on level change)
  useEffect(() => {
    if (!allQuestsDone || !userId || currentLevel > 7 || !zoneLoaded) return
    // Extra guard: if level has zones, require selectedZone to be set
    if (config.zones && !selectedZone) return
    // Extra guard: if level has deepDive, ensure it's checked
    if (config.deepDive && levelQuests.find(q => q.label === config.deepDive.name && !q.done)) return

    supabase
      .from('user_stage_progress')
      .select('current_journey_level')
      .eq('user_id', userId)
      .maybeSingle()
      .then(({ data }) => {
        const dbLevel = data?.current_journey_level || 0
        if (dbLevel === currentLevel) {
          supabase
            .from('user_stage_progress')
            .update({ current_journey_level: currentLevel + 1 })
            .eq('user_id', userId)
            .then(() => {
              const nextLevel = currentLevel + 1
              console.log(`Graduated from Level ${currentLevel} to Level ${nextLevel}`)
              setGraduatedTo(nextLevel)
              confetti({ particleCount: 120, spread: 80, origin: { y: 0.6 } })
              setTimeout(() => confetti({ particleCount: 60, spread: 100, origin: { y: 0.5 } }), 300)
              onGraduate?.(nextLevel)
            })
        }
      })
  }, [allQuestsDone, userId, currentLevel, zoneLoaded])

  return (
    <div className="level-tab">

      {/* ══════ QUEST BOARD ══════ */}

      {/* Weekly Focus — display only, picking happens in quest cards */}
      <WeeklyFocus
        focusId={weeklyFocusId}
        completed={weeklyFocusCompleted}
        quests={quests}
        questTasks={questTasks}
        userId={userId}
        courageCount={courageCount}
        onCompleteCourage={handleWeeklyFocusComplete}
        onClearFocus={clearWeeklyFocus}
      />

      <div className="quest-section">
        {/* Header */}
        <div className="quest-section-header">
          <span className="quest-section-title">Your Paths</span>
        </div>
        {activePathQuests.length === 0 && !hasLifePaths && (
          <div className="quest-empty quest-locked-card">
            <p>You know what lights you up. Now pick your paths.</p>
            <a href="/choose-quests" className="quest-locked-link">Find Your Path →</a>
          </div>
        )}
        {activePathQuests.length === 0 && hasLifePaths && (
          <div className="quest-empty">No active paths yet. Add one from your life paths below.</div>
        )}

        {/* Career ranking summary — shows when 2+ passion paths exist */}
        {activePathQuests.length >= 2 && (() => {
          const quadrantOrder = { gold: 0, gold_local: 1, worth_investing: 2, quick_but_limited: 3, avoid: 4 }
          const ranked = activePathQuests
            .map(q => {
              const matches = getCareerMatches(q.dome_node_ids || [])
              const top = matches[0]
              return { quest: q, topCareer: top, quadrant: top?.monetisation_quadrant || 'avoid' }
            })
            .sort((a, b) => (quadrantOrder[a.quadrant] ?? 4) - (quadrantOrder[b.quadrant] ?? 4))
          const best = ranked[0]
          if (!best?.topCareer) return null
          const meta = QUADRANT_META[best.quadrant]
          return (
            <div className="career-ranking-hint">
              <span className="career-ranking-hint-label">Fastest to earn from:</span>
              <strong>{best.quest.label}</strong>
              <span className="career-ranking-hint-tag" style={{ color: meta?.color }}>
                {best.topCareer.label} · {meta?.tag}
              </span>
            </div>
          )
        })()}

        {/* Quest tiles — vertical stack */}
        {activePathQuests.length > 0 && (
          <div className="quest-tile-stack">
            {activePathQuests.map(q => (
              <QuestBoardCard
                key={q.id}
                quest={q}
                tasks={questTasks[q.id] || []}
                experiences={questExperiences[q.id] || []}
                userId={userId}
                onUpdate={() => { loadQuests(); onRefreshPoints?.() }}
                weeklyFocusId={weeklyFocusId}
                onPickWeeklyFocus={saveWeeklyFocus}
                radarProgress={radarProgress[q.id] || null}
                radarAliveness={radarAliveness[q.id] || null}
              />
            ))}
          </div>
        )}
        {/* Discovery prompt — opens popup with two options */}
        <div className="quest-explore-wrapper">
          <div className="quest-discover-prompt" onClick={() => setShowExploreMenu(!showExploreMenu)}>
            Explore new paths →
          </div>
          {showExploreMenu && (
            <>
            <div style={{ position: 'fixed', inset: 0, zIndex: 9 }} onClick={() => setShowExploreMenu(false)} />
            <div className="quest-explore-menu" style={{ position: 'relative', zIndex: 10 }}>
              <button className="quest-explore-option" onClick={() => { setShowExploreMenu(false); navigate('/experience-game?returnTo=' + encodeURIComponent('/7-day-challenge?tab=weekly')) }}>
                Discover new experiences
                <span className="quest-explore-hint">Find what lights you up</span>
              </button>
              <button className="quest-explore-option" onClick={() => { setShowExploreMenu(false); setShowAddQuest(true) }}>
                Add a custom path
                <span className="quest-explore-hint">Already know what you want to pursue</span>
              </button>
            </div>
            </>
          )}
        </div>
        {showAddQuest && (
          <div className="quest-add-modal">
            <div className="quest-add-title">What life path are you pursuing?</div>
            {lifePathCareers.length > 0 && !addQuestCustom ? (
              <>
                <select className="quest-add-select"
                  value={addQuestLabel}
                  onChange={e => {
                    const career = lifePathCareers.find(c => c.label === e.target.value)
                    setAddQuestLabel(e.target.value)
                    setAddQuestCareerId(career?.id || null)
                    if (career?.predictedState) setAddQuestState(career.predictedState)
                  }}>
                  <option value="">Select a life path...</option>
                  {lifePathCareers
                    .filter(c => !quests.some(q => q.career_id === c.id && q.status === 'active'))
                    .map(c => <option key={c.id} value={c.label}>{c.label}</option>)}
                </select>
                <button className="quest-add-other" onClick={() => { setAddQuestCustom(true); setAddQuestLabel(''); setAddQuestState(null); setAddQuestCareerId(null) }}>
                  Or add a new path...
                </button>
              </>
            ) : (
              <>
                <input className="quest-add-input" type="text" value={addQuestLabel}
                  onChange={e => setAddQuestLabel(e.target.value)}
                  onKeyDown={e => e.key === 'Enter' && addQuestState && handleAddQuest()}
                  placeholder="e.g. Run retreats..." autoFocus />
                {lifePathCareers.length > 0 && (
                  <button className="quest-add-other" onClick={() => { setAddQuestCustom(false); setAddQuestLabel(''); setAddQuestState(null) }}>
                    Pick from life paths...
                  </button>
                )}
                <div className="quest-add-subtitle">What state does it trigger?</div>
                <div className="quest-add-states">
                  {[...STATES].reverse().map(s => {
                    const m = STATE_META[s]
                    const isActive = addQuestState === s
                    return (
                      <button key={s} className={`quest-state-pill ${isActive ? 'active' : ''}`}
                        style={isActive ? { borderColor: m.color, color: m.color, background: `${m.color}10` } : undefined}
                        onClick={() => setAddQuestState(s)}>
                        {m.emoji} {m.label}
                      </button>
                    )
                  })}
                </div>
              </>
            )}
            <div className="quest-add-actions">
              <button className="quest-add-submit" onClick={handleAddQuest}
                disabled={!addQuestLabel.trim() || !addQuestState || addQuestSaving}>Add Quest</button>
              <button className="quest-add-cancel" onClick={() => { setShowAddQuest(false); setAddQuestLabel(''); setAddQuestState(null); setAddQuestCareerId(null); setAddQuestCustom(false) }}>Cancel</button>
            </div>
          </div>
        )}
        {/* Skill starting level picker — appears after quest creation */}
        {skillLevelPicker && (
          <SkillLevelPicker
            skills={skillLevelPicker.skills}
            userId={userId}
            onDone={() => setSkillLevelPicker(null)}
          />
        )}
        {/* quest-recommend removed — patronising */}

        {/* Zone Matrix moved to Progress tab */}
      </div>

      {/* Pay The Bills — bridge job section */}
      <FinancialSecurityCard userId={userId} onUpdate={loadQuests} />

      {/* Struggle Pills — hidden for now, revisit later */}

      {/* Unlock explainer modals */}
      {unlockExplainer === 'courage' && (
        <div className="quest-modal-overlay" onClick={() => setUnlockExplainer(null)}>
          <div className="quest-modal" onClick={e => e.stopPropagation()}>
            <button className="quest-modal-close" onClick={() => setUnlockExplainer(null)}>✕</button>
            <h2 className="quest-modal-title">⚡ Your Courage Tab</h2>
            <p className="quest-modal-question" style={{ fontStyle: 'italic', color: '#E9A23B' }}>Actions that expand what feels possible for your path.</p>
            <p className="quest-modal-question">Every time you do something that scares you a little, your nervous system learns: "Oh, that was actually safe."</p>
            <p className="quest-modal-question">The more you prove this, the bigger the life paths that feel possible.</p>
            <p className="quest-modal-question" style={{ fontWeight: 700, color: '#1a1a2e' }}>What you'll do:</p>
            <p className="quest-modal-question">Name experiences you'd love to have that scare you a little. Host a silent disco. Post a vulnerable video. Cold-call a stranger.</p>
            <p className="quest-modal-question">Each one is a rep in the gym, training your system that expressing yourself this way is safe.</p>
            <button className="quest-modal-cta" onClick={() => { setUnlockExplainer(null); onNavigateTab?.('Weekly') }}>
              Open Courage Tab →
            </button>
          </div>
        </div>
      )}

      {unlockExplainer === 'healing' && (
        <div className="quest-modal-overlay" onClick={() => setUnlockExplainer(null)}>
          <div className="quest-modal" onClick={e => e.stopPropagation()}>
            <button className="quest-modal-close" onClick={() => setUnlockExplainer(null)}>✕</button>
            <h2 className="quest-modal-title">💚 Your Courage Tab</h2>
            <p className="quest-modal-question" style={{ fontStyle: 'italic', color: '#5e17eb' }}>Removing what blocks your path.</p>
            <p className="quest-modal-question">Every fear you feel has a source. A moment in your past where expressing yourself like this felt unsafe.</p>
            <p className="quest-modal-question">Your nervous system remembers. It created a protective voice to stop you from ever feeling that way again. That voice is why you hesitate, avoid, and play small.</p>
            <p className="quest-modal-question" style={{ fontWeight: 700, color: '#1a1a2e' }}>What you'll do:</p>
            <p className="quest-modal-question">Name the fear. Identify the pattern. Trace it to its origin. Rewrite what's true now.</p>
            <p className="quest-modal-question">Understanding the pattern is the first step. Releasing it is the second.</p>
            <button className="quest-modal-cta" onClick={() => { setUnlockExplainer(null); onNavigateTab?.('Weekly') }}>
              Open Courage Tab →
            </button>
          </div>
        </div>
      )}

      {/* Graduation overlay (must be outside hidden wrapper) */}
      {graduatedTo !== null && (
        <div className="level-graduation-overlay" onClick={() => setGraduatedTo(null)}>
          <div className="level-graduation-card" onClick={e => e.stopPropagation()}>
            <div className="level-graduation-emoji">🎓</div>
            <h2 className="level-graduation-title">Level {graduatedTo} Unlocked!</h2>
            <p className="level-graduation-subtitle">
              You completed Level {graduatedTo - 1}. Time for the next chapter.
            </p>
            <button className="level-graduation-btn" onClick={() => {
              setGraduatedTo(null)
              onLevelChange?.(graduatedTo)
            }}>
              Go to Level {graduatedTo}
            </button>
          </div>
        </div>
      )}

      {/* ══════ OLD LEVEL CONTENT (hidden, kept for backwards compat) ══════ */}
      <div style={{ display: 'none' }}>

      {/* Level Selector */}
      <div className="level-selector">
        {Object.entries(LEVEL_CONFIG).map(([num, lvl]) => {
          const n = parseInt(num)
          const isCurrent = n === currentLevel
          const isLocked = n > unlockedLevel
          return (
            <button
              key={n}
              className={`level-selector-pill ${isCurrent ? 'current' : ''} ${isLocked ? 'locked' : ''}`}
              onClick={() => !isLocked && onLevelChange?.(n)}
              disabled={isLocked}
            >
              {isLocked ? '🔒' : n}
            </button>
          )
        })}
      </div>

      {/* Capacity Score moved to Tune tab */}

      {/* Level Header */}
      <div className="level-header-card">
        <div className="level-header-name">
          Level {currentLevel}: {config.name}
        </div>
        <div className="level-header-question">{config.question}</div>
        <button className="level-journey-btn" onClick={() => setShowJourney(true)}>🧭 Journey</button>
        {boss && (
          <div className="level-header-boss">
            &#9876;&#65039; Fighting: {boss}
          </div>
        )}
      </div>

      {/* Zone Diagnosis — links to flow (not for Level 0) */}
      {config.zones && <div className="level-zone-diagnosis">
        <h3 className="level-section-title">Where are you on this level?</h3>
        {selectedZone ? (
          <div className="level-zone-result">
            <div className="level-zone-result-name">
              {config.zones[selectedZone]?.name}
            </div>
            <div className="level-zone-result-desc">
              {config.zones[selectedZone]?.description}
            </div>
            <a
              href={`/zone-diagnosis/${currentLevel}?returnTo=/7-day-challenge`}
              className="level-dd-status start"
              style={{ textDecoration: 'none', display: 'inline-block', marginTop: '0.75rem' }}
            >
              Retake
            </a>
          </div>
        ) : (
          <a
            href={`/zone-diagnosis/${currentLevel}?returnTo=/7-day-challenge`}
            className="level-zone-cta"
            style={{ textDecoration: 'none' }}
          >
            Start Zone Diagnosis <span>→</span>
          </a>
        )}
      </div>}

      {/* Deep Dive */}
      <DeepDiveCard deepDive={config.deepDive} isCompleted={config.deepDive?.id === 'life_paths' ? hasLifePaths : config.deepDive?.id === 'hero_avatar' ? hasEssenceAvatar : config.deepDive?.id === 'life_map' ? hasLifeMap : config.deepDive?.id === 'career_clarity' ? hasCareerClarity : config.deepDive?.id === 'healing_compass' ? hasHealingCompass : config.deepDive?.id === 'matrix_codes' ? !!hasFlowDeepDive['recognise_shadow_work'] : config.deepDive?.id === 'nervous_system' ? !!hasFlowDeepDive['nervous_system_map'] : config.deepDive?.id === 'limiting_belief_rewire' ? !!hasFlowDeepDive['limiting_belief_rewire'] : false} />

      {/* Extra Quests (Level-specific) */}
      {config.extraQuests?.map(quest => {
        const isCompleted =
          quest.id === 'life_paths' ? hasLifePaths
          : quest.id === 'hero_avatar' ? hasEssenceAvatar
          : quest.id === 'wound_map' ? hasWoundMap
          : quest.id === 'curiosity_compass' ? hasCuriosityCompass
          : quest.id === 'find_wahoos' ? (hasWahoos || hasPlaySkills || hasCuriosityCompass)
          : quest.id === 'healing_task' ? hasHealingCompletion
          : quest.id === 'playlist_challenge' ? (config.courageCount > 0 ? courageDone >= config.courageCount : hasPlaylistCompletion)
          : quest.id === 'healing_challenge' ? (config.courageCount > 0 ? healingDone >= config.courageCount : false)
          : quest.id === 'people_matching' ? hasPeopleMatching
          : quest.id === 'playlist_update' ? hasPlaylistUpdate
          : false
        const isLocked = (quest.lockedUntil === 'curiosity_compass' && !hasCuriosityCompass) || (quest.lockedUntil === 'life_paths' && !hasLifePaths)

        // Play-List Challenge with dot tracking (levels 1+)
        if (quest.id === 'playlist_challenge' && currentLevel > 0 && config.courageCount > 0) {
          // courageDone loaded from user_level_progress.courage_challenge_ids
          const courageTarget = config.courageCount
          const wahooComplete = courageDone >= courageTarget
          return (
            <div key={quest.id} className={`level-deep-dive ${wahooComplete ? 'completed' : ''}`}>
              <div className="level-dd-icon">{wahooComplete ? '✅' : quest.icon}</div>
              <div className="level-dd-info">
                <div className="level-dd-name">{quest.name}</div>
                <div className="level-dd-narrative">Complete {courageTarget} courage challenge{courageTarget > 1 ? 's' : ''}</div>
                {!wahooComplete && (
                  <div className="level-bar-dots" style={{ marginTop: '0.5rem' }}>
                    {Array.from({ length: courageTarget }).map((_, i) => (
                      <div key={i} className={`level-bar-dot ${i < courageDone ? 'filled' : ''}`} />
                    ))}
                  </div>
                )}
              </div>
              {wahooComplete ? (
                <span className="level-dd-status done">Done</span>
              ) : (
                <button
                  className="level-dd-status start"
                  onClick={() => onNavigateTab?.('Weekly')}
                  style={{ cursor: 'pointer' }}
                >
                  {courageDone > 0 ? `${courageDone}/${courageTarget}` : 'Start'}
                </button>
              )}
            </div>
          )
        }

        // Weekly Healing Task with dot tracking (levels 1+)
        if (quest.id === 'healing_challenge' && currentLevel > 0 && config.courageCount > 0) {
          const healingTarget = config.courageCount
          const healingComplete = healingDone >= healingTarget
          return (
            <div key={quest.id} className={`level-deep-dive ${healingComplete ? 'completed' : ''}`}>
              <div className="level-dd-icon">{healingComplete ? '✅' : quest.icon}</div>
              <div className="level-dd-info">
                <div className="level-dd-name">{quest.name}</div>
                <div className="level-dd-narrative">Complete {healingTarget} weekly healing quest{healingTarget > 1 ? 's' : ''}</div>
                {!healingComplete && (
                  <div className="level-bar-dots" style={{ marginTop: '0.5rem' }}>
                    {Array.from({ length: healingTarget }).map((_, i) => (
                      <div key={i} className={`level-bar-dot ${i < healingDone ? 'filled' : ''}`} />
                    ))}
                  </div>
                )}
              </div>
              {healingComplete ? (
                <span className="level-dd-status done">Done</span>
              ) : (
                <button
                  className="level-dd-status start"
                  onClick={() => onNavigateTab?.('Weekly')}
                  style={{ cursor: 'pointer' }}
                >
                  {healingDone > 0 ? `${healingDone}/${healingTarget}` : 'Start'}
                </button>
              )}
            </div>
          )
        }

        const questWithRoute = quest.navigateTo
          ? { ...quest, route: `#${quest.navigateTo}` }
          : quest
        return (
          <DeepDiveCard
            key={quest.id}
            deepDive={isLocked ? { ...quest, route: null } : questWithRoute}
            isCompleted={isCompleted}
            onNavigate={onNavigateTab}
          />
        )
      })}

      {/* Boss Fight */}
      {boss && <BossFightCard boss={boss} condition={config.name} zone={selectedZone && config.zones?.[selectedZone]?.name} isCompleted={false} />}

      {/* Milestone */}
      <MilestoneCard
        milestone={config.milestone}
        isCompleted={milestoneCompleted}
        commitment={milestoneCommitment}
        onCommit={() => setShowCommitModal(true)}
        onDidIt={() => setShowReflectModal(true)}
      />

      {/* Milestone Modals */}
      {showCommitModal && config.milestone && (
        <MilestoneCommitModal
          level={currentLevel}
          milestone={config.milestone}
          diagonal={config.zones?.diagonal}
          userId={userId}
          onSave={(text) => setMilestoneCommitment(text)}
          onClose={() => setShowCommitModal(false)}
        />
      )}
      {showReflectModal && config.milestone && (
        <MilestoneReflectModal
          level={currentLevel}
          milestone={config.milestone}
          commitment={milestoneCommitment}
          userId={userId}
          onComplete={() => setMilestoneCompleted(true)}
          onClose={() => setShowReflectModal(false)}
        />
      )}

      {/* Progress Bars */}
      <ProgressBars
        levelQuests={levelQuests}
        courageCount={config.courageCount || 0}
        courageDone={courageDone}
        questsCompleted={questsCompleted}
      />


      {/* Life Map enrichment CTA moved to Progress tab */}

      {showJourney && (
        <JourneyGraphPopup
          isOpen={showJourney}
          onClose={() => setShowJourney(false)}
          currentLevel={currentLevel}
        />
      )}
      </div>{/* end hidden wrapper */}

    </div>
  )
}

// ── Skill Level Picker (inline, post-quest-creation) ──
const SKILL_LABELS = {
  storytelling: 'Storytelling', teaching: 'Teaching', coaching: 'Coaching',
  performing: 'Performing', creating: 'Creating', building: 'Building',
  designing: 'Designing', leading: 'Leading', connecting: 'Connecting',
  speaking_up: 'Speaking Up',
}
const LEVELS = [
  { id: 'education', label: 'L0 Learning', short: 'L0' },
  { id: 'testing', label: 'L1 Testing', short: 'L1' },
  { id: 'practising', label: 'L2 Practising', short: 'L2' },
  { id: 'charging', label: 'L3 Charging', short: 'L3' },
  { id: 'teaching', label: 'L4 Teaching', short: 'L4' },
]

function SkillLevelPicker({ skills, userId, onDone }) {
  const [levels, setLevels] = useState({})
  const [saving, setSaving] = useState(false)

  const handleSave = async () => {
    setSaving(true)
    const { setSkillStartingLevel } = await import('../../lib/skillProgress')
    for (const [skillId, level] of Object.entries(levels)) {
      await setSkillStartingLevel(userId, skillId, level)
    }
    setSaving(false)
    onDone()
  }

  return (
    <div className="skill-level-picker">
      <div className="skill-level-title">What level are you at with these skills?</div>
      {skills.map(skillId => (
        <div key={skillId} className="skill-level-row">
          <span className="skill-level-name">{SKILL_LABELS[skillId] || skillId}</span>
          <div className="skill-level-btns">
            {LEVELS.map(l => (
              <button key={l.id}
                className={`skill-level-btn ${levels[skillId] === l.id ? 'active' : ''}`}
                onClick={() => setLevels(prev => ({ ...prev, [skillId]: l.id }))}
              >{l.short}</button>
            ))}
          </div>
        </div>
      ))}
      <div className="skill-level-actions">
        <button className="skill-level-save" onClick={handleSave}
          disabled={saving || Object.keys(levels).length === 0}>
          {saving ? 'Saving...' : 'Set levels'}
        </button>
        <button className="skill-level-skip" onClick={onDone}>Skip</button>
      </div>
    </div>
  )
}

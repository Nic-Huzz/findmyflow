import { useState, useEffect, useMemo } from 'react'
import { supabase } from '../../lib/supabaseClient'
import { getScoringCategory } from '../../lib/scoringCategories'
import { getWeekStartLocal } from '../../lib/dateUtils'
import { hapticLight, hapticSuccess } from '../../lib/haptics'
import confetti from 'canvas-confetti'
import HealingCompletionModal from '../HealingCompletionModal'
import TripleWarmerFlow from '../TripleWarmerFlow'
import GarbageCanFlow from '../GarbageCanFlow'

const DAILY_PRACTICE_IDS = [
  'practice_sleep', 'practice_exercise', 'practice_sunlight', 'practice_healthy_meal',
  'reconnect_morning_meditation_breathwork', 'reconnect_daily_prayer',
  'practice_connect_friend', 'safety_self_compassion', 'safety_savouring', 'safety_garbage_can',
  'practice_own_style', 'practice_voice_work', 'practice_social_media',
  'practice_triple_warmer', 'weekly_peak_state',
]

const DISPLAY_NAMES = {
  'practice_sleep': 'Sleep 8+ hrs',
}

const MEALS = [
  { id: 'meal_breakfast', label: 'Breakfast' },
  { id: 'meal_lunch', label: 'Lunch' },
  { id: 'meal_dinner', label: 'Dinner' },
]

const MEAL_OPTIONS = [
  { value: 'healthy', label: 'Healthy', color: 'var(--color-success)' },
  { value: 'cheat', label: 'Cheat', color: 'var(--color-warning)' },
  { value: 'skipped', label: 'Skipped', color: 'var(--color-danger)' },
]

export default function RegulatePractices({ userId, completions, loading: shellLoading, onComplete }) {
  const [allQuests, setAllQuests] = useState([])
  const [questsLoading, setQuestsLoading] = useState(true)
  const [completingQuestId, setCompletingQuestId] = useState(null)
  const [healingModalQuest, setHealingModalQuest] = useState(null)
  const [guidedFlowId, setGuidedFlowId] = useState(null)
  const [infoQuest, setInfoQuest] = useState(null)
  const [mealExpanded, setMealExpanded] = useState(false)
  const [savingMeal, setSavingMeal] = useState(null)
  const [weeklyFocus, setWeeklyFocus] = useState(null)
  const [peakState, setPeakState] = useState(null)

  // Collapsible sub-group state
  const [collapsed, setCollapsed] = useState({})
  const toggleCollapse = (key) => setCollapsed(prev => ({ ...prev, [key]: !prev[key] }))

  // Load quest definitions from static JSON
  useEffect(() => {
    fetch('/challengeQuestsUpdate.json')
      .then(r => r.json())
      .then(data => {
        const tuneQuests = (data.quests || []).filter(q => q.category === 'Tune' && !q.archived)
        setAllQuests(tuneQuests)
        setQuestsLoading(false)
      })
      .catch(() => setQuestsLoading(false))
  }, [])

  // Load weekly focus + peak state from completions prop
  useEffect(() => {
    const findSetup = (type) => {
      return completions.find(r => {
        const rd = r.response_data || (() => { try { return JSON.parse(r.reflection_text) } catch { return null } })()
        return rd?.quest_type === type
      })
    }
    const parseData = (record) => record.response_data || (() => { try { return JSON.parse(record.reflection_text) } catch { return null } })()

    const focusRecord = findSetup('weekly_focus_setup')
    if (focusRecord) setWeeklyFocus(parseData(focusRecord))

    const peakRecord = findSetup('peak_state_setup')
    if (peakRecord) setPeakState(parseData(peakRecord))
  }, [completions])

  // Helpers (read from completions prop)
  const isCompletedToday = (questId) => {
    const today = new Date().toLocaleDateString('en-CA')
    return completions.some(c =>
      c.quest_id === questId &&
      c.completed_at &&
      new Date(c.completed_at).toLocaleDateString('en-CA') === today
    )
  }

  const isCompletedThisWeek = (questId) => completions.some(c => c.quest_id === questId)

  const getStreak = (questId) => {
    const days = []
    for (let i = 6; i >= 0; i--) {
      const d = new Date()
      d.setDate(d.getDate() - i)
      const dateStr = d.toLocaleDateString('en-CA')
      days.push(completions.some(c =>
        c.quest_id === questId &&
        c.completed_at &&
        new Date(c.completed_at).toLocaleDateString('en-CA') === dateStr
      ))
    }
    return days
  }

  const getDayLabels = () => {
    const labels = []
    for (let i = 6; i >= 0; i--) {
      const d = new Date()
      d.setDate(d.getDate() - i)
      labels.push(['S','M','T','W','T','F','S'][d.getDay()])
    }
    return labels
  }

  // Practice lists
  const allDailyPractices = useMemo(() =>
    DAILY_PRACTICE_IDS.map(id => allQuests.find(q => q.id === id)).filter(Boolean),
    [allQuests]
  )

  const maintenancePractices = useMemo(() =>
    allDailyPractices.filter(q => q.capacityType === 'maintenance'),
    [allDailyPractices]
  )

  const safetyPractices = useMemo(() =>
    allDailyPractices.filter(q => q.capacityType === 'safety'),
    [allDailyPractices]
  )

  const expressionPractices = useMemo(() =>
    allDailyPractices.filter(q => q.capacityType === 'expression' || q.capacityType === 'activation'),
    [allDailyPractices]
  )

  // Completion handlers
  const handleInlineComplete = async (quest) => {
    if (completingQuestId) return
    setCompletingQuestId(quest.id)
    hapticLight()

    try {
      const insertData = {
        user_id: userId,
        quest_id: quest.id,
        quest_category: 'Tune',
        quest_type: quest.type,
        points_earned: quest.points,
        challenge_instance_id: null,
        challenge_day: 0,
        project_id: null,
      }
      if (quest.id === 'rewire_weekly_focus' && weeklyFocus) {
        insertData.response_data = {
          quest_type: 'weekly_focus_daily',
          honoured: true,
          intention: weeklyFocus.intention,
          focus_category: weeklyFocus.focus_category,
        }
      }
      const { error } = await supabase.from('quest_completions').insert(insertData)
      if (error) throw error

      try {
        await supabase.rpc('increment_scores', {
          p_user_id: userId,
          p_project_id: null,
          p_category: getScoringCategory('Tune'),
          p_points: quest.points,
          p_week_start: getWeekStartLocal(),
        })
      } catch (_) { /* scoring is non-critical */ }

      hapticSuccess()
      confetti({ particleCount: 50, spread: 45, origin: { y: 0.7 }, ticks: 100, gravity: 1.4, scalar: 0.8 })
      onComplete()
    } catch (err) {
      console.error('Practice completion error:', err)
    } finally {
      setCompletingQuestId(null)
    }
  }

  const handleMealLog = async (mealId, mealType) => {
    if (savingMeal) return
    setSavingMeal(mealId)
    hapticLight()

    try {
      const { error } = await supabase.from('quest_completions').insert({
        user_id: userId,
        quest_id: mealId,
        quest_category: 'Tune',
        quest_type: 'Practice',
        points_earned: mealType === 'healthy' ? 1 : 0,
        challenge_instance_id: null,
        challenge_day: 0,
        project_id: null,
        reflection_text: mealType,
      })
      if (error) throw error

      if (mealType === 'healthy') {
        try {
          await supabase.rpc('increment_scores', {
            p_user_id: userId,
            p_project_id: null,
            p_category: getScoringCategory('Tune'),
            p_points: 1,
            p_week_start: getWeekStartLocal(),
          })
        } catch (_) { /* scoring is non-critical */ }
      }

      hapticSuccess()
      confetti({ particleCount: 50, spread: 45, origin: { y: 0.7 }, ticks: 100, gravity: 1.4, scalar: 0.8 })
      onComplete()
    } catch (err) {
      console.error('Meal log error:', err)
    } finally {
      setSavingMeal(null)
    }
  }

  const handleReconnectComplete = async (q, data) => {
    setHealingModalQuest(null)
    const isSetup = data?.quest_type === 'weekly_focus_setup' || data?.quest_type === 'peak_state_setup'
    if (isSetup) {
      if (data.quest_type === 'weekly_focus_setup') setWeeklyFocus(data)
      if (data.quest_type === 'peak_state_setup') setPeakState(data)
      onComplete()
      return
    }
    // Save completion for non-setup reconnect quests
    try {
      const { error } = await supabase.from('quest_completions').insert({
        user_id: userId,
        quest_id: q.id,
        quest_category: 'Tune',
        quest_type: q.type,
        points_earned: q.points || 3,
        challenge_instance_id: null,
        challenge_day: 0,
        project_id: null,
        reflection_text: typeof data === 'string' ? data : JSON.stringify(data),
      })
      if (error) throw error
      try {
        await supabase.rpc('increment_scores', {
          p_user_id: userId,
          p_project_id: null,
          p_category: getScoringCategory('Tune'),
          p_points: q.points || 3,
          p_week_start: getWeekStartLocal(),
        })
      } catch (_) { /* scoring is non-critical */ }
    } catch (err) {
      console.error('Reconnect completion error:', err)
    }
    hapticSuccess()
    confetti({ particleCount: 50, spread: 45, origin: { y: 0.7 }, ticks: 100, gravity: 1.4, scalar: 0.8 })
    onComplete()
  }

  const isMealLogged = (mealId) => {
    const today = new Date().toLocaleDateString('en-CA')
    return completions.some(c =>
      c.quest_id === mealId &&
      c.completed_at &&
      new Date(c.completed_at).toLocaleDateString('en-CA') === today
    )
  }

  // Render a practice row
  function renderPracticeRow(quest) {
    const completed = quest.frequency === 'weekly' ? isCompletedThisWeek(quest.id) : isCompletedToday(quest.id)
    const streak = quest.frequency === 'daily' ? getStreak(quest.id) : null
    const dayLabels = quest.frequency === 'daily' ? getDayLabels() : null
    const isCompleting = completingQuestId === quest.id
    const useInline = quest.inputType === 'checkbox'

    return (
      <div key={quest.id} className={`game-regulate-practice-row ${completed ? 'done' : ''}`}>
        <span className={`game-regulate-practice-check ${completed ? 'done' : ''}`}>
          {completed ? '\u2713' : ''}
        </span>
        <div className="game-regulate-practice-body">
          <div
            className="game-regulate-practice-name"
            onClick={() => quest.description && setInfoQuest(quest)}
            style={quest.description ? { cursor: 'pointer' } : undefined}
          >
            {DISPLAY_NAMES[quest.id] || quest.name}
            {quest.description && <span className="game-regulate-info-icon">{'\u24D8'}</span>}
          </div>
          <div className="game-regulate-practice-meta">{quest.points}pts</div>
          {streak && dayLabels && (
            <div className="game-regulate-streak-dots">
              {dayLabels.map((day, i) => (
                <div key={i} className="game-regulate-streak-day">
                  <span className={`game-regulate-streak-dot ${streak[i] ? 'filled' : ''}`} />
                  <span className="game-regulate-streak-label">{day}</span>
                </div>
              ))}
            </div>
          )}
        </div>
        {completed ? (
          <span className="game-regulate-practice-action done-action">Done</span>
        ) : quest.inputType === 'guided' ? (
          <button className="game-regulate-practice-action" onClick={() => setGuidedFlowId(quest.id)}>
            Start
          </button>
        ) : useInline ? (
          <button
            className="game-regulate-practice-action"
            disabled={isCompleting}
            onClick={() => handleInlineComplete(quest)}
          >
            {isCompleting ? '...' : 'Complete'}
          </button>
        ) : (
          <button className="game-regulate-practice-action" onClick={() => setHealingModalQuest(quest)}>
            Complete
          </button>
        )}
      </div>
    )
  }

  // Meal tracking row
  function renderMealRow(quest) {
    const allMealsLogged = MEALS.every(m => isMealLogged(m.id))
    return (
      <div key={quest.id} className={`game-regulate-practice-row ${allMealsLogged ? 'done' : ''}`}>
        <span className={`game-regulate-practice-check ${allMealsLogged ? 'done' : ''}`}>
          {allMealsLogged ? '\u2713' : ''}
        </span>
        <div className="game-regulate-practice-body">
          <div className="game-regulate-practice-name">{quest.name}</div>
          <div className="game-regulate-practice-meta">
            {MEALS.filter(m => isMealLogged(m.id)).length}/3 meals
          </div>
          {mealExpanded && (
            <div className="game-regulate-meal-grid">
              {MEALS.map(meal => {
                const logged = isMealLogged(meal.id)
                const isSaving = savingMeal === meal.id
                return (
                  <div key={meal.id} className="game-regulate-meal-row">
                    <span className="game-regulate-meal-label">{meal.label}</span>
                    {logged ? (
                      <span className="game-regulate-meal-done">{'\u2713'}</span>
                    ) : (
                      <div className="game-regulate-meal-options">
                        {MEAL_OPTIONS.map(opt => (
                          <button
                            key={opt.value}
                            className="game-regulate-meal-btn"
                            style={{ color: opt.color }}
                            disabled={isSaving}
                            onClick={() => handleMealLog(meal.id, opt.value)}
                          >
                            {isSaving ? '...' : opt.label}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                )
              })}
            </div>
          )}
        </div>
        {allMealsLogged ? (
          <span className="game-regulate-practice-action done-action">Done</span>
        ) : (
          <button
            className="game-regulate-practice-action"
            onClick={() => { hapticLight(); setMealExpanded(!mealExpanded) }}
          >
            {mealExpanded ? 'Close' : 'Log'}
          </button>
        )}
      </div>
    )
  }

  // Sub-group renderer
  function renderSubgroup(key, label, labelClass, icon, practices, scoreLabel) {
    const done = practices.filter(q => q.inputType !== 'meal_tracker'
      ? isCompletedToday(q.id) : MEALS.every(m => isMealLogged(m.id))).length
    const isCollapsed = collapsed[key] ?? (done === practices.length && practices.length > 0)

    return (
      <div className="game-regulate-subgroup" key={key}>
        <div className="game-regulate-subgroup-header" onClick={() => toggleCollapse(key)}>
          <span className="game-regulate-subgroup-icon">{icon}</span>
          <span className={`game-regulate-subgroup-label ${labelClass}`}>{label}</span>
          {scoreLabel && <span className={`game-regulate-score-badge game-regulate-score-${key}`}>{scoreLabel}</span>}
          <span className="game-regulate-subgroup-count">{done}/{practices.length}</span>
          <svg className={`game-regulate-subgroup-chevron ${isCollapsed ? 'collapsed' : ''}`} viewBox="0 0 24 24">
            <path d="M7.41 8.59L12 13.17l4.59-4.58L18 10l-6 6-6-6z" />
          </svg>
        </div>
        <div className={`game-regulate-subgroup-body ${isCollapsed ? 'collapsed' : ''}`}>
          {practices.map(q =>
            q.inputType === 'meal_tracker' ? renderMealRow(q) : renderPracticeRow(q)
          )}
        </div>
      </div>
    )
  }

  if (shellLoading || questsLoading) return null

  // Time-of-day ordering
  const isMorning = new Date().getHours() < 12
  const groups = isMorning
    ? [
        { key: 'maintenance', label: 'Maintenance', labelClass: 'maintenance', icon: '\u2699\uFE0F', practices: maintenancePractices, scoreLabel: null },
        { key: 'safety', label: 'Safety', labelClass: 'safety', icon: '\u{1F6E1}\uFE0F', practices: safetyPractices, scoreLabel: null },
        { key: 'expression', label: 'Expression', labelClass: 'expression', icon: '\u{1F525}', practices: expressionPractices, scoreLabel: null },
      ]
    : [
        { key: 'expression', label: 'Expression', labelClass: 'expression', icon: '\u{1F525}', practices: expressionPractices, scoreLabel: null },
        { key: 'safety', label: 'Safety', labelClass: 'safety', icon: '\u{1F6E1}\uFE0F', practices: safetyPractices, scoreLabel: null },
        { key: 'maintenance', label: 'Maintenance', labelClass: 'maintenance', icon: '\u2699\uFE0F', practices: maintenancePractices, scoreLabel: null },
      ]

  return (
    <div className="game-regulate-section">
      <div className="game-regulate-section-header">Daily Practices</div>
      {groups.map(g => renderSubgroup(g.key, g.label, g.labelClass, g.icon, g.practices, g.scoreLabel))}

      {/* Practice info popup */}
      {infoQuest && (
        <div className="game-regulate-info-overlay" onClick={() => setInfoQuest(null)}>
          <div className="game-regulate-info-modal" onClick={e => e.stopPropagation()}>
            <div style={{ fontWeight: 700, fontSize: 15, color: 'var(--text-primary)', marginBottom: 8 }}>{infoQuest.name}</div>
            <div style={{ fontSize: 13, color: 'var(--text-secondary)', lineHeight: 1.6 }}>{infoQuest.description}</div>
            <button
              style={{ marginTop: 16, width: '100%', padding: 12, border: 'none', borderRadius: 10, background: 'var(--gradient-primary)', color: 'var(--text-on-accent)', fontWeight: 700, fontSize: 14, cursor: 'pointer' }}
              onClick={() => setInfoQuest(null)}
            >Got it</button>
          </div>
        </div>
      )}

      {/* HealingCompletionModal for reconnect quests */}
      {healingModalQuest && (
        <HealingCompletionModal
          quest={healingModalQuest}
          userId={userId}
          weeklyFocus={weeklyFocus}
          onComplete={handleReconnectComplete}
          onClose={() => setHealingModalQuest(null)}
        />
      )}

      {/* Guided flows */}
      {guidedFlowId === 'practice_triple_warmer' && (
        <TripleWarmerFlow
          userId={userId}
          onComplete={async () => {
            await handleInlineComplete({ id: 'practice_triple_warmer', type: 'Practice', points: 5 })
            setGuidedFlowId(null)
          }}
          onClose={() => setGuidedFlowId(null)}
        />
      )}
      {guidedFlowId === 'safety_garbage_can' && (
        <GarbageCanFlow
          userId={userId}
          onComplete={async (reflectionData) => {
            try {
              await supabase.from('quest_completions').insert({
                user_id: userId,
                quest_id: 'safety_garbage_can',
                quest_category: 'Tune',
                quest_type: 'Reconnect',
                points_earned: 4,
                challenge_instance_id: null,
                challenge_day: 0,
                project_id: null,
                reflection_text: JSON.stringify(reflectionData),
              })
              await supabase.rpc('increment_scores', {
                p_user_id: userId,
                p_project_id: null,
                p_category: getScoringCategory('Tune'),
                p_points: 4,
                p_week_start: getWeekStartLocal(),
              })
            } catch (err) {
              console.error('Garbage Can save error:', err)
            }
            hapticSuccess()
            confetti({ particleCount: 80, spread: 60, origin: { y: 0.5 } })
            setGuidedFlowId(null)
            onComplete()
          }}
          onClose={() => setGuidedFlowId(null)}
        />
      )}
    </div>
  )
}

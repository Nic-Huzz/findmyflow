import { useState } from 'react'
import { supabase } from '../../lib/supabaseClient'
import { getWeekStartLocal } from '../../lib/dateUtils'
import { getScoringCategory } from '../../lib/scoringCategories'
import { hapticLight, hapticSuccess } from '../../lib/haptics'
import confetti from 'canvas-confetti'
import ADACFlow from '../ADACFlow'
import TripleWarmerFlow from '../TripleWarmerFlow'
import GarbageCanFlow from '../GarbageCanFlow'

// Note: practice_adac is a NEW quest ID created for the game's exercise launcher.
// In TuneTab, ADAC is only triggered from drain regulation overlays (no standalone practice row).
// Triple Warmer and Garbage Can already exist as practice quest IDs.
const EXERCISES = [
  { id: 'adac', questId: 'practice_adac', label: 'ADAC', desc: 'Defuse emotional charge', icon: '\u{1F504}', component: 'adac' },
  { id: 'triple_warmer', questId: 'practice_triple_warmer', label: 'I AM Tapping', desc: 'Install identity', icon: '\u{270B}', component: 'triple_warmer' },
  { id: 'garbage_can', questId: 'safety_garbage_can', label: 'Garbage Can', desc: 'Clear the day', icon: '\u{1F5D1}\u{FE0F}', component: 'garbage_can' },
]

export default function RegulateExercises({ userId, completions, onComplete }) {
  const [activeExercise, setActiveExercise] = useState(null)

  const isCompletedToday = (questId) => {
    const today = new Date().toLocaleDateString('en-CA')
    return completions.some(c =>
      c.quest_id === questId &&
      c.completed_at &&
      new Date(c.completed_at).toLocaleDateString('en-CA') === today
    )
  }

  const saveCompletion = async (questId, points, reflectionData) => {
    const insertData = {
      user_id: userId,
      quest_id: questId,
      quest_category: 'Tune',
      quest_type: questId === 'safety_garbage_can' ? 'Reconnect' : 'Practice',
      points_earned: points,
      challenge_instance_id: null,
      challenge_day: 0,
      project_id: null,
    }
    if (reflectionData) {
      insertData.reflection_text = typeof reflectionData === 'string' ? reflectionData : JSON.stringify(reflectionData)
    }
    const { error } = await supabase.from('quest_completions').insert(insertData)
    if (error) { console.error('Exercise save error:', error); return }
    try {
      await supabase.rpc('increment_scores', {
        p_user_id: userId,
        p_project_id: null,
        p_category: getScoringCategory('Tune'),
        p_points: points,
        p_week_start: getWeekStartLocal(),
      })
    } catch (_) { /* scoring is non-critical */ }
    hapticSuccess()
    confetti({ particleCount: 60, spread: 50, origin: { y: 0.6 }, ticks: 100, gravity: 1.4, scalar: 0.8 })
  }

  return (
    <div className="game-regulate-section">
      <div className="game-regulate-section-header">Regulation Exercises</div>

      {EXERCISES.map(ex => {
        const done = isCompletedToday(ex.questId)
        return (
          <div
            key={ex.id}
            className="game-regulate-exercise-card"
            onClick={() => { if (!done) { hapticLight(); setActiveExercise(ex.id) } }}
          >
            <span className="game-regulate-exercise-icon">{ex.icon}</span>
            <div className="game-regulate-exercise-body">
              <div className="game-regulate-exercise-name">{ex.label}</div>
              <div className="game-regulate-exercise-desc">{ex.desc}</div>
            </div>
            <span className={`game-regulate-exercise-action${done ? ' done' : ''}`}>
              {done ? 'Done' : 'Start'}
            </span>
          </div>
        )
      })}

      {activeExercise === 'adac' && (
        <div className="game-regulate-info-overlay" onClick={() => setActiveExercise(null)}>
          <div className="game-regulate-info-modal" onClick={e => e.stopPropagation()}>
            <ADACFlow
              userId={userId}
              onComplete={async (feeling, anchor) => {
                await saveCompletion('practice_adac', 5, `[adac] feeling: ${feeling}, anchor: ${anchor}`)
                setActiveExercise(null)
                onComplete()
              }}
              onSkip={() => setActiveExercise(null)}
            />
          </div>
        </div>
      )}

      {activeExercise === 'triple_warmer' && (
        <TripleWarmerFlow
          userId={userId}
          onComplete={async () => {
            await saveCompletion('practice_triple_warmer', 5, null)
            setActiveExercise(null)
            onComplete()
          }}
          onClose={() => setActiveExercise(null)}
        />
      )}

      {activeExercise === 'garbage_can' && (
        <GarbageCanFlow
          userId={userId}
          onComplete={async (reflectionData) => {
            await saveCompletion('safety_garbage_can', 4, reflectionData)
            setActiveExercise(null)
            onComplete()
          }}
          onClose={() => setActiveExercise(null)}
        />
      )}
    </div>
  )
}

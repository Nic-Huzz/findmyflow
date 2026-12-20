import { useState, useEffect } from 'react'
import { supabase } from '../../lib/supabaseClient'
import useCapacityScore from '../../hooks/useCapacityScore'
import QuadrantCard from '../level/QuadrantCard'

function daysAgoStr(n) {
  const d = new Date()
  d.setDate(d.getDate() - n)
  return d.toISOString().split('T')[0]
}

function computeStreak(completionsByDay) {
  let streak = 0
  const today = new Date()
  for (let i = 0; i <= 30; i++) {
    const d = new Date(today)
    d.setDate(d.getDate() - i)
    const dateStr = d.toISOString().split('T')[0]
    if (completionsByDay[dateStr]) {
      streak++
    } else {
      break
    }
  }
  return streak
}

export default function RegulateNSOverview({ userId, refreshKey, completions }) {
  const scoreData = useCapacityScore(userId, refreshKey)
  const [streakData, setStreakData] = useState({ streak: 0, byDay: {} })

  // Compute streak from last 30 days of completions
  useEffect(() => {
    if (!userId) return
    let cancelled = false

    async function loadStreak() {
      const thirtyDaysAgo = daysAgoStr(30)
      const { data } = await supabase
        .from('quest_completions')
        .select('completed_at')
        .eq('user_id', userId)
        .eq('quest_category', 'Tune')
        .gte('completed_at', thirtyDaysAgo)

      if (cancelled) return

      const byDay = {}
      for (const row of (data || [])) {
        const day = new Date(row.completed_at).toLocaleDateString('en-CA')
        byDay[day] = true
      }

      setStreakData({ streak: computeStreak(byDay), byDay })
    }

    loadStreak()
    return () => { cancelled = true }
  }, [userId, refreshKey])

  // 7-day history from completions prop
  const historyDays = Array.from({ length: 7 }, (_, i) => daysAgoStr(6 - i))
  const completionsByDay = {}
  for (const c of completions) {
    if (c.completed_at) {
      const day = new Date(c.completed_at).toLocaleDateString('en-CA')
      completionsByDay[day] = (completionsByDay[day] || 0) + 1
    }
  }

  return (
    <div className="game-regulate-section">
      <div className="game-regulate-section-header">Your Nervous System</div>

      {!scoreData.loading && scoreData.safety !== null && (
        <QuadrantCard
          safety={scoreData.safety}
          expression={scoreData.expression}
          maintenancePct={scoreData.maintenancePct}
          zone={scoreData.zone}
          todayProgress={scoreData.todayProgress}
          trend={scoreData.trend}
        />
      )}

      {streakData.streak > 0 && (
        <div className="game-regulate-streak-counter">
          {'\u{1F525}'} {streakData.streak} day streak
        </div>
      )}

      <div className="game-regulate-history">
        <div className="game-regulate-history-title">This week</div>
        <div className="game-regulate-history-row">
          {historyDays.map(day => {
            const count = completionsByDay[day] || 0
            return (
              <div
                key={day}
                className={`game-regulate-history-dot ${count > 0 ? 'filled-good' : ''}`}
              />
            )
          })}
        </div>
      </div>
    </div>
  )
}

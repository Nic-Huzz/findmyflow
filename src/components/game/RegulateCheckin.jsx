import { useState, useEffect, useCallback } from 'react'
import { supabase } from '../../lib/supabaseClient'
import { getWeekStartLocal } from '../../lib/dateUtils'
import './RegulateCheckin.css'

export default function RegulateCheckin({ userId }) {
  const [refreshKey, setRefreshKey] = useState(0)
  const [completions, setCompletions] = useState([])
  const [loading, setLoading] = useState(true)

  const fetchCompletions = useCallback(async () => {
    const { data } = await supabase
      .from('quest_completions')
      .select('quest_id, completed_at, response_data, reflection_text')
      .eq('user_id', userId)
      .in('quest_category', ['Tune', 'Healing'])
      .gte('completed_at', getWeekStartLocal())
    setCompletions(data || [])
    setLoading(false)
  }, [userId])

  useEffect(() => { if (userId) fetchCompletions() }, [userId, fetchCompletions])

  const refresh = useCallback(() => {
    setRefreshKey(k => k + 1)
    fetchCompletions()
  }, [fetchCompletions])

  if (loading) {
    return <div className="game-regulate"><div style={{ padding: 24, textAlign: 'center', color: 'var(--text-muted)' }}>Loading...</div></div>
  }

  return (
    <div className="game-regulate">
      {/* Sub-components added in Tasks 3-6 */}
      <div className="game-regulate-section">
        <div className="game-regulate-section-header">Regulate</div>
        <p style={{ color: 'var(--text-muted)', fontSize: 13 }}>Components loading in next tasks...</p>
      </div>
    </div>
  )
}

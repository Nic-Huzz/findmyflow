import { useState, useEffect, useCallback } from 'react'
import { supabase } from '../../lib/supabaseClient'
import { getWeekStartLocal } from '../../lib/dateUtils'
import RegulateNSOverview from './RegulateNSOverview'
import RegulatePractices from './RegulatePractices'
import RegulateExercises from './RegulateExercises'
import RegulateDrainStalls from './RegulateDrainStalls'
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
      <RegulateNSOverview userId={userId} refreshKey={refreshKey} completions={completions} />
      <RegulatePractices userId={userId} completions={completions} loading={loading} onComplete={refresh} />
      <RegulateExercises userId={userId} completions={completions} onComplete={refresh} />
      <RegulateDrainStalls userId={userId} onComplete={refresh} />
    </div>
  )
}

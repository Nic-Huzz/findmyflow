/**
 * FrequencyPicker.jsx — Stage 21: "How often would you deliver this?"
 *
 * Options depend on career-specific ladder type from careerLadders.js (Plan A).
 * Falls back to universal options if ladder type unknown.
 *
 * Saves: delivery_frequency to quests table
 */
import { useState, useMemo } from 'react'
import { supabase } from '../../lib/supabaseClient'
import './FrequencyPicker.css'

// Frequency options per ladder type
const FREQUENCY_BY_LADDER = {
  experience: [
    { id: '1x_week', label: '1 session per week', sub: 'Starting small, one group at a time' },
    { id: '2-3x_week', label: '2-3 sessions per week', sub: 'Part-time commitment, building regulars' },
    { id: '4-5x_week', label: '4-5 sessions per week', sub: 'Full schedule, this is the main thing' },
    { id: 'full_time', label: 'Full time', sub: 'Multiple daily sessions or a full programme' },
  ],
  service: [
    { id: '1_client', label: '1 client per week', sub: 'Side project pace' },
    { id: '2-3_clients', label: '2-3 clients per week', sub: 'Part-time freelance' },
    { id: '5_clients', label: '5+ clients per week', sub: 'Full-time freelance' },
    { id: 'full_time', label: 'Full capacity', sub: 'Maxing out your hours' },
  ],
  creator: [
    { id: '1x_week', label: '1 piece per week', sub: 'Consistent but sustainable' },
    { id: '3x_week', label: '3 pieces per week', sub: 'Growing an audience quickly' },
    { id: 'daily', label: 'Daily', sub: 'Full content machine' },
  ],
  event: [
    { id: 'monthly', label: 'Once a month', sub: 'One event, one focus' },
    { id: 'fortnightly', label: 'Every 2 weeks', sub: 'Building a regular thing' },
    { id: 'weekly', label: 'Weekly', sub: 'Full residency or series' },
  ],
}

// Fallback if ladder type is not known
const DEFAULT_FREQUENCY = [
  { id: '1x_week', label: 'Once a week', sub: 'Starting small' },
  { id: '2-3x_week', label: '2-3 times a week', sub: 'Building momentum' },
  { id: 'daily', label: 'Every day', sub: 'Going all in' },
]

export default function FrequencyPicker({ questId, ladderType, onComplete }) {
  const [selected, setSelected] = useState(null)
  const [saving, setSaving] = useState(false)

  const options = useMemo(
    () => FREQUENCY_BY_LADDER[ladderType] || DEFAULT_FREQUENCY,
    [ladderType]
  )

  const handleSelect = async (opt) => {
    setSelected(opt.id)
    setSaving(true)

    if (questId) {
      await supabase.from('quests').update({
        delivery_frequency: opt.id,
      }).eq('id', questId)
    }

    setSaving(false)
    onComplete({ deliveryFrequency: opt.id })
  }

  return (
    <div className="vs-freq">
      <div className="vs-freq-label">Frequency</div>
      <h2 className="vs-freq-title">How often would you deliver this?</h2>
      <p className="vs-freq-desc">
        Be realistic. You can always adjust this later.
      </p>

      <div className="vs-freq-options">
        {options.map(opt => (
          <button
            key={opt.id}
            className={`vs-freq-option${selected === opt.id ? ' vs-freq-selected' : ''}`}
            onClick={() => handleSelect(opt)}
            disabled={saving}
          >
            <strong>{opt.label}</strong>
            <span>{opt.sub}</span>
          </button>
        ))}
      </div>
    </div>
  )
}

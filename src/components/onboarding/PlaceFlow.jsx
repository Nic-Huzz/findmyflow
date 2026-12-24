/**
 * PlaceFlow.jsx — Stage 19: Place (dream location + branch scoring)
 *
 * Part A: Dream location picker (reuses DreamLocationPicker)
 * Part B: Score 5 Live Well branches for current location (1-3)
 * Part C: Score 5 Live Well branches for dream location (1-3)
 *
 * Saves: dream_location, current_branch_scores, dream_branch_scores to quests table
 */
import { useState } from 'react'
import DreamLocationPicker from '../DreamLocationPicker'
import { LIVING_COSTS } from '../../data/livingCosts'
import { supabase } from '../../lib/supabaseClient'
import './PlaceFlow.css'

const LIVE_WELL_BRANCHES = [
  { id: 'movement', label: 'Movement', question: 'Can you move your body the way you want here?' },
  { id: 'nourishment', label: 'Nourishment', question: 'Can you eat the way you want here?' },
  { id: 'sleep', label: 'Sleep', question: 'Do you sleep well here?' },
  { id: 'bonds', label: 'Bonds', question: 'Are the people you need close to you here?' },
  { id: 'leisure', label: 'Leisure', question: 'Can you play the way you want here?' },
]

const SCORE_OPTIONS = [
  { value: 1, label: 'Poor' },
  { value: 2, label: 'Okay' },
  { value: 3, label: 'Great' },
]

function BranchScoring({ title, description, locationLabel, scores, onChange, onDone }) {
  const allScored = LIVE_WELL_BRANCHES.every(b => scores[b.id] != null)

  return (
    <div className="vs-place">
      <div className="vs-place-label">{locationLabel}</div>
      <h2 className="vs-place-title">{title}</h2>
      <p className="vs-place-desc">{description}</p>

      <div className="vs-place-branches">
        {LIVE_WELL_BRANCHES.map(branch => (
          <div key={branch.id} className="vs-place-branch">
            <div className="vs-place-branch-label">{branch.label}</div>
            <p className="vs-place-branch-q">{branch.question}</p>
            <div className="vs-place-branch-options">
              {SCORE_OPTIONS.map(opt => (
                <button
                  key={opt.value}
                  className={`vs-place-score-btn${scores[branch.id] === opt.value ? ' vs-place-score-selected' : ''}`}
                  onClick={() => onChange({ ...scores, [branch.id]: opt.value })}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>
        ))}
      </div>

      <button
        className="vs-btn-primary"
        onClick={onDone}
        disabled={!allScored}
      >
        Continue
      </button>
    </div>
  )
}

export default function PlaceFlow({ questId, onComplete }) {
  const [part, setPart] = useState('A') // A, B, C
  const [dreamLocation, setDreamLocation] = useState(null)
  const [currentScores, setCurrentScores] = useState({})
  const [dreamScores, setDreamScores] = useState({})
  const [saving, setSaving] = useState(false)

  const locationLabel = dreamLocation ? (LIVING_COSTS[dreamLocation]?.label || dreamLocation) : ''

  const handleLocationSelect = (key) => {
    setDreamLocation(key)
    // Also persist to localStorage for earning calculations
    try {
      const existing = JSON.parse(localStorage.getItem('voice_stems_session') || '{}')
      existing.dreamLocation = key
      localStorage.setItem('voice_stems_session', JSON.stringify(existing))
    } catch { /* non-fatal */ }
    setPart('B')
  }

  const handleSave = async () => {
    setSaving(true)
    const data = {
      dreamLocation: dreamLocation,
      currentBranchScores: currentScores,
      dreamBranchScores: dreamScores,
    }

    if (questId) {
      await supabase.from('quests').update({
        dream_location: dreamLocation,
        current_branch_scores: currentScores,
        dream_branch_scores: dreamScores,
      }).eq('id', questId)
    }

    setSaving(false)
    onComplete(data)
  }

  // Part A: Dream Location
  if (part === 'A') {
    return (
      <div className="vs-place">
        <DreamLocationPicker onSelect={handleLocationSelect} />
      </div>
    )
  }

  // Part B: Current location branch scoring
  if (part === 'B') {
    return (
      <BranchScoring
        title="Where you are now"
        description="Score these 5 areas of daily life for where you live right now."
        locationLabel="Your current location"
        scores={currentScores}
        onChange={setCurrentScores}
        onDone={() => setPart('C')}
      />
    )
  }

  // Part C: Dream location branch scoring
  return (
    <BranchScoring
      title={`If you lived in ${locationLabel}`}
      description={`How would these areas score in ${locationLabel}?`}
      locationLabel={locationLabel}
      scores={dreamScores}
      onChange={setDreamScores}
      onDone={handleSave}
    />
  )
}

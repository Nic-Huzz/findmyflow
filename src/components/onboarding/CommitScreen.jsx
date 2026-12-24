/**
 * CommitScreen.jsx — Stage 23: "Pick 1-3 things you'll do this week"
 *
 * Creates ghost monopoly_moves in the DB for each committed action.
 * Ghost state means they show on the map but are not completed yet.
 *
 * Saves: monopoly_moves rows with state='ghost'
 */
import { useState } from 'react'
import { supabase } from '../../lib/supabaseClient'
import './CommitScreen.css'

export default function CommitScreen({ questId, userId, onComplete }) {
  const [moves, setMoves] = useState(['', '', ''])
  const [saving, setSaving] = useState(false)

  const filledCount = moves.filter(m => m.trim()).length
  const canSubmit = filledCount >= 1

  const handleChange = (index, value) => {
    const next = [...moves]
    next[index] = value
    setMoves(next)
  }

  const handleSave = async () => {
    if (!canSubmit) return
    setSaving(true)

    const committed = moves.filter(m => m.trim())

    // Create ghost monopoly_moves
    // Schema: is_ghost boolean, source CHECK ('ai_generated','user_created','ai_inspired')
    if (userId && questId) {
      const rows = committed.map(description => ({
        user_id: userId,
        quest_id: questId,
        description,
        is_ghost: true,
        source: 'user_created',
        rationale: 'Committed during onboarding',
      }))

      await supabase.from('monopoly_moves').insert(rows)
    }

    setSaving(false)
    onComplete({ committedMoves: committed })
  }

  return (
    <div className="vs-commit">
      <div className="vs-commit-label">Your first moves</div>
      <h2 className="vs-commit-title">Pick 1-3 things you will do this week</h2>
      <p className="vs-commit-desc">
        Small is fine. The point is to start. These will show up in your game as your first moves.
      </p>

      <div className="vs-commit-list">
        {moves.map((m, i) => (
          <div key={i} className="vs-commit-input-row">
            <span className="vs-commit-num">{i + 1}.</span>
            <input
              className="vs-commit-input"
              type="text"
              placeholder={i === 0 ? 'The one thing I will definitely do' : 'Optional'}
              value={m}
              onChange={(e) => handleChange(i, e.target.value)}
              maxLength={200}
            />
          </div>
        ))}
      </div>

      <p className="vs-commit-count">{filledCount} of 3 moves committed</p>

      <button
        className="vs-btn-primary"
        onClick={handleSave}
        disabled={!canSubmit || saving}
      >
        {saving ? 'Saving...' : `Commit ${filledCount} move${filledCount !== 1 ? 's' : ''}`}
      </button>
    </div>
  )
}

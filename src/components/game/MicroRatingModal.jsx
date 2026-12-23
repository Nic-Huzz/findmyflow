// src/components/game/MicroRatingModal.jsx
// Micro-rating modal component extracted from GameQuests.jsx

import { useState } from 'react'

// ——— Micro-Rating Modal (5-tap dimension rating) ———
const MICRO_DIMENSIONS = [
  { key: 'vulnerability', label: 'Vulnerability', description: 'How exposed did you feel?' },
  { key: 'stakes', label: 'Stakes', description: 'What could you lose?' },
  { key: 'rarity', label: 'Rarity', description: 'How unusual is this for you?' },
  { key: 'identity', label: 'Identity', description: 'Did this change how you see yourself?' },
  { key: 'context', label: 'Context', description: 'How unfamiliar was the setting?' },
]

export default function MicroRatingModal({ task, onSave, onClose }) {
  const [ratings, setRatings] = useState({})
  const allRated = MICRO_DIMENSIONS.every(d => ratings[d.key] > 0)

  return (
    <div className="mc-overlay centered" onClick={onClose}>
      <div className="game-quests-micro-modal" onClick={e => e.stopPropagation()}>
        <div className="game-quests-micro-title">Rate your courage</div>
        <div className="game-quests-micro-subtitle">
          How did completing this challenge feel?
        </div>
        {MICRO_DIMENSIONS.map(dim => (
          <div key={dim.key} className="game-quests-micro-dim">
            <div className="game-quests-micro-dim-label">{dim.label}</div>
            <div className="game-quests-micro-dim-desc">{dim.description}</div>
            <div className="game-quests-micro-taps">
              {[1, 2, 3, 4, 5].map(val => (
                <button
                  key={val}
                  className={`game-quests-micro-tap${ratings[dim.key] === val ? ' active' : ''}`}
                  onClick={() => setRatings(prev => ({ ...prev, [dim.key]: val }))}
                >
                  {val}
                </button>
              ))}
            </div>
          </div>
        ))}
        <div className="mc-nav" style={{ marginTop: 16 }}>
          <button className="mc-btn-back" onClick={onClose}>Skip</button>
          <button
            className="mc-btn-submit"
            disabled={!allRated}
            onClick={() => onSave(task.id, ratings)}
          >
            Save ratings
          </button>
        </div>
      </div>
    </div>
  )
}

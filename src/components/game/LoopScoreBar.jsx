// src/components/game/LoopScoreBar.jsx
// Loop score bar component extracted from GameQuests.jsx

// ——— Loop Score Bar (3-loop progress display) ———
export default function LoopScoreBar({ loopScores }) {
  const scores = loopScores || {}
  const loops = [
    { key: 'position', label: 'Position', max: 27, color: 'var(--accent-primary)' },
    { key: 'offer', label: 'Offer', max: 10, color: 'var(--accent-gold)' },
    { key: 'flywheel', label: 'Flywheel', max: 100, color: 'var(--game-teal)' },
  ]

  const hasAnyScore = loops.some(l => scores[l.key] !== null && scores[l.key] !== undefined && scores[l.key] > 0)
  if (!hasAnyScore && !loops.some(l => scores[l.key] !== null && scores[l.key] !== undefined)) return null

  return (
    <div className="game-quests-loop-scores">
      <div className="game-quests-swim-header">
        <svg viewBox="0 0 24 24">
          <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-2 15l-5-5 1.41-1.41L10 14.17l7.59-7.59L19 8l-9 9z"/>
        </svg>
        <span className="game-quests-swim-label">3-Loop Progress</span>
      </div>
      <div className="game-quests-swim-card gold">
        {loops.map(loop => {
          const score = scores[loop.key]
          const pct = score !== null ? Math.round((score / loop.max) * 100) : 0
          return (
            <div key={loop.key} className="game-quests-loop-row">
              <div className="game-quests-loop-info">
                <span className="game-quests-loop-name">{loop.label}</span>
                <span className="game-quests-loop-score" style={{ color: loop.color }}>
                  {score !== null ? `${score}/${loop.max}` : 'Not scored'}
                </span>
              </div>
              <div className="game-quests-track-bar">
                <div
                  className="game-quests-track-bar-fill"
                  style={{ width: `${pct}%`, background: loop.color }}
                />
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}

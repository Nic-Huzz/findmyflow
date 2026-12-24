/**
 * Tracker62.jsx — Monopoly moves counter per quest
 *
 * Shows progress toward 62 experiences/moves delivered on a path.
 * "Don't judge this path until you've delivered 62 experiences."
 *
 * Pure display component. Works in both light and dark themes
 * by using CSS fallback values (var(--bg-surface, var(--vs-glass))).
 *
 * Props:
 *   completed — number of completed moves (default 0)
 *   total — target count (default 62)
 *   label — optional override text
 */
import './Tracker62.css'

export default function Tracker62({ completed = 0, total = 62, label }) {
  const percent = Math.min(100, Math.round((completed / total) * 100))

  return (
    <div className="vs-tracker62">
      <div className="vs-tracker62-bar">
        <div
          className="vs-tracker62-fill"
          style={{ width: `${percent}%` }}
        />
      </div>
      <div className="vs-tracker62-count">
        <strong>{completed}</strong>/{total}
      </div>
      {label && <span className="vs-tracker62-label">{label}</span>}
    </div>
  )
}

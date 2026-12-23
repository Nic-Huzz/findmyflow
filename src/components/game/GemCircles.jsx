// src/components/game/GemCircles.jsx
// Gem circle SVG components extracted from GameQuests.jsx

import { GEM_RING_CIRCUMFERENCE, DRILL_RING_CIRCUMFERENCE } from './gameQuestUtils'

// ——— Gem Circle SVG (L1 card, 54x54) ———
export function GemCircle({ earned, total, pct, animated }) {
  const circumference = GEM_RING_CIRCUMFERENCE
  const offset = circumference * (1 - (animated ? pct / 100 : 0))
  return (
    <svg
      className="game-quests-gem-circle"
      width="54"
      height="54"
      viewBox="0 0 54 54"
    >
      <circle className="game-quests-gem-ring-bg" cx="27" cy="27" r="23" />
      <circle
        className="game-quests-gem-ring"
        cx="27"
        cy="27"
        r="23"
        style={{
          strokeDasharray: circumference,
          strokeDashoffset: offset,
        }}
      />
      <text className="game-quests-gem-ring-text" x="27" y="24">{earned}</text>
      <text className="game-quests-gem-ring-text-sub" x="27" y="35">/{total}</text>
    </svg>
  )
}

// ——— Drill Gem Circle (L2 header, 40x40) ———
export function DrillGemCircle({ earned, pct, color, animated }) {
  const circumference = DRILL_RING_CIRCUMFERENCE
  const offset = circumference * (1 - (animated ? pct / 100 : 0))
  return (
    <div className="game-quests-drill-gem-circle">
      <svg width="40" height="40" viewBox="0 0 40 40">
        <circle className="game-quests-drill-gem-ring-bg" cx="20" cy="20" r="16" />
        <circle
          className="game-quests-drill-gem-ring"
          cx="20"
          cy="20"
          r="16"
          style={{
            stroke: color,
            strokeDasharray: circumference,
            strokeDashoffset: offset,
          }}
        />
        <text
          className="game-quests-drill-gem-text"
          x="20"
          y="20"
          style={{ fill: color }}
        >
          {earned}
        </text>
      </svg>
    </div>
  )
}

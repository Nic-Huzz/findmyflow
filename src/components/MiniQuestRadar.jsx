/**
 * MiniQuestRadar — Tiny 56px radar thumbnail for collapsed quest tiles.
 * Reuses polygon math from PerQuestRadar. Shows current + dream layers only.
 */
import { DOME_DIMENSIONS } from '../data/domeDimensions'
import { polarToXY, buildPolygon } from './PerQuestRadar'

export default function MiniQuestRadar({ quest, actualProgress }) {
  const size = 60
  const cx = size / 2
  const cy = size / 2
  const maxRadius = 22
  const angleStep = 360 / DOME_DIMENSIONS.length

  const maxLevels = {}
  DOME_DIMENSIONS.forEach(dim => { maxLevels[dim.id] = dim.maxLevel })

  const start = quest.current_dimensions || {}
  const dream = quest.dream_dimensions || {}
  const rawActual = actualProgress || {}

  // "Now" = max of start and challenge progress per dimension
  const actual = {}
  DOME_DIMENSIONS.forEach(dim => {
    const s = start[dim.id] || 0
    const a = rawActual[dim.id] || 0
    if (s > 0 || a > 0) actual[dim.id] = Math.max(s, a)
  })

  const hasDefinition = Object.keys(start).length > 0 || Object.keys(dream).length > 0
  const hasActual = Object.keys(actual).length > 0

  if (!hasDefinition) {
    return (
      <div className="qbc-mini-radar">
        <svg viewBox={`0 0 ${size} ${size}`}>
          <polygon
            points={DOME_DIMENSIONS.map((_, i) => {
              const p = polarToXY(cx, cy, i * angleStep, maxRadius)
              return `${p.x},${p.y}`
            }).join(' ')}
            fill="none" stroke="rgba(255,255,255,0.06)" strokeWidth="0.5"
          />
        </svg>
      </div>
    )
  }

  // Grid ring (outer only)
  const outerRing = DOME_DIMENSIONS.map((_, i) =>
    polarToXY(cx, cy, i * angleStep, maxRadius)
  ).map(p => `${p.x},${p.y}`).join(' ')

  const innerRing = DOME_DIMENSIONS.map((_, i) =>
    polarToXY(cx, cy, i * angleStep, maxRadius * 0.5)
  ).map(p => `${p.x},${p.y}`).join(' ')

  const dreamPolygon = Object.keys(dream).length > 0
    ? buildPolygon(cx, cy, maxRadius, dream, maxLevels, angleStep) : null
  const actualPolygon = hasActual
    ? buildPolygon(cx, cy, maxRadius, actual, maxLevels, angleStep) : null
  const startPolygon = Object.keys(start).length > 0
    ? buildPolygon(cx, cy, maxRadius, start, maxLevels, angleStep) : null

  return (
    <div className="qbc-mini-radar">
      <svg viewBox={`0 0 ${size} ${size}`}>
        {/* Grid */}
        <polygon points={outerRing} fill="none" stroke="rgba(255,255,255,0.06)" strokeWidth="0.5" />
        <polygon points={innerRing} fill="none" stroke="rgba(255,255,255,0.05)" strokeWidth="0.5" />

        {/* Dream (gold dashed) */}
        {dreamPolygon && (
          <polygon points={dreamPolygon}
            fill="rgba(255,184,0,0.05)" stroke="var(--accent-gold)" strokeWidth="0.8"
            strokeDasharray="3 2" opacity="0.6"
          />
        )}

        {/* Current (pink filled) */}
        {actualPolygon ? (
          <polygon points={actualPolygon} className="dos-dome-fill" strokeWidth="1.2" />
        ) : startPolygon ? (
          <polygon points={startPolygon} className="dos-dome-fill" strokeWidth="1.2" />
        ) : null}
      </svg>
    </div>
  )
}

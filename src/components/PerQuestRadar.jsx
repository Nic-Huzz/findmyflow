/**
 * PerQuestRadar — Swipeable per-quest radar cards for Progress tab.
 *
 * Each card shows 3 layers for one quest:
 *   1. Starting point (purple dashed) — current_dimensions from path definition
 *   2. Actual progress (purple filled) — max dimension levels from completed challenges
 *   3. Aspiration (gold dashed) — dream_dimensions
 *
 * Gap highlighting: top 2 dimensions with biggest aspiration-actual gap get pulse rings.
 */
import { useState, useEffect, useRef, useCallback } from 'react'
import { useNavigate } from 'react-router-dom'
import { DOME_DIMENSIONS, getNumericTier } from '../data/domeDimensions'
import { VIBE_RISE_DIMENSIONS } from '../data/vibeRiseDimensions'
import { supabase } from '../lib/supabaseClient'
import './PerQuestRadar.css'
import './DomeOfSafety.css'

export const LABEL_OFFSET = 24
export const RING_COUNT = 5

export function polarToXY(cx, cy, angle, radius) {
  const rad = (angle - 90) * (Math.PI / 180)
  return { x: cx + radius * Math.cos(rad), y: cy + radius * Math.sin(rad) }
}

export function buildPolygon(cx, cy, maxRadius, values, maxLevels, angleStep) {
  return DOME_DIMENSIONS.map((dim, i) => {
    const raw = Number(values[dim.id]) || 0
    // Numeric dimensions (people, money) may store raw values — convert to tier
    const level = dim.type === 'numeric' && raw > dim.maxLevel ? getNumericTier(dim.id, raw) : raw
    const max = Number(maxLevels[dim.id] || dim.maxLevel) || 1
    const ratio = max > 0 ? Math.min(level / max, 1) : 0
    return polarToXY(cx, cy, i * angleStep, Math.max(ratio * maxRadius, 0))
  }).map(p => `${p.x},${p.y}`).join(' ')
}

export function QuestRadarCard({ quest, actualProgress, aliveness, goldDims, yearNumber }) {
  const navigate = useNavigate()
  const size = 310
  const cx = size / 2
  const cy = size / 2
  const maxRadius = (size / 2) - LABEL_OFFSET - 45
  const angleStep = 360 / DOME_DIMENSIONS.length

  // All layers use 0-1 scale — actual is already normalized by parent
  const maxLevels = {}
  DOME_DIMENSIONS.forEach(dim => { maxLevels[dim.id] = 1.0 })

  const start = quest.current_dimensions || {}
  const dream = quest.dream_dimensions || {}
  const rawActual = actualProgress || {}

  // Normalize start to 0-1. Numeric dims (people, money) store raw values —
  // convert to tier first so 200 people → tier 6, not 200/8 = 25 (wrongly maxed).
  const normalizedStart = {}
  DOME_DIMENSIONS.forEach(dim => {
    const val = start[dim.id]
    if (!val) return
    const level = dim.type === 'numeric' && val > dim.maxLevel
      ? getNumericTier(dim.id, val)
      : val
    normalizedStart[dim.id] = Math.min(level / dim.maxLevel, 1.0)
  })

  // Normalize dream to 0-1 with same tier conversion
  const normalizedDream = {}
  DOME_DIMENSIONS.forEach(dim => {
    const val = dream[dim.id]
    if (!val) return
    const level = dim.type === 'numeric' && val > dim.maxLevel
      ? getNumericTier(dim.id, val)
      : val
    normalizedDream[dim.id] = Math.min(level / dim.maxLevel, 1.0)
  })

  // "Now" = max of normalized start and cumulative ratio from parent (already 0-1)
  const actual = {}
  DOME_DIMENSIONS.forEach(dim => {
    const s = normalizedStart[dim.id] || 0
    const a = rawActual[dim.id] || 0
    if (s > 0 || a > 0) actual[dim.id] = Math.max(s, a)
  })

  const hasDefinition = Object.keys(start).length > 0 || Object.keys(dream).length > 0
  const hasActual = Object.keys(actual).length > 0

  // Calculate gaps — aspiration minus actual (all in 0-1 space)
  const gaps = DOME_DIMENSIONS
    .map(dim => ({
      dim,
      gap: (normalizedDream[dim.id] || 0) - (actual[dim.id] || normalizedStart[dim.id] || 0),
    }))
    .filter(g => g.gap > 0)
    .sort((a, b) => b.gap - a.gap)
    .slice(0, 2)

  const topGap = gaps[0]
  const gapDimIds = new Set(gaps.map(g => g.dim.id))

  // Build polygons — all using maxLevels = 1.0 so values are passed as-is
  const startPolygon = Object.keys(normalizedStart).length > 0
    ? buildPolygon(cx, cy, maxRadius, normalizedStart, maxLevels, angleStep) : null
  const actualPolygon = hasActual
    ? buildPolygon(cx, cy, maxRadius, actual, maxLevels, angleStep) : null
  const dreamPolygon = Object.keys(normalizedDream).length > 0
    ? buildPolygon(cx, cy, maxRadius, normalizedDream, maxLevels, angleStep) : null

  // Rings + spokes
  const rings = Array.from({ length: RING_COUNT }, (_, i) => {
    const r = maxRadius * ((i + 1) / RING_COUNT)
    return DOME_DIMENSIONS.map((_, j) => polarToXY(cx, cy, j * angleStep, r))
      .map(p => `${p.x},${p.y}`).join(' ')
  })
  const spokes = DOME_DIMENSIONS.map((_, i) => {
    const end = polarToXY(cx, cy, i * angleStep, maxRadius)
    return { x1: cx, y1: cy, x2: end.x, y2: end.y }
  })

  // Labels — gold for maxed dims, gold for top gap dims
  const labels = DOME_DIMENSIONS.map((dim, i) => {
    const pos = polarToXY(cx, cy, i * angleStep, maxRadius + LABEL_OFFSET)
    const isGold = goldDims?.has(dim.id)
    return { ...pos, id: dim.id, icon: dim.icon, label: dim.label, isGap: gapDimIds.has(dim.id), isGold }
  })

  // Gap pulse ring positions (in 0-1 space)
  const gapRings = gaps.map(g => {
    const i = DOME_DIMENSIONS.findIndex(d => d.id === g.dim.id)
    const ratio = normalizedDream[g.dim.id] || 0
    return polarToXY(cx, cy, i * angleStep, ratio * maxRadius)
  })

  // Vertex positions for gold treatment
  const vertices = DOME_DIMENSIONS.map((dim, i) => {
    const ratio = actual[dim.id] || 0
    return { ...polarToXY(cx, cy, i * angleStep, ratio * maxRadius), id: dim.id }
  })

  const courageCount = quest._courageCount || 0

  if (!hasDefinition) {
    return (
      <div className="pqr-card-inner">
        <div className="pqr-header">
          <div className="pqr-dot" style={{ background: quest.color || '#5e17eb' }} />
          <div className="pqr-name">{quest.label}</div>
        </div>
        <div className="pqr-empty">
          Define this path to see your radar.
          <br />
          <button className="pqr-define-btn" onClick={() => navigate(`/path-definition/${quest.id}`)}>
            Define this path →
          </button>
        </div>
      </div>
    )
  }

  return (
    <div className="pqr-card-inner">
      <div className="pqr-header">
        <div className="pqr-dot" style={{ background: quest.color || '#5e17eb' }} />
        <div className="pqr-name">{quest.label}</div>
        {courageCount > 0 && <div className="pqr-badge">{courageCount} courage</div>}
      </div>

      <div className="pqr-radar">
        <svg viewBox={`0 0 ${size} ${size}`} style={{ width: size, height: size }}>
          {/* Rings */}
          {rings.map((pts, i) => (
            <polygon key={i} points={pts} className={`dos-ring ${i === RING_COUNT - 1 ? 'dos-ring-outer' : ''}`} />
          ))}

          {/* Spokes */}
          {spokes.map((s, i) => (
            <line key={i} {...s} className="dos-spoke" />
          ))}

          {/* Layer 1: Start (purple dashed, faint) — only when actual progress exists to compare */}
          {startPolygon && hasActual && (
            <polygon points={startPolygon} className="pqr-start-fill" />
          )}

          {/* Layer 3: Dream (gold dashed) */}
          {dreamPolygon && (
            <polygon points={dreamPolygon}
              fill="rgba(233,162,59,0.04)"
              stroke="#E9A23B"
              strokeWidth={1.5}
              strokeDasharray="6 4"
            />
          )}

          {/* Layer 2: Actual progress (purple filled) */}
          {actualPolygon && (
            <polygon points={actualPolygon} className="dos-dome-fill" />
          )}

          {/* If no actual progress yet, use start polygon as the filled layer */}
          {!hasActual && startPolygon && (
            <polygon points={startPolygon} className="dos-dome-fill" />
          )}

          {/* Vertices — gold glow on maxed dims */}
          {hasActual && vertices.map((v, i) => {
            const isGold = goldDims?.has(v.id)
            if (!actual[v.id]) return null
            return (
              <circle
                key={i}
                cx={v.x}
                cy={v.y}
                r={3}
                className={isGold ? 'pqr-vertex-gold' : ''}
                fill={isGold ? '#E9A23B' : '#5e17eb'}
              />
            )
          })}

          {/* Gap pulse rings */}
          {gapRings.map((pos, i) => (
            <circle key={i} cx={pos.x} cy={pos.y} r={5} className="pqr-gap-ring" />
          ))}

          {/* Labels */}
          {labels.map((l, i) => (
            <g key={i}>
              <text x={l.x} y={l.y - 5} className="dos-label-icon" textAnchor="middle" dominantBaseline="auto">
                {l.icon}
              </text>
              <text x={l.x} y={l.y + 9}
                className={`dos-label-name${l.isGold ? ' pqr-label-gold' : ''}`}
                textAnchor="middle"
                dominantBaseline="auto"
                fill={l.isGold ? '#E9A23B' : l.isGap ? '#E9A23B' : '#6c757d'}
              >
                {l.label}
              </text>
            </g>
          ))}
        </svg>
      </div>

      {yearNumber > 0 && (
        <div className="pqr-year-label">Your comfort zone (Year {yearNumber})</div>
      )}

      <div className="pqr-legend">
        <span className="pqr-legend-item"><span className="pqr-legend-line pqr-legend-start" /> Start</span>
        <span className="pqr-legend-item"><span className="pqr-legend-line pqr-legend-actual" /> Now</span>
        <span className="pqr-legend-item"><span className="pqr-legend-line pqr-legend-dream" /> Dream</span>
      </div>

      {topGap && (
        <div className="pqr-gap">
          <span className="pqr-gap-icon">{topGap.dim.icon}</span>
          Biggest growth area: {topGap.dim.label}
        </div>
      )}

      {/* Aliveness dimension bars */}
      {(aliveness?.baseline || aliveness?.latest) && (
        <div className="pqr-alive-bars">
          {VIBE_RISE_DIMENSIONS.map(dim => {
            const baseScore = aliveness?.baseline?.[dim.id] ?? null
            const latestScore = aliveness?.latest?.[dim.id] ?? null

            // Show latest if available, otherwise baseline
            const displayScore = latestScore ?? baseScore ?? 0

            // Delta only when BOTH exist — never from a single snapshot
            const delta = (aliveness?.latest && aliveness?.baseline)
              ? (latestScore ?? 0) - (baseScore ?? 0)
              : 0

            return (
              <div key={dim.id} className="pqr-alive-row">
                <span className="pqr-alive-label">{dim.name}</span>
                <div className="pqr-alive-track">
                  <div
                    className="pqr-alive-fill"
                    style={{ width: `${(displayScore / 5) * 100}%` }}
                  />
                </div>
                <span className="pqr-alive-score">{displayScore}/5</span>
                {delta !== 0 && (
                  <span className={`pqr-alive-delta ${delta > 0 ? 'up' : 'down'}`}>
                    {delta > 0 ? '+' : ''}{delta}
                  </span>
                )}
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}

export default function PerQuestRadar({ userId }) {
  const [quests, setQuests] = useState([])
  const [progress, setProgress] = useState({}) // { questId: { dimId: 0-1 ratio } }
  const [goldDimsMap, setGoldDimsMap] = useState({}) // { questId: Set<dimId> }
  const [yearNumberMap, setYearNumberMap] = useState({}) // { questId: number }
  const [alivenessData, setAlivenessData] = useState({}) // { questId: { baseline: scores|null, latest: scores|null } }
  const [loading, setLoading] = useState(true)
  const [activeIdx, setActiveIdx] = useState(0)
  const stripRef = useRef(null)

  // Load active quests with dimensions
  useEffect(() => {
    if (!userId) return
    setLoading(true)

    supabase
      .from('quests')
      .select('id, label, color, status, current_dimensions, dream_dimensions, predicted_state, path_type')
      .eq('user_id', userId)
      .eq('status', 'active')
      .order('created_at', { ascending: false })
      .then(async ({ data: questData }) => {
        // Filter out financial-security-only quests (they show under Financial Security card, not paths)
        questData = (questData || []).filter(q => q.path_type !== 'financial_security')
        if (!questData?.length) { setLoading(false); return }

        // Get courage challenge counts per quest
        const questIds = questData.map(q => q.id)
        const { data: taskData } = await supabase
          .from('quest_tasks')
          .select('quest_id, groan_challenge_id')
          .in('quest_id', questIds)
          .eq('is_courage_challenge', true)

        const counts = {}
        taskData?.forEach(t => { counts[t.quest_id] = (counts[t.quest_id] || 0) + 1 })

        // Get completed challenge dimension values per quest
        const groanIds = (taskData || []).filter(t => t.groan_challenge_id).map(t => t.groan_challenge_id)
        const questByGroan = {}
        taskData?.forEach(t => { if (t.groan_challenge_id) questByGroan[t.groan_challenge_id] = t.quest_id })

        // { questId: { dimId: cumulative_sum } }
        const rawProgressMap = {}
        // { questId: Date[] }
        const challengeDatesMap = {}
        if (groanIds.length > 0) {
          const { data: groanData } = await supabase
            .from('groan_challenges')
            .select('id, dimension_values, completed_at')
            .in('id', groanIds)
            .eq('status', 'completed')

          groanData?.forEach(g => {
            const qId = questByGroan[g.id]
            if (!qId) return
            // Track dates for ceiling computation
            if (g.completed_at) {
              if (!challengeDatesMap[qId]) challengeDatesMap[qId] = []
              challengeDatesMap[qId].push(g.completed_at)
            }
            if (!g.dimension_values) return
            if (!rawProgressMap[qId]) rawProgressMap[qId] = {}
            for (const [dimId, rawVal] of Object.entries(g.dimension_values)) {
              const dim = DOME_DIMENSIONS.find(d => d.id === dimId)
              const val = dim?.type === 'numeric' && rawVal > dim.maxLevel ? getNumericTier(dimId, rawVal) : rawVal
              // SUM instead of MAX
              rawProgressMap[qId][dimId] = (rawProgressMap[qId][dimId] || 0) + val
            }
          })
        }

        // Convert raw sums to 0-1 ratios using dynamic ceiling
        const progressMap = {}
        const goldDimsMapNew = {}
        const yearNumberMapNew = {}
        for (const qId of Object.keys(rawProgressMap)) {
          const dates = challengeDatesMap[qId] || []
          const firstDate = dates.length > 0 ? dates.reduce((min, d) => d < min ? d : min) : null
          const daysSince = firstDate ? (Date.now() - new Date(firstDate).getTime()) / 86400000 : 0
          const yearNum = firstDate ? Math.max(1, Math.ceil(daysSince / 365)) : 1
          const ceiling = 100 * yearNum

          yearNumberMapNew[qId] = yearNum
          goldDimsMapNew[qId] = new Set()
          progressMap[qId] = {}

          for (const [dimId, sum] of Object.entries(rawProgressMap[qId])) {
            const ratio = Math.min(sum / ceiling, 1.0)
            progressMap[qId][dimId] = ratio
            if (ratio >= 1.0) goldDimsMapNew[qId].add(dimId)
          }
        }

        // Load aliveness snapshots (baseline + most recent checkin per quest)
        const { data: snapRows } = await supabase
          .from('quest_aliveness_snapshots')
          .select('quest_id, snapshot_type, scores, created_at')
          .eq('user_id', userId)
          .in('quest_id', questIds)
          .order('created_at', { ascending: false })

        const alivenessMap = {}
        if (snapRows?.length) {
          for (const qId of questIds) {
            const questSnaps = snapRows.filter(r => r.quest_id === qId)
            const baseline = questSnaps.find(r => r.snapshot_type === 'baseline')?.scores ?? null
            const latestCheckin = questSnaps.find(r => r.snapshot_type === 'checkin')?.scores ?? null
            if (baseline || latestCheckin) {
              alivenessMap[qId] = { baseline, latest: latestCheckin }
            }
          }
        }

        // Only show quests that have path definition (current_dimensions or dream_dimensions)
        const definedQuests = questData.filter(q =>
          (q.current_dimensions && Object.keys(q.current_dimensions).length > 0) ||
          (q.dream_dimensions && Object.keys(q.dream_dimensions).length > 0)
        )
        setQuests(definedQuests.map(q => ({ ...q, _courageCount: counts[q.id] || 0 })))
        setProgress(progressMap)
        setGoldDimsMap(goldDimsMapNew)
        setYearNumberMap(yearNumberMapNew)
        setAlivenessData(alivenessMap)
        setLoading(false)
      })
  }, [userId])

  // Intersection observer for active dot
  useEffect(() => {
    const strip = stripRef.current
    if (!strip || quests.length <= 1) return

    const cards = strip.querySelectorAll('.pqr-card')
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach(entry => {
          if (entry.isIntersecting) {
            const idx = Array.from(cards).indexOf(entry.target)
            if (idx >= 0) setActiveIdx(idx)
          }
        })
      },
      { root: strip, threshold: 0.6 }
    )

    cards.forEach(card => observer.observe(card))
    return () => observer.disconnect()
  }, [quests])

  const scrollTo = useCallback((idx) => {
    const strip = stripRef.current
    if (!strip) return
    strip.scrollTo({ left: idx * strip.clientWidth, behavior: 'smooth' })
  }, [])

  if (loading) return null
  if (quests.length === 0) return null

  return (
    <div className="pqr-wrapper">
      <div className="pqr-strip" ref={stripRef}>
        {quests.map(quest => (
          <div key={quest.id} className="pqr-card">
            <QuestRadarCard
              quest={quest}
              actualProgress={progress[quest.id]}
              aliveness={alivenessData[quest.id]}
              goldDims={goldDimsMap[quest.id]}
              yearNumber={yearNumberMap[quest.id] || 0}
            />
          </div>
        ))}
      </div>

      {quests.length > 1 && (
        <div className="pqr-dots">
          {quests.map((_, i) => (
            <button
              key={i}
              className={`pqr-dot-nav ${i === activeIdx ? 'active' : ''}`}
              onClick={() => scrollTo(i)}
            />
          ))}
        </div>
      )}
    </div>
  )
}

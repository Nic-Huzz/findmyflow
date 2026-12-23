// GameMap.jsx — Ambition Game Map tab
// Full-screen constellation where monopoly_moves render as gems on an SVG canvas.
import { useState, useEffect, useRef, useCallback } from 'react'
import { supabase } from '../../lib/supabaseClient'
import MoveCreator from './MoveCreator'
import PostMoveScorer from './PostMoveScorer'
import ProgressTab from '../ProgressTab'
import './GameMap.css'
import './MoveCreator.css'

// ── Constants ──────────────────────────────────────────────────────────────

// Quest color palette — assigned by index to each quest
const QUEST_COLOR_PALETTE = [
  '#FFB800',  // gold
  '#00BCD4',  // cyan
  '#00D4AA',  // teal
  '#FF3CAC',  // pink
  '#E040FB',  // magenta
  '#7C4DFF',  // purple
]

// Legacy trunk colors kept only for SVG filter/gradient IDs
const TRUNK_COLORS = {
  get_paid:   '#FFB800',
  master_it:  '#E040FB',
  be_it:      '#FF3CAC',
  live_there: '#00D4AA',
  bhaa:       '#FFD060',
}

const TRUNK_LABELS = {
  get_paid:   'Get Paid',
  master_it:  'Master It',
  be_it:      'Be It',
  live_there: 'Live There',
  bhaa:       'Ambition',
}

const TRUNK_GLOW_IDS = {
  get_paid:   'gm-glow-gold',
  master_it:  'gm-glow-magenta',
  be_it:      'gm-glow-pink',
  live_there: 'gm-glow-teal',
  bhaa:       'gm-glow-gold',
}

const TRUNK_RADIAL_IDS = {
  get_paid:   'gm-radial-gold',
  master_it:  'gm-radial-magenta',
  be_it:      'gm-radial-pink',
  live_there: 'gm-radial-teal',
  bhaa:       'gm-radial-gold',
}

const TRUNK_SCORE_CLASS = {
  get_paid:   'gold',
  master_it:  'magenta',
  be_it:      'pink',
  live_there: 'teal',
}

const FILTER_CHIPS = [
  { id: 'all',       label: 'All' },
  { id: 'ghost',     label: 'Ghost' },
  { id: 'active',    label: 'Active' },
  { id: 'completed', label: 'Completed' },
]

// ── Helpers ────────────────────────────────────────────────────────────────

function mapX(x) { return 20 + (x / 100) * 400 }
function mapY(y) { return 740 - (y / 100) * 620 }

function gemRadius() {
  return 9
}

// 5-point star polygon points string
function starPoints(cx, cy, outerR, innerR = outerR * 0.4, numPoints = 5) {
  const pts = []
  for (let i = 0; i < numPoints * 2; i++) {
    const r = i % 2 === 0 ? outerR : innerR
    const angle = (Math.PI / numPoints) * i - Math.PI / 2
    pts.push(`${cx + r * Math.cos(angle)},${cy + r * Math.sin(angle)}`)
  }
  return pts.join(' ')
}

// Derive gem X (business scale) + Y (remarkability + courage) from move data
function computeGemCoords(move) {
  // X = business scale (revenue + people log scale)
  // Use actuals if available (completed), otherwise targets
  const revenue = move.revenue_actual || move.revenue_target || 0
  const people  = move.people_actual || move.audience_size || move.people_target || 0
  const x = Math.min(100,
    (Math.log10(revenue + 1) + Math.log10(people + 1)) * 15
  )

  // Y = remarkability (avg of 4 scores, normalized 0-1)
  //   + courage (avg of 6 dome dimensions, normalized 0-1)
  //   scaled to 0-100 for the SVG coordinate space

  // Remarkability component — use post-scores when available (completed gem shows truth, not intention)
  const usePost = !!(move.experience_post_score || move.kpi_post_score || move.distribution_post_score || move.results_post_score)

  let remarkability = 0
  if (usePost) {
    const parts = []
    if (move.experience_post_score)    parts.push((move.experience_post_score - 1) / 2)    // 1-3
    if (move.kpi_post_score)           parts.push((move.kpi_post_score - 1) / 2)           // 1-3
    if (move.distribution_post_score)  parts.push((move.distribution_post_score - 1) / 2)  // 1-3
    if (move.results_post_score)       parts.push((move.results_post_score - 1) / 2)       // 1-3
    remarkability = parts.length > 0 ? parts.reduce((a, b) => a + b, 0) / parts.length : 0
  } else {
    const parts = []
    if (move.experience_pre_score)     parts.push((move.experience_pre_score - 1) / 3)     // 1-4
    if (move.kpi_pre_score)            parts.push((move.kpi_pre_score - 1) / 2)            // 1-3
    if (move.distribution_pre_score)   parts.push((move.distribution_pre_score - 1) / 2)   // 1-3
    if (move.results_pre_score)        parts.push((move.results_pre_score - 1) / 2)        // 1-3
    remarkability = parts.length > 0 ? parts.reduce((a, b) => a + b, 0) / parts.length : 0
  }

  const hasRemarkability = usePost || !!(move.experience_pre_score || move.kpi_pre_score || move.distribution_pre_score || move.results_pre_score)

  // Courage component — from groan_challenge dimension_values
  // Dimensions: vulnerability(1-5), identity(1-5), context(1-5),
  //             stakes(1-4), rarity(1-5), biz_commitment(1-4)
  // People + Money excluded (already in X axis)
  const dv = move.dimension_values || {}
  const courageDims = [
    dv.vulnerability  ? (dv.vulnerability - 1) / 4 : null,
    dv.identity       ? (dv.identity - 1) / 4 : null,
    dv.context        ? (dv.context - 1) / 4 : null,
    dv.stakes         ? (dv.stakes - 1) / 3 : null,
    dv.rarity         ? (dv.rarity - 1) / 4 : null,
    dv.business_commitment ? (dv.business_commitment - 1) / 3 : null,
  ].filter(v => v !== null)

  const courage = courageDims.length > 0
    ? courageDims.reduce((a, b) => a + b, 0) / courageDims.length
    : 0

  let y
  if (hasRemarkability || courageDims.length > 0) {
    // (remarkability + courage) * 50 maps 0-2 → 0-100
    y = Math.round((remarkability + courage) * 50)
  } else {
    // Fallback: deterministic scatter for moves with no score data
    const hash = parseInt(move.id.replace(/-/g, '').slice(-8), 16)
    const pseudoRandom = (hash % 60) / 60
    y = Math.round(10 + pseudoRandom * 60)
  }

  return { x: Math.round(x), y: Math.max(2, Math.min(98, y)) }
}

// ── SVG Gem element ────────────────────────────────────────────────────────

function GemGroup({ gem, isSelected, onClick }) {
  const cx = mapX(gem.x)
  const cy = mapY(gem.y)
  const r  = gemRadius()
  const color   = gem.questColor || TRUNK_COLORS.get_paid
  const glowId  = TRUNK_GLOW_IDS[gem.trunk_tags?.[0]]  || TRUNK_GLOW_IDS.get_paid
  const radialId = TRUNK_RADIAL_IDS[gem.trunk_tags?.[0]] || TRUNK_RADIAL_IDS.get_paid

  const displayName = gem.gem_name?.length > 22
    ? gem.gem_name.substring(0, 20) + '\u2026'
    : gem.gem_name || ''

  const showLabel = gem.state === 'completed' || isSelected
  const labelOpacity = gem.state === 'completed' ? '0.7' : gem.state === 'active' ? '0.5' : '0.25'

  const classNames = [
    'game-map-gem',
    gem.state === 'ghost' ? 'game-map-gem-ghost' : '',
    isSelected ? 'selected' : '',
  ].filter(Boolean).join(' ')

  return (
    <g
      className={classNames}
      style={{ transformOrigin: `${cx}px ${cy}px` }}
      onClick={() => onClick(gem)}
    >
      {gem.state === 'bhaa' && (
        <>
          {/* Soft radial glow */}
          <circle
            cx={cx} cy={cy} r={20 * 3}
            fill="url(#gm-radial-gold)"
            opacity="0.5"
            style={{ animation: 'game-map-glow-pulse 5s ease-in-out infinite' }}
          />
          {/* Outer star dashed outline */}
          <polygon
            points={starPoints(cx, cy, 20)}
            fill="none"
            stroke="#FFD060"
            strokeWidth="1.5"
            strokeDasharray="4 3"
            opacity="0.7"
          />
          {/* Inner star faint fill */}
          <polygon
            points={starPoints(cx, cy, 20 * 0.55, 20 * 0.22)}
            fill="#FFD060"
            opacity="0.25"
          />
          {/* Lock emoji */}
          <text
            x={cx} y={cy + 4}
            textAnchor="middle"
            fontSize="10"
            fill="#FFD060"
            opacity="0.6"
          >
            🔒
          </text>
        </>
      )}

      {gem.state === 'completed' && (
        <>
          {/* Solid circle, dimmed */}
          <circle cx={cx} cy={cy} r={r} fill={color} opacity="0.55" />
          {/* White tick checkmark */}
          <path
            d={`M${cx - r * 0.35} ${cy} L${cx - r * 0.05} ${cy + r * 0.3} L${cx + r * 0.4} ${cy - r * 0.3}`}
            stroke="#fff"
            strokeWidth={Math.max(r * 0.22, 1.5)}
            fill="none"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </>
      )}

      {gem.state === 'active' && (
        <>
          {/* Radial glow bg */}
          <circle
            cx={cx} cy={cy} r={r * 3}
            fill={`url(#${radialId})`}
            style={{ animation: 'game-map-glow-pulse 4s ease-in-out infinite' }}
          />
          {/* Main circle with glow filter */}
          <circle
            cx={cx} cy={cy} r={r}
            fill={color}
            filter={`url(#${glowId})`}
            opacity="0.95"
          />
        </>
      )}

      {gem.state === 'ghost' && (
        <circle
          cx={cx} cy={cy} r={r}
          fill="none"
          stroke={color}
          strokeWidth="1.5"
          strokeDasharray="3 3"
          opacity="0.4"
        />
      )}

      {showLabel && (
        <text
          x={cx}
          y={cy + r + 14}
          textAnchor="middle"
          fontSize="9"
          fontFamily="-apple-system, BlinkMacSystemFont, sans-serif"
          letterSpacing="0.2"
          fill={`rgba(242, 238, 248, ${labelOpacity})`}
        >
          {displayName}
        </text>
      )}
    </g>
  )
}

// ── Bottom Sheet ───────────────────────────────────────────────────────────

function GemSheet({ gem, onClose, onRequestPostScore }) {
  const sheetTouchStart = useRef(0)
  const isOpen = !!gem

  const handleTouchStart = useCallback((e) => {
    sheetTouchStart.current = e.touches[0].clientY
  }, [])

  const handleTouchMove = useCallback((e) => {
    const dy = e.touches[0].clientY - sheetTouchStart.current
    if (dy > 60) onClose()
  }, [onClose])

  if (!gem) {
    return (
      <>
        <div className="game-map-sheet-backdrop" />
        <div className="game-map-sheet">
          <div className="game-map-sheet-handle-bar"><div className="game-map-sheet-handle" /></div>
        </div>
      </>
    )
  }

  const primaryTrunk = gem.trunk_tags?.[0] || 'get_paid'
  const scoreClass   = TRUNK_SCORE_CLASS[primaryTrunk] || 'gold'

  const hasPostScores = gem.experience_post_score || gem.kpi_post_score || gem.distribution_post_score || gem.results_post_score
  const scoreKeys   = hasPostScores
    ? ['experience_post_score', 'kpi_post_score', 'distribution_post_score', 'results_post_score']
    : ['experience_pre_score', 'kpi_pre_score', 'distribution_pre_score', 'results_pre_score']
  const scoreLabels = ['Experience', 'KPI', 'Distribution', 'Results']
  const maxScores   = hasPostScores ? [3, 3, 3, 3] : [4, 3, 3, 3]

  const revenueStr = (gem.revenue_actual || 0) > 0
    ? `$${(gem.revenue_actual).toLocaleString()}`
    : 'No revenue yet'

  const peopleStr = (gem.people_actual || 0) > 0
    ? (gem.people_actual).toLocaleString()
    : '0'

  return (
    <>
      <div
        className={`game-map-sheet-backdrop${isOpen ? ' open' : ''}`}
        onClick={onClose}
      />
      <div
        className={`game-map-sheet${isOpen ? ' open' : ''}`}
        onTouchStart={handleTouchStart}
        onTouchMove={handleTouchMove}
      >
        <div className="game-map-sheet-handle-bar">
          <div className="game-map-sheet-handle" />
        </div>
        <div className="game-map-sheet-body">
          <div className="game-map-sheet-header">
            <div className="game-map-sheet-name">{gem.gem_name || gem.description}</div>
            <button className="game-map-sheet-close" onClick={onClose}>×</button>
          </div>

          <span className={`game-map-state-badge ${gem.state}`}>{gem.state}</span>

          {gem.description && (
            <div className="game-map-sheet-desc">{gem.description}</div>
          )}

          <div className="game-map-trunk-pills">
            {(gem.trunk_tags || []).map(t => (
              <span key={t} className={`game-map-trunk-pill ${t}`}>
                {TRUNK_LABELS[t] || t}
              </span>
            ))}
          </div>

          {/* Scores (shown when gem has them) */}
          {gem.state !== 'ghost' && gem.state !== 'bhaa' && (
            <div className="game-map-scores">
              {scoreKeys.map((key, i) => {
                const val = gem[key] || 0
                const max = maxScores[i]
                return (
                  <div key={key} className="game-map-score-item">
                    <div className="game-map-score-label">{scoreLabels[i]}</div>
                    <div className="game-map-score-dots">
                      {Array.from({ length: max }, (_, d) => (
                        <div
                          key={d}
                          className={`game-map-score-dot${d < val ? ` filled ${scoreClass}` : ''}`}
                        />
                      ))}
                    </div>
                  </div>
                )
              })}
            </div>
          )}

          <div className="game-map-sheet-meta">
            <div className="game-map-sheet-meta-item">
              Revenue: <span className="game-map-sheet-meta-value">{revenueStr}</span>
            </div>
            <div className="game-map-sheet-meta-item">
              People: <span className="game-map-sheet-meta-value">{peopleStr}</span>
            </div>
          </div>

          {gem.state === 'completed' && (!gem.experience_post_score || !gem.kpi_post_score || !gem.distribution_post_score || !gem.results_post_score) && (
            <button
              className="mc-btn-submit"
              style={{ marginTop: 12, width: '100%' }}
              onClick={() => {
                onClose()
                // Parent will handle opening PostMoveScorer
                if (typeof onRequestPostScore === 'function') onRequestPostScore(gem)
              }}
            >
              Score this move
            </button>
          )}
        </div>
      </div>
    </>
  )
}

// ── Main Component ─────────────────────────────────────────────────────────

export default function GameMap({ questId, setQuestId, bigAmbition, userId, quests }) {
  const [moves, setMoves]           = useState([])
  const [loading, setLoading]       = useState(true)
  const [activeFilter, setFilter]   = useState('all')
  const [selectedGem, setSelected]  = useState(null)
  const [showCreator, setShowCreator] = useState(false)
  const [showPostScorer, setShowPostScorer] = useState(null) // move object or null
  const [showProgress, setShowProgress] = useState(false)
  const [zoom, setZoom]             = useState(1)
  const [pan, setPan]               = useState({ x: 0, y: 0 })
  const svgWrapRef = useRef(null)

  // Fetch monopoly_moves on mount — all quests (map shows everything)
  useEffect(() => {
    if (!userId) {
      setLoading(false)
      return
    }
    setLoading(true)
    supabase
      .from('monopoly_moves')
      .select('*, groan_challenges(dimension_values)')
      .eq('user_id', userId)
      .then(({ data }) => {
        const enriched = (data || []).map(m => ({
          ...m,
          dimension_values: (Array.isArray(m.groan_challenges) ? m.groan_challenges[0] : m.groan_challenges)?.dimension_values || {},
        }))
        setMoves(enriched)
        setLoading(false)
      })
  }, [userId])

  // Build quest → color map
  const questColorMap = {}
  ;(quests || []).forEach((q, i) => {
    questColorMap[q.id] = QUEST_COLOR_PALETTE[i % QUEST_COLOR_PALETTE.length]
  })

  // Build gem list: moves → mapped gems + virtual BHAA gem
  const allGems = moves.map((move) => {
    const coords = computeGemCoords(move)
    // Derive state from is_ghost + actuals + post-scores (DB has no state column)
    let state = 'active'
    if (move.is_ghost) {
      state = 'ghost'
    } else if (move.revenue_actual > 0 || move.people_actual > 0 || move.kpi_actual > 0 || move.experience_post_score) {
      state = 'completed'
    }
    return {
      ...move,
      state,
      x: coords.x,
      y: coords.y,
      questColor: questColorMap[move.quest_id] || QUEST_COLOR_PALETTE[0],
      // Ensure trunk_tags is an array
      trunk_tags: Array.isArray(move.trunk_tags)
        ? move.trunk_tags
        : move.trunk_tag
          ? [move.trunk_tag]
          : ['get_paid'],
    }
  })

  if (bigAmbition) {
    allGems.push({
      id: 'bhaa',
      gem_name: bigAmbition,
      description: 'Your Big Hairy Audacious Ambition',
      x: 92, y: 98,
      state: 'bhaa',
      trunk_tags: ['bhaa'],
      revenue_actual: 0,
      people_actual: 0,
    })
  }

  // Apply filter (BHAA always shown)
  const visibleGems = allGems.filter(g =>
    g.state === 'bhaa' || activeFilter === 'all' || g.state === activeFilter
  )

  // Summary counts
  const completedCount = visibleGems.filter(g => g.state === 'completed').length
  const activeCount    = visibleGems.filter(g => g.state === 'active').length
  const ghostCount     = visibleGems.filter(g => g.state === 'ghost').length
  const totalCount     = visibleGems.length

  // Per-quest counts for the dot legend
  const questCounts = {}
  allGems.forEach(g => {
    if (g.quest_id) questCounts[g.quest_id] = (questCounts[g.quest_id] || 0) + 1
  })

  // 62 counter — completed moves for selected quest
  const ESCAPE_VELOCITY = 62
  const questCompletedCount = allGems.filter(g => g.quest_id === questId && g.state === 'completed').length
  const questLabel = (quests || []).find(q => q.id === questId)?.label

  const handleFilterClick = (filterId) => {
    setFilter(filterId)
    setSelected(null)
  }

  const handleGemClick = (gem) => {
    setSelected(gem)
  }

  const handleCloseSheet = () => {
    setSelected(null)
  }

  // Wheel zoom
  const handleWheel = useCallback((e) => {
    e.preventDefault()
    setZoom(prev => Math.min(4, Math.max(1, prev - e.deltaY * 0.002)))
  }, [])

  // Attach wheel listener (non-passive for preventDefault)
  useEffect(() => {
    const el = svgWrapRef.current
    if (!el) return
    el.addEventListener('wheel', handleWheel, { passive: false })
    return () => el.removeEventListener('wheel', handleWheel)
  }, [handleWheel])

  // Double-tap to reset zoom
  const handleDoubleClick = useCallback(() => {
    setZoom(1)
    setPan({ x: 0, y: 0 })
  }, [])

  return (
    <div className="game-map">

      {/* Floating header */}
      <div className="game-map-header">
        <div className="game-map-title">Map</div>
        <button
          className="game-map-stats-btn"
          onClick={() => setShowProgress(true)}
          aria-label="View progress"
        >
          <svg width="20" height="20" viewBox="0 0 20 20" fill="none">
            <rect x="2" y="10" width="4" height="8" rx="1" fill="currentColor" opacity="0.6"/>
            <rect x="8" y="6" width="4" height="12" rx="1" fill="currentColor" opacity="0.8"/>
            <rect x="14" y="2" width="4" height="16" rx="1" fill="currentColor"/>
          </svg>
        </button>
      </div>

      {/* Filter chips */}
      <div className="game-map-filters">
        {FILTER_CHIPS.map(chip => (
          <button
            key={chip.id}
            className={`game-map-filter-chip${activeFilter === chip.id ? ' active' : ''}`}
            onClick={() => handleFilterClick(chip.id)}
          >
            {chip.label}
          </button>
        ))}
      </div>

      {/* SVG constellation canvas */}
      <div
        ref={svgWrapRef}
        className="game-map-zoom-wrap"
        onDoubleClick={handleDoubleClick}
        style={{ touchAction: 'pan-x pan-y' }}
      >
      <svg
        className="game-map-svg"
        viewBox="0 0 440 800"
        preserveAspectRatio="xMidYMid slice"
        style={{ transform: `scale(${zoom}) translate(${pan.x}px, ${pan.y}px)`, transformOrigin: 'center center' }}
      >
        <defs>
          {/* Glow filters per colour */}
          <filter id="gm-glow-gold" x="-80%" y="-80%" width="260%" height="260%">
            <feGaussianBlur in="SourceGraphic" stdDeviation="6" result="blur"/>
            <feColorMatrix in="blur" type="matrix"
              values="1 0 0 0 0.2  0 0.7 0 0 0.1  0 0 0 0 0  0 0 0 0.7 0" result="colorBlur"/>
            <feMerge><feMergeNode in="colorBlur"/><feMergeNode in="SourceGraphic"/></feMerge>
          </filter>
          <filter id="gm-glow-magenta" x="-80%" y="-80%" width="260%" height="260%">
            <feGaussianBlur in="SourceGraphic" stdDeviation="6" result="blur"/>
            <feColorMatrix in="blur" type="matrix"
              values="0.9 0 0 0 0  0 0.2 0 0 0  0 0 1 0 0  0 0 0 0.7 0" result="colorBlur"/>
            <feMerge><feMergeNode in="colorBlur"/><feMergeNode in="SourceGraphic"/></feMerge>
          </filter>
          <filter id="gm-glow-pink" x="-80%" y="-80%" width="260%" height="260%">
            <feGaussianBlur in="SourceGraphic" stdDeviation="6" result="blur"/>
            <feColorMatrix in="blur" type="matrix"
              values="1 0 0 0 0  0 0.2 0 0 0  0 0 0.7 0 0  0 0 0 0.7 0" result="colorBlur"/>
            <feMerge><feMergeNode in="colorBlur"/><feMergeNode in="SourceGraphic"/></feMerge>
          </filter>
          <filter id="gm-glow-teal" x="-80%" y="-80%" width="260%" height="260%">
            <feGaussianBlur in="SourceGraphic" stdDeviation="6" result="blur"/>
            <feColorMatrix in="blur" type="matrix"
              values="0 0 0 0 0  0 0.8 0 0 0  0 0 0.7 0 0  0 0 0 0.7 0" result="colorBlur"/>
            <feMerge><feMergeNode in="colorBlur"/><feMergeNode in="SourceGraphic"/></feMerge>
          </filter>

          {/* Radial gradients for glow backgrounds */}
          <radialGradient id="gm-radial-gold" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#FFB800" stopOpacity="0.25"/>
            <stop offset="100%" stopColor="#FFB800" stopOpacity="0"/>
          </radialGradient>
          <radialGradient id="gm-radial-magenta" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#E040FB" stopOpacity="0.25"/>
            <stop offset="100%" stopColor="#E040FB" stopOpacity="0"/>
          </radialGradient>
          <radialGradient id="gm-radial-pink" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#FF3CAC" stopOpacity="0.25"/>
            <stop offset="100%" stopColor="#FF3CAC" stopOpacity="0"/>
          </radialGradient>
          <radialGradient id="gm-radial-teal" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#00D4AA" stopOpacity="0.25"/>
            <stop offset="100%" stopColor="#00D4AA" stopOpacity="0"/>
          </radialGradient>
        </defs>

        {/* Faint axis lines */}
        <line x1="20" y1="720" x2="420" y2="720" stroke="rgba(255,255,255,0.04)" strokeWidth="1"/>
        <line x1="20" y1="720" x2="20" y2="80"  stroke="rgba(255,255,255,0.04)" strokeWidth="1"/>

        {/* Axis labels */}
        <text x="230" y="780" textAnchor="middle" className="game-map-axis-label">
          Business Scale →
        </text>
        <text
          x="12" y="400"
          textAnchor="middle"
          className="game-map-axis-label"
          transform="rotate(-90, 12, 400)"
        >
          Remarkability + Courage →
        </text>

        {/* Gems */}
        {visibleGems.map(gem => (
          <GemGroup
            key={gem.id}
            gem={gem}
            isSelected={selectedGem?.id === gem.id}
            onClick={handleGemClick}
          />
        ))}
      </svg>
      </div>

      {/* Empty state (no moves yet) */}
      {!loading && allGems.length === 0 && (
        <div className="game-map-empty">
          <div className="game-map-empty-icon">✦</div>
          <div>No moves yet. Complete your first milestone to place a gem on the map.</div>
        </div>
      )}

      {/* 62 Counter — escape velocity */}
      {questId && (
        <div className="game-map-62">
          <div className="game-map-62-bar">
            <div
              className="game-map-62-fill"
              style={{ width: `${Math.min(100, (questCompletedCount / ESCAPE_VELOCITY) * 100)}%` }}
            />
          </div>
          <div className="game-map-62-text">
            <span className="game-map-62-count">{questCompletedCount}</span>
            <span className="game-map-62-of">/{ESCAPE_VELOCITY}</span>
            <span className="game-map-62-label">
              {questCompletedCount >= ESCAPE_VELOCITY
                ? 'Escape velocity reached'
                : questCompletedCount < 20
                  ? 'No judging yet'
                  : questCompletedCount < 40
                    ? 'Gravity is still pulling'
                    : 'Almost weightless'}
            </span>
            {setQuestId && quests?.length > 1 && (
              <select
                className="game-map-62-quest-picker"
                value={questId}
                onChange={e => setQuestId(e.target.value)}
              >
                {quests.map(q => (
                  <option key={q.id} value={q.id}>{q.label}</option>
                ))}
              </select>
            )}
          </div>
        </div>
      )}

      {/* FAB — create new move (hidden if no quest selected) */}
      {!showProgress && questId && (
        <button
          className="game-map-fab"
          onClick={() => setShowCreator(true)}
          aria-label="Create new move"
        >
          +
        </button>
      )}

      {/* Move creation flow */}
      {showCreator && (
        <MoveCreator
          userId={userId}
          questId={questId}
          onMoveCreated={(move) => {
            // move.dimension_values is attached by MoveCreator before callback
            setMoves(prev => [...prev, move])
            setShowCreator(false)
          }}
          onClose={() => setShowCreator(false)}
        />
      )}

      {/* Bottom sheet (always rendered, open/closed via selectedGem) */}
      <GemSheet
        gem={selectedGem}
        onClose={handleCloseSheet}
        onRequestPostScore={(gem) => setShowPostScorer(gem)}
      />

      {showPostScorer && (
        <PostMoveScorer
          move={showPostScorer}
          userId={userId}
          onScored={(updatedMove) => {
            setMoves(prev => prev.map(m => m.id === updatedMove.id ? { ...m, ...updatedMove } : m))
            setShowPostScorer(null)
          }}
          onClose={() => setShowPostScorer(null)}
        />
      )}

      {/* Progress overlay */}
      {showProgress && (
        <div className="game-map-progress-overlay">
          <div className="game-map-progress-panel">
            <div className="game-map-progress-header">
              <span className="game-map-progress-title">Progress</span>
              <button
                className="game-map-progress-close"
                onClick={() => setShowProgress(false)}
                aria-label="Close progress"
              >
                ✕
              </button>
            </div>
            <div className="game-map-progress-scroll">
              <ProgressTab userId={userId} gameMode />
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

/**
 * DebFlow.jsx — /try/deb
 *
 * Discovery Archetypes quiz for Deb's "Your New Present" community.
 * Flow: Landing → Archetype Quiz (10 Qs + pie chart) → Category Reveal →
 *       Pick 1-2 → Activity Game (scoped) → AI Paths → Discovery Map
 * No auth required. All state in localStorage for resume.
 */
import { useState, useEffect, useRef } from 'react'
import ExperienceGameLive from '../components/ExperienceGameLive'
import { TAXONOMY_ACTIVITIES as EXPERIENCE_ACTIVITIES } from '../lib/taxonomyConfig'
import { supabase } from '../lib/supabaseClient'
import {
  DEB_CATEGORIES, ARCHETYPE_QUESTIONS, DEB_CATEGORY_MAP, DEB_CONTEXT,
  CATEGORY_ORDER, tallyScores, rankCategories, getActivityIdsForCategories,
} from '../data/debArchetypeData'
import {
  PaintBrushIcon, GlobeAltIcon, UserGroupIcon,
  LightBulbIcon, HeartIcon, RocketLaunchIcon,
} from '@heroicons/react/24/solid'
import './VoiceStemFlow.css'
import './ChooseQuestsFlow.css'

// ── Heroicon map (category key → component) ──
const CATEGORY_ICONS = {
  creator: PaintBrushIcon,
  explorer: GlobeAltIcon,
  connector: UserGroupIcon,
  discoverer: LightBulbIcon,
  contributor: HeartIcon,
  entrepreneur: RocketLaunchIcon,
}

// ── SVG Pie Chart ──
function PieChart({ scores, size = 160, dark = false }) {
  const total = Object.values(scores).reduce((a, b) => a + b, 0) || 1
  const cx = size / 2
  const cy = size / 2
  const r = size / 2 - 8
  const innerR = r * 0.55 // donut hole

  let startAngle = -90 // start at top
  const segments = CATEGORY_ORDER.map(cat => {
    const value = scores[cat] || 0
    const angle = (value / total) * 360
    const seg = { cat, value, startAngle, angle }
    startAngle += angle
    return seg
  }).filter(s => s.value > 0)

  const polarToCartesian = (cx, cy, radius, angleDeg) => {
    const rad = (angleDeg * Math.PI) / 180
    return { x: cx + radius * Math.cos(rad), y: cy + radius * Math.sin(rad) }
  }

  const arcPath = (cx, cy, outerR, innerR, startAngle, endAngle) => {
    // Full circle: SVG arcs can't draw 360° (start === end). Use two semicircles.
    if (endAngle - startAngle >= 359.9) {
      const mid = startAngle + 180
      return arcPath(cx, cy, outerR, innerR, startAngle, mid) + ' ' +
             arcPath(cx, cy, outerR, innerR, mid, endAngle - 0.1)
    }
    const outerStart = polarToCartesian(cx, cy, outerR, startAngle)
    const outerEnd = polarToCartesian(cx, cy, outerR, endAngle)
    const innerStart = polarToCartesian(cx, cy, innerR, endAngle)
    const innerEnd = polarToCartesian(cx, cy, innerR, startAngle)
    const largeArc = endAngle - startAngle > 180 ? 1 : 0
    return [
      `M ${outerStart.x} ${outerStart.y}`,
      `A ${outerR} ${outerR} 0 ${largeArc} 1 ${outerEnd.x} ${outerEnd.y}`,
      `L ${innerStart.x} ${innerStart.y}`,
      `A ${innerR} ${innerR} 0 ${largeArc} 0 ${innerEnd.x} ${innerEnd.y}`,
      'Z',
    ].join(' ')
  }

  return (
    <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
      {/* Background ring */}
      <circle cx={cx} cy={cy} r={(r + innerR) / 2} fill="none" stroke={dark ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.06)'} strokeWidth={r - innerR} />
      {segments.map(seg => (
        <path
          key={seg.cat}
          d={arcPath(cx, cy, r, innerR, seg.startAngle, seg.startAngle + seg.angle)}
          fill={DEB_CATEGORIES[seg.cat].color}
          style={{ transition: 'all 0.3s ease' }}
        />
      ))}
    </svg>
  )
}

// ── localStorage persistence ──
const DEB_STORAGE_KEY = 'deb_flow_progress'
const RESUMABLE_SCREENS = new Set(['reveal', 'paths', 'map'])

function loadSavedProgress() {
  try {
    const raw = localStorage.getItem(DEB_STORAGE_KEY)
    if (!raw) return null
    return JSON.parse(raw)
  } catch { return null }
}

function saveProgress(state) {
  try {
    localStorage.setItem(DEB_STORAGE_KEY, JSON.stringify(state))
  } catch {}
}

function clearProgress() {
  try { localStorage.removeItem(DEB_STORAGE_KEY) } catch {}
}

// ── Main Component ──
export default function DebFlow() {
  const isDevMode = new URLSearchParams(window.location.search).has('dev')
  const saved = isDevMode ? null : loadSavedProgress()

  // State
  const [screen, setScreen] = useState(() => {
    if (isDevMode) return 'reveal'
    if (saved?.screen && RESUMABLE_SCREENS.has(saved.screen)) return saved.screen
    return 'landing'
  })
  const [quizAnswers, setQuizAnswers] = useState(saved?.quizAnswers || {})
  const [quizIndex, setQuizIndex] = useState(0)
  const [quizScores, setQuizScores] = useState(saved?.quizScores || {})
  const [ranked, setRanked] = useState(saved?.ranked || [])
  const [pickedCategories, setPickedCategories] = useState(saved?.pickedCategories || [])
  const [gameResults, setGameResults] = useState(saved?.gameResults || null)
  const [aiProjects, setAiProjects] = useState(saved?.aiProjects || null)
  const [aiLoading, setAiLoading] = useState(false)
  const [aiError, setAiError] = useState(null)
  const [email, setEmail] = useState(saved?.email || '')
  const [emailSent, setEmailSent] = useState(!!saved?.emailSent)
  const [leadId, setLeadId] = useState(saved?.leadId || null)

  // Dev mode defaults
  useEffect(() => {
    if (isDevMode && !saved) {
      const mockAnswers = { 0: 'creator', 1: 'creator', 2: 'explorer', 3: 'creator', 4: 'explorer', 5: 'discoverer', 6: 'creator', 7: 'explorer', 8: 'discoverer', 9: 'connector' }
      const scores = tallyScores(mockAnswers)
      const rank = rankCategories(scores, mockAnswers)
      setQuizAnswers(mockAnswers)
      setQuizScores(scores)
      setRanked(rank)
    }
  }, [])

  // Persist on screen change
  const prevScreenRef = useRef(screen)
  useEffect(() => {
    if (prevScreenRef.current !== screen) {
      prevScreenRef.current = screen
      if (RESUMABLE_SCREENS.has(screen)) {
        saveProgress({ screen, quizAnswers, quizScores, ranked, pickedCategories, gameResults, aiProjects, email, leadId, emailSent })
      }
    }
  })

  // ── Quiz answer handler ──
  const handleQuizAnswer = (questionIndex, category) => {
    const newAnswers = { ...quizAnswers, [questionIndex]: category }
    setQuizAnswers(newAnswers)
    const newScores = tallyScores(newAnswers)
    setQuizScores(newScores)

    if (questionIndex < 9) {
      // Auto-advance after brief delay
      setTimeout(() => setQuizIndex(questionIndex + 1), 400)
    } else {
      // Last question — compute ranking and go to reveal
      const rank = rankCategories(newScores, newAnswers)
      setRanked(rank)
      setTimeout(() => setScreen('reveal'), 600)
    }
  }

  // ── Category pick handler ──
  const toggleCategory = (cat) => {
    setPickedCategories(prev => {
      if (prev.includes(cat)) return prev.filter(c => c !== cat)
      if (prev.length >= 2) return [prev[1], cat] // drop oldest, add new
      return [...prev, cat]
    })
  }

  // ── Game completion ──
  const handleGameComplete = (results) => {
    setGameResults(results)
    if (results.fun?.length > 0) {
      fetchPaths(results.fun)
    } else {
      setScreen('map')
    }
  }

  // ── AI paths ──
  const fetchPaths = async (funActivities) => {
    setAiLoading(true)
    setAiError(null)
    setScreen('processing')
    try {
      const top3 = ranked.slice(0, 3)
      const profileLine = top3
        .map(cat => `${DEB_CATEGORIES[cat].label} (${quizScores[cat]}/10)`)
        .join(', ')
      const pickedLine = pickedCategories
        .map(cat => DEB_CATEGORIES[cat].label)
        .join(' and ')

      const { data, error } = await supabase.functions.invoke('suggest-life-paths', {
        body: {
          domeProfile: {
            selected: funActivities.map(a => ({ label: a.label })),
            context: `${DEB_CONTEXT} Their Discovery Profile: ${profileLine}. They chose to explore their ${pickedLine} side.`,
          },
        },
      })
      if (error) throw error
      if (data?.projects?.length) {
        setAiProjects(data.projects)
        saveToLeads(funActivities, data.projects)
        setScreen('paths')
      } else {
        throw new Error('No projects returned')
      }
    } catch (err) {
      console.error('Path suggestion failed:', err)
      setAiError('Something went wrong. Try refreshing.')
      setScreen('paths')
    } finally {
      setAiLoading(false)
    }
  }

  // ── Save lead ──
  const saveToLeads = async (funActivities, projects) => {
    try {
      const url = import.meta.env.VITE_SUPABASE_URL
      const key = import.meta.env.VITE_SUPABASE_ANON_KEY
      const res = await fetch(`${url}/rest/v1/deb_leads`, {
        method: 'POST',
        headers: { 'apikey': key, 'Authorization': `Bearer ${key}`, 'Content-Type': 'application/json', 'Prefer': 'return=representation' },
        body: JSON.stringify({
          flow_results: {
            quizScores,
            ranked: ranked.slice(0, 3),
            pickedCategories,
            fun: funActivities,
            aiProjects: projects,
          },
        }),
      })
      const rows = await res.json()
      if (rows?.[0]?.id) setLeadId(rows[0].id)
    } catch {}
  }

  // ── Save email to the specific lead row ──
  const saveEmail = async () => {
    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return
    try {
      const url = import.meta.env.VITE_SUPABASE_URL
      const key = import.meta.env.VITE_SUPABASE_ANON_KEY
      if (leadId) {
        // PATCH the specific lead row by ID
        await fetch(`${url}/rest/v1/deb_leads?id=eq.${leadId}`, {
          method: 'PATCH',
          headers: { 'apikey': key, 'Authorization': `Bearer ${key}`, 'Content-Type': 'application/json', 'Prefer': 'return=minimal' },
          body: JSON.stringify({ email }),
        })
      } else {
        // Fallback: POST a new row with just the email + scores
        await fetch(`${url}/rest/v1/deb_leads`, {
          method: 'POST',
          headers: { 'apikey': key, 'Authorization': `Bearer ${key}`, 'Content-Type': 'application/json' },
          body: JSON.stringify({ email, flow_results: { quizScores, ranked: ranked.slice(0, 3), pickedCategories } }),
        })
      }
      setEmailSent(true)
      saveProgress({ screen, quizAnswers, quizScores, ranked, pickedCategories, gameResults, aiProjects, email, leadId, emailSent: true })
    } catch {}
  }

  // ── Reset ──
  const resetAll = () => {
    clearProgress()
    setScreen('landing')
    setQuizAnswers({})
    setQuizIndex(0)
    setQuizScores({})
    setRanked([])
    setPickedCategories([])
    setGameResults(null)
    setAiProjects(null)
    setAiError(null)
    setEmail('')
    setEmailSent(false)
    setLeadId(null)
  }

  // ════════════════════════════════════════
  // SCREEN: LANDING (dark)
  // ════════════════════════════════════════
  if (screen === 'landing') {
    return (
      <div className="vs">
        <div className="vs-container">
          <div className="vs-landing">
            <div className="vs-landing-label">With Deb</div>
            <h1>Discover What Lights You Up</h1>
            <p className="vs-landing-desc">
              Deb sent you here because she believes every woman deserves to know what makes her come alive. This quick quiz discovers your natural interests and shows you where they could take you.
            </p>
            <div style={{
              marginTop: 24, padding: '20px 16px', borderRadius: 16,
              background: 'rgba(255,255,255,0.06)', border: '1px solid rgba(255,255,255,0.08)',
              textAlign: 'center',
            }}>
              <p style={{ fontSize: '1.1rem', lineHeight: 1.6, color: 'rgba(255,255,255,0.9)', margin: 0 }}>
                First, 10 quick questions about what excites you.
              </p>
              <p style={{ fontSize: '1.1rem', lineHeight: 1.6, color: 'rgba(255,255,255,0.9)', margin: '8px 0 0' }}>
                Then, activities to tap:
              </p>
              <div style={{ display: 'flex', justifyContent: 'center', gap: 12, marginTop: 14, fontSize: '1.15rem', fontWeight: 700 }}>
                <span style={{ color: '#10b981' }}>Fun</span>
                <span style={{ color: 'rgba(255,255,255,0.3)' }}>/</span>
                <span style={{ color: '#ef4444' }}>Not fun</span>
                <span style={{ color: 'rgba(255,255,255,0.3)' }}>/</span>
                <span style={{ color: 'rgba(255,255,255,0.5)' }}>Not tried</span>
              </div>
              <p style={{ fontSize: '1rem', color: 'rgba(255,255,255,0.5)', margin: '14px 0 0' }}>
                Go fast. Trust your gut. No wrong answers.
              </p>
            </div>
            <p className="vs-landing-desc" style={{ marginTop: 12, opacity: 0.7 }}>
              About 3 minutes.
            </p>
            <div className="vs-bottom-action">
              <button className="vs-btn-primary" onClick={() => setScreen('quiz')}>
                Let's go
              </button>
            </div>
          </div>
        </div>
      </div>
    )
  }

  // ════════════════════════════════════════
  // SCREEN: QUIZ (dark, one question per screen)
  // ════════════════════════════════════════
  if (screen === 'quiz') {
    const q = ARCHETYPE_QUESTIONS[quizIndex]
    const answered = quizAnswers[quizIndex]

    return (
      <div className="vs">
        <div className="vs-container" style={{ paddingBottom: 200 }}>
          {/* Progress */}
          <div style={{ textAlign: 'center', marginBottom: 8 }}>
            <span style={{ fontSize: '0.8rem', color: 'rgba(255,255,255,0.4)', fontWeight: 600 }}>
              {quizIndex + 1} of 10
            </span>
          </div>
          <div style={{ height: 3, background: 'rgba(255,255,255,0.08)', borderRadius: 2, marginBottom: 20 }}>
            <div style={{ height: '100%', width: `${((quizIndex + 1) / 10) * 100}%`, background: 'linear-gradient(90deg, #5e17eb, #E9A23B)', borderRadius: 2, transition: 'width 0.3s ease' }} />
          </div>

          {/* Instructions (Q1 only) */}
          {quizIndex === 0 && (
            <p style={{ textAlign: 'center', fontSize: '0.85rem', color: 'rgba(255,255,255,0.4)', marginBottom: 16 }}>
              Choose the answer that most appeals to you. Trust your gut.
            </p>
          )}

          {/* Question */}
          <h2 style={{ fontSize: '1.2rem', fontWeight: 700, color: 'white', textAlign: 'center', lineHeight: 1.4, marginBottom: 20 }}>
            {q.question}
          </h2>

          {/* Options */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {q.options.map(opt => {
              const isSelected = answered === opt.category
              const catColor = DEB_CATEGORIES[opt.category].color
              return (
                <button
                  key={opt.key}
                  onClick={() => !answered && handleQuizAnswer(quizIndex, opt.category)}
                  disabled={!!answered}
                  style={{
                    display: 'flex', alignItems: 'flex-start', gap: 12,
                    padding: '14px 16px', borderRadius: 14, border: 'none',
                    background: isSelected ? `${catColor}22` : 'rgba(255,255,255,0.04)',
                    color: isSelected ? catColor : 'rgba(255,255,255,0.8)',
                    fontSize: '0.95rem', lineHeight: 1.4, textAlign: 'left',
                    cursor: answered ? 'default' : 'pointer',
                    transition: 'all 0.2s ease', fontFamily: 'inherit',
                    outline: isSelected ? `2px solid ${catColor}` : 'none',
                  }}
                >
                  <span style={{ fontWeight: 700, flexShrink: 0, opacity: 0.5 }}>{opt.key}.</span>
                  <span>{opt.text}</span>
                </button>
              )
            })}
          </div>

          {/* Pie chart */}
          <div style={{ display: 'flex', justifyContent: 'center', marginTop: 24 }}>
            <PieChart scores={quizScores} size={120} dark />
          </div>
        </div>
      </div>
    )
  }

  // ════════════════════════════════════════
  // SCREEN: REVEAL + PICK (light)
  // ════════════════════════════════════════
  if (screen === 'reveal') {
    const top3 = ranked.slice(0, 3)
    const rest = ranked.slice(3).filter(cat => quizScores[cat] > 0)

    return (
      <div className="cqf">
        <div className="cqf-container">
          <div className="cqf-select-header" style={{ marginTop: 20 }}>
            <h2>Your Discovery Profile</h2>
            <p>These are your strongest areas of curiosity.</p>
          </div>

          {/* Pie chart */}
          <div style={{ display: 'flex', justifyContent: 'center', margin: '20px 0' }}>
            <PieChart scores={quizScores} size={180} />
          </div>

          {/* Top 3 */}
          {top3.map(cat => {
            const info = DEB_CATEGORIES[cat]
            const Icon = CATEGORY_ICONS[cat]
            const isSelected = pickedCategories.includes(cat)
            return (
              <div
                key={cat}
                onClick={() => toggleCategory(cat)}
                style={{
                  display: 'flex', alignItems: 'center', gap: 14,
                  padding: '16px', marginBottom: 8, borderRadius: 14,
                  background: isSelected ? 'rgba(233,162,59,0.06)' : 'white',
                  border: isSelected ? '2px solid #E9A23B' : '1.5px solid rgba(0,0,0,0.06)',
                  cursor: 'pointer', transition: 'all 0.15s',
                }}
              >
                <div style={{
                  width: 44, height: 44, borderRadius: 12,
                  background: `${info.color}18`, display: 'flex',
                  alignItems: 'center', justifyContent: 'center', flexShrink: 0,
                }}>
                  <Icon style={{ width: 24, height: 24, color: info.color }} />
                </div>
                <div style={{ flex: 1 }}>
                  <div style={{ fontWeight: 700, fontSize: '1rem' }}>{info.label}</div>
                  <div style={{ fontSize: '0.8rem', color: 'rgba(0,0,0,0.5)', marginTop: 2 }}>{info.desc}</div>
                  <div style={{ fontSize: '0.75rem', color: info.color, fontWeight: 600, marginTop: 4 }}>
                    {quizScores[cat]} out of 10
                  </div>
                </div>
                {isSelected && (
                  <div style={{
                    width: 24, height: 24, borderRadius: '50%',
                    background: '#E9A23B', color: 'white',
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                    fontSize: 14, fontWeight: 700, flexShrink: 0,
                  }}>
                    ✓
                  </div>
                )}
              </div>
            )
          })}

          {/* Remaining (muted) */}
          {rest.length > 0 && (
            <div style={{ marginTop: 12, opacity: 0.5 }}>
              {rest.map(cat => {
                const info = DEB_CATEGORIES[cat]
                const Icon = CATEGORY_ICONS[cat]
                return (
                  <div key={cat} style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '8px 16px', fontSize: '0.85rem' }}>
                    <Icon style={{ width: 16, height: 16, color: info.color }} />
                    <span>{info.label}</span>
                    <span style={{ marginLeft: 'auto', fontSize: '0.75rem' }}>{quizScores[cat]}/10</span>
                  </div>
                )
              })}
            </div>
          )}

          <div className="cqf-fixed">
            <button
              className="cqf-cta cqf-cta-gold"
              disabled={pickedCategories.length === 0}
              onClick={() => setScreen('game')}
            >
              {pickedCategories.length === 0 ? 'Pick 1 or 2 that excite you most' : `Let's explore →`}
            </button>
          </div>
        </div>
      </div>
    )
  }

  // ════════════════════════════════════════
  // SCREEN: GAME (dark)
  // ════════════════════════════════════════
  if (screen === 'game') {
    const activityIds = getActivityIdsForCategories(pickedCategories)
    const gameActivities = EXPERIENCE_ACTIVITIES.filter(a => activityIds.has(a.id))

    return (
      <div className="vs">
        <div className="vs-container">
          <ExperienceGameLive
            activities={gameActivities}
            onComplete={handleGameComplete}
            tapOnly
          />
        </div>
      </div>
    )
  }

  // ════════════════════════════════════════
  // SCREEN: PROCESSING (light)
  // ════════════════════════════════════════
  if (screen === 'processing') {
    return (
      <div className="cqf">
        <div className="cqf-container">
          <div className="cqf-processing">
            <div className="cqf-spinner" />
            <h2>Finding your life paths...</h2>
            <p>Based on what lights you up, here are some directions you could explore.</p>
          </div>
        </div>
      </div>
    )
  }

  // ════════════════════════════════════════
  // SCREEN: PATHS (light)
  // ════════════════════════════════════════
  if (screen === 'paths') {
    return (
      <div className="cqf">
        <div className="cqf-container">
          {aiError && (
            <div style={{ textAlign: 'center', padding: '40px 0' }}>
              <p style={{ color: '#ef4444', marginBottom: 16 }}>{aiError}</p>
              <button className="cqf-cta cqf-cta-gold" onClick={() => fetchPaths(gameResults?.fun || [])}>
                Try again
              </button>
            </div>
          )}

          {aiProjects && (
            <>
              <div className="cqf-select-header" style={{ marginTop: 20 }}>
                <h2>Your Life Path Ideas</h2>
                <p>Directions you could explore, based on what lights you up.</p>
              </div>

              {aiProjects.map((project, i) => (
                <div
                  key={i}
                  className="cqf-exp selected"
                  style={{ flexDirection: 'column', alignItems: 'flex-start', gap: 6, cursor: 'default' }}
                >
                  <span className="cqf-exp-name" style={{ fontWeight: 700 }}>{project.name}</span>
                  <span style={{ fontSize: '0.85rem', color: 'rgba(0,0,0,0.5)', lineHeight: 1.4 }}>
                    {project.description}
                  </span>
                </div>
              ))}

              <div className="cqf-fixed">
                <button className="cqf-cta cqf-cta-gold" onClick={() => setScreen('map')}>
                  See your Discovery Map →
                </button>
              </div>
            </>
          )}
        </div>
      </div>
    )
  }

  // ════════════════════════════════════════
  // SCREEN: DISCOVERY MAP (light, screenshot-friendly)
  // ════════════════════════════════════════
  if (screen === 'map') {
    const top3 = ranked.slice(0, 3)
    const funActivities = gameResults?.fun || []
    const displayActivities = funActivities.slice(0, 10)
    const displayPaths = (aiProjects || []).slice(0, 3)

    // Try this week: first fun activity from primary archetype
    const primaryCat = ranked[0]
    const tryActivity = funActivities.find(a => DEB_CATEGORY_MAP[a.id] === primaryCat) || funActivities[0]
    const tryText = tryActivity
      ? `This week, try spending 30 minutes on ${tryActivity.label.toLowerCase()}. No plan, no goal. Just see how it feels.`
      : null

    // Build profile sentence with correct a/an grammar
    const withArticle = (label) => {
      const name = label.replace('The ', '')
      return (/^[AEIOU]/i.test(name) ? 'an ' : 'a ') + name
    }
    const profileSentence = top3.length >= 3
      ? `You are ${withArticle(DEB_CATEGORIES[top3[0]].label)} and ${withArticle(DEB_CATEGORIES[top3[1]].label)} with ${DEB_CATEGORIES[top3[2]].label.replace('The ', '')} energy.`
      : ''

    return (
      <div className="cqf">
        <div className="cqf-container" style={{ paddingBottom: 120 }}>
          {/* Header */}
          <div style={{ textAlign: 'center', marginTop: 24, marginBottom: 28 }}>
            <div style={{ fontSize: '0.8rem', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.08em', color: 'rgba(0,0,0,0.3)', marginBottom: 8 }}>
              Your Personal Discovery Map
            </div>
            <h1 style={{ fontSize: '1.8rem', fontWeight: 800, margin: 0 }}>My New Present</h1>
            <div style={{ fontSize: '0.8rem', color: 'rgba(0,0,0,0.3)', marginTop: 8 }}>
              {new Date().toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' })}
            </div>
          </div>

          {/* Discovery Profile */}
          <div style={{ textAlign: 'center', marginBottom: 28 }}>
            <PieChart scores={quizScores} size={140} />
            <div style={{ display: 'flex', justifyContent: 'center', gap: 16, marginTop: 16, flexWrap: 'wrap' }}>
              {top3.map(cat => {
                const info = DEB_CATEGORIES[cat]
                const Icon = CATEGORY_ICONS[cat]
                return (
                  <div key={cat} style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                    <Icon style={{ width: 18, height: 18, color: info.color }} />
                    <span style={{ fontSize: '0.85rem', fontWeight: 600 }}>{info.label}</span>
                  </div>
                )
              })}
            </div>
            {profileSentence && (
              <p style={{ fontSize: '0.9rem', color: 'rgba(0,0,0,0.5)', marginTop: 12, lineHeight: 1.5 }}>
                {profileSentence}
              </p>
            )}
          </div>

          {/* What Lights You Up */}
          {displayActivities.length > 0 && (
            <div style={{ marginBottom: 28 }}>
              <h2 style={{ fontSize: '1.1rem', fontWeight: 700, marginBottom: 12 }}>What Lights You Up</h2>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                {displayActivities.map(a => {
                  const cat = DEB_CATEGORY_MAP[a.id]
                  const color = cat ? DEB_CATEGORIES[cat]?.color : '#999'
                  return (
                    <span key={a.id} style={{
                      padding: '6px 12px', borderRadius: 20, fontSize: '0.82rem',
                      background: `${color}12`, color: color, fontWeight: 500,
                      border: `1px solid ${color}30`,
                    }}>
                      {a.label}
                    </span>
                  )
                })}
              </div>
            </div>
          )}

          {/* Life Path Ideas */}
          {displayPaths.length > 0 && (
            <div style={{ marginBottom: 28 }}>
              <h2 style={{ fontSize: '1.1rem', fontWeight: 700, marginBottom: 12 }}>Your Life Path Ideas</h2>
              {displayPaths.map((p, i) => (
                <div key={i} style={{
                  padding: '14px 16px', marginBottom: 8, borderRadius: 14,
                  background: 'white', border: '1.5px solid rgba(0,0,0,0.06)',
                }}>
                  <div style={{ fontWeight: 700, fontSize: '0.95rem', marginBottom: 4 }}>{p.name}</div>
                  <div style={{ fontSize: '0.85rem', color: 'rgba(0,0,0,0.5)', lineHeight: 1.4 }}>{p.description}</div>
                </div>
              ))}
            </div>
          )}

          {/* Try This Week */}
          {tryText && (
            <div style={{
              padding: '16px', marginBottom: 28, borderRadius: 14,
              background: 'linear-gradient(135deg, rgba(94,23,235,0.06), rgba(233,162,59,0.06))',
              border: '1.5px solid rgba(94,23,235,0.1)',
            }}>
              <div style={{ fontWeight: 700, fontSize: '0.9rem', marginBottom: 6 }}>Try This Week</div>
              <p style={{ fontSize: '0.88rem', color: 'rgba(0,0,0,0.6)', lineHeight: 1.5, margin: 0 }}>
                {tryText}
              </p>
            </div>
          )}

          {/* Questions to Explore */}
          <div style={{ marginBottom: 28 }}>
            <h2 style={{ fontSize: '1.1rem', fontWeight: 700, marginBottom: 12 }}>Questions to Explore</h2>
            {[
              'Which of these activities would you do even if nobody was watching?',
              'What would you try if you gave yourself permission to be a beginner?',
              'Could any of these become something you share with others?',
              'What surprised you about your results?',
            ].map((q, i) => (
              <p key={i} style={{ fontSize: '0.88rem', color: 'rgba(0,0,0,0.5)', lineHeight: 1.5, marginBottom: 8, paddingLeft: 12, borderLeft: '2px solid rgba(0,0,0,0.06)' }}>
                {q}
              </p>
            ))}
          </div>

          {/* Email Capture */}
          <div style={{
            padding: '20px 16px', borderRadius: 16,
            background: 'rgba(94,23,235,0.03)', border: '1.5px solid rgba(94,23,235,0.08)',
            textAlign: 'center', marginBottom: 20,
          }}>
            <div style={{ fontWeight: 700, fontSize: '1rem', marginBottom: 4 }}>
              Want to keep exploring?
            </div>
            <p style={{ fontSize: '0.85rem', color: 'rgba(0,0,0,0.5)', marginBottom: 12 }}>
              Get your Discovery Map sent to your inbox.
            </p>
            {emailSent ? (
              <p style={{ color: '#10b981', fontWeight: 600, fontSize: '0.9rem' }}>Sent! Check your inbox.</p>
            ) : (() => {
              const isValidEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)
              return (
                <div style={{ display: 'flex', gap: 8 }}>
                  <input
                    type="email"
                    value={email}
                    onChange={e => setEmail(e.target.value)}
                    placeholder="your@email.com"
                    enterKeyHint="send"
                    onKeyDown={e => { if (e.key === 'Enter') saveEmail() }}
                    style={{
                      flex: 1, padding: '12px 14px', borderRadius: 12,
                      border: '1.5px solid rgba(0,0,0,0.1)', fontSize: '0.9rem',
                      fontFamily: 'inherit', outline: 'none',
                    }}
                  />
                  <button
                    onClick={saveEmail}
                    disabled={!isValidEmail}
                    style={{
                      padding: '12px 20px', borderRadius: 12, border: 'none',
                      background: isValidEmail ? 'linear-gradient(135deg, #5e17eb, #E9A23B)' : 'rgba(0,0,0,0.1)',
                      color: isValidEmail ? 'white' : 'rgba(0,0,0,0.3)',
                      fontWeight: 700, fontSize: '0.85rem', cursor: 'pointer',
                      fontFamily: 'inherit', whiteSpace: 'nowrap',
                    }}
                  >
                    Send
                  </button>
                </div>
              )
            })()}
          </div>

          {/* Start over */}
          <div style={{ textAlign: 'center' }}>
            <button
              onClick={resetAll}
              style={{
                background: 'none', border: 'none', color: 'rgba(0,0,0,0.25)',
                fontSize: '0.85rem', cursor: 'pointer', fontFamily: 'inherit',
              }}
            >
              Start over
            </button>
          </div>
        </div>
      </div>
    )
  }

  return null
}

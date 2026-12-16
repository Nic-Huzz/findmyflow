/**
 * DebFlow.jsx — /try/deb
 *
 * Streamlined experience discovery for Deb's 50+ audience.
 * Flow: Landing → Experience Game → Select → Deep Dive → AI Paths → CTA
 * No auth required. All state in-memory.
 */
import { useState, useCallback, useEffect } from 'react'
import ExperienceGameLive from '../components/ExperienceGameLive'
import { EXPERIENCE_ACTIVITIES } from '../data/voiceStems'
import { getSubNodes } from '../data/experienceDomeSubNodes'
import { supabase } from '../lib/supabaseClient'
import './VoiceStemFlow.css'
import './ChooseQuestsFlow.css'

// Curated 29 activities — highest hit-rate for women 50+
const DEB_IDS = new Set([
  'exp-baking',            // Cooking / baking
  'exp-gardening',         // Gardening / growing food
  'sub-strength-2010',     // Day hikes / nature walks
  'sub-flexibility-1893',  // Yoga / stretching
  'exp-travel',            // Travel / exploring a new place
  'sub-written-1719',      // Reading novels
  'exp-drinks-friends',    // Hanging out with friends
  'exp-volunteering',      // Volunteering / giving back
  'sub-craft-1880',        // Painting / pottery / art workshops
  'exp-pets',              // Pet ownership / caring for animals
  'media-1826',            // Photography / visual storytelling
  'car-1886',              // Road trips / scenic drives
  'exp-swimming',          // Swimming / ocean
  'exp-hosting-home',      // Hosting people in your home
  'exp-coaching',          // Coaching / mentoring someone
  'exp-caring-kids',       // Caring for kids
  'sub-written-1999',      // Journaling / personal writing
  'exp-choosing-style',    // Dressing in a style you love
  'exp-nature-stillness',  // Being in nature without an activity
  'sub-oral-2015',         // Live music / concerts / festivals
  'exp-club-dancing',      // Dancing
  'exp-interior-design',   // Interior / spatial design
  'exp-gym',               // Gym / weight training / classes
  'exp-walking',           // Walking
  'sub-taichi-2000',       // Tai chi / qigong
  'exp-sewing',            // Sewing / tailoring
  'exp-quilting',          // Quilting / textile crafts
  'exp-attending-workshop', // Attending a workshop / class
  'exp-family-time',       // Family outings / quality time
])

// Career vectors with language for 55+ audience
const CAREER_VECTORS = [
  {
    id: 'do_it',
    label: 'Doing it myself',
    subtitle: "I want to get out there and do this. It's my thing.",
  },
  {
    id: 'facilitate_it',
    label: 'Sharing it with others',
    subtitle: 'I want to bring people together around this. Run a group, teach a class, host an event.',
  },
  {
    id: 'build_around',
    label: 'Starting something around it',
    subtitle: 'A little business, a blog, a community page, a creative project.',
  },
  {
    id: 'hobby',
    label: 'Just for me',
    subtitle: "I love this but I don't need it to be anything more.",
  },
]

const DEB_ACTIVITIES = EXPERIENCE_ACTIVITIES.filter(a => DEB_IDS.has(a.id))

const DEB_CONTEXT = 'This person is a woman over 50 exploring what experiences bring her joy and purpose in this stage of life. Suggest life path directions that feel achievable, exciting, and meaningful for someone with decades of life experience. Avoid suggesting paths that assume youth, extreme fitness, or starting from scratch. Celebrate wisdom, depth, and the freedom that comes with this life stage.'

// Group activities by branch for display
function groupByBranch(activities) {
  const groups = {}
  activities.forEach(a => {
    const branch = a.branch || 'other'
    if (!groups[branch]) groups[branch] = []
    groups[branch].push(a)
  })
  return Object.entries(groups)
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([branch, items]) => ({
      branch,
      label: branch.charAt(0).toUpperCase() + branch.slice(1),
      items,
    }))
}

// Dev mode mock data — last test run's fun activities
const DEV_RESULTS = {
  fun: [
    { id: 'exp-swimming', label: 'Swimming / ocean', branch: 'movement' },
    { id: 'exp-club-dancing', label: 'Dancing', branch: 'movement' },
    { id: 'sub-strength-2010', label: 'Day hikes / nature walks', branch: 'movement' },
    { id: 'sub-flexibility-1893', label: 'Yoga / stretching', branch: 'movement' },
    { id: 'car-1886', label: 'Road trips / scenic drives', branch: 'movement' },
    { id: 'exp-gardening', label: 'Gardening / growing food', branch: 'nourishment' },
    { id: 'exp-baking', label: 'Cooking / baking', branch: 'nourishment' },
    { id: 'exp-choosing-style', label: 'Dressing in a style you love', branch: 'status' },
    { id: 'exp-volunteering', label: 'Volunteering / giving back', branch: 'bonds' },
    { id: 'exp-pets', label: 'Pet ownership / caring for animals', branch: 'bonds' },
    { id: 'exp-drinks-friends', label: 'Hanging out with friends', branch: 'bonds' },
    { id: 'exp-caring-kids', label: 'Caring for kids', branch: 'bonds' },
    { id: 'exp-interior-design', label: 'Interior / spatial design', branch: 'shelter' },
    { id: 'exp-coaching', label: 'Coaching / mentoring someone', branch: 'story' },
    { id: 'sub-craft-1880', label: 'Painting / pottery / art workshops', branch: 'story' },
    { id: 'sub-oral-2015', label: 'Live music / concerts / festivals', branch: 'story' },
    { id: 'sub-written-1999', label: 'Journaling / personal writing', branch: 'story' },
    { id: 'exp-travel', label: 'Travel / exploring a new place', branch: 'play' },
    { id: 'exp-nature-stillness', label: 'Being in nature without an activity', branch: 'sleep' },
  ],
  notFun: [],
  uncertain: [],
}

export default function DebFlow() {
  const isDevMode = new URLSearchParams(window.location.search).has('dev')
  const [screen, setScreen] = useState(isDevMode ? 'select' : 'landing')
  const [gameResults, setGameResults] = useState(isDevMode ? DEV_RESULTS : null)

  // Select step
  const [selectedIds, setSelectedIds] = useState(new Set())
  const [customActivities, setCustomActivities] = useState([])
  const [customInput, setCustomInput] = useState('')

  // Deep dive step — { [nodeId]: { formats: Set, vectors: Set } }
  const [deepDive, setDeepDive] = useState({})
  const [ddIndex, setDdIndex] = useState(0)

  // AI results
  const [aiProjects, setAiProjects] = useState(null)
  const [aiLoading, setAiLoading] = useState(false)
  const [aiError, setAiError] = useState(null)
  const [chosenProjects, setChosenProjects] = useState(new Set())

  // ── Toggle experience selection ──
  const toggleExp = useCallback((id) => {
    setSelectedIds(prev => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
  }, [])

  // ── Build enriched payload for suggest mode ──
  const buildDomeProfile = () => {
    const funActivities = gameResults?.fun || []
    const selected = funActivities
      .filter(a => selectedIds.has(a.id))
      .map(a => {
        const dd = deepDive[a.id]
        if (!dd) return { label: a.label }

        const vectors = dd.vectors?.size ? [...dd.vectors] : null
        const nonHobbyVectors = vectors?.filter(v => v !== 'hobby')

        // Hobby-only: exclude from AI payload
        if (!nonHobbyVectors?.length) return null

        const subNodes = getSubNodes(a.id)
        const formatLabels = dd.formats?.size
          ? subNodes.filter(s => dd.formats.has(s.id)).map(s => s.label)
          : null

        return {
          label: a.label,
          formats: formatLabels?.length ? formatLabels : null,
          vectors: nonHobbyVectors,
        }
      })
      .filter(Boolean)

    // Include custom activities as simple labels
    const customEntries = customActivities.map(label => ({ label, vectors: ['do'] }))
    return { selected: [...selected, ...customEntries], context: DEB_CONTEXT }
  }

  // ── AI call (suggest mode — enriched with formats + vectors) ──
  const fetchPaths = async () => {
    setAiLoading(true)
    setAiError(null)
    setScreen('processing')
    try {
      const domeProfile = buildDomeProfile()
      const { data, error } = await supabase.functions.invoke('suggest-life-paths', {
        body: { domeProfile },
      })
      if (error) throw error
      if (data?.projects?.length) {
        setAiProjects(data.projects)
        // Save lead
        saveToLeads(gameResults, data.projects)
        setScreen('paths')
      } else {
        throw new Error('No projects returned')
      }
    } catch (err) {
      console.error('Path suggestion failed:', err)
      setAiError('Something went wrong generating your paths. Try refreshing.')
      setScreen('paths')
    } finally {
      setAiLoading(false)
    }
  }

  // ── Save to deb_leads (fire and forget) ──
  const saveToLeads = (results, projects) => {
    try {
      const url = import.meta.env.VITE_SUPABASE_URL
      const key = import.meta.env.VITE_SUPABASE_ANON_KEY
      fetch(`${url}/rest/v1/deb_leads`, {
        method: 'POST',
        headers: {
          'apikey': key,
          'Authorization': `Bearer ${key}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          flow_results: {
            fun: results.fun,
            notFun: results.notFun,
            uncertain: results.uncertain,
            selected: [...selectedIds],
            customActivities,
            deepDive: Object.fromEntries(
              Object.entries(deepDive).map(([k, v]) => [k, { formats: [...(v.formats || [])], vectors: [...(v.vectors || [])] }])
            ),
            aiProjects: projects,
          },
        }),
      })
    } catch {
      // Non-fatal
    }
  }

  // ── Review state: { [activityId]: 'fun' | 'not_fun' | 'uncertain' } ──
  const [reviewMap, setReviewMap] = useState({})

  // ── Handle game completion ──
  const handleGameComplete = (results) => {
    setGameResults(results)
    // Build review map from game results
    const map = {}
    ;(results.fun || []).forEach(a => { map[a.id] = 'fun' })
    ;(results.notFun || []).forEach(a => { map[a.id] = 'not_fun' })
    ;(results.uncertain || []).forEach(a => { map[a.id] = 'uncertain' })
    setReviewMap(map)
    setScreen('review')
  }

  // ── Cycle an activity's answer in review ──
  const cycleReview = (id) => {
    setReviewMap(prev => {
      const current = prev[id] || 'uncertain'
      const next = current === 'fun' ? 'not_fun' : current === 'not_fun' ? 'uncertain' : 'fun'
      return { ...prev, [id]: next }
    })
  }

  // ── Finalise review and move to select ──
  const finishReview = () => {
    // Rebuild gameResults from reviewMap
    const fun = []
    const notFun = []
    const uncertain = []
    DEB_ACTIVITIES.forEach(a => {
      const status = reviewMap[a.id] || 'uncertain'
      const entry = { id: a.id, label: a.label, branch: a.branch }
      if (status === 'fun') fun.push(entry)
      else if (status === 'not_fun') notFun.push(entry)
      else uncertain.push(entry)
    })
    setGameResults({ fun, notFun, uncertain })
    if (fun.length > 0) {
      setScreen('select')
    } else {
      setScreen('cta')
    }
  }

  // ── Render: dark theme screens (.vs) ──

  if (screen === 'landing' || screen === 'game') {
    return (
      <div className="vs">
        <div className="vs-container">
          {screen === 'landing' && (
            <div className="vs-landing">
              <div className="vs-landing-label">With Deb</div>
              <h1>Discover What Lights You Up</h1>
              <p className="vs-landing-desc">
                Deb sent you here because she believes every woman deserves to know what makes her come alive. This quick game maps the experiences that light you up and shows you where they could take you.
              </p>
              <p className="vs-landing-desc" style={{ marginTop: 12 }}>
                You'll see activities one at a time. For each one, tap <strong>"Fun,"</strong> <strong>"Not fun,"</strong> or <strong>"Not tried."</strong> Go fast. Trust your gut. No wrong answers.
              </p>
              <p className="vs-landing-desc" style={{ marginTop: 12, opacity: 0.7 }}>
                {DEB_ACTIVITIES.length} activities. About 2 minutes.
              </p>
              <div className="vs-bottom-action">
                <button className="vs-btn-primary" onClick={() => setScreen('game')}>
                  Let's go
                </button>
              </div>
            </div>
          )}

          {screen === 'game' && (
            <ExperienceGameLive
              activities={DEB_ACTIVITIES}
              onComplete={handleGameComplete}
              tapOnly
            />
          )}
        </div>
      </div>
    )
  }

  // ── REVIEW ──
  if (screen === 'review') {
    const reviewGroups = groupByBranch(DEB_ACTIVITIES)
    const funCount = Object.values(reviewMap).filter(v => v === 'fun').length
    const notFunCount = Object.values(reviewMap).filter(v => v === 'not_fun').length
    const skippedCount = Object.values(reviewMap).filter(v => v === 'uncertain').length

    const statusLabel = (s) => s === 'fun' ? 'Fun' : s === 'not_fun' ? 'Not fun' : 'Not tried'
    const statusColor = (s) => s === 'fun' ? '#10b981' : s === 'not_fun' ? '#ef4444' : 'rgba(0,0,0,0.3)'
    const statusBg = (s) => s === 'fun' ? 'rgba(16, 185, 129, 0.1)' : s === 'not_fun' ? 'rgba(239, 68, 68, 0.08)' : 'rgba(0,0,0,0.03)'
    const statusBorder = (s) => s === 'fun' ? 'rgba(16, 185, 129, 0.3)' : s === 'not_fun' ? 'rgba(239, 68, 68, 0.25)' : 'rgba(0,0,0,0.08)'

    return (
      <div className="cqf">
        <div className="cqf-container">
          <div className="cqf-select-header">
            <h2>Review your answers</h2>
            <p>Tap any activity to change your answer.</p>
          </div>

          <div style={{ display: 'flex', gap: 16, justifyContent: 'center', marginBottom: 20, fontSize: '0.9rem' }}>
            <span style={{ color: '#10b981', fontWeight: 600 }}>{funCount} fun</span>
            <span style={{ color: '#ef4444', fontWeight: 600 }}>{notFunCount} not fun</span>
            <span style={{ color: 'rgba(0,0,0,0.4)' }}>{skippedCount} not tried</span>
          </div>

          {reviewGroups.map(group => (
            <div key={group.branch}>
              <div className="cqf-primal">{group.label}</div>
              {group.items.map(exp => {
                const status = reviewMap[exp.id] || 'uncertain'
                return (
                  <div
                    key={exp.id}
                    onClick={() => cycleReview(exp.id)}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      padding: '14px 16px',
                      marginBottom: 6,
                      borderRadius: 12,
                      background: statusBg(status),
                      border: `1.5px solid ${statusBorder(status)}`,
                      cursor: 'pointer',
                      transition: 'all 0.15s ease',
                    }}
                  >
                    <span style={{ fontSize: '1rem', color: 'rgba(0,0,0,0.8)', lineHeight: 1.3 }}>{exp.label}</span>
                    <span style={{
                      fontSize: '0.85rem',
                      fontWeight: 600,
                      color: statusColor(status),
                      whiteSpace: 'nowrap',
                      marginLeft: 12,
                    }}>
                      {statusLabel(status)}
                    </span>
                  </div>
                )
              })}
            </div>
          ))}

          <div className="cqf-fixed">
            <button
              className="cqf-cta cqf-cta-gold"
              disabled={funCount === 0}
              onClick={finishReview}
            >
              {funCount === 0 ? 'Mark at least 1 as Fun' : `Looks good (${funCount} fun) →`}
            </button>
          </div>
        </div>
      </div>
    )
  }

  // ── Render: light theme screens (.cqf) ──

  const funActivities = gameResults?.fun || []
  const funGroups = groupByBranch(funActivities)

  // ── SELECT ──
  if (screen === 'select') {
    const n = selectedIds.size
    return (
      <div className="cqf">
        <div className="cqf-container">
          <div className="cqf-select-header">
            <h2>Which of these do you want<br/>more of in your life?</h2>
            <p>Pick the ones that made you feel most alive.</p>
          </div>
          <div className="cqf-count">{n === 0 ? '0 selected' : `${n} selected`}</div>

          {funGroups.map(group => (
            <div key={group.branch}>
              <div className="cqf-primal">{group.label}</div>
              {group.items.map(exp => (
                <div
                  key={exp.id}
                  className={`cqf-exp ${selectedIds.has(exp.id) ? 'selected' : ''}`}
                  onClick={() => toggleExp(exp.id)}
                >
                  <div className="cqf-exp-check">✓</div>
                  <span className="cqf-exp-name">{exp.label}</span>
                </div>
              ))}
            </div>
          ))}

          {/* Custom activity input */}
          <div style={{ marginTop: 24, padding: '16px 0', borderTop: '1px solid rgba(0,0,0,0.08)' }}>
            <div style={{ fontSize: '0.95rem', fontWeight: 600, marginBottom: 8, color: 'rgba(0,0,0,0.7)' }}>
              Anything we missed?
            </div>
            <p style={{ fontSize: '0.8rem', color: 'rgba(0,0,0,0.4)', marginBottom: 12 }}>
              Add up to {10 - customActivities.length} more activities that bring you joy.
            </p>

            {customActivities.map((item, i) => (
              <div
                key={i}
                className="cqf-exp selected"
                style={{ marginBottom: 6 }}
              >
                <div className="cqf-exp-check">✓</div>
                <span className="cqf-exp-name">{item}</span>
                <span
                  style={{ marginLeft: 'auto', cursor: 'pointer', opacity: 0.4, fontSize: '1.1rem' }}
                  onClick={() => setCustomActivities(prev => prev.filter((_, j) => j !== i))}
                >
                  ×
                </span>
              </div>
            ))}

            {customActivities.length < 10 && (
              <div style={{ display: 'flex', gap: 8, marginTop: 8 }}>
                <input
                  type="text"
                  value={customInput}
                  onChange={e => setCustomInput(e.target.value)}
                  onKeyDown={e => {
                    if (e.key === 'Enter' && customInput.trim()) {
                      setCustomActivities(prev => [...prev, customInput.trim()])
                      setCustomInput('')
                    }
                  }}
                  placeholder="e.g. Tai chi, quilting..."
                  enterKeyHint="done"
                  style={{
                    flex: 1,
                    padding: '10px 14px',
                    borderRadius: 12,
                    border: '1.5px solid rgba(0,0,0,0.1)',
                    fontSize: '0.88rem',
                    fontFamily: 'inherit',
                    outline: 'none',
                  }}
                />
                <button
                  onClick={() => {
                    if (customInput.trim()) {
                      setCustomActivities(prev => [...prev, customInput.trim()])
                      setCustomInput('')
                    }
                  }}
                  style={{
                    padding: '10px 16px',
                    borderRadius: 12,
                    border: 'none',
                    background: 'rgba(94, 23, 235, 0.1)',
                    color: '#5e17eb',
                    fontWeight: 600,
                    fontSize: '0.85rem',
                    cursor: 'pointer',
                    fontFamily: 'inherit',
                    whiteSpace: 'nowrap',
                  }}
                >
                  + Add
                </button>
              </div>
            )}
          </div>

          <div className="cqf-fixed">
            <button
              className="cqf-cta cqf-cta-gold"
              disabled={n === 0 && customActivities.length === 0}
              onClick={() => { setDdIndex(0); setScreen('deep_dive') }}
            >
              {n === 0 && customActivities.length === 0 ? 'Select at least 1 →' : 'Tell me more →'}
            </button>
          </div>
        </div>
      </div>
    )
  }

  // ── DEEP DIVE ──
  if (screen === 'deep_dive') {
    const selectedExps = funActivities.filter(a => selectedIds.has(a.id))
    const currentExp = selectedExps[ddIndex]

    if (!currentExp) {
      // Safety fallback — goNext should have already triggered fetchPaths
      return (
        <div className="cqf">
          <div className="cqf-container">
            <div className="cqf-processing"><div className="cqf-spinner" /></div>
          </div>
        </div>
      )
    }

    const subNodes = getSubNodes(currentExp.id)
    const hasFormats = subNodes.length > 0
    const dd = deepDive[currentExp.id] || { formats: new Set(), vectors: new Set() }

    const toggleFormat = (fmtId) => {
      setDeepDive(prev => {
        const existing = prev[currentExp.id] || { formats: new Set(), vectors: new Set() }
        const next = new Set(existing.formats)
        if (next.has(fmtId)) next.delete(fmtId)
        else next.add(fmtId)
        return { ...prev, [currentExp.id]: { ...existing, formats: next } }
      })
    }

    const toggleVector = (vecId) => {
      setDeepDive(prev => {
        const existing = prev[currentExp.id] || { formats: new Set(), vectors: new Set() }
        const next = new Set(existing.vectors)
        if (next.has(vecId)) next.delete(vecId)
        else next.add(vecId)
        return { ...prev, [currentExp.id]: { ...existing, vectors: next } }
      })
    }

    const canProceed = dd.vectors.size > 0 && (!hasFormats || dd.formats.size > 0)
    const isLast = ddIndex === selectedExps.length - 1

    const goNext = () => {
      if (isLast) {
        fetchPaths()
      } else {
        setDdIndex(ddIndex + 1)
        window.scrollTo(0, 0)
      }
    }

    return (
      <div className="cqf">
        <div className="cqf-container">
          <div className="cqf-dd-progress">
            {ddIndex + 1} of {selectedExps.length}
          </div>

          <div className="cqf-dd-header">
            <h2>{currentExp.label}</h2>
          </div>

          {hasFormats && (
            <div className="cqf-dd-section">
              <div className="cqf-dd-q">Which formats specifically?</div>
              <div className="cqf-dd-options">
                {subNodes.map(sub => (
                  <div
                    key={sub.id}
                    className={`cqf-dd-chip ${dd.formats.has(sub.id) ? 'selected' : ''}`}
                    onClick={() => toggleFormat(sub.id)}
                  >
                    <div className="cqf-dd-chip-check">✓</div>
                    <span>{sub.label}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          <div className="cqf-dd-section">
            <div className="cqf-dd-q">When you imagine doing more of this, what excites you?</div>
            <div className="cqf-dd-vectors">
              {CAREER_VECTORS.map(vec => (
                <div
                  key={vec.id}
                  className={`cqf-dd-vector ${dd.vectors.has(vec.id) ? 'selected' : ''}`}
                  onClick={() => toggleVector(vec.id)}
                >
                  <div className="cqf-dd-vector-check">✓</div>
                  <div>
                    <div className="cqf-dd-vector-label">{vec.label}</div>
                    <div className="cqf-dd-vector-sub">{vec.subtitle}</div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="cqf-fixed">
            <button className="cqf-cta cqf-cta-gold" disabled={!canProceed} onClick={goNext}>
              {hasFormats && dd.formats.size === 0 ? 'Pick at least one format' : dd.vectors.size === 0 ? 'Pick at least one option' : isLast ? 'Show me my paths →' : 'Next →'}
            </button>
            <button
              className="cqf-cta cqf-cta-secondary"
              onClick={() => {
                if (ddIndex > 0) { setDdIndex(ddIndex - 1); window.scrollTo(0, 0) }
                else setScreen('select')
              }}
            >
              ← Back
            </button>
          </div>
        </div>
      </div>
    )
  }

  // ── PROCESSING ──
  if (screen === 'processing') {
    const selectedLabels = funActivities.filter(a => selectedIds.has(a.id)).map(a => a.label)
    return (
      <div className="cqf">
        <div className="cqf-container">
          <div className="cqf-processing">
            <div className="cqf-spinner" />
            <h2>Finding your life paths...</h2>
            <p>Based on what makes you feel alive, here's what you could pursue.</p>
            <div className="cqf-tags">
              {selectedLabels.map(l => <span key={l} className="cqf-tag">{l}</span>)}
            </div>
          </div>
        </div>
      </div>
    )
  }

  // ── PATHS (AI project suggestions) ──
  if (screen === 'paths') {
    return (
      <div className="cqf">
        <div className="cqf-container">
          {aiError && (
            <div style={{ textAlign: 'center', padding: '40px 0' }}>
              <p style={{ color: '#ef4444', marginBottom: 16 }}>{aiError}</p>
              <button className="cqf-cta cqf-cta-gold" onClick={fetchPaths}>
                Try again
              </button>
            </div>
          )}

          {aiProjects && (
            <>
              <div className="cqf-select-header" style={{ marginTop: 20 }}>
                <h2>Your Life Path Ideas</h2>
                <p>Pick the ones that excite you most.</p>
              </div>
              <div className="cqf-count">
                {chosenProjects.size === 0 ? 'Tap to select' : `${chosenProjects.size} selected`}
              </div>

              {aiProjects.map((project, i) => (
                <div
                  key={i}
                  className={`cqf-exp ${chosenProjects.has(i) ? 'selected' : ''}`}
                  style={{ flexDirection: 'column', alignItems: 'flex-start', gap: 6 }}
                  onClick={() => {
                    setChosenProjects(prev => {
                      const next = new Set(prev)
                      if (next.has(i)) next.delete(i)
                      else next.add(i)
                      return next
                    })
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: 12, width: '100%' }}>
                    <div className="cqf-exp-check">✓</div>
                    <span className="cqf-exp-name" style={{ fontWeight: 700 }}>{project.name}</span>
                  </div>
                  <span style={{ fontSize: '0.85rem', color: 'rgba(0,0,0,0.5)', lineHeight: 1.4, paddingLeft: 34 }}>
                    {project.description}
                  </span>
                  {project.draws_from && (
                    <span style={{ fontSize: '0.75rem', color: 'rgba(0,0,0,0.3)', marginTop: 2, paddingLeft: 34 }}>
                      Draws from: {project.draws_from}
                    </span>
                  )}
                </div>
              ))}

              <div className="cqf-fixed">
                <button
                  className="cqf-cta cqf-cta-gold"
                  disabled={chosenProjects.size === 0}
                  onClick={() => setScreen('cta')}
                >
                  {chosenProjects.size === 0 ? 'Pick at least 1 →' : `These are my paths (${chosenProjects.size}) →`}
                </button>
              </div>
            </>
          )}
        </div>
      </div>
    )
  }

  // ── CTA ──
  if (screen === 'cta') {
    return (
      <div className="cqf">
        <div className="cqf-container">
          <div className="cqf-processing" style={{ textAlign: 'center' }}>
            <h2>Ready to Build Your Paths?</h2>
            <p style={{ maxWidth: 320, margin: '0 auto', lineHeight: 1.6 }}>
              Vibe Rise helps you turn these directions into real life paths, with courage challenges, progress tracking, and an AI guide.
            </p>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12, alignItems: 'center', marginTop: 24 }}>
              <a
                href="https://viberise.nichuzz.com/get-started"
                className="cqf-cta cqf-cta-gold"
                style={{ textDecoration: 'none', textAlign: 'center', width: '100%', maxWidth: 320 }}
              >
                Get started free
              </a>
              <button
                style={{
                  background: 'none',
                  border: 'none',
                  color: 'rgba(0,0,0,0.3)',
                  fontSize: '0.85rem',
                  cursor: 'pointer',
                  fontFamily: 'inherit',
                }}
                onClick={() => {
                  setScreen('landing')
                  setGameResults(null)
                  setSelectedIds(new Set())
                  setDeepDive({})
                  setDdIndex(0)
                  setAiProjects(null)
                  setAiError(null)
                }}
              >
                Start over
              </button>
            </div>
          </div>
        </div>
      </div>
    )
  }

  return null
}

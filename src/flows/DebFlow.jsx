/**
 * DebFlow.jsx — /try/deb
 *
 * Streamlined experience discovery for Deb's 50+ audience.
 * Flow: Landing → Experience Game → Review → Select → AI Paths v1 → Pick Paths → Format Refinement → AI Paths v2 → CTA
 * No auth required. All state in-memory.
 */
import { useState, useCallback, useEffect, useRef } from 'react'
import ExperienceGameLive from '../components/ExperienceGameLive'
import { EXPERIENCE_ACTIVITIES } from '../data/voiceStems'
import { getSubNodes } from '../data/experienceDomeSubNodes'
import { supabase } from '../lib/supabaseClient'
import './VoiceStemFlow.css'
import './ChooseQuestsFlow.css'

// All 88 activities Deb marked as fun + her 7 custom suggestions
const DEB_IDS = new Set([
  // Original 22 curated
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
  // 7 custom suggestions from Deb's feedback
  'exp-gym',               // Gym / weight training / classes
  'exp-walking',           // Walking
  'sub-taichi-2000',       // Tai chi / qigong
  'exp-sewing',            // Sewing / tailoring
  'exp-quilting',          // Quilting / textile crafts
  'exp-attending-workshop', // Attending a workshop / class
  'exp-family-time',       // Family outings / quality time
  // 59 additional activities Deb marked as fun
  'car-1952',              // Backpacking / gap years / exploring
  'exp-acting',            // Acting / theatre / improv
  'exp-cinema',            // Going to the cinema / a great film
  'exp-climbing',          // Rock climbing / bouldering
  'exp-creative-writing',  // Creative writing
  'exp-cycling',           // Cycling
  'exp-farmers-market',    // Farmers market / local food
  'exp-fashion-design',    // Fashion design
  'exp-fishing',           // Fishing
  'exp-graphic-design',    // Graphic design
  'exp-horse-riding',      // Horse riding
  'exp-investing',         // Investing / trading
  'exp-making',            // Making something with your hands
  'exp-new-cuisine',       // Trying new cuisines / food adventures
  'exp-public-speaking',   // Public speaking
  'exp-puzzles',           // Puzzles / escape rooms
  'exp-research',          // Researching / going down rabbit holes
  'exp-selling',           // Selling / negotiating
  'exp-singing',           // Singing
  'exp-skiing',            // Skiing / snowboarding
  'exp-spiritual',         // Spiritual practice
  'exp-spreadsheets',      // Spreadsheets / data
  'exp-tattoo',            // Tattoo / body art
  'exp-teaching',          // Teaching / tutoring
  'exp-thrill',            // Adrenaline / thrill ride
  'exp-vulnerable-convo',  // Having a vulnerable conversation
  'intimacy-2012',         // Dating / getting to know someone
  'media-1954',            // Playing an instrument / making music
  'media-2018',            // Making Reels / TikToks / short videos
  'sub-alt-2011',          // Survival experiences / outdoor challenges
  'sub-audio-2005',        // Podcasts / audiobooks
  'sub-board-1995',        // Board games / game nights
  'sub-bodywork-1960',     // Massage / acupuncture / bodywork
  'sub-breathwork-2015',   // Meditation / breathwork / yoga nidra
  'sub-chance-2003',       // Poker / card games
  'sub-coaching-1937',     // Community meetups / social groups
  'sub-combustion-1400',   // Fire rituals / gathering
  'sub-communal-2017',     // Expat life / living abroad
  'sub-digital-2015',      // Digital art / design tools
  'sub-dream-1975',        // Lucid dreaming / dream journaling
  'sub-endurance-1962',    // Running / marathon training
  'sub-energy-2015',       // Sound healing / gong baths
  'sub-flexibility-1920',  // Pilates / barre
  'sub-martial-1900',      // Martial arts / self-defence
  'sub-mental-1964',       // Talk therapy / counselling
  'sub-oral-1860',         // Stand-up comedy / open mic
  'sub-ordeal-2015',       // Cold exposure / ice baths
  'sub-outdoor-1907',      // Camping / bushcraft
  'sub-proptech-2020',     // Smart home / property tech
  'sub-psychedelic-2018',  // Plant medicine / ceremony
  'sub-sleep-2017',        // Rest / sleep
  'sub-somatic-2010',      // Somatic experiencing / body-based healing
  'sub-sport-1871',        // Team sports / pickup games
  'sub-sport-1936',        // Watching live sport
  'sub-states-1954',       // Float tanks / sensory deprivation
  'sub-strength-2000',     // Strength training / CrossFit
  'sub-temperature-2018',  // Ice baths / cold plunges
  'sub-temperature-2019',  // Sauna / steam rooms / hot springs
  'sub-video-2005',        // Filming / editing / publishing videos
])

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

const DEB_STORAGE_KEY = 'deb_flow_progress'

// Screens that are safe to resume on (not transient processing screens)
const RESUMABLE_SCREENS = new Set(['review', 'select', 'paths', 'refine_formats', 'refined_paths', 'cta'])

function loadSavedProgress() {
  try {
    const raw = localStorage.getItem(DEB_STORAGE_KEY)
    if (!raw) return null
    const data = JSON.parse(raw)
    // Rehydrate Sets from arrays
    if (data.selectedIds) data.selectedIds = new Set(data.selectedIds)
    if (data.chosenProjects) data.chosenProjects = new Set(data.chosenProjects)
    if (data.formatSelections) {
      for (const key of Object.keys(data.formatSelections)) {
        data.formatSelections[key] = new Set(data.formatSelections[key])
      }
    }
    return data
  } catch { return null }
}

function saveProgress(state) {
  try {
    // Serialize Sets to arrays for JSON
    const data = {
      ...state,
      selectedIds: [...(state.selectedIds || [])],
      chosenProjects: [...(state.chosenProjects || [])],
      formatSelections: Object.fromEntries(
        Object.entries(state.formatSelections || {}).map(([k, v]) => [k, [...(v || [])]])
      ),
    }
    localStorage.setItem(DEB_STORAGE_KEY, JSON.stringify(data))
  } catch { /* quota exceeded etc */ }
}

function clearProgress() {
  try { localStorage.removeItem(DEB_STORAGE_KEY) } catch {}
}

export default function DebFlow() {
  const isDevMode = new URLSearchParams(window.location.search).has('dev')
  const saved = isDevMode ? null : loadSavedProgress()

  const [screen, setScreen] = useState(() => {
    if (isDevMode) return 'select'
    if (saved?.screen && RESUMABLE_SCREENS.has(saved.screen)) return saved.screen
    return 'landing'
  })
  const [gameResults, setGameResults] = useState(isDevMode ? DEV_RESULTS : saved?.gameResults || null)

  // Select step
  const [selectedIds, setSelectedIds] = useState(saved?.selectedIds || new Set())
  const [customActivities, setCustomActivities] = useState(saved?.customActivities || [])
  const [customInput, setCustomInput] = useState('')

  // AI results
  const [aiProjects, setAiProjects] = useState(saved?.aiProjects || null)
  const [aiLoading, setAiLoading] = useState(false)
  const [aiError, setAiError] = useState(null)
  const [chosenProjects, setChosenProjects] = useState(saved?.chosenProjects || new Set())

  // Refine pipeline state
  const [formatSelections, setFormatSelections] = useState(saved?.formatSelections || {})
  const [refinedProjects, setRefinedProjects] = useState(saved?.refinedProjects || null)

  // ── Persist progress on every screen change ──
  const prevScreenRef = useRef(screen)
  useEffect(() => {
    if (prevScreenRef.current !== screen) {
      prevScreenRef.current = screen
      if (RESUMABLE_SCREENS.has(screen)) {
        saveProgress({
          screen, gameResults, selectedIds, customActivities,
          aiProjects, chosenProjects, formatSelections, refinedProjects,
          reviewMap,
        })
      }
    }
  })

  // ── Toggle experience selection ──
  const toggleExp = useCallback((id) => {
    setSelectedIds(prev => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
  }, [])

  // ── Build payload for suggest mode ──
  const buildDomeProfile = () => {
    const funActivities = gameResults?.fun || []
    const selected = funActivities
      .filter(a => selectedIds.has(a.id))
      .map(a => ({ label: a.label }))

    const customEntries = customActivities.map(label => ({ label }))
    return { selected: [...selected, ...customEntries], context: DEB_CONTEXT }
  }

  // ── Match a path's experiences array to actual activity objects ──
  // Uses the exact `experiences` labels array from the AI response (Task 1).
  // Falls back to token matching on `draws_from` if `experiences` is missing
  // (e.g. if edge function hasn't been redeployed yet).
  const getPathActivities = (project) => {
    const funActivities = gameResults?.fun || []
    const selected = funActivities.filter(a => selectedIds.has(a.id))

    // Preferred: exact label match via experiences array
    if (project.experiences?.length) {
      const expSet = new Set(project.experiences.map(e => e.toLowerCase()))
      return selected.filter(a => expSet.has(a.label.toLowerCase()))
    }

    // Fallback: token overlap on draws_from
    const drawsFrom = (project.draws_from || '').toLowerCase()
    const drawsTokens = drawsFrom.split(/[\s,/()]+/).filter(t => t.length >= 3)
    return selected.filter(a => {
      const labelTokens = a.label.toLowerCase().split(/[\s,/()]+/).filter(t => t.length >= 3)
      return labelTokens.some(tok => drawsTokens.includes(tok))
    })
  }

  // ── AI call v1 (suggest mode — labels only) ──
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

  // ── AI call v2 (refine with format data) ──
  const fetchRefinedPaths = async () => {
    setAiLoading(true)
    setAiError(null)
    setScreen('processing_v2')

    const chosenList = aiProjects.filter((_, i) => chosenProjects.has(i))

    try {
      // Build per-path format data
      const projectsWithFormats = chosenList.map(project => {
        const pathActivities = getPathActivities(project)
        const perPathFormats = pathActivities.map(a => {
          const fmts = formatSelections[a.id]
          if (!fmts?.size) return { label: a.label }
          const subNodes = getSubNodes(a.id)
          const formatLabels = subNodes
            .filter(s => fmts.has(s.id))
            .map(s => s.label)
          return formatLabels.length
            ? { label: a.label, formats: formatLabels }
            : { label: a.label }
        })
        return { ...project, perPathFormats }
      })

      const { data, error } = await supabase.functions.invoke('suggest-life-paths', {
        body: {
          mode: 'refine',
          domeProfile: { context: DEB_CONTEXT },
          selectedProjects: projectsWithFormats,
        },
      })
      if (error) throw error
      if (data?.projects?.length) {
        setRefinedProjects(data.projects)
        saveToLeads(gameResults, data.projects)
        setScreen('refined_paths')
      } else {
        throw new Error('No refined projects returned')
      }
    } catch (err) {
      console.error('Path refinement failed:', err)
      // Fallback: use original v1 paths the user already chose
      setRefinedProjects(chosenList)
      setScreen('refined_paths')
    } finally {
      setAiLoading(false)
    }
  }

  // ── Check if chosen paths have any format sub-nodes to show ──
  const chosenPathsHaveFormats = () => {
    const chosenList = aiProjects?.filter((_, i) => chosenProjects.has(i)) || []
    return chosenList.some(project => {
      const pathActivities = getPathActivities(project)
      return pathActivities.some(a => getSubNodes(a.id).length > 0)
    })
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
            aiProjects: projects,
            formatSelections: Object.fromEntries(
              Object.entries(formatSelections).map(([k, v]) => [k, [...(v || [])]])
            ),
          },
        }),
      })
    } catch {
      // Non-fatal
    }
  }

  // ── Review state: { [activityId]: 'fun' | 'not_fun' | 'uncertain' } ──
  const [reviewMap, setReviewMap] = useState(saved?.reviewMap || {})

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
              <div style={{
                marginTop: 24,
                padding: '20px 16px',
                borderRadius: 16,
                background: 'rgba(255,255,255,0.06)',
                border: '1px solid rgba(255,255,255,0.08)',
                textAlign: 'center',
              }}>
                <p style={{ fontSize: '1.1rem', lineHeight: 1.6, color: 'rgba(255,255,255,0.9)', margin: 0 }}>
                  You'll see activities one at a time.
                </p>
                <p style={{ fontSize: '1.1rem', lineHeight: 1.6, color: 'rgba(255,255,255,0.9)', margin: '8px 0 0' }}>
                  For each one, tap:
                </p>
                <div style={{
                  display: 'flex',
                  justifyContent: 'center',
                  gap: 12,
                  marginTop: 14,
                  fontSize: '1.15rem',
                  fontWeight: 700,
                }}>
                  <span style={{ color: '#10b981' }}>Fun</span>
                  <span style={{ color: 'rgba(255,255,255,0.3)' }}>/</span>
                  <span style={{ color: '#ef4444' }}>Not fun</span>
                  <span style={{ color: 'rgba(255,255,255,0.3)' }}>/</span>
                  <span style={{ color: 'rgba(255,255,255,0.5)' }}>Not tried</span>
                </div>
                <p style={{ fontSize: '1rem', color: 'rgba(255,255,255,0.5)', marginTop: 14, margin: '14px 0 0' }}>
                  Go fast. Trust your gut. No wrong answers.
                </p>
              </div>
              <p className="vs-landing-desc" style={{ marginTop: 12, opacity: 0.7 }}>
                {DEB_ACTIVITIES.length} activities. About 5 minutes.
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
              onClick={fetchPaths}
            >
              {n === 0 && customActivities.length === 0 ? 'Select at least 1 →' : 'Show me my paths →'}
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
                  onClick={() => {
                    if (chosenPathsHaveFormats()) {
                      setScreen('refine_formats')
                    } else {
                      fetchRefinedPaths()
                    }
                  }}
                >
                  {chosenProjects.size === 0 ? 'Pick at least 1 →' : `Sharpen these paths (${chosenProjects.size}) →`}
                </button>
              </div>
            </>
          )}
        </div>
      </div>
    )
  }

  // ── FORMAT REFINEMENT (single screen, all chosen paths) ──
  if (screen === 'refine_formats') {
    const chosenList = aiProjects.filter((_, i) => chosenProjects.has(i))

    // Build data: for each path, find activities with sub-nodes
    const pathSections = chosenList.map(project => {
      const pathActivities = getPathActivities(project)
      const activitiesWithFormats = pathActivities.filter(a => getSubNodes(a.id).length > 0)
      return { project, activitiesWithFormats }
    }).filter(s => s.activitiesWithFormats.length > 0)

    // Note: if pathSections is empty, the onClick handler (Step 7)
    // already called fetchRefinedPaths() directly instead of navigating
    // here, so this screen never renders with zero sections.

    const toggleFormat = (activityId, fmtId) => {
      setFormatSelections(prev => {
        const existing = prev[activityId] || new Set()
        const next = new Set(existing)
        if (next.has(fmtId)) next.delete(fmtId)
        else next.add(fmtId)
        return { ...prev, [activityId]: next }
      })
    }

    const totalFormatsSelected = Object.values(formatSelections)
      .reduce((sum, s) => sum + (s?.size || 0), 0)

    return (
      <div className="cqf">
        <div className="cqf-container">
          <div className="cqf-select-header">
            <h2>Which formats specifically?</h2>
            <p>This helps us sharpen your paths. Tap the ones you love most.</p>
          </div>

          {pathSections.map(({ project, activitiesWithFormats }) => (
            <div key={project.name} style={{ marginBottom: 28 }}>
              <div style={{
                fontSize: '0.8rem',
                fontWeight: 700,
                textTransform: 'uppercase',
                letterSpacing: '0.05em',
                color: 'rgba(0,0,0,0.35)',
                marginBottom: 12,
                paddingBottom: 6,
                borderBottom: '1px solid rgba(0,0,0,0.06)',
              }}>
                {project.name}
              </div>

              {activitiesWithFormats.map(activity => {
                const subNodes = getSubNodes(activity.id)
                const selected = formatSelections[activity.id] || new Set()
                return (
                  <div key={activity.id} className="cqf-dd-section">
                    <div className="cqf-dd-q">{activity.label}</div>
                    <div className="cqf-dd-options">
                      {subNodes.map(sub => (
                        <div
                          key={sub.id}
                          className={`cqf-dd-chip ${selected.has(sub.id) ? 'selected' : ''}`}
                          onClick={() => toggleFormat(activity.id, sub.id)}
                        >
                          <div className="cqf-dd-chip-check">✓</div>
                          <span>{sub.label}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )
              })}
            </div>
          ))}

          <div className="cqf-fixed">
            <button className="cqf-cta cqf-cta-gold" onClick={fetchRefinedPaths}>
              {totalFormatsSelected === 0 ? 'Skip, show my paths →' : 'Sharpen my paths →'}
            </button>
            <button
              className="cqf-cta cqf-cta-secondary"
              onClick={() => setScreen('paths')}
            >
              ← Back
            </button>
          </div>
        </div>
      </div>
    )
  }

  // ── PROCESSING V2 ──
  if (screen === 'processing_v2') {
    return (
      <div className="cqf">
        <div className="cqf-container">
          <div className="cqf-processing">
            <div className="cqf-spinner" />
            <h2>Sharpening your paths...</h2>
            <p>Using your format preferences to make these more personal.</p>
          </div>
        </div>
      </div>
    )
  }

  // ── REFINED PATHS ──
  if (screen === 'refined_paths') {
    return (
      <div className="cqf">
        <div className="cqf-container">
          {refinedProjects && (
            <>
              <div className="cqf-select-header" style={{ marginTop: 20 }}>
                <h2>Your Life Paths</h2>
                <p>Refined based on exactly what you love.</p>
              </div>

              {refinedProjects.map((project, i) => (
                <div
                  key={i}
                  className="cqf-exp selected"
                  style={{ flexDirection: 'column', alignItems: 'flex-start', gap: 6, cursor: 'default' }}
                >
                  <span className="cqf-exp-name" style={{ fontWeight: 700 }}>{project.name}</span>
                  <span style={{ fontSize: '0.85rem', color: 'rgba(0,0,0,0.5)', lineHeight: 1.4 }}>
                    {project.description}
                  </span>
                  {project.draws_from && (
                    <span style={{ fontSize: '0.75rem', color: 'rgba(0,0,0,0.3)', marginTop: 2 }}>
                      Draws from: {project.draws_from}
                    </span>
                  )}
                </div>
              ))}

              <div className="cqf-fixed">
                <button
                  className="cqf-cta cqf-cta-gold"
                  onClick={() => setScreen('cta')}
                >
                  Get started with these →
                </button>
                <button
                  className="cqf-cta cqf-cta-secondary"
                  onClick={() => setScreen(chosenPathsHaveFormats() ? 'refine_formats' : 'paths')}
                >
                  ← Change formats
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
                href="https://pressplay.nichuzz.com/get-started"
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
                  clearProgress()
                  setScreen('landing')
                  setGameResults(null)
                  setSelectedIds(new Set())
                  setAiProjects(null)
                  setAiError(null)
                  setChosenProjects(new Set())
                  setFormatSelections({})
                  setRefinedProjects(null)
                  setReviewMap({})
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

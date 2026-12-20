// src/components/game/LiveWellCheckin.jsx
import { useState, useEffect, useRef, useCallback } from 'react'
import { saveBranchCheckin, batchSaveBranchCheckins, fetchTodayCheckins, fetchYesterdayCheckins, fetchWeekCheckins, fetchMonthCheckins } from '../../lib/branchCheckinService'
import { hapticLight } from '../../lib/haptics'
import ReceiptScanner from './ReceiptScanner'
import './LiveWellCheckin.css'

const PLAY_ACTIVITIES = ['Sport or dance', 'Games with people', 'Made something', 'Long conversation', 'Nap']
const CONSUMPTION_ACTIVITIES = ['Streaming', 'Scrolling', 'Gaming alone', 'Drinking']

function daysAgoStr(n) {
  const d = new Date()
  d.setDate(d.getDate() - n)
  return d.toISOString().split('T')[0]
}

function isInRange(branch, value, rawData) {
  if (value === null || value === undefined) return null
  if (branch === 'sleep') return rawData?.rested === true // rested is the signal, not hours
  if (branch === 'leisure') return value > 50 // play > consumption
  if (branch === 'nourishment') return value >= 40 // existing dot UI has no neutral state; < 40 = bad, >= 40 = good. Score number coloring (green/amber/red) provides finer distinction.
  return null // movement, bonds: no threshold yet, show neutral
}

function pearson(pairs) {
  const n = pairs.length
  let sumX = 0, sumY = 0, sumXY = 0, sumX2 = 0, sumY2 = 0
  for (const [x, y] of pairs) {
    sumX += x; sumY += y; sumXY += x * y; sumX2 += x * x; sumY2 += y * y
  }
  const num = n * sumXY - sumX * sumY
  const den = Math.sqrt((n * sumX2 - sumX * sumX) * (n * sumY2 - sumY * sumY))
  return den === 0 ? 0 : num / den
}

function computeInsights(data) {
  const days = [...new Set(data.map(d => d.checkin_date))]
  if (days.length < 14) return []

  const insights = []
  const branches = ['movement', 'sleep', 'bonds', 'leisure']

  const dayMap = {}
  for (const d of data) {
    if (!dayMap[d.checkin_date]) dayMap[d.checkin_date] = {}
    dayMap[d.checkin_date][d.branch] = d.value
  }

  // Pairwise correlation
  for (let i = 0; i < branches.length; i++) {
    for (let j = i + 1; j < branches.length; j++) {
      const a = branches[i], b = branches[j]
      const pairs = days
        .filter(d => dayMap[d]?.[a] != null && dayMap[d]?.[b] != null)
        .map(d => [dayMap[d][a], dayMap[d][b]])
      if (pairs.length < 10) continue

      const r = pearson(pairs)
      if (Math.abs(r) > 0.3) {
        const aName = a.charAt(0).toUpperCase() + a.slice(1)
        const bName = b.charAt(0).toUpperCase() + b.slice(1)
        if (r > 0) {
          insights.push(`On days you have more ${aName}, your ${bName} tends to be higher too.`)
        } else {
          insights.push(`On days you have more ${aName}, your ${bName} tends to drop.`)
        }
      }
    }
  }

  // Weekday vs weekend patterns
  for (const branch of branches) {
    const weekday = [], weekend = []
    for (const day of days) {
      const v = dayMap[day]?.[branch]
      if (v == null) continue
      const dow = new Date(day).getDay()
      if (dow === 0 || dow === 6) weekend.push(v)
      else weekday.push(v)
    }
    if (weekday.length < 5 || weekend.length < 2) continue
    const wdAvg = weekday.reduce((s, v) => s + v, 0) / weekday.length
    const weAvg = weekend.reduce((s, v) => s + v, 0) / weekend.length
    const delta = Math.abs(wdAvg - weAvg)
    const max = Math.max(wdAvg, weAvg) || 1
    if (delta / max > 0.2) {
      const name = branch.charAt(0).toUpperCase() + branch.slice(1)
      if (wdAvg > weAvg) {
        insights.push(`Your ${name} is higher on weekdays than weekends.`)
      } else {
        insights.push(`Your ${name} is higher on weekends than weekdays.`)
      }
    }
  }

  return insights.slice(0, 2)
}

export default function LiveWellCheckin({ userId }) {
  const [movement, setMovement] = useState(50)
  const [sleepRested, setSleepRested] = useState(null)
  const [sleepHours, setSleepHours] = useState(7)
  const [bonds, setBonds] = useState(2)
  const [leisureActivities, setLeisureActivities] = useState({})
  const [hasCheckedInToday, setHasCheckedInToday] = useState(false)
  const [yesterdayData, setYesterdayData] = useState(null)
  const [weekData, setWeekData] = useState([])
  const [loading, setLoading] = useState(true)
  const [glowBranch, setGlowBranch] = useState(null)
  const [insights, setInsights] = useState([])
  const saveTimers = useRef({})
  const mountedRef = useRef(true)

  // Cleanup pending debounce timers + mark unmounted
  useEffect(() => {
    mountedRef.current = true
    return () => {
      mountedRef.current = false
      Object.values(saveTimers.current).forEach(clearTimeout)
    }
  }, [])

  // Load existing data on mount
  useEffect(() => {
    if (!userId) return
    async function load() {
      const [today, yesterday, week] = await Promise.all([
        fetchTodayCheckins(userId),
        fetchYesterdayCheckins(userId),
        fetchWeekCheckins(userId),
      ])
      setYesterdayData(yesterday)
      setWeekData(week)
      setHasCheckedInToday(today.length > 0)

      // Only compute insights weekly (recalculate weekly, not on every render)
      const INSIGHTS_KEY = `checkin-insights-${userId}`
      const INSIGHTS_TTL = 7 * 24 * 60 * 60 * 1000 // 7 days
      const cached = localStorage.getItem(INSIGHTS_KEY)
      let cachedInsights = null
      if (cached) {
        try {
          const parsed = JSON.parse(cached)
          if (Date.now() - parsed.ts < INSIGHTS_TTL) {
            cachedInsights = parsed.insights
          }
        } catch {}
      }

      if (cachedInsights) {
        setInsights(cachedInsights)
      } else {
        const monthData = await fetchMonthCheckins(userId)
        const result = computeInsights(monthData)
        setInsights(result)
        try { localStorage.setItem(INSIGHTS_KEY, JSON.stringify({ ts: Date.now(), insights: result })) } catch {}
      }

      for (const c of today) {
        if (c.branch === 'movement') setMovement(c.value ?? 50)
        if (c.branch === 'sleep') {
          setSleepRested(c.raw_data?.rested ?? null)
          setSleepHours(c.raw_data?.hours ?? 7)
        }
        if (c.branch === 'bonds') setBonds(c.value ?? 2)
        if (c.branch === 'leisure' && c.raw_data?.activities) {
          setLeisureActivities(c.raw_data.activities)
        }
      }
      setLoading(false)
    }
    load()
  }, [userId])

  // Debounced save per branch
  const debouncedSave = useCallback((branch, value, rawData) => {
    clearTimeout(saveTimers.current[branch])
    saveTimers.current[branch] = setTimeout(async () => {
      await saveBranchCheckin(userId, branch, value, rawData)
      if (!mountedRef.current) return
      hapticLight()
      setGlowBranch(branch)
      setTimeout(() => { if (mountedRef.current) setGlowBranch(null) }, 600)
      setHasCheckedInToday(true)
    }, 500)
  }, [userId])

  // Leisure helpers
  function getLeisureScore() {
    let play = 0
    let consumption = 0
    for (const [name, count] of Object.entries(leisureActivities)) {
      if (!count) continue
      if (PLAY_ACTIVITIES.includes(name)) play += count
      if (CONSUMPTION_ACTIVITIES.includes(name)) consumption += count
    }
    const total = play + consumption
    return { play, consumption, total }
  }

  function toggleActivity(name) {
    const current = leisureActivities[name] ?? 0
    const next = current >= 2 ? 0 : current + 1
    const updated = { ...leisureActivities, [name]: next }
    setLeisureActivities(updated)
    // Compute score and save outside the updater
    let play = 0
    let consumption = 0
    for (const [n, count] of Object.entries(updated)) {
      if (!count) continue
      if (PLAY_ACTIVITIES.includes(n)) play += count
      if (CONSUMPTION_ACTIVITIES.includes(n)) consumption += count
    }
    const score = play > 0 || consumption > 0
      ? Math.round((play / (play + consumption)) * 100)
      : 0
    debouncedSave('leisure', score, { play, consumption, activities: updated })
  }

  // "Same as yesterday" copies all branches in one batch
  async function copyYesterday() {
    if (!yesterdayData?.length) return
    const entries = yesterdayData
      .filter(c => ['movement', 'sleep', 'bonds', 'leisure'].includes(c.branch))
      .map(c => ({ branch: c.branch, value: c.value, rawData: c.raw_data }))
    await batchSaveBranchCheckins(userId, entries)
    // Restore state from yesterday
    for (const c of yesterdayData) {
      if (c.branch === 'movement') setMovement(c.value ?? 50)
      if (c.branch === 'sleep') {
        setSleepRested(c.raw_data?.rested ?? null)
        setSleepHours(c.raw_data?.hours ?? 7)
      }
      if (c.branch === 'bonds') setBonds(c.value ?? 2)
      if (c.branch === 'leisure' && c.raw_data?.activities) {
        setLeisureActivities(c.raw_data.activities)
      }
    }
    hapticLight()
    setHasCheckedInToday(true)
  }

  // Sleep value: proportional (hours-based), not binary. raw_data stores both signals.
  function sleepValue(rested, hours) {
    return rested ? Math.round((hours / 11) * 100) : 0
  }

  function renderLeisure() {
    const { play, consumption, total } = getLeisureScore()
    const score = total > 0 ? Math.round((play / total) * 100) : 0
    return (
      <div className="game-checkin-section" key="leisure">
        <div className={`game-checkin-section-header${glowBranch === 'leisure' ? ' glow' : ''}`}>
          Leisure
        </div>
        <div className="game-checkin-question">What did you do with your free time?</div>
        <div className="game-checkin-chip-label">Play and rest</div>
        <div className="game-checkin-chips">
          {PLAY_ACTIVITIES.map(name => {
            const count = leisureActivities[name] ?? 0
            return (
              <button
                key={name}
                className={`game-checkin-chip${count > 0 ? ' play-active' : ''}`}
                onClick={() => toggleActivity(name)}
              >
                {name}{count === 2 ? ' ×2' : ''}
              </button>
            )
          })}
        </div>
        <div className="game-checkin-chip-label">Consumption</div>
        <div className="game-checkin-chips">
          {CONSUMPTION_ACTIVITIES.map(name => {
            const count = leisureActivities[name] ?? 0
            return (
              <button
                key={name}
                className={`game-checkin-chip${count > 0 ? ' consumption-active' : ''}`}
                onClick={() => toggleActivity(name)}
              >
                {name}{count === 2 ? ' ×2' : ''}
              </button>
            )
          })}
        </div>
        <div className="game-checkin-reading">
          Play {play}, Consumption {consumption} (Score: {score})
        </div>
      </div>
    )
  }

  // Time-of-day ordering
  const isMorning = new Date().getHours() < 12

  function renderMovement() {
    return (
      <div className="game-checkin-section" key="movement">
        <div className={`game-checkin-section-header${glowBranch === 'movement' ? ' glow' : ''}`}>
          Movement
        </div>
        <div className="game-checkin-question">Was your body moving, or held in one position?</div>
        <input
          type="range" className="game-checkin-slider"
          min="0" max="100" step="1" value={movement}
          onChange={e => { const v = Number(e.target.value); setMovement(v); debouncedSave('movement', v, null) }}
        />
        <div className="game-checkin-slider-ends">
          <span>Mostly one position</span><span>Mostly moving</span>
        </div>
        <div className="game-checkin-reading">
          Reading: {Math.round(movement)}
          {movement < 40 ? ' (mostly held still)' : movement < 70 ? ' (mixed)' : ' (mostly moving)'}
        </div>
      </div>
    )
  }

  function renderSleep() {
    return (
      <div className="game-checkin-section" key="sleep">
        <div className={`game-checkin-section-header${glowBranch === 'sleep' ? ' glow' : ''}`}>
          Sleep
        </div>
        <div className="game-checkin-question">Did you wake rested, without an alarm?</div>
        <div className="game-checkin-toggle-row">
          <button
            className={`game-checkin-toggle-btn${sleepRested === true ? ' active' : ''}`}
            onClick={() => { setSleepRested(true); debouncedSave('sleep', sleepValue(true, sleepHours), { rested: true, hours: sleepHours }) }}
          >Yes</button>
          <button
            className={`game-checkin-toggle-btn${sleepRested === false ? ' active' : ''}`}
            onClick={() => { setSleepRested(false); debouncedSave('sleep', sleepValue(false, sleepHours), { rested: false, hours: sleepHours }) }}
          >No</button>
        </div>
        <div className="game-checkin-question">Hours slept</div>
        <div style={{ position: 'relative' }}>
          <input
            type="range" className="game-checkin-slider"
            min="0" max="11" step="0.5" value={sleepHours}
            onChange={e => {
              const v = Number(e.target.value); setSleepHours(v)
              if (sleepRested !== null) debouncedSave('sleep', sleepValue(sleepRested, v), { rested: sleepRested, hours: v })
            }}
          />
          <div className="game-checkin-sleep-green" />
        </div>
        <div className="game-checkin-sleep-band">
          <span>0</span><span>6 to 8</span><span>11</span>
        </div>
        <div className="game-checkin-reading">{sleepHours} hours</div>
      </div>
    )
  }

  function renderBonds() {
    return (
      <div className="game-checkin-section" key="bonds">
        <div className={`game-checkin-section-header${glowBranch === 'bonds' ? ' glow' : ''}`}>
          Bonds
        </div>
        <div className="game-checkin-question">Hours of real time, in person, with people you know</div>
        <input
          type="range" className="game-checkin-slider"
          min="0" max="8" step="0.5" value={bonds}
          onChange={e => { const v = Number(e.target.value); setBonds(v); debouncedSave('bonds', v, null) }}
        />
        <div className="game-checkin-slider-ends">
          <span>0</span><span>8 or more</span>
        </div>
        <div className="game-checkin-reading">
          {bonds >= 8 ? '8 or more' : String(bonds)} hours today
        </div>
      </div>
    )
  }

  if (loading) {
    return <div className="game-checkin"><div style={{ padding: 24, textAlign: 'center', color: 'var(--text-muted)' }}>Loading...</div></div>
  }

  const sections = isMorning
    ? [renderSleep, renderMovement, renderBonds, renderLeisure]
    : [renderMovement, renderBonds, renderSleep, renderLeisure]

  // History strip data
  const historyDays = Array.from({ length: 7 }, (_, i) => daysAgoStr(6 - i))
  const historyRows = [
    { key: 'movement',    label: 'M' },
    { key: 'nourishment', label: 'N' },
    { key: 'sleep',       label: 'S' },
    { key: 'bonds',       label: 'B' },
    { key: 'leisure',     label: 'L' },
  ]

  return (
    <div className="game-checkin">
      {!hasCheckedInToday && yesterdayData && yesterdayData.length > 0 && (
        <button className="game-checkin-same-btn" onClick={copyYesterday}>Same as yesterday</button>
      )}
      {sections.map(fn => fn())}
      <div className="game-checkin-section" key="nourishment">
        <div className={`game-checkin-section-header${glowBranch === 'nourishment' ? ' glow' : ''}`}>
          Nourishment
        </div>
        <ReceiptScanner
          userId={userId}
          onScoreChange={() => {
            setGlowBranch('nourishment')
            setTimeout(() => { if (mountedRef.current) setGlowBranch(null) }, 600)
            setHasCheckedInToday(true)
          }}
        />
      </div>
      <div className="game-checkin-history">
        <div className="game-checkin-history-title">This week</div>
        {historyRows.map(({ key, label }) => (
          <div className="game-checkin-history-row" key={key}>
            <div className="game-checkin-history-label">{label}</div>
            {historyDays.map(day => {
              const entry = weekData.find(c => c.branch === key && c.checkin_date === day)
              let dotClass = 'empty'
              if (entry) {
                const inRange = isInRange(key, entry.value, entry.raw_data)
                if (inRange === null) dotClass = 'filled-good'
                else if (inRange) dotClass = 'filled-good'
                else dotClass = 'filled-bad'
              }
              return (
                <div key={day} className={`game-checkin-dot ${dotClass}`} />
              )
            })}
          </div>
        ))}
      </div>
      {insights.length > 0 && (
        <div className="game-checkin-section" style={{ marginTop: 12 }}>
          <div className="game-checkin-section-header">Patterns</div>
          {insights.map((text, i) => (
            <div key={i} className="game-checkin-reading">{text}</div>
          ))}
        </div>
      )}
    </div>
  )
}

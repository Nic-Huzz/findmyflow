// src/components/game/LiveWellCheckin.jsx
import { useState, useEffect, useRef, useCallback } from 'react'
import { saveBranchCheckin, batchSaveBranchCheckins, fetchTodayCheckins, fetchYesterdayCheckins, fetchWeekCheckins } from '../../lib/branchCheckinService'
import { hapticLight } from '../../lib/haptics'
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
  return null // movement, bonds: no threshold yet, show neutral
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
  const saveTimers = useRef({})

  // Cleanup pending debounce timers on unmount
  useEffect(() => {
    return () => Object.values(saveTimers.current).forEach(clearTimeout)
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
      hapticLight()
      setGlowBranch(branch)
      setTimeout(() => setGlowBranch(null), 600)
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
    setLeisureActivities(prev => {
      const current = prev[name] ?? 0
      const next = current >= 2 ? 0 : current + 1
      const updated = { ...prev, [name]: next }
      // Compute score from updated state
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
      return updated
    })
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
    { key: 'movement', label: 'M' },
    { key: 'sleep',    label: 'S' },
    { key: 'bonds',    label: 'B' },
    { key: 'leisure',  label: 'L' },
  ]

  return (
    <div className="game-checkin">
      {!hasCheckedInToday && yesterdayData && yesterdayData.length > 0 && (
        <button className="game-checkin-same-btn" onClick={copyYesterday}>Same as yesterday</button>
      )}
      {sections.map(fn => fn())}
      <div className="game-checkin-placeholder">Scan a receipt to score your food (coming soon)</div>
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
    </div>
  )
}

// src/components/game/LiveWellCheckin.jsx
import { useState, useEffect, useRef, useCallback } from 'react'
import { saveBranchCheckin, batchSaveBranchCheckins, fetchTodayCheckins, fetchYesterdayCheckins } from '../../lib/branchCheckinService'
import { hapticLight } from '../../lib/haptics'
import './LiveWellCheckin.css'

export default function LiveWellCheckin({ userId }) {
  const [movement, setMovement] = useState(50)
  const [sleepRested, setSleepRested] = useState(null)
  const [sleepHours, setSleepHours] = useState(7)
  const [bonds, setBonds] = useState(2)
  const [hasCheckedInToday, setHasCheckedInToday] = useState(false)
  const [yesterdayData, setYesterdayData] = useState(null)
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
      const [today, yesterday] = await Promise.all([
        fetchTodayCheckins(userId),
        fetchYesterdayCheckins(userId),
      ])
      setYesterdayData(yesterday)
      setHasCheckedInToday(today.length > 0)
      for (const c of today) {
        if (c.branch === 'movement') setMovement(c.value ?? 50)
        if (c.branch === 'sleep') {
          setSleepRested(c.raw_data?.rested ?? null)
          setSleepHours(c.raw_data?.hours ?? 7)
        }
        if (c.branch === 'bonds') setBonds(c.value ?? 2)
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

  // "Same as yesterday" copies all branches in one batch
  async function copyYesterday() {
    if (!yesterdayData?.length) return
    const entries = yesterdayData
      .filter(c => ['movement', 'sleep', 'bonds'].includes(c.branch))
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
    }
    hapticLight()
    setHasCheckedInToday(true)
  }

  // Sleep value: proportional (hours-based), not binary. raw_data stores both signals.
  function sleepValue(rested, hours) {
    return rested ? Math.round((hours / 11) * 100) : 0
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
    ? [renderSleep, renderMovement, renderBonds]
    : [renderMovement, renderBonds, renderSleep]

  return (
    <div className="game-checkin">
      {!hasCheckedInToday && yesterdayData && yesterdayData.length > 0 && (
        <button className="game-checkin-same-btn" onClick={copyYesterday}>Same as yesterday</button>
      )}
      {sections.map(fn => fn())}
      <div className="game-checkin-placeholder">Scan a receipt to score your food (coming soon)</div>
    </div>
  )
}

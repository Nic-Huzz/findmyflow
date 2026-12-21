import { useState, useEffect } from 'react'
import { supabase } from '../../lib/supabaseClient'
import { getWeekStartLocal } from '../../lib/dateUtils'
import { hapticLight, hapticSuccess } from '../../lib/haptics'
import { REGULATION_EXERCISES } from '../../lib/nervousSystemConstants'
import PatternInterruptFlow from '../PatternInterruptFlow'
import ADACFlow from '../ADACFlow'
import RegulationCard from '../RegulationCard'

const DRAIN_CATEGORIES = [
  { id: 'drain_work', label: 'Work', icon: '\u{1F4BC}' },
  { id: 'drain_people', label: 'People', icon: '\u{1F464}' },
  { id: 'drain_environment', label: 'Environment', icon: '\u{1F3E0}' },
  { id: 'drain_content', label: 'Content', icon: '\u{1F4F1}' },
  { id: 'drain_commitment', label: 'Commitment', icon: '\u{1F4CB}' },
]

const STALL_CATEGORIES = [
  { id: 'stall_work', label: 'Work', icon: '\u{1F4BC}' },
  { id: 'stall_people', label: 'People', icon: '\u{1F464}' },
  { id: 'stall_environment', label: 'Environment', icon: '\u{1F3E0}' },
  { id: 'stall_content', label: 'Content', icon: '\u{1F4F1}' },
  { id: 'stall_commitment', label: 'Commitment', icon: '\u{1F4CB}' },
]

const VOICES_BY_STATE = {
  sympathetic: [
    { id: 'controller', name: 'Controller', icon: '\u{1F9F1}' },
    { id: 'ghost', name: 'Ghost', icon: '\u{1F47B}' },
    { id: 'people_pleaser', name: 'People Pleaser', icon: '\u{1FA9E}' },
    { id: 'chameleon', name: 'Chameleon', icon: '\u{1F98E}' },
  ],
  dorsal: [
    { id: 'auto_pilot', name: 'Auto-Pilot', icon: '\u{1F916}' },
    { id: 'perfectionist', name: 'Perfectionist', icon: '\u{1F3AF}' },
    { id: 'people_pleaser', name: 'People Pleaser', icon: '\u{1FA9E}' },
    { id: 'chameleon', name: 'Chameleon', icon: '\u{1F98E}' },
  ],
}

function isToday(dateStr) {
  if (!dateStr) return false
  return new Date(dateStr).toLocaleDateString('en-CA') === new Date().toLocaleDateString('en-CA')
}

function formatRecoveryTime(start, end) {
  if (!start || !end) return ''
  const mins = Math.round((new Date(end) - new Date(start)) / 60000)
  if (mins < 60) return `${mins}m`
  return `${Math.round(mins / 60)}h`
}

export default function RegulateDrainStalls({ userId, onComplete }) {
  // Drain state
  const [drainCategory, setDrainCategory] = useState(null)
  const [drainNote, setDrainNote] = useState('')
  const [drainState, setDrainState] = useState(null)
  const [savingDrain, setSavingDrain] = useState(false)
  const [recentDrains, setRecentDrains] = useState([])

  // Stall state
  const [stallCategory, setStallCategory] = useState(null)
  const [stallNote, setStallNote] = useState('')
  const [stallState, setStallState] = useState(null)
  const [stallVoice, setStallVoice] = useState(null)
  const [savingStall, setSavingStall] = useState(false)
  const [recentStalls, setRecentStalls] = useState([])

  // Regulation overlay
  const [regulationState, setRegulationState] = useState(null)
  const [regulationVoice, setRegulationVoice] = useState(null)
  const [regulationCheckinId, setRegulationCheckinId] = useState(null)
  const [regulationType, setRegulationType] = useState(null)
  const [regulationFlowDone, setRegulationFlowDone] = useState(false)

  // Recovery
  const [recoveryItem, setRecoveryItem] = useState(null)
  const [recoveryActivities, setRecoveryActivities] = useState([])
  const [recoveryOther, setRecoveryOther] = useState('')
  const [recoveryMinutes, setRecoveryMinutes] = useState('')
  const [savingRecovery, setSavingRecovery] = useState(false)

  // Load recent drains + stalls
  useEffect(() => {
    if (!userId) return
    Promise.all([
      supabase
        .from('nervous_system_checkins')
        .select('id, source_quest_id, after_state, drain_note, created_at, recovered_at')
        .eq('user_id', userId)
        .eq('checkin_type', 'drain')
        .gte('created_at', getWeekStartLocal())
        .order('created_at', { ascending: false }),
      supabase
        .from('nervous_system_checkins')
        .select('id, source_quest_id, after_state, drain_note, protective_voice, created_at, recovered_at')
        .eq('user_id', userId)
        .eq('checkin_type', 'stall')
        .gte('created_at', getWeekStartLocal())
        .order('created_at', { ascending: false }),
    ]).then(([{ data: drainData }, { data: stallData }]) => {
      setRecentDrains(drainData || [])
      setRecentStalls(stallData || [])
    })
  }, [userId])

  const closeRegulation = () => {
    setRegulationState(null)
    setRegulationVoice(null)
    setRegulationCheckinId(null)
    setRegulationType(null)
    setRegulationFlowDone(false)
  }

  const handleSaveDrain = async () => {
    if (!drainCategory || !drainState || savingDrain) return
    setSavingDrain(true)
    const savedState = drainState

    try {
      const { data: insertedRow, error } = await supabase.from('nervous_system_checkins').insert({
        user_id: userId,
        before_state: null,
        after_state: drainState,
        checkin_type: 'drain',
        source_quest_id: drainCategory,
        drain_note: drainNote.trim() || null,
      }).select().single()

      if (error) throw error

      hapticSuccess()
      setDrainCategory(null)
      setDrainNote('')
      setDrainState(null)
      setRecentDrains(prev => [insertedRow, ...prev])
      setRegulationState(savedState)
      setRegulationCheckinId(insertedRow.id)
      setRegulationType('drain')
      onComplete()
    } catch (err) {
      console.error('Drain save error:', err)
    } finally {
      setSavingDrain(false)
    }
  }

  const handleSaveStall = async () => {
    if (!stallCategory || !stallState || !stallVoice || savingStall) return
    setSavingStall(true)
    const savedState = stallState
    const savedVoice = stallVoice

    try {
      const { data: insertedRow, error } = await supabase.from('nervous_system_checkins').insert({
        user_id: userId,
        before_state: null,
        after_state: stallState,
        checkin_type: 'stall',
        source_quest_id: stallCategory,
        drain_note: stallNote.trim() || null,
        protective_voice: stallVoice,
      }).select().single()

      if (error) throw error

      hapticSuccess()
      setStallCategory(null)
      setStallNote('')
      setStallState(null)
      setStallVoice(null)
      setRecentStalls(prev => [insertedRow, ...prev])
      setRegulationState(savedState)
      setRegulationVoice(savedVoice)
      setRegulationCheckinId(insertedRow.id)
      setRegulationType('stall')
      onComplete()
    } catch (err) {
      console.error('Stall save error:', err)
    } finally {
      setSavingStall(false)
    }
  }

  const handleSaveRecovery = async () => {
    if (savingRecovery || !recoveryItem) return
    setSavingRecovery(true)
    try {
      // Re-fetch current drain_note (regulation flow may have appended [adac]/[rescript] data)
      const { data: row } = await supabase
        .from('nervous_system_checkins')
        .select('drain_note')
        .eq('id', recoveryItem.id)
        .single()
      const currentNote = row?.drain_note || recoveryItem.drain_note

      await supabase
        .from('nervous_system_checkins')
        .update({
          recovered_at: new Date().toISOString(),
          drain_note: [
            currentNote,
            recoveryMinutes ? `[recovery] ${recoveryMinutes}m` : null,
            recoveryActivities.length ? `[activities] ${recoveryActivities.join(', ')}` : null,
            recoveryOther.trim() ? `[other] ${recoveryOther.trim()}` : null,
          ].filter(Boolean).join('\n'),
        })
        .eq('id', recoveryItem.id)

      hapticSuccess()
      const type = recoveryItem.checkin_type || 'drain'
      const setter = type === 'stall' ? setRecentStalls : setRecentDrains
      setter(prev => prev.map(item =>
        item.id === recoveryItem.id ? { ...item, recovered_at: new Date().toISOString() } : item
      ))
    } catch (err) {
      console.error('Recovery save error:', err)
    } finally {
      setRecoveryItem(null)
      setRecoveryActivities([])
      setRecoveryOther('')
      setRecoveryMinutes('')
      setSavingRecovery(false)
    }
  }

  function renderDrainStallList(items, type) {
    const categories = type === 'stall' ? STALL_CATEGORIES : DRAIN_CATEGORIES
    return items.slice(0, 3).map((item, i) => {
      const cat = categories.find(c => c.id === item.source_quest_id)
      return (
        <div key={item.id || i} className="game-regulate-drain-item">
          <span className="game-regulate-drain-item-icon">{cat?.icon || '\u26A1'}</span>
          <div className="game-regulate-drain-item-body">
            <span className="game-regulate-drain-item-cat">
              {cat?.label || type}{item.protective_voice ? ` \u00B7 ${item.protective_voice}` : ''}
            </span>
            {item.drain_note && !item.drain_note.startsWith('[rescript]') && (
              <span className="game-regulate-drain-item-note">{item.drain_note.split('\n')[0].slice(0, 60)}</span>
            )}
          </div>
          <span className="game-regulate-drain-item-state">
            {item.after_state === 'dorsal' ? '\u{1F636}' : '\u{1F62C}'}
          </span>
          {item.recovered_at ? (
            <span className="game-regulate-recovered-badge">{'\u2713'} {formatRecoveryTime(item.created_at, item.recovered_at)}</span>
          ) : item.id && isToday(item.created_at) ? (
            <button className="game-regulate-recover-btn"
              onClick={e => { e.stopPropagation(); hapticLight(); setRecoveryItem({ ...item, checkin_type: type }) }}>
              Recovered?
            </button>
          ) : null}
        </div>
      )
    })
  }

  return (
    <>
      {/* Stalls */}
      <div className="game-regulate-section">
        <div className="game-regulate-section-header">
          <span>{'\u{1F9CA}'}</span> Stalls
        </div>
        <p style={{ fontSize: 12, color: 'var(--text-muted)', margin: '0 0 10px' }}>Where did your protective voice win?</p>
        <div className="game-regulate-drain-form">
          <div className="game-regulate-drain-categories">
            {STALL_CATEGORIES.map(cat => (
              <button
                key={cat.id}
                className={`game-regulate-drain-cat-btn ${stallCategory === cat.id ? 'selected' : ''}`}
                onClick={() => { hapticLight(); setStallCategory(stallCategory === cat.id ? null : cat.id) }}
              >
                <span>{cat.icon}</span>
                <span>{cat.label}</span>
              </button>
            ))}
          </div>
          {stallCategory && (
            <input type="text" className="game-regulate-drain-note" placeholder="What happened? (optional)"
              value={stallNote} onChange={e => setStallNote(e.target.value)} />
          )}
          {stallCategory && (
            <div>
              <span className="game-regulate-state-label">How did it leave you?</span>
              <div className="game-regulate-state-buttons">
                <button className={`game-regulate-state-btn ${stallState === 'sympathetic' ? 'selected activated' : ''}`}
                  onClick={() => { setStallState('sympathetic'); setStallVoice(null) }}>
                  <span>{'\u{1F62C}'}</span> Activated
                </button>
                <button className={`game-regulate-state-btn ${stallState === 'dorsal' ? 'selected shutdown' : ''}`}
                  onClick={() => { setStallState('dorsal'); setStallVoice(null) }}>
                  <span>{'\u{1F636}'}</span> Shutdown
                </button>
              </div>
            </div>
          )}
          {stallState && (
            <div>
              <span className="game-regulate-state-label">Which voice showed up?</span>
              <div className="game-regulate-voice-buttons">
                {VOICES_BY_STATE[stallState].map(v => (
                  <button key={v.id} className={`game-regulate-voice-btn ${stallVoice === v.id ? 'selected' : ''}`}
                    onClick={() => { hapticLight(); setStallVoice(v.id) }}>
                    <span>{v.icon}</span> {v.name}
                  </button>
                ))}
              </div>
            </div>
          )}
          {stallCategory && (
            <div className="game-regulate-drain-actions">
              <button className="game-regulate-drain-save"
                disabled={!stallCategory || !stallState || !stallVoice || savingStall}
                onClick={handleSaveStall}>
                {savingStall ? 'Saving...' : 'Log Stall'}
              </button>
            </div>
          )}
        </div>
        {recentStalls.length > 0 && (
          <div className="game-regulate-drain-list">
            {renderDrainStallList(recentStalls, 'stall')}
          </div>
        )}
      </div>

      {/* Drains */}
      <div className="game-regulate-section">
        <div className="game-regulate-section-header">
          <span>{'\u26A1'}</span> Drains
        </div>
        <p style={{ fontSize: 12, color: 'var(--text-muted)', margin: '0 0 10px' }}>What is depleting your energy?</p>
        <div className="game-regulate-drain-form">
          <div className="game-regulate-drain-categories">
            {DRAIN_CATEGORIES.map(cat => (
              <button
                key={cat.id}
                className={`game-regulate-drain-cat-btn ${drainCategory === cat.id ? 'selected' : ''}`}
                onClick={() => { hapticLight(); setDrainCategory(drainCategory === cat.id ? null : cat.id) }}
              >
                <span>{cat.icon}</span>
                <span>{cat.label}</span>
              </button>
            ))}
          </div>
          {drainCategory && (
            <input type="text" className="game-regulate-drain-note" placeholder="What drained you? (optional)"
              value={drainNote} onChange={e => setDrainNote(e.target.value)} />
          )}
          {drainCategory && (
            <div>
              <span className="game-regulate-state-label">How did it leave you?</span>
              <div className="game-regulate-state-buttons">
                <button className={`game-regulate-state-btn ${drainState === 'sympathetic' ? 'selected activated' : ''}`}
                  onClick={() => setDrainState('sympathetic')}>
                  <span>{'\u{1F62C}'}</span> Activated
                </button>
                <button className={`game-regulate-state-btn ${drainState === 'dorsal' ? 'selected shutdown' : ''}`}
                  onClick={() => setDrainState('dorsal')}>
                  <span>{'\u{1F636}'}</span> Shutdown
                </button>
              </div>
            </div>
          )}
          {drainCategory && (
            <div className="game-regulate-drain-actions">
              <button className="game-regulate-drain-save"
                disabled={!drainCategory || !drainState || savingDrain}
                onClick={handleSaveDrain}>
                {savingDrain ? 'Saving...' : 'Log Drain'}
              </button>
            </div>
          )}
        </div>
        {recentDrains.length > 0 && (
          <div className="game-regulate-drain-list">
            {renderDrainStallList(recentDrains, 'drain')}
          </div>
        )}
      </div>

      {/* Regulation overlay */}
      {regulationState && (
        <div className="game-regulate-info-overlay" onClick={closeRegulation}>
          <div className="game-regulate-info-modal" onClick={e => e.stopPropagation()}>
            {regulationType === 'stall' && regulationVoice && (
              <PatternInterruptFlow
                voice={regulationVoice}
                userId={userId}
                onComplete={async (rescriptText) => {
                  if (regulationCheckinId && rescriptText) {
                    const { data: row } = await supabase
                      .from('nervous_system_checkins')
                      .select('drain_note')
                      .eq('id', regulationCheckinId)
                      .single()
                    const existingNote = row?.drain_note || ''
                    const newNote = existingNote
                      ? `${existingNote}\n[rescript] ${rescriptText}`
                      : `[rescript] ${rescriptText}`
                    await supabase
                      .from('nervous_system_checkins')
                      .update({ drain_note: newNote })
                      .eq('id', regulationCheckinId)
                  }
                  try {
                    await supabase.rpc('increment_scores', {
                      p_user_id: userId,
                      p_project_id: null,
                      p_category: 'healing',
                      p_points: 3,
                      p_week_start: getWeekStartLocal(),
                    })
                  } catch (_) { /* scoring is non-critical */ }
                  onComplete()
                  setRegulationFlowDone(true)
                  setRegulationVoice(null)
                  setRegulationType(null)
                }}
                onSkip={() => { setRegulationVoice(null); setRegulationType(null) }}
              />
            )}
            {regulationType === 'drain' && (
              <ADACFlow
                userId={userId}
                onComplete={async (feeling, anchor) => {
                  if (regulationCheckinId) {
                    const { data: row } = await supabase
                      .from('nervous_system_checkins')
                      .select('drain_note')
                      .eq('id', regulationCheckinId)
                      .single()
                    const existingNote = row?.drain_note || ''
                    const adacNote = `[adac] feeling: ${feeling}, anchor: ${anchor}`
                    const newNote = existingNote
                      ? `${existingNote}\n${adacNote}`
                      : adacNote
                    await supabase
                      .from('nervous_system_checkins')
                      .update({ drain_note: newNote })
                      .eq('id', regulationCheckinId)
                  }
                  try {
                    await supabase.rpc('increment_scores', {
                      p_user_id: userId,
                      p_project_id: null,
                      p_category: 'healing',
                      p_points: 5,
                      p_week_start: getWeekStartLocal(),
                    })
                  } catch (_) { /* scoring is non-critical */ }
                  onComplete()
                  setRegulationFlowDone(true)
                  setRegulationType(null)
                }}
                onSkip={() => setRegulationType(null)}
              />
            )}
            {regulationFlowDone && (
              <div style={{ textAlign: 'center', margin: '20px 0 16px', fontSize: 12, fontWeight: 600, color: 'var(--text-muted)' }}>
                Want to ground your body too?
              </div>
            )}
            {(regulationFlowDone || (!regulationVoice && regulationType !== 'stall' && regulationType !== 'drain')) && (
              <RegulationCard
                state={regulationState}
                onDone={closeRegulation}
                onSkip={closeRegulation}
              />
            )}
          </div>
        </div>
      )}

      {/* Recovery bottom sheet */}
      {recoveryItem && (
        <div className="game-regulate-recovery-overlay" onClick={() => { setRecoveryItem(null); setRecoveryActivities([]); setRecoveryOther(''); setRecoveryMinutes('') }}>
          <div className="game-regulate-recovery-sheet" onClick={e => e.stopPropagation()}>
            <div className="game-regulate-recovery-handle" />
            <div style={{ textAlign: 'center', marginBottom: 16 }}>
              <span style={{ fontSize: 32 }}>{recoveryItem.after_state === 'dorsal' ? '\u{1F636}' : '\u{1F62C}'}</span>
              <h3 style={{ fontSize: 18, fontWeight: 800, color: 'var(--text-primary)', margin: '8px 0 0' }}>Back to baseline?</h3>
            </div>
            <div>
              <span className="game-regulate-state-label">Recovery time</span>
              <div style={{ display: 'flex', gap: 8, marginBottom: 16 }}>
                {[
                  { value: '10', label: '< 15m' },
                  { value: '22', label: '15-30m' },
                  { value: '45', label: '30-60m' },
                  { value: '90', label: '1hr +' },
                ].map(opt => (
                  <button
                    key={opt.value}
                    className={`game-regulate-drain-cat-btn ${recoveryMinutes === opt.value ? 'selected' : ''}`}
                    onClick={() => { hapticLight(); setRecoveryMinutes(opt.value) }}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
              <span className="game-regulate-state-label">What brought you back?</span>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginBottom: 10 }}>
                {(REGULATION_EXERCISES[recoveryItem.after_state]?.exercises || []).map(ex => (
                  <button
                    key={ex.id}
                    className={`game-regulate-voice-btn ${recoveryActivities.includes(ex.id) ? 'selected' : ''}`}
                    onClick={() => setRecoveryActivities(prev =>
                      prev.includes(ex.id) ? prev.filter(a => a !== ex.id) : [...prev, ex.id]
                    )}
                  >
                    {ex.name}
                  </button>
                ))}
              </div>
              <input
                type="text"
                className="game-regulate-drain-note"
                placeholder="Something else..."
                value={recoveryOther}
                onChange={e => setRecoveryOther(e.target.value)}
                maxLength={80}
              />
            </div>
            <div className="game-regulate-drain-actions">
              <button className="game-regulate-drain-save" disabled={savingRecovery} onClick={handleSaveRecovery}>
                {savingRecovery ? 'Saving...' : "I'm back"}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  )
}

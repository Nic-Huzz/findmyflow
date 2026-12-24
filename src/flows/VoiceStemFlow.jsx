/**
 * VoiceStemFlow.jsx
 * Voice Stem Engine — /try/voice-stems (workshop) + /try/onboarding
 *
 * Onboarding: landing → Stage 1 stems → Archetype Reveal → Stage 2 → Stage 3 → Experience Game → Signup → Choose Quests → [Quest Picker] → Category (5 quest-specific stems) → Category Reveal → Path Definition → Avatar → Download
 * Workshop:   landing → Stage 1 stems → Archetype Reveal → Stage 2 → Stage 3 → Category (5 stems) → Category Reveal → Nudges → Avatar → Final Results
 *
 * Archetype is generated from Stage 1 transcripts (childhood memories).
 */

import { useState, useEffect, useRef, useCallback } from 'react'
import GenericRadar from '../components/GenericRadar'
import { useAuth } from '../auth/AuthProvider'
import { supabase } from '../lib/supabaseClient'
import { useAudioRecorder } from '../hooks/useAudioRecorder'
import { transcribeAudio } from '../lib/deepgramClient'
import { processStage } from '../lib/stemProcessing'
import { getStemsForStage } from '../data/voiceStems'
import { TAXONOMY_ACTIVITIES } from '../lib/taxonomyConfig'
import { getArchetype } from '../data/essenceArchetypes'
import { getVoice } from '../data/protectiveVoices'
import ExperienceGameLive from '../components/ExperienceGameLive'
import ChooseQuestsFlow from './ChooseQuestsFlow'
import PathDefinitionFlow from './PathDefinitionFlow'
import OnboardingSidebar from '../components/OnboardingSidebar'
import EconomicsScreen from '../components/EconomicsScreen'
import { getCareerMatches, QUADRANT_META } from '../lib/careerMatchEngine'
import lookupData from '../data/earningLookup.json'
import { LIVING_COSTS } from '../data/livingCosts'
import { PRECURSOR_LEVELS } from '../data/precursorDefaults'
import './VoiceStemFlow.css'
import { useMeditationRecorder } from '../hooks/useMeditationRecorder'
import MeditationScreen from '../components/onboarding/MeditationScreen'
import FacilitatorPanel from '../components/onboarding/FacilitatorPanel'
import { processMeditationTranscript } from '../lib/meditationPipeline'
import { mergeExtractionToGame } from '../lib/meditationToGameData'
import PlaceFlow from '../components/onboarding/PlaceFlow'
import DimensionPicker from '../components/onboarding/DimensionPicker'
import FrequencyPicker from '../components/onboarding/FrequencyPicker'
import MoneyMaking from '../components/onboarding/MoneyMaking'
import CommitScreen from '../components/onboarding/CommitScreen'
import GoldenCircle from '../components/onboarding/GoldenCircle'

const STORAGE_KEY = 'voice_stems_session'
const MAX_STEM_SECONDS = 30
const MAX_CATEGORY_SECONDS = 60

// ── Helpers ─────────────────────────────────────────────────────────────────

function loadSession() {
  try {
    const s = localStorage.getItem(STORAGE_KEY)
    return s ? JSON.parse(s) : null
  } catch { return null }
}

function saveSession(data) {
  try {
    // Merge with existing session data instead of overwriting
    const existing = JSON.parse(localStorage.getItem(STORAGE_KEY) || '{}')
    const merged = { ...existing, ...data }
    localStorage.setItem(STORAGE_KEY, JSON.stringify(merged))
    // Also save to Supabase (fire and forget)
    saveToSupabase(merged)
  } catch (e) {
    // localStorage unavailable — non-fatal
    void e
  }
}

let _sessionId = null
function getSessionId() {
  if (_sessionId) return _sessionId
  try {
    const stored = JSON.parse(localStorage.getItem(STORAGE_KEY))
    if (stored?._sessionId) { _sessionId = stored._sessionId; return _sessionId }
  } catch { /* ignore */ }
  _sessionId = crypto.randomUUID()
  // Persist immediately so it survives page reloads
  try {
    const existing = JSON.parse(localStorage.getItem(STORAGE_KEY) || '{}')
    existing._sessionId = _sessionId
    localStorage.setItem(STORAGE_KEY, JSON.stringify(existing))
  } catch { /* ignore */ }
  return _sessionId
}

async function saveToSupabase(data) {
  try {
    const sessionId = getSessionId()
    const url = import.meta.env.VITE_SUPABASE_URL
    const key = import.meta.env.VITE_SUPABASE_ANON_KEY
    const headers = {
      'apikey': key,
      'Authorization': `Bearer ${key}`,
      'Content-Type': 'application/json',
      'Prefer': 'resolution=merge-duplicates',
    }
    // Upsert on id (the stable session UUID) so all saves land on one row.
    // Email can change from anon placeholder to real email during the flow —
    // upserting on email caused data to split across rows.
    const placeholderEmail = `anon-${sessionId}@voice-stems.local`
    const email = data.email || placeholderEmail
    const flowResults = { ...data, _sessionId: sessionId }
    const payload = {
      id: sessionId,
      email,
      source_flow: 'voice_stems',
      flow_results: flowResults,
    }
    const res = await fetch(`${url}/rest/v1/public_leads?on_conflict=id`, {
      method: 'POST', headers, body: JSON.stringify(payload),
    })
    // If email unique constraint fails (real email already exists on another row),
    // merge flow_results INTO the existing email row instead of creating an orphan.
    // This handles returning workshop users who later do onboarding.
    if (!res.ok && res.status === 409 && email !== placeholderEmail) {
      try {
        // Fetch existing row, merge flow_results, then PATCH
        const getRes = await fetch(
          `${url}/rest/v1/public_leads?email=eq.${encodeURIComponent(email)}&select=flow_results`,
          { headers: { 'apikey': key, 'Authorization': `Bearer ${key}` } },
        )
        if (getRes.ok) {
          const rows = await getRes.json()
          const existing = rows[0]?.flow_results || {}
          const merged = { ...existing, ...flowResults }
          await fetch(`${url}/rest/v1/public_leads?email=eq.${encodeURIComponent(email)}`, {
            method: 'PATCH', headers,
            body: JSON.stringify({ flow_results: merged }),
          })
        }
      } catch (mergeErr) {
        console.warn('Voice stem merge failed:', mergeErr?.message || mergeErr)
      }
    } else if (!res.ok && res.status === 409) {
      // Anon email conflict (shouldn't happen) — retry with fresh anon
      await fetch(`${url}/rest/v1/public_leads?on_conflict=id`, {
        method: 'POST', headers,
        body: JSON.stringify({ ...payload, email: placeholderEmail }),
      })
    }
    if (!res.ok && res.status !== 409) {
      console.warn('Voice stem save failed:', res.status)
    }
  } catch (err) {
    console.warn('Voice stem save error:', err?.message || err)
  }
}

function clearSession() {
  try { localStorage.removeItem(STORAGE_KEY) } catch (e) { void e }
}

// Emoji map for selection bridge themes
const THEME_EMOJIS = ['🎭', '🌿', '🎨', '⚡', '🏆', '🎵', '🌊', '✨', '🔥', '💡']

// Stage 3 radar dimensions (matches processStage output)
const RADAR_DIMENSIONS = [
  { id: 'choice',     name: 'Choice',     emoji: '🎯' },
  { id: 'connection', name: 'Connection', emoji: '🤝' },
  { id: 'growth',     name: 'Mastery',    emoji: '🌱' },
  { id: 'meaning',    name: 'Meaning',    emoji: '✨' },
  { id: 'safety',     name: 'Expression', emoji: '🛡️' },
]

// ── Sub-screen components ────────────────────────────────────────────────────

function ProgressBar({ label, percent }) {
  return (
    <div className="vs-progress-bar-wrap">
      <div className="vs-progress-label">{label}</div>
      <div className="vs-progress-track">
        <div className="vs-progress-fill" style={{ width: `${percent}%` }} />
      </div>
    </div>
  )
}

function CountdownOverlay({ count, stemText }) {
  return (
    <div className="vs-countdown-overlay">
      {stemText && <div className="vs-stem-text">{stemText}</div>}
      <div className="vs-countdown-num" key={count}>{count}</div>
      <div className="vs-countdown-label">Get ready to speak...</div>
    </div>
  )
}

function AudioLevelDots({ level }) {
  const dotCount = 7
  const activeDots = Math.round(level * dotCount)
  return (
    <div style={{ display: 'flex', gap: 4, justifyContent: 'center', margin: '8px 0' }}>
      {Array.from({ length: dotCount }, (_, i) => (
        <div
          key={i}
          style={{
            width: 8, height: 8, borderRadius: '50%',
            background: i < activeDots ? '#2CB5F5' : 'rgba(255,255,255,0.15)',
            transition: 'background 0.1s',
          }}
        />
      ))}
    </div>
  )
}

function RecordingZone({ secondsLeft, onDone, audioLevel = 0, maxSeconds = 30 }) {
  const [micWarning, setMicWarning] = useState(false)
  const silentSinceRef = useRef(null)
  const isLow = secondsLeft <= 8
  const mins = Math.floor(secondsLeft / 60)
  const secs = secondsLeft % 60
  const timeStr = `${mins}:${secs.toString().padStart(2, '0')}`

  // Show warning if no audio detected for 5+ seconds
  useEffect(() => {
    if (audioLevel > 0.05) {
      silentSinceRef.current = null
      setMicWarning(false)
    } else {
      if (!silentSinceRef.current) silentSinceRef.current = Date.now()
      else if (Date.now() - silentSinceRef.current > 5000) setMicWarning(true)
    }
  }, [audioLevel])

  // Reset on mount
  useEffect(() => { silentSinceRef.current = null; setMicWarning(false) }, [maxSeconds])

  return (
    <div className="vs-recording-zone">
      <div className="vs-recording-dot" />
      <div className="vs-recording-label">Recording</div>
      <AudioLevelDots level={audioLevel} />
      {micWarning && (
        <div style={{ color: 'var(--vs-gold)', fontSize: '0.8rem', fontWeight: 600, margin: '4px 0', textAlign: 'center' }}>
          We can't hear you. Check your mic is on.
        </div>
      )}
      <div className={`vs-timer${isLow ? ' vs-timer-low' : ''}`}>{timeStr}</div>
      <button className="vs-done-btn" onClick={onDone}>Done early</button>
    </div>
  )
}

function DoubleConfirmButton({ onConfirm, label = 'Continue', confirmLabel = 'Ready? Tap to begin' }) {
  const [confirmed, setConfirmed] = useState(false)
  if (!confirmed) {
    return <button className="vs-btn-primary" onClick={() => setConfirmed(true)}>{label}</button>
  }
  return <button className="vs-btn-primary vs-btn-ready" onClick={onConfirm}>{confirmLabel}</button>
}

function SignupGate({ prefillEmail, onComplete }) {
  const { signInWithCode, verifyCode, user } = useAuth()
  const [email, setEmail] = useState(prefillEmail || '')
  const [code, setCode] = useState('')
  const [step, setStep] = useState('email') // email → code → saving
  const [error, setError] = useState(null)
  const [sending, setSending] = useState(false)
  const completedRef = useRef(false)

  const safeComplete = useCallback((u) => {
    if (completedRef.current) return
    completedRef.current = true
    onComplete(u)
  }, [onComplete])

  // If already logged in (or auth resolves after mount), skip straight to saving
  useEffect(() => {
    if (user) {
      safeComplete(user)
    }
  }, [user, safeComplete])

  const handleSendCode = async (e) => {
    e.preventDefault()
    if (!email.trim() || sending) return
    setSending(true)
    setError(null)
    const result = await signInWithCode(email.trim(), { shouldCreateUser: true })
    setSending(false)
    if (result.success) {
      setStep('code')
    } else {
      setError(result.message || 'Failed to send code. Try again.')
    }
  }

  const handleVerify = async (e) => {
    e.preventDefault()
    if (!code.trim() || sending) return
    setSending(true)
    setError(null)
    const result = await verifyCode(email.trim(), code.trim())
    setSending(false)
    if (result.success) {
      setStep('saving')
      safeComplete(result.user)
    } else {
      setError(result.message || 'Invalid code. Try again.')
    }
  }

  if (step === 'saving') {
    return (
      <div className="vs-signup-gate">
        <div className="vs-spinner" />
        <p>Setting up your account...</p>
      </div>
    )
  }

  return (
    <div className="vs-signup-gate">
      <div className="vs-results-label">Almost there</div>
      <h2>Create your account</h2>
      <p className="vs-signup-desc">
        Save your results and discover your life paths.
      </p>

      {step === 'email' && (
        <form className="vs-signup-form" onSubmit={handleSendCode}>
          <input
            className="vs-input"
            type="email"
            placeholder="Your email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />
          {error && <div className="vs-error-msg">{error}</div>}
          <button className="vs-btn-primary" type="submit" disabled={sending}>
            {sending ? 'Sending...' : 'Send verification code'}
          </button>
        </form>
      )}

      {step === 'code' && (
        <form className="vs-signup-form" onSubmit={handleVerify}>
          <p style={{ fontSize: '0.9rem', color: 'var(--vs-muted)' }}>
            Check {email} for a 6-digit code.
          </p>
          <input
            className="vs-input"
            type="text"
            inputMode="numeric"
            placeholder="Enter code"
            value={code}
            onChange={(e) => setCode(e.target.value)}
            autoFocus
            required
          />
          {error && <div className="vs-error-msg">{error}</div>}
          <button className="vs-btn-primary" type="submit" disabled={sending}>
            {sending ? 'Verifying...' : 'Verify and continue'}
          </button>
          <button
            type="button"
            className="vs-btn-ghost"
            onClick={() => { setStep('email'); setCode(''); setError(null) }}
          >
            Use a different email
          </button>
        </form>
      )}
    </div>
  )
}

function DownloadApp({ userEmail, essenceArchetype, pathActivities }) {
  const [linkSent, setLinkSent] = useState(false)
  const [sending, setSending] = useState(false)

  const APP_STORE_URL = 'https://apps.apple.com/app/vibe-rise/id6740644498'
  const PLAY_STORE_URL = 'https://play.google.com/store/apps/details?id=com.nichuzz.viberise'

  const handleSendLink = async () => {
    if (!userEmail || sending) return
    setSending(true)
    try {
      const { error } = await supabase.functions.invoke('send-app-link', {
        body: { email: userEmail, appStoreUrl: APP_STORE_URL, playStoreUrl: PLAY_STORE_URL },
      })
      if (!error) setLinkSent(true)
    } catch {
      // Silent fail — buttons are still there
    }
    setSending(false)
  }

  // Build tease from path activities (things they'd get paid for)
  const pathLabels = (pathActivities || []).slice(0, 3).map(a => a.label)
  const hasPaths = pathLabels.length > 0

  return (
    <div className="vs-signup-gate">
      <div className="vs-results-label">You're in</div>
      <h2>Get the app</h2>

      {essenceArchetype && (
        <p className="vs-download-archetype">{essenceArchetype}</p>
      )}

      <p className="vs-signup-desc">
        Open the app to find unique paths based on your answers.
      </p>

      <div className="vs-download-buttons">
        <a href={APP_STORE_URL} target="_blank" rel="noopener noreferrer" className="vs-btn-primary">
          Download for iPhone
        </a>
        <a href={PLAY_STORE_URL} target="_blank" rel="noopener noreferrer" className="vs-btn-primary vs-btn-secondary">
          Download for Android
        </a>
      </div>

      {userEmail && (
        <button
          className="vs-btn-ghost"
          onClick={handleSendLink}
          disabled={linkSent || sending}
          style={{ marginTop: 8 }}
        >
          {linkSent ? 'Link sent!' : sending ? 'Sending...' : 'Send download link to my email'}
        </button>
      )}
    </div>
  )
}

function ProcessingScreen({ stage }) {
  const labels = {
    1: 'Finding your essence themes...',
    '2a': 'Identifying the prediction...',
    '2b': 'Tracing the source...',
    3: 'Scoring your dimensions...',
    4: 'Finding your essence archetype...',
    5: 'Mapping your experiences...',
    6: 'Finding your paths...',
    7: 'Discovering your category...',
  }
  return (
    <div className="vs-processing">
      <div className="vs-spinner" />
      <h2>Analysing your responses</h2>
      <p>{labels[stage] || 'Processing...'}</p>
      <div className="vs-processing-dots">
        <div className="vs-processing-dot" />
        <div className="vs-processing-dot" />
        <div className="vs-processing-dot" />
      </div>
    </div>
  )
}

// Selection bridge — either pick an essence theme or confirm a prediction
function SelectionBridge({ type, options, onSelect }) {
  const [selected, setSelected] = useState(null)

  const isTheme = type === 'theme'

  const title = isTheme
    ? 'From what you shared, these themes came through'
    : 'This is the prediction running underneath'

  const sub = isTheme
    ? 'Which one feels most charged? Tap the one that hits hardest.'
    : 'Which of these is the fear that keeps stopping you?'

  const handlePick = (opt) => {
    setSelected(opt)
  }

  const handleConfirm = () => {
    if (selected) onSelect(selected)
  }

  return (
    <div className="vs-selection">
      <div className="vs-selection-label">{isTheme ? 'Stage 1 Complete' : 'Layer 2 Complete'}</div>
      <h2>{title}</h2>
      <p className="vs-selection-sub">{sub}</p>
      <div className="vs-selection-cards">
        {options.map((opt, i) => {
          const label = typeof opt === 'string' ? opt : opt.label || opt.text || String(opt)
          const sub2 = typeof opt === 'object' ? (opt.description || opt.sub || '') : ''
          return (
            <button
              key={i}
              className={`vs-option-card${selected === opt ? ' vs-selected' : ''}`}
              onClick={() => handlePick(opt)}
            >
              <span className="vs-option-emoji">{THEME_EMOJIS[i % THEME_EMOJIS.length]}</span>
              <div className="vs-option-text">
                <strong>{label}</strong>
                {sub2 && <span>{sub2}</span>}
              </div>
            </button>
          )
        })}
      </div>
      {selected && (
        <button className="vs-btn-primary" onClick={handleConfirm} style={{ marginTop: 16 }}>
          Continue
        </button>
      )}
    </div>
  )
}

// Stage 1 results card (themes + summary — lean, archetype is a separate screen)
function Stage1Results({ results, onContinue }) {
  if (!results) return null
  const energy = results.energy || 'alive'
  const patterns = results.patterns || results.essenceThemes?.map(t => ({ label: t.label || t, evidence: t.evidence || '' })) || []
  const mirror = results.mirror || results.summary || ''

  return (
    <div className="vs-results-card">
      <h2 className="vs-results-title">The kid in you was <span className="vs-gold-text">{energy}</span></h2>
      {results.essenceSummary && (
        <p style={{ color: 'var(--vs-muted)', fontSize: '0.95rem', margin: '4px 0 16px', lineHeight: 1.5 }}>
          {results.essenceSummary}
        </p>
      )}
      <p className="vs-results-mirror">{mirror}</p>
      <div className="vs-results-patterns">
        {patterns.map((p, i) => (
          <div key={i} className="vs-pattern-card">
            <div className="vs-pattern-label">{p.label}</div>
            {p.evidence && <div className="vs-pattern-evidence">&ldquo;{p.evidence}&rdquo;</div>}
          </div>
        ))}
      </div>
      <button className="vs-cta" onClick={onContinue}>Continue</button>
    </div>
  )
}

// Stage 2 results card (full thread: essence → prediction → source → rule)
function Stage2Results({ results, selectedExpression, confirmedPrediction, onContinue }) {
  const [voiceRating, setVoiceRating] = useState(null)
  const thread = results?.thread || results?.fullThread || null
  const rawSource = results?.sourceEvent || results?.source || {}
  const source = typeof rawSource === 'string' ? { description: rawSource }
    : { description: [rawSource.what, rawSource.who ? `(${rawSource.who})` : '', rawSource.approximateAge ? `around age ${rawSource.approximateAge}` : ''].filter(Boolean).join(' '), ...rawSource }
  const rule = results?.rule || results?.protectiveRule || ''
  const pattern = results?.protectivePattern || results?.pattern || ''

  return (
    <div className="vs-results">
      <div className="vs-results-header">
        <div className="vs-results-label">Stage 2 Complete</div>
        <h2>The Thread</h2>
      </div>

      <div className="vs-results-card">
        <h4>How it connects</h4>
        <div className="vs-thread-block">
          {selectedExpression && (
            <div className="vs-thread-row">
              <span className="vs-thread-arrow">▸</span>
              <div className="vs-thread-content">
                <strong>You loved</strong>
                <span>{selectedExpression}</span>
              </div>
            </div>
          )}
          {(confirmedPrediction || results?.prediction) && (
            <div className="vs-thread-row">
              <span className="vs-thread-arrow">▸</span>
              <div className="vs-thread-content">
                <strong>You predict</strong>
                <span>{confirmedPrediction || results?.prediction}</span>
              </div>
            </div>
          )}
          {(source?.description || source?.event || results?.sourceEvent) && (
            <div className="vs-thread-row">
              <span className="vs-thread-arrow">▸</span>
              <div className="vs-thread-content">
                <strong>Because</strong>
                <span>{source?.description || source?.event || results?.sourceEvent}</span>
              </div>
            </div>
          )}
          {rule && (
            <div className="vs-thread-row">
              <span className="vs-thread-arrow">▸</span>
              <div className="vs-thread-content">
                <strong>So you made a rule</strong>
                <span>{rule}</span>
              </div>
            </div>
          )}
        </div>
      </div>

      {thread && (
        <div className="vs-results-card">
          <h4>The Full Thread</h4>
          <p style={{ fontSize: '0.95rem', lineHeight: 1.6, margin: 0, color: 'var(--vs-muted)' }}>
            {typeof thread === 'string' ? thread : JSON.stringify(thread)}
          </p>
        </div>
      )}

      {pattern && (
        <div className="vs-results-card">
          <h4>Protective Pattern</h4>
          <span className="vs-theme-tag">{pattern}</span>
        </div>
      )}

      {/* Wound mapping */}
      {(results.woundStage || results.woundScene || results.nsArchetype) && (
        <div className="vs-wound-mapping">
          {results.woundStage && (
            <div className="vs-wound-row">
              <span className="vs-wound-label">Installed at</span>
              <span className="vs-wound-value">{results.woundStage}</span>
            </div>
          )}
          {results.woundScene && (
            <div className="vs-wound-row">
              <span className="vs-wound-label">You became</span>
              <span className="vs-wound-value">{results.woundScene}</span>
            </div>
          )}
          {results.nsLabel && (
            <div className="vs-wound-row">
              <span className="vs-wound-label">Your nervous system learned</span>
              <span className="vs-wound-value">{results.nsLabel}</span>
            </div>
          )}
        </div>
      )}

      {results.protectiveVoice && (() => {
        const voice = getVoice(results.protectiveVoice.id)
        if (!voice) return null
        const isMedium = results.protectiveVoice.confidence === 'medium'
        const nsLabels = {
          controller: 'Fight response',
          ghost: 'Flight response',
          perfectionist: 'Freeze response',
          auto_pilot: 'Collapse response',
          people_pleaser: 'Fawn response',
          chameleon: 'Fawn response',
        }
        return (
          <div className="vs-results-card" style={{ marginTop: 16 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 8 }}>
              <span style={{ fontSize: '1.4rem' }}>{voice.icon}</span>
              <h4 style={{ margin: 0 }}>{isMedium ? 'We think this is your voice' : voice.name}</h4>
            </div>
            <p style={{ color: 'var(--vs-pink)', fontSize: '0.75rem', fontWeight: 600, letterSpacing: '0.08em', textTransform: 'uppercase', margin: '0 0 10px' }}>
              {nsLabels[results.protectiveVoice.id] || ''}
            </p>
            <p style={{ color: 'var(--vs-text)', fontStyle: 'italic', fontSize: '1.05rem', margin: '0 0 12px', lineHeight: 1.6 }}>
              &ldquo;{results.protectiveVoice.personalLie || voice.lie}&rdquo;
            </p>
            <p style={{ color: 'var(--vs-muted)', fontSize: '0.9rem', margin: '0 0 8px', lineHeight: 1.5 }}>
              {voice.howItProtects}
            </p>
            <p style={{ margin: 0, fontSize: '0.9rem', lineHeight: 1.5 }}>
              <strong style={{ color: 'var(--vs-gold)' }}>Kryptonite:</strong>{' '}
              <span style={{ color: 'var(--vs-muted)' }}>{voice.kryptonite}</span>
            </p>
          </div>
        )
      })()}

      {results.protectiveVoice && (
        <BandRating
          label="How loud is your protective voice?"
          bands={VOICE_BANDS}
          value={voiceRating}
          onChange={setVoiceRating}
        />
      )}

      <button className="vs-btn-primary" onClick={() => {
        if (voiceRating !== null) saveSession({ voiceRating })
        onContinue()
      }} style={{ marginTop: 8 }}>
        Continue to Stage 3
      </button>
    </div>
  )
}

// Stage 3 results (radar chart + dimension insights)
function Stage3Results({ results, onContinue }) {
  const scores = {}
  const insights = {}

  if (results?.dimensions) {
    Object.entries(results.dimensions).forEach(([key, val]) => {
      scores[key] = typeof val === 'object' ? (val.score || val.value || 0) : val
      insights[key] = typeof val === 'object' ? (val.insight || '') : ''
    })
  } else {
    // Flat structure: { choice: 3, connection: 2, ... }
    RADAR_DIMENSIONS.forEach(d => {
      if (results?.[d.id] !== undefined) {
        const v = results[d.id]
        scores[d.id] = typeof v === 'object' ? (v.score || v.value || 0) : v
        insights[d.id] = typeof v === 'object' ? (v.insight || '') : ''
      }
    })
  }

  // Fallback: also check nested scores key
  if (Object.keys(scores).length === 0 && results?.scores) {
    Object.entries(results.scores).forEach(([key, val]) => {
      scores[key] = typeof val === 'object' ? (val.score || 0) : val
      insights[key] = typeof val === 'object' ? (val.insight || '') : ''
    })
  }

  const insightEntries = results?.dimensionInsights || results?.insights || null

  const lowestDim = RADAR_DIMENSIONS.reduce((acc, d) => {
    return (scores[d.id] || 0) < (scores[acc?.id] || 6) ? d : acc
  }, RADAR_DIMENSIONS[0])

  return (
    <div className="vs-results">
      <div className="vs-results-header">
        <div className="vs-results-label">Stage 3 Complete</div>
        <h2>The Cost of Suppression</h2>
      </div>

      {Object.keys(scores).length > 0 && (
        <div className="vs-results-card">
          <h4>Aliveness Dimensions</h4>
          <div className="vs-radar-wrap">
            <GenericRadar
              dimensions={RADAR_DIMENSIONS}
              scores={scores}
              maxLevel={5}
              size={260}
              showLabels={true}
              animate={true}
            />
          </div>

          <div className="vs-dimension-list">
            {RADAR_DIMENSIONS.map(d => {
              const score = scores[d.id] || 0
              const insight = insights[d.id] || (insightEntries && insightEntries[d.id]) || ''
              return (
                <div key={d.id} className="vs-dimension-row" style={{ flexWrap: 'wrap' }}>
                  <span className="vs-dimension-name">{d.emoji} {d.name}</span>
                  <div className="vs-dimension-score-bar">
                    <div
                      className="vs-dimension-score-fill"
                      style={{ width: `${(score / 5) * 100}%` }}
                    />
                  </div>
                  <span className="vs-dimension-score-num">{score}/5</span>
                  {insight && (
                    <span className="vs-dimension-insight">{insight}</span>
                  )}
                </div>
              )
            })}
          </div>
        </div>
      )}

      {lowestDim && scores[lowestDim.id] && (
        <div className="vs-results-card">
          <h4>Hardest hit</h4>
          <p style={{ fontSize: '0.95rem', margin: 0, lineHeight: 1.6, color: 'var(--vs-muted)' }}>
            Your <strong style={{ color: 'var(--vs-text)' }}>{lowestDim.name}</strong> channel
            (scored {scores[lowestDim.id]}/5) is where suppression hit hardest.
            {insights[lowestDim.id] && ` ${insights[lowestDim.id]}`}
          </p>
        </div>
      )}

      <button className="vs-btn-primary" onClick={onContinue} style={{ marginTop: 8 }}>
        See the full picture
      </button>
    </div>
  )
}

function CategoryReveal({ results, onContinue }) {
  if (!results) return null
  const hasCategory = results.categoryName && results.categoryStatement

  return (
    <div className="vs-results">
      <div className="vs-results-header">
        <div className="vs-results-label">{hasCategory ? 'What Makes You Different' : 'Your Essence'}</div>
        {hasCategory && <h2 className="vs-gold-text">{results.categoryName}</h2>}
      </div>

      {results.connectionThread && (
        <p style={{ color: 'var(--vs-muted)', fontSize: '0.95rem', textAlign: 'center', margin: '0 0 20px', lineHeight: 1.6, fontStyle: 'italic' }}>
          {results.connectionThread}
        </p>
      )}

      {results.categoryStatement && (
        <div className="vs-results-card">
          <p style={{ fontSize: '1rem', lineHeight: 1.7, margin: 0, color: 'var(--vs-text)' }}>
            {results.categoryStatement}
          </p>
        </div>
      )}

      <button className="vs-btn-primary" onClick={onContinue} style={{ marginTop: 16 }}>
        {hasCategory ? 'See your Essence Challenges' : 'See your Essence Challenges'}
      </button>
    </div>
  )
}

function NudgeCards({ nudges, categoryName, onContinue }) {
  const [customChallenge, setCustomChallenge] = useState('')

  return (
    <div className="vs-results">
      <div className="vs-results-header">
        {categoryName && <div className="vs-results-label">{categoryName}</div>}
        <h2>Essence Challenges</h2>
      </div>
      <p style={{ color: 'var(--vs-muted)', fontSize: '0.9rem', textAlign: 'center', margin: '0 0 16px' }}>
        Small actions that honour your essence this week. Pick at least one.
      </p>

      <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        {(nudges || []).map((nudge, i) => (
          <div key={i} className="vs-results-card" style={{ padding: '14px 16px', display: 'flex', alignItems: 'flex-start', gap: 10 }}>
            <span style={{ color: 'var(--vs-gold)', fontWeight: 700, flexShrink: 0 }}>{i + 1}.</span>
            <span style={{ color: 'var(--vs-text)', lineHeight: 1.5 }}>{nudge}</span>
          </div>
        ))}
        <div className="vs-results-card" style={{ padding: '14px 16px', display: 'flex', alignItems: 'flex-start', gap: 10 }}>
          <span style={{ color: 'var(--vs-gold)', fontWeight: 700, flexShrink: 0 }}>{(nudges || []).length + 1}.</span>
          <input
            type="text"
            value={customChallenge}
            onChange={(e) => setCustomChallenge(e.target.value)}
            placeholder="Write your own..."
            style={{
              flex: 1, background: 'transparent', border: 'none', color: 'var(--vs-text)',
              fontSize: '0.95rem', lineHeight: 1.5, outline: 'none', fontFamily: 'inherit',
            }}
          />
        </div>
      </div>

      <button className="vs-btn-primary" onClick={onContinue} style={{ marginTop: 20 }}>
        Continue
      </button>
    </div>
  )
}

// Avatar generation screen
function AvatarScreen({ stage4Results, onSkip, onGenerated, essenceName, onPersonaNameSave }) {
  const [personaName, setPersonaName] = useState(essenceName || '')
  const [photo, setPhoto] = useState(null)
  const [preview, setPreview] = useState(null)
  const [generating, setGenerating] = useState(false)
  const [generatedUrl, setGeneratedUrl] = useState(null)
  const [error, setError] = useState(null)
  const [loadingText, setLoadingText] = useState('Generating...')
  const fileInputRef = useRef(null)

  const handleFileSelect = (e) => {
    const file = e.target.files?.[0]
    if (!file) return
    setPhoto(file)
    setPreview(URL.createObjectURL(file))
    setError(null)
    setGeneratedUrl(null)
  }

  const handleGenerate = async () => {
    if (!photo || !stage4Results?.primaryArchetype) return
    setGenerating(true)
    setError(null)

    const labels = ['Reading your essence...', 'Designing your character...', 'Adding the magic...', 'Almost there...']
    let i = 0
    const interval = setInterval(() => { i = (i + 1) % labels.length; setLoadingText(labels[i]) }, 3000)

    try {
      const base64 = await new Promise((resolve) => {
        const img = new Image()
        img.onload = () => {
          let w = img.width, h = img.height
          const MAX = 1024
          if (w > MAX || h > MAX) {
            const ratio = MAX / Math.max(w, h)
            w = Math.round(w * ratio)
            h = Math.round(h * ratio)
          }
          const canvas = document.createElement('canvas')
          canvas.width = w; canvas.height = h
          canvas.getContext('2d').drawImage(img, 0, 0, w, h)
          resolve(canvas.toDataURL('image/jpeg', 0.85).split(',')[1])
        }
        img.src = URL.createObjectURL(photo)
      })

      const primaryResult = stage4Results.primaryArchetype
      const primaryFull = getArchetype(primaryResult?.id) || primaryResult
      const prompt = `Transform this person into a high-quality 3D animated movie character. Use ONLY their face and facial features as reference for likeness. Create a completely new heroic scene around them based on their archetype essence.

Their essence: "${primaryFull.name}" - ${primaryFull.poetic_line || primaryFull.essence}
Their superpower: ${primaryFull.superpower || ''}
Their vision: ${primaryFull.poetic_vision || ''}

Create a dynamic pose and scene background that embodies this essence. The character should be in action or in their element, not just standing. Use warm cinematic lighting with purple and gold tones. Big expressive animated eyes. Heroic but approachable. Modern 3D animated feature film quality. Square composition.`

      const { supabase: sb } = await import('../lib/supabaseClient')
      const { data, error: genErr } = await sb.functions.invoke('generate-avatar-gemini', {
        body: { photo_base64: base64, photo_mime: 'image/jpeg', prompt },
      })

      clearInterval(interval)
      if (genErr || data?.error) {
        setError(data?.message || 'Generation failed. Try again.')
        setGenerating(false)
        return
      }
      setGeneratedUrl(data.url)
      saveSession({ avatar_generated: true, avatar_url: data.url })
      if (onGenerated) onGenerated()
      setGenerating(false)
    } catch (err) {
      clearInterval(interval)
      console.warn('Avatar error:', err)
      setError('Something went wrong. Try again.')
      setGenerating(false)
    }
  }

  return (
    <div className="vs-avatar-screen">
      <div className="vs-avatar-inner">
        <h2 className="vs-avatar-title">Create Your Avatar</h2>
        <p className="vs-avatar-desc">Upload a selfie and we will transform you into your essence archetype.</p>

        {generatedUrl ? (
          <div className="vs-avatar-result">
            <img src={generatedUrl} alt="Your essence avatar" className="vs-avatar-image" />
            {essenceName && (
              <div className="vs-avatar-persona">
                <p style={{ color: 'var(--vs-muted)', fontSize: '0.85rem', margin: '16px 0 8px', textAlign: 'center' }}>
                  This is your essence name. Keep it or give yourself a new one.
                </p>
                <input
                  className="vs-input"
                  type="text"
                  value={personaName}
                  onChange={(e) => setPersonaName(e.target.value)}
                  placeholder="Your persona name"
                  maxLength={40}
                  style={{ textAlign: 'center', fontSize: '1.1rem', fontWeight: 700, marginBottom: 16 }}
                />
              </div>
            )}
            <button className="vs-btn-primary" onClick={() => {
              if (onPersonaNameSave && personaName.trim()) onPersonaNameSave(personaName.trim())
              onSkip()
            }} style={{ marginTop: essenceName ? 4 : 20 }}>Done</button>
          </div>
        ) : preview ? (
          <div className="vs-avatar-preview-wrap">
            <img src={preview} alt="Your selfie" className="vs-avatar-preview" />
            <div className="vs-avatar-actions">
              <button className="vs-btn-primary" onClick={handleGenerate} disabled={generating}>
                {generating ? loadingText : 'Generate my avatar'}
              </button>
              <button className="vs-btn-ghost" onClick={() => { setPhoto(null); setPreview(null) }} disabled={generating}>
                Choose different photo
              </button>
            </div>
            {error && <div className="vs-error-msg">{error}</div>}
          </div>
        ) : (
          <div className="vs-avatar-upload">
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              capture="user"
              onChange={handleFileSelect}
              style={{ display: 'none' }}
            />
            <button className="vs-btn-primary" onClick={() => fileInputRef.current?.click()}>
              Take a selfie or upload photo
            </button>
            <button className="vs-btn-ghost" onClick={onSkip} style={{ marginTop: 12 }}>
              Skip for now
            </button>
          </div>
        )}
      </div>
    </div>
  )
}

// Final results page
function FinalResults({ stage1, stage2, stage3, stage4, selectedExpression, confirmedPrediction, onRestart, onCreateAvatar }) {
  const [emailSent, setEmailSent] = useState(false)
  const [email, setEmail] = useState('')
  const [emailSubmitting, setEmailSubmitting] = useState(false)

  const themes = stage1?.themes || stage1?.essenceThemes || []
  const lowestDim = (() => {
    const scores = {}
    if (stage3?.dimensions) {
      Object.entries(stage3.dimensions).forEach(([k, v]) => {
        scores[k] = typeof v === 'object' ? (v.score || 0) : v
      })
    } else {
      RADAR_DIMENSIONS.forEach(d => {
        const v = stage3?.[d.id]
        if (v !== undefined) scores[d.id] = typeof v === 'object' ? (v.score || 0) : v
      })
      if (Object.keys(scores).length === 0 && stage3?.scores) {
        Object.entries(stage3.scores).forEach(([k, v]) => {
          scores[k] = typeof v === 'object' ? (v.score || 0) : v
        })
      }
    }
    return RADAR_DIMENSIONS.reduce((acc, d) => {
      return (scores[d.id] || 0) < (scores[acc?.id] || 6) ? d : acc
    }, RADAR_DIMENSIONS[0])
  })()

  const radarScores = (() => {
    const s = {}
    if (stage3?.dimensions) {
      Object.entries(stage3.dimensions).forEach(([k, v]) => {
        s[k] = typeof v === 'object' ? (v.score || 0) : v
      })
    } else {
      RADAR_DIMENSIONS.forEach(d => {
        const v = stage3?.[d.id]
        if (v !== undefined) s[d.id] = typeof v === 'object' ? (v.score || 0) : v
      })
      if (Object.keys(s).length === 0 && stage3?.scores) {
        Object.entries(stage3.scores).forEach(([k, v]) => {
          s[k] = typeof v === 'object' ? (v.score || 0) : v
        })
      }
    }
    return s
  })()

  const handleEmailSubmit = async (e) => {
    e.preventDefault()
    if (!email.trim() || emailSubmitting) return
    setEmailSubmitting(true)
    try {
      // Save email to localStorage session so all future saves include it
      saveSession({ email: email.trim() })
    } catch {
      // Non-fatal
    }
    sessionStorage.setItem('publicFlowEmail', email.trim())
    setEmailSent(true)
    setEmailSubmitting(false)
  }

  const thread = stage2?.thread || stage2?.fullThread
  const rule = stage2?.rule || stage2?.protectiveRule || ''
  const rawSourceDesc = stage2?.sourceEvent || stage2?.source || ''
  const sourceDesc = typeof rawSourceDesc === 'string' ? rawSourceDesc
    : typeof rawSourceDesc === 'object' ? [rawSourceDesc.what, rawSourceDesc.who ? `(${rawSourceDesc.who})` : '', rawSourceDesc.approximateAge ? `around age ${rawSourceDesc.approximateAge}` : ''].filter(Boolean).join(' ')
    : ''

  return (
    <div className="vs-final">
      <div className="vs-final-label">Your Full Picture</div>
      <h1>The Thread</h1>
      <p className="vs-final-intro">
        Four stages. 35 sentences. Here is what came through.
      </p>

      {/* Stage 4: Essence Archetype */}
      {stage4 && (
        <div className="vs-final-section">
          <div className="vs-final-label">YOUR ESSENCE</div>
          <h3 className="vs-gold-text">{stage4.primaryArchetype?.name}</h3>
          {stage4.primaryArchetype?.essence && (
            <p className="vs-final-text" style={{ color: 'rgba(255,255,255,0.5)', marginBottom: 12 }}>{stage4.primaryArchetype.essence}</p>
          )}
          <p className="vs-final-text">{stage4.essenceBlend}</p>
        </div>
      )}

      {/* Stage 1: Essence */}
      <div className="vs-final-section">
        <span className="vs-final-section-label">Stage 1 — Your Essence</span>
        <h3>Who you were as a kid</h3>
        {themes.length > 0 && (
          <div className="vs-theme-tags" style={{ marginBottom: 10 }}>
            {themes.map((t, i) => (
              <span key={i} className="vs-theme-tag">
                {typeof t === 'string' ? t : t.label || t.name || String(t)}
              </span>
            ))}
          </div>
        )}
        {selectedExpression && (
          <p>Most charged: <strong style={{ color: 'var(--vs-text)' }}>{selectedExpression}</strong></p>
        )}
        {stage1?.summary && <p>{stage1.summary}</p>}
      </div>

      {/* Stage 2: Prediction */}
      <div className="vs-final-section">
        <span className="vs-final-section-label">Stage 2 — The Prediction</span>
        <h3>What got shut down</h3>
        {confirmedPrediction && (
          <p>Fear: <strong style={{ color: 'var(--vs-text)' }}>{confirmedPrediction}</strong></p>
        )}
        {sourceDesc && <p>Source: {sourceDesc}</p>}
        {rule && <p>Rule: &ldquo;{rule}&rdquo;</p>}
      </div>

      {/* Stage 3: Cost */}
      <div className="vs-final-section">
        <span className="vs-final-section-label">Stage 3 — The Cost</span>
        <h3>Where suppression hit hardest</h3>
        {Object.keys(radarScores).length > 0 && (
          <div className="vs-radar-wrap" style={{ marginBottom: 12 }}>
            <GenericRadar
              dimensions={RADAR_DIMENSIONS}
              scores={radarScores}
              maxLevel={5}
              size={240}
              showLabels={true}
              animate={true}
            />
          </div>
        )}
        {lowestDim && radarScores[lowestDim.id] && (
          <p>
            Your <strong style={{ color: 'var(--vs-text)' }}>{lowestDim.name}</strong> channel
            scored {radarScores[lowestDim.id]}/5. This is where it hits hardest.
          </p>
        )}
      </div>

      {/* Full thread narrative */}
      {(thread || (selectedExpression && confirmedPrediction)) && (
        <div className="vs-thread-full">
          <span className="vs-thread-full-label">The Full Thread</span>
          <p>
            {thread
              ? (typeof thread === 'string' ? thread : JSON.stringify(thread))
              : `You loved ${selectedExpression}. You learned that ${confirmedPrediction || 'expressing it was dangerous'}. ${sourceDesc ? `That belief started when ${sourceDesc}.` : ''} ${rule ? `You made a rule: "${rule}".` : ''} The cost shows up in every dimension of your life now.`
            }
          </p>
        </div>
      )}

      {/* Email capture */}
      <div className="vs-email-section">
        <h3>Save your results</h3>
        <p>Get a copy of your thread sent to you, plus what to do next.</p>
        {emailSent ? (
          <div className="vs-email-sent">Done. Check your inbox.</div>
        ) : (
          <form className="vs-email-form" onSubmit={handleEmailSubmit}>
            <input
              className="vs-email-input"
              type="email"
              placeholder="Your email address"
              value={email}
              onChange={e => setEmail(e.target.value)}
              required
            />
            <button
              className="vs-btn-primary"
              type="submit"
              disabled={emailSubmitting}
            >
              {emailSubmitting ? 'Saving...' : 'Send my results'}
            </button>
          </form>
        )}
      </div>

      {onCreateAvatar && (
        <button className="vs-btn-primary" onClick={onCreateAvatar} style={{ marginTop: 20 }}>
          Create your avatar
        </button>
      )}

      <button className="vs-restart-btn" onClick={onRestart}>
        Start again
      </button>
    </div>
  )
}

// ── Main Component ───────────────────────────────────────────────────────────

// Band rating — horizontal button strip for self-assessment
function BandRating({ label, bands, value, onChange }) {
  return (
    <div style={{ margin: '20px 0', width: '100%' }}>
      <p style={{ color: 'var(--vs-muted)', fontSize: '0.85rem', margin: '0 0 10px', textAlign: 'center' }}>{label}</p>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
        {bands.map((band) => (
          <button
            key={band.value}
            onClick={() => onChange(band.value)}
            style={{
              padding: '12px 16px', borderRadius: 12, border: '1.5px solid',
              borderColor: value === band.value ? 'var(--vs-pink)' : 'var(--vs-glass-border)',
              background: value === band.value ? 'rgba(217, 70, 239, 0.15)' : 'var(--vs-glass)',
              color: value === band.value ? 'var(--vs-pink)' : 'var(--vs-text)',
              fontSize: '0.9rem', fontWeight: 600, cursor: 'pointer', fontFamily: 'inherit',
              transition: 'all 0.15s', textAlign: 'left',
              display: 'flex', alignItems: 'center', gap: 12,
            }}
          >
            <span style={{
              width: 24, height: 24, borderRadius: '50%', flexShrink: 0,
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              fontSize: '0.7rem', fontWeight: 800,
              background: value === band.value ? 'var(--vs-pink)' : 'var(--vs-glass)',
              color: value === band.value ? '#000' : 'var(--vs-muted)',
              border: value === band.value ? 'none' : '1px solid var(--vs-glass-border)',
            }}>
              {band.value}
            </span>
            {band.label}
          </button>
        ))}
      </div>
    </div>
  )
}

const ESSENCE_BANDS = [
  { value: 0, label: "Can't even hear it anymore" },
  { value: 1, label: "I hear it but don't follow it" },
  { value: 2, label: 'I follow it sometimes' },
  { value: 3, label: 'I live from it every day' },
]

const VOICE_BANDS = [
  { value: 0, label: "Can't even hear it anymore" },
  { value: 1, label: "I hear it but I don't listen" },
  { value: 2, label: 'I listen to it sometimes' },
  { value: 3, label: 'It runs everything' },
]

// Archetype reveal — separate screen after Stage 1 results for emotional impact
function EssenceReveal({ results, blendResult, essenceName, onEssenceNameChange, onContinue }) {
  const [essenceRating, setEssenceRating] = useState(null)
  if (!results) return null
  const primary = results.primaryArchetype || {}
  const secondary = results.secondaryArchetype || {}
  const primaryFull = getArchetype(primary.id) || primary
  const secondaryFull = getArchetype(secondary.id) || secondary
  const blend = blendResult?.blended_essence || results.essenceBlend || ''
  const reveal = results.mirrorReveal || ''

  const handleContinue = () => {
    if (essenceRating !== null) saveSession({ essenceRating })
    onContinue()
  }

  return (
    <div className="vs-essence-reveal">
      <div className="vs-essence-reveal-inner">
        <div className="vs-essence-badge">Your Essence</div>
        <h1 className="vs-essence-name">{essenceName || primary.name || 'Your True Self'}</h1>
        {blend && <p className="vs-essence-tagline">{blend}</p>}

        {reveal && (
          <div className="vs-essence-mirror-card">
            <p className="vs-essence-mirror">{reveal}</p>
          </div>
        )}

        {(primary.name || secondary.name) && (
          <div className="vs-essence-blend-card">
            {primary.name && (
              <div className="vs-archetype-row">
                <span className="vs-archetype-label">Primary</span>
                <span className="vs-archetype-name">{primary.name}</span>
                <p className="vs-archetype-desc">{primary.essence || primaryFull.poetic_line}</p>
              </div>
            )}
            {secondary.name && (
              <div className="vs-archetype-row">
                <span className="vs-archetype-label">Secondary</span>
                <span className="vs-archetype-name vs-gold-text">{secondary.name}</span>
                <p className="vs-archetype-desc">{secondary.essence || secondaryFull.poetic_line}</p>
              </div>
            )}
          </div>
        )}

        <div className="vs-essence-naming">
          <label className="vs-essence-naming-label">Name your essence</label>
          <input
            className="vs-essence-name-input"
            type="text"
            value={essenceName}
            onChange={(e) => onEssenceNameChange(e.target.value)}
            placeholder="Your essence name"
            maxLength={40}
          />
          <p className="vs-essence-naming-hint">This becomes your identity. Edit it to make it yours.</p>
        </div>

        <BandRating
          label="How connected to your essence voice do you feel?"
          bands={ESSENCE_BANDS}
          value={essenceRating}
          onChange={setEssenceRating}
        />

        <button className="vs-cta vs-cta-gold" onClick={handleContinue} disabled={!essenceName?.trim()}>
          This is me
        </button>
      </div>
    </div>
  )
}


/**
 * Flow screen enum:
 * 'landing'
 * 'countdown'       — 3-2-1 before each stem
 * 'stem'            — recording active
 * 'transition'      — brief "got it" between stems
 * 'processing'      — AI processing screen
 * 'results_1'       — stage 1 results (energy + patterns + mirror)
 * 'archetype_reveal' — essence archetype + blend name + naming
 * 'selection_2'     — confirm prediction (after stage 2 layer 2)
 * 'results_2'       — stage 2 full thread
 * 'results_3'       — stage 3 radar
 * 'experience_intro' / 'exp_live' — experience game (onboarding)
 * 'category_intro'  — category stems (workshop)
 * 'category_reveal' / 'nudges' — category results (workshop)
 * 'signup_gate'     — auth gate (onboarding)
 * 'choose_quests'   — quest selection (onboarding)
 * 'path_definition' — per-quest path definition (onboarding)
 * 'place'            — dream location + branch scoring (onboarding, hour 2)
 * 'dimension_picker' — current + dream dimensions (onboarding, hour 2)
 * 'frequency'        — delivery frequency (onboarding, hour 2)
 * 'money_making'     — runway + ladder + path type + estimate (onboarding, hour 2)
 * 'commit'           — 1-3 weekly commitments (onboarding, hour 2)
 * 'avatar'          — Pixar avatar generation (both modes, at end)
 * 'golden_circle'    — final visualization (onboarding, hour 2)
 * 'download_app'    — app download links (onboarding)
 * 'final_results'   — summary (workshop)
 */

export default function VoiceStemFlow({ mode = 'workshop' }) {
  const isOnboarding = mode === 'onboarding'
  const { user } = useAuth()

  // ── Top-level screen state ──────────────────────────────────────────────
  const [screen, setScreen] = useState('landing')
  const [participantName, setParticipantName] = useState('')
  const [participantEmail, setParticipantEmail] = useState('')
  const [resumeLoading, setResumeLoading] = useState(() => {
    const p = new URLSearchParams(window.location.search).get('resume')
    return !!(p && /^[0-9a-f]{8}-/.test(p))
  })

  // ── Current position in the flow ───────────────────────────────────────
  // Which stage/layer/stemIndex we're on
  // Encoded as: { stageIndex: 0|1|2, layerIndex: null|0|1, stemIndex: 0..n }
  const [position, setPosition] = useState({ stageIndex: 0, layerIndex: null, stemIndex: 0 })

  // ── Context carried between stages ────────────────────────────────────
  const [selectedExpression, setSelectedExpression] = useState(null) // from selection_1
  const [confirmedPrediction, setConfirmedPrediction] = useState(null) // from selection_2
  const [selectedQuestLabel, setSelectedQuestLabel] = useState(null) // from quest picker (onboarding)

  // ── Transcripts accumulated per stage/layer ─────────────────────────
  // Map of stemId → transcript
  const transcriptsRef = useRef({})
  // Active in-flight transcription promises
  const pendingTranscriptionsRef = useRef([])

  // ── Stage results from AI ───────────────────────────────────────────
  const [stage1Results, setStage1Results] = useState(null)
  const [stage2Results, setStage2Results] = useState(null)
  const [stage3Results, setStage3Results] = useState(null)
  const [stage4Results, setStage4Results] = useState(null)
  const [stage5Results, setStage5Results] = useState(null)
  const [stage6Results, setStage6Results] = useState(null)
  const [blendResult, setBlendResult] = useState(null)
  const [essenceName, setEssenceName] = useState('')
  const [categoryResults, setCategoryResults] = useState(null)

  // ── Meditation (onboarding, between category reveal and path definition) ──
  const meditation = useMeditationRecorder()
  const [meditationPhase, setMeditationPhase] = useState(null) // null | 'recording' | 'processing' | 'done'
  const [_meditationResults, setMeditationResults] = useState(null)

  // ── Path definition (onboarding) ──────────────────────────────
  const [pathDefQuests, setPathDefQuests] = useState([])
  const [pathDefIndex, setPathDefIndex] = useState(0)
  const [_economicsData, setEconomicsData] = useState(null)
  // ── Hour 2 interactive data ──────────────────────────────────
  const [placeData, setPlaceData] = useState(null)
  const [_dimensionData, setDimensionData] = useState(null)
  const [frequencyData, setFrequencyData] = useState(null)
  const [_moneyData, setMoneyData] = useState(null)
  const [personaName, setPersonaName] = useState('')
  // Map of quest.id → precursor_level id (e.g. 'not_yet', 'been_paid')
  const [questPrecursors, setQuestPrecursors] = useState({})
  // Save precursors for ALL paths (not just the picked one) when user exits the picker
  const prevPathDefIndexRef = useRef(-1)
  useEffect(() => {
    if (prevPathDefIndexRef.current === -1 && pathDefIndex >= 0 && Object.keys(questPrecursors).length > 0) {
      // Batch update all quests with their precursor levels
      for (const [questId, level] of Object.entries(questPrecursors)) {
        supabase.from('quests').update({ precursor_level: level })
          .eq('id', questId)
          .then(({ error }) => {
            if (error) console.error('Precursor batch save error:', error)
          })
      }
    }
    prevPathDefIndexRef.current = pathDefIndex
  }, [pathDefIndex, questPrecursors])

  // ── Sidebar progress flags (derived from transitions) ─────────────
  const [pathDefDone, setPathDefDone] = useState(false)
  const [avatarGenerated, setAvatarGenerated] = useState(false)

  // ── Stage 5 results ref (used by handleSignupComplete) ─────────────
  const stage5ResultsRef = useRef(null)

  // ── Paused state ────────────────────────────────────────────────
  const [paused, setPaused] = useState(false)

  // ── Countdown state ────────────────────────────────────────────────
  const [countdownNum, setCountdownNum] = useState(3)
  const countdownRef = useRef(null)

  // ── Recording timer ───────────────────────────────────────────────
  const [stemSeconds, setStemSeconds] = useState(MAX_STEM_SECONDS)
  const stemTimerRef = useRef(null)

  // ── Processing stage label ────────────────────────────────────────
  const [processingStageKey, setProcessingStageKey] = useState(1)

  // ── Position ref (always-current, used by advanceStem from setTimeout) ──
  const positionRef = useRef(position)
  positionRef.current = position

  // ── Error state ───────────────────────────────────────────────────
  const [flowError, setFlowError] = useState(null)

  // ── Audio recorder ────────────────────────────────────────────────
  const { start, stop, audioBlob, error: recError, permissionGranted, requestPermission, isInApp, audioLevel } =
    useAudioRecorder({ onSilenceStop: () => handleStemDone() })

  // ── Computed: current stems list ─────────────────────────────────
  const context = { selectedExpression, confirmedPrediction, questLabel: selectedQuestLabel }
  const currentStems = getStemsForStage(position.stageIndex, position.layerIndex, context)
  const currentStem = currentStems[position.stemIndex] || null

  // ── Progress percent for progress bar ────────────────────────────
  // Both modes: 33 stems (6 + 13 + 10 + 4 category)
  const totalStems = 33
  const stemsCompleted = (() => {
    if (position.stageIndex === 0) return position.stemIndex
    if (position.stageIndex === 1) {
      const layer1done = 6
      if (position.layerIndex === null || position.layerIndex === 0) return layer1done + position.stemIndex
      return layer1done + 7 + position.stemIndex
    }
    if (position.stageIndex === 2) return 6 + 13 + position.stemIndex
    return 6 + 13 + 10 + position.stemIndex // stageIndex === 3 (category, workshop only)
  })()
  const progressPercent = Math.round((stemsCompleted / totalStems) * 100)

  // ── Progress label ────────────────────────────────────────────────
  const stageLabel = (() => {
    const total = 5
    if (position.stageIndex === 0) return `Stage 1 of ${total}  ·  Question ${position.stemIndex + 1} of ${currentStems.length}`
    if (position.stageIndex === 1) return `Stage 2 of ${total}  ·  Question ${position.stemIndex + 1} of ${currentStems.length}`
    if (position.stageIndex === 2) return `Stage 3 of ${total}  ·  Question ${position.stemIndex + 1} of ${currentStems.length}`
    return `What Makes You Different  ·  Question ${position.stemIndex + 1} of ${currentStems.length}`
  })()

  // ── Restore from localStorage / skip to stage on mount ───────────
  useEffect(() => {
    const params = new URLSearchParams(window.location.search)
    const skipTo = params.get('skip')
    const resumeStage = params.get('resume')

    // ?resume=UUID is handled by the remote resume effect — skip entirely
    if (resumeStage && /^[0-9a-f]{8}-/.test(resumeStage)) return

    // Onboarding mode: if localStorage has a workshop session (no blend/stage5),
    // start fresh so workshop data doesn't contaminate the onboarding flow.
    // Keep the session if it already has onboarding-stage data (choose_quests, etc).
    if (isOnboarding) {
      const existing = loadSession()
      if (existing && !existing.stage5Results && !existing.pathDefQuests) {
        clearSession()
        _sessionId = null
      }
    }

    const saved = loadSession()

    // Always restore saved state if it exists
    if (saved) {
      if (saved.selectedExpression) setSelectedExpression(saved.selectedExpression)
      if (saved.confirmedPrediction) setConfirmedPrediction(saved.confirmedPrediction)
      if (saved.stage1Results) setStage1Results(saved.stage1Results)
      if (saved.stage2Results) setStage2Results(saved.stage2Results)
      if (saved.stage3Results) setStage3Results(saved.stage3Results)
      if (saved.stage4Results) setStage4Results(saved.stage4Results)
      if (saved.stage5Results) { setStage5Results(saved.stage5Results); stage5ResultsRef.current = saved.stage5Results }
      if (saved.stage6Results) setStage6Results(saved.stage6Results)
      if (saved.blendResult) setBlendResult(saved.blendResult)
      if (saved.essenceName) setEssenceName(saved.essenceName)
      if (saved.categoryResults) setCategoryResults(saved.categoryResults)
      if (saved.selectedQuestLabel) setSelectedQuestLabel(saved.selectedQuestLabel)
      if (saved.avatar_generated) setAvatarGenerated(true)
      if (saved.placeData) setPlaceData(saved.placeData)
      if (saved.dimensionData) setDimensionData(saved.dimensionData)
      if (saved.frequencyData) setFrequencyData(saved.frequencyData)
      if (saved.moneyData) setMoneyData(saved.moneyData)
      if (saved.personaName) setPersonaName(saved.personaName)
      // pathDefDone: if avatar_generated or categoryResults exists and pathDefQuests were saved, path def was completed
      if (saved.avatar_generated && saved.pathDefQuests?.length > 0) setPathDefDone(true)
    }

    // ?skip=N jumps directly to that stage's recording
    if (skipTo) {
      const n = parseInt(skipTo, 10)
      if (n === 5) {
        setTimeout(() => setScreen('experience_intro'), 100)
        return
      }
      if (n === 6) {
        const s = loadSession()
        if (s?.stage6Results) {
          // Stage 6 already done — go to signup gate
          setTimeout(() => setScreen('signup_gate'), 100)
        } else if (s?.stage5Results) {
          // Stage 5 done — skip paid filter in onboarding, go to signup
          setStage5Results(s.stage5Results)
          stage5ResultsRef.current = s.stage5Results
          setTimeout(() => setScreen(isOnboarding ? 'signup_gate' : 'paid_intro'), 100)
        } else {
          setTimeout(() => setScreen('experience_intro'), 100)
        }
        return
      }
      const stageIdx = n - 1
      setTimeout(() => beginStage({ stageIndex: stageIdx }), 100)
      return
    }

    if (!saved) return

    // ?resume=N requires saved data from prior stages
    if (resumeStage) {
      setTimeout(() => {
        if (resumeStage === '2' && saved.stage1Results) {
          beginStage({ stageIndex: 1, layerIndex: 0 })
        } else if (resumeStage === 'selection_2' && saved.stage2Results) {
          setScreen('selection_2')
        } else if (resumeStage === 'results_1' && saved.stage1Results) {
          setScreen('results_1')
        } else if (resumeStage === 'results_2' && saved.stage2Results) {
          setScreen('results_2')
        } else if (resumeStage === '3' && saved.stage2Results) {
          beginStage({ stageIndex: 2 })
        } else if (resumeStage === 'results_3' && saved.stage3Results) {
          setScreen('results_3')
        } else if (resumeStage === '4' && saved.stage3Results) {
          setScreen('category_intro')
        } else if (resumeStage === 'nudges' && saved.categoryResults) {
          setScreen('nudges')
        } else if (resumeStage === 'avatar') {
          setScreen('avatar')
        } else if (resumeStage === 'final' && saved.stage4Results) {
          setScreen('final_results')
        }
      }, 100)
    } else if (saved.archetype_generated || saved.completed) {
      // archetype_generated = true is set after Stage 1 (which includes archetype)
      if (saved.avatar_generated) {
        // Avatar done — go to golden circle (onboarding) or final (workshop)
        setScreen(isOnboarding ? 'golden_circle' : 'final_results')
      } else if (saved.categoryResults) {
        if (isOnboarding && saved.pathDefQuests?.length > 0) {
          setPathDefQuests(saved.pathDefQuests)
          setPathDefIndex(saved.pathDefQuests.length === 1 ? 0 : -1)
        }
        // Resume to the furthest completed stage in hour 2 interactive block
        if (isOnboarding) {
          if (saved.moneyData) setScreen('commit')
          else if (saved.frequencyData) setScreen('money_making')
          else if (saved.dimensionData) setScreen('frequency')
          else if (saved.placeData) setScreen('dimension_picker')
          else setScreen('place')
        } else {
          setScreen('final_results')
        }
      } else if (isOnboarding && saved.pathDefQuests?.length > 0) {
        // Past choose quests, need category stems
        setPathDefQuests(saved.pathDefQuests)
        setPathDefIndex(saved.pathDefQuests.length === 1 ? 0 : -1)
        setScreen('category_intro')
      } else if (saved.stage6Results) {
        // Paid filter done — go to signup
        setScreen('signup_gate')
      } else if (saved.stage5Results) {
        // Experience game done — skip paid filter in onboarding, go to signup
        setScreen(isOnboarding ? 'signup_gate' : 'category_intro')
      } else if (saved.stage3Results) {
        // All stems done, route to next phase
        setScreen(isOnboarding ? 'experience_intro' : 'category_intro')
      } else if (saved.stage2Results) {
        // Stage 2 done, need Stage 3
        setScreen('results_2')
      } else {
        // Only Stage 1 done (archetype generated), need Stage 2
        setScreen('results_1')
      }
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // ── Remote resume: fetch session from Supabase by UUID ────────────
  useEffect(() => {
    const params = new URLSearchParams(window.location.search)
    const resumeId = params.get('resume')
    if (!resumeId || !/^[0-9a-f]{8}-/.test(resumeId)) return

    setResumeLoading(true)

    const fetchAndRestore = async () => {
      try {
        const url = import.meta.env.VITE_SUPABASE_URL
        const key = import.meta.env.VITE_SUPABASE_ANON_KEY
        const res = await fetch(
          `${url}/rest/v1/public_leads?id=eq.${resumeId}&select=flow_results`,
          { headers: { 'apikey': key, 'Authorization': `Bearer ${key}` } }
        )
        const rows = await res.json()
        if (!rows?.[0]?.flow_results) {
          setResumeLoading(false)
          return
        }

        const data = rows[0].flow_results

        // Store in localStorage so ongoing saves merge correctly
        localStorage.setItem(STORAGE_KEY, JSON.stringify(data))
        _sessionId = resumeId

        // Restore all state variables
        if (data.selectedExpression) setSelectedExpression(data.selectedExpression)
        if (data.confirmedPrediction) setConfirmedPrediction(data.confirmedPrediction)
        if (data.stage1Results) setStage1Results(data.stage1Results)
        if (data.stage2Results) setStage2Results(data.stage2Results)
        if (data.stage3Results) setStage3Results(data.stage3Results)
        if (data.stage4Results) setStage4Results(data.stage4Results)
        if (data.stage5Results) { setStage5Results(data.stage5Results); stage5ResultsRef.current = data.stage5Results }
        if (data.stage6Results) setStage6Results(data.stage6Results)
        if (data.blendResult) setBlendResult(data.blendResult)
        if (data.essenceName) setEssenceName(data.essenceName)
        if (data.categoryResults) setCategoryResults(data.categoryResults)
        if (data.selectedQuestLabel) setSelectedQuestLabel(data.selectedQuestLabel)
        if (data.name) setParticipantName(data.name)
        if (data.email) setParticipantEmail(data.email)
        if (data.avatar_generated) setAvatarGenerated(true)
        if (data.placeData) setPlaceData(data.placeData)
        if (data.dimensionData) setDimensionData(data.dimensionData)
        if (data.frequencyData) setFrequencyData(data.frequencyData)
        if (data.moneyData) setMoneyData(data.moneyData)
        if (data.personaName) setPersonaName(data.personaName)
        if (data.avatar_generated && data.pathDefQuests?.length > 0) setPathDefDone(true)

        // Allow &screen= override to jump to a specific step
        const screenOverride = params.get('screen')
        if (screenOverride) {
          if (data.pathDefQuests?.length > 0) {
            setPathDefQuests(data.pathDefQuests)
            setPathDefIndex(data.pathDefQuests.length === 1 ? 0 : -1)
          }
          setScreen(screenOverride)
          setResumeLoading(false)
          return
        }

        // Navigate to the correct resume point
        if (data.avatar_generated) {
          setScreen(isOnboarding ? 'golden_circle' : 'final_results')
        } else if (data.categoryResults) {
          if (isOnboarding && data.pathDefQuests?.length > 0) {
            setPathDefQuests(data.pathDefQuests)
            setPathDefIndex(data.pathDefQuests.length === 1 ? 0 : -1)
          }
          // Resume to the furthest completed stage in hour 2 interactive block
          if (isOnboarding) {
            if (data.moneyData) setScreen('commit')
            else if (data.frequencyData) setScreen('money_making')
            else if (data.dimensionData) setScreen('frequency')
            else if (data.placeData) setScreen('dimension_picker')
            else setScreen('place')
          } else {
            setScreen('final_results')
          }
        } else if (isOnboarding && data.pathDefQuests?.length > 0) {
          // Past choose quests, need category stems
          setPathDefQuests(data.pathDefQuests)
          setPathDefIndex(data.pathDefQuests.length === 1 ? 0 : -1)
          setScreen('category_intro')
        } else if (data.stage6Results) {
          setScreen('signup_gate')
        } else if (data.stage5Results) {
          setScreen(isOnboarding ? 'signup_gate' : 'category_intro')
        } else if (data.stage3Results) {
          setScreen(isOnboarding ? 'experience_intro' : 'category_intro')
        } else if (data.stage2Results) {
          setScreen('results_2')
        } else if (data.archetype_generated || data.stage1Results) {
          setScreen('results_1')
        }

        setResumeLoading(false)
      } catch (err) {
        console.error('Failed to load session from server:', err)
        setResumeLoading(false)
      }
    }

    fetchAndRestore()
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // ── Cleanup timers on unmount ─────────────────────────────────────
  useEffect(() => {
    return () => {
      if (countdownRef.current) clearInterval(countdownRef.current)
      if (stemTimerRef.current) clearInterval(stemTimerRef.current)
    }
  }, [])

  // ── Auto-save essence profile when user authenticates ─────────────
  // Handles onboarding (user appears after signup), workshop (user already exists),
  // and returning users (user exists on mount). Fires once via ref guard.
  const essenceProfileSavedRef = useRef(false)
  useEffect(() => {
    if (user?.id && stage4Results?.primaryArchetype?.id && essenceName && !essenceProfileSavedRef.current) {
      essenceProfileSavedRef.current = true
      saveEssenceProfile(essenceName)
    }
  }, [user, stage4Results, essenceName, saveEssenceProfile])

  // ── Watch for audioBlob from recorder ────────────────────────────
  // When recording stops, kick off transcription immediately
  const currentStemIdRef = useRef(null)
  useEffect(() => {
    if (!audioBlob || !currentStemIdRef.current) return
    const stemId = currentStemIdRef.current
    currentStemIdRef.current = null

    // Kick off transcription immediately — it runs in the background
    const promise = transcribeAudio(audioBlob)
      .then(result => {
        const transcript = result?.transcript || ''
        transcriptsRef.current[stemId] = transcript
      })
      .catch(err => {
        console.warn('Transcription failed for', stemId, err)
        // Store empty string on failure — processStage can handle it
        transcriptsRef.current[stemId] = ''
      })

    pendingTranscriptionsRef.current.push(promise)
  }, [audioBlob])

  // ── Start a countdown then begin recording ─────────────────────
  const startCountdownThenRecord = useCallback((stemId) => {
    // Clear any existing timers first (prevents stacking on resume/rapid calls)
    if (countdownRef.current) { clearInterval(countdownRef.current); countdownRef.current = null }
    if (stemTimerRef.current) { clearInterval(stemTimerRef.current); stemTimerRef.current = null }

    setCountdownNum(3)
    setScreen('countdown')

    const maxSecs = stemId.startsWith('sc_') ? MAX_CATEGORY_SECONDS : MAX_STEM_SECONDS

    let count = 3
    countdownRef.current = setInterval(() => {
      count -= 1
      if (count <= 0) {
        clearInterval(countdownRef.current)
        countdownRef.current = null
        currentStemIdRef.current = stemId
        setStemSeconds(maxSecs)
        setScreen('stem')
        start()

        // visible countdown (30s or 60s depending on stem type)
        let secs = maxSecs
        stemTimerRef.current = setInterval(() => {
          secs -= 1
          setStemSeconds(secs)
          if (secs <= 0) {
            clearInterval(stemTimerRef.current)
            stemTimerRef.current = null
            handleStemDone()
          }
        }, 1000)
      } else {
        setCountdownNum(count)
      }
    }, 1000)
  }, [start]) // eslint-disable-line react-hooks/exhaustive-deps

  // ── Handle stem done (timer end, silence, or manual Done) ─────
  const handleStemDone = useCallback(() => {
    if (stemTimerRef.current) {
      clearInterval(stemTimerRef.current)
      stemTimerRef.current = null
    }
    stop()
    setScreen('transition')

    // After 1 second, advance to next stem or move to processing
    setTimeout(() => {
      advanceStem()
    }, 1000)
  }, [stop]) // eslint-disable-line react-hooks/exhaustive-deps

  // ── Advance to next stem in the current stage/layer ───────────
  const advanceStem = useCallback(() => {
    const pos = positionRef.current
    const stems = getStemsForStage(pos.stageIndex, pos.layerIndex, { selectedExpression, confirmedPrediction, questLabel: selectedQuestLabel })
    const nextIndex = pos.stemIndex + 1

    if (nextIndex < stems.length) {
      setPosition({ ...pos, stemIndex: nextIndex })
      startCountdownThenRecord(stems[nextIndex].id)
    } else {
      triggerProcessing(pos.stageIndex, pos.layerIndex)
    }
  }, [selectedExpression, confirmedPrediction, startCountdownThenRecord]) // eslint-disable-line react-hooks/exhaustive-deps

  // ── Trigger AI processing for a stage/layer ───────────────────
  const triggerProcessing = useCallback(async (stageIndex, layerIndex) => {
    setScreen('processing')
    setFlowError(null)

    // processingStageKey 4 (archetype) is set inside the stageIndex === 0 block
    if (stageIndex === 0) setProcessingStageKey(1)
    else if (stageIndex === 1 && layerIndex === 0) setProcessingStageKey('2a')
    else if (stageIndex === 1 && layerIndex === 1) setProcessingStageKey('2b')
    else if (stageIndex === 2) setProcessingStageKey(3)
    else if (stageIndex === 3) setProcessingStageKey(7)

    // Wait for all in-flight transcriptions to complete
    const pending = [...pendingTranscriptionsRef.current]
    pendingTranscriptionsRef.current = []
    await Promise.allSettled(pending)

    // Build transcript array for this stage/layer
    const stems = getStemsForStage(stageIndex, layerIndex, { selectedExpression, confirmedPrediction, questLabel: selectedQuestLabel })
    const transcripts = stems.map(stem => ({
      stemId: stem.id,
      stemText: stem.text,
      transcript: transcriptsRef.current[stem.id] || '',
    }))

    // Guard: if no transcripts captured, don't process
    const hasContent = transcripts.some(t => t.transcript.trim().length > 0)
    if (!hasContent) {
      setFlowError('We didn\'t catch your answers. Check your mic is working and try again.')
      return
    }

    // Save transcripts immediately BEFORE AI processing (survives processing failures)
    const stageKey = stageIndex === 0 ? 'stage1Transcripts'
      : stageIndex === 1 ? 'stage2Transcripts'
      : stageIndex === 2 ? 'stage3Transcripts'
      : 'categoryTranscripts'
    saveSession({ [stageKey]: transcriptsRef.current })

    try {
      if (stageIndex === 0) {
        // Stage 1 — cluster essence themes
        const results = await processStage(1, transcripts, {})
        setStage1Results(results)
        const energy = results?.energy || 'your essence'
        const expression = results?.essenceSummary || energy
        setSelectedExpression(expression)

        // Run archetype AI using Stage 1 transcripts (childhood memories = most resonant)
        setProcessingStageKey(4)
        const archetypeResults = await processStage(4, transcripts, {
          selectedExpression: expression,
          stage1Mirror: results?.mirror || '',
          woundScene: '',
          nsLabel: '',
          lowestDimension: '',
        })
        setStage4Results(archetypeResults)

        // Save + show results immediately — user reads their energy/patterns
        // while the blend name generates in the background
        const primaryData = getArchetype(archetypeResults.primaryArchetype?.id)
        const secondaryData = getArchetype(archetypeResults.secondaryArchetype?.id)

        // Set fallback essence name immediately (overwritten when blend completes)
        setEssenceName(primaryData?.name || archetypeResults.primaryArchetype?.name || 'Your True Self')

        saveSession({
          stage1Transcripts: transcriptsRef.current,
          stage1Results: results,
          selectedExpression: expression,
          stage4Results: archetypeResults,
          archetype_generated: true,
        })
        setScreen('results_1')

        // Fire blend name in background — user is reading results_1
        if (primaryData && secondaryData) {
          supabase.functions.invoke('essence-mirror-blend', {
            body: {
              primary: {
                name: primaryData.name,
                poetic_line: primaryData.poetic_line,
                superpower: primaryData.superpower,
                essence_wound: primaryData.essence_wound,
                poetic_vision: primaryData.poetic_vision,
                energetic_transmission: primaryData.energetic_transmission,
                north_star: primaryData.north_star,
                vision_in_action: primaryData.vision_in_action,
              },
              secondary: {
                name: secondaryData.name,
                poetic_line: secondaryData.poetic_line,
                superpower: secondaryData.superpower,
                essence_wound: secondaryData.essence_wound,
                poetic_vision: secondaryData.poetic_vision,
                energetic_transmission: secondaryData.energetic_transmission,
                north_star: secondaryData.north_star,
                vision_in_action: secondaryData.vision_in_action,
              },
            },
          }).then(({ data: blendData }) => {
            if (blendData?.blended_name) {
              setBlendResult(blendData)
              setEssenceName(blendData.blended_name.replace(/^The\s+/i, ''))
              saveSession({ blendResult: blendData, essenceName: blendData.blended_name.replace(/^The\s+/i, '') })
            }
          }).catch(blendErr => {
            console.warn('Blend API error:', blendErr)
          })
        }

      } else if (stageIndex === 1 && layerIndex === 0) {
        // Stage 2 layer 1 — extract prediction
        // Layer 2 (origin tracing) skipped in merged onboarding — moves to future pacing
        const results = await processStage(2, transcripts, { selectedExpression })
        setStage2Results(results)
        saveSession({ stage2Transcripts: transcriptsRef.current, stage2Results: results })
        const predictions = results?.predictions || results?.dominantPredictions || []
        const singlePrediction = results?.dominantPrediction || results?.prediction
        if (predictions.length > 0) {
          setScreen('selection_2')
        } else if (singlePrediction) {
          // Single prediction — auto-confirm and skip to results
          setConfirmedPrediction(singlePrediction)
          saveSession({ confirmedPrediction: singlePrediction })
          setScreen('results_2')
        } else {
          // Fallback
          setScreen('selection_2')
        }

      } else if (stageIndex === 1 && layerIndex === 1) {
        // Stage 2 layer 3 — extract source
        // Merge layer 2 transcripts with layer 3 for final processing
        const layer2Stems = getStemsForStage(1, 0, { selectedExpression, confirmedPrediction, questLabel: selectedQuestLabel })
        const layer2Transcripts = layer2Stems.map(stem => ({
          stemId: stem.id,
          stemText: stem.text,
          transcript: transcriptsRef.current[stem.id] || '',
        }))
        const allLayer2And3 = [...layer2Transcripts, ...transcripts]
        const results = await processStage(2, allLayer2And3, { selectedExpression, confirmedPrediction, questLabel: selectedQuestLabel })
        setStage2Results(results)
        saveSession({
          stage1Results: stage1Results,
          stage2Transcripts: transcriptsRef.current,
          stage2Results: results,
        })
        setScreen('results_2')

      } else if (stageIndex === 2) {
        // Stage 3 — dimension scoring
        const results = await processStage(3, transcripts, { selectedExpression, confirmedPrediction, questLabel: selectedQuestLabel })
        setStage3Results(results)
        const s2Results = stage2Results
        saveSession({
          stage1Results,
          stage2Results: s2Results,
          stage3Transcripts: transcriptsRef.current,
          stage3Results: results,
        })
        setScreen('results_3')
      } else if (stageIndex === 3) {
        // Category synthesis — send all prior data + category transcripts + quest context
        const results = await processStage(7, transcripts, {
          stage1Energy: stage1Results?.energy || '',
          stage1Summary: stage1Results?.essenceSummary || stage1Results?.energy || '',
          confirmedPrediction: confirmedPrediction || '',
          rule: stage2Results?.rule || stage2Results?.protectiveRule || '',
          protectivePattern: stage2Results?.protectivePattern || '',
          woundStage: stage2Results?.woundStage || '',
          woundScene: stage2Results?.woundScene || '',
          nsLabel: stage2Results?.nsLabel || '',
          lowestDimension: stage3Results?.lowestDimension || '',
          primaryArchetype: stage4Results?.primaryArchetype?.name || '',
          secondaryArchetype: stage4Results?.secondaryArchetype?.name || '',
          essenceBlend: stage4Results?.essenceBlend || '',
          questLabel: selectedQuestLabel || '',
        })
        setCategoryResults(results)
        saveSession({ categoryResults: results })

        // Persist category data to quest row
        if (pathDefIndex >= 0 && pathDefQuests[pathDefIndex]?.id) {
          supabase.from('quests').update({
            flow_statement: results.categoryStatement || null,
            category_name: results.categoryName || null,
            super_profile: results.superProfile || null,
            suggested_naics: results.suggestedNaics || null,
          }).eq('id', pathDefQuests[pathDefIndex].id)
            .then(({ error }) => {
              if (error) console.error('Category persist error:', error)
            })
        }

        setScreen('category_reveal')
      }
    } catch (err) {
      console.error('processStage error:', err)
      setFlowError('Something went wrong analysing your responses. Tap to retry.')
    }
  }, [selectedExpression, confirmedPrediction, stage1Results, stage2Results, stage3Results, stage4Results]) // eslint-disable-line react-hooks/exhaustive-deps

  // ── Begin a new stage/layer ────────────────────────────────────
  const beginStage = useCallback(({ stageIndex, layerIndex = null }) => {
    const stems = getStemsForStage(stageIndex, layerIndex, { selectedExpression, confirmedPrediction, questLabel: selectedQuestLabel })
    if (!stems.length) return
    setPosition({ stageIndex, layerIndex, stemIndex: 0 })
    startCountdownThenRecord(stems[0].id)
  }, [selectedExpression, confirmedPrediction, startCountdownThenRecord])

  // ── Permission + start flow ───────────────────────────────────
  const handleStart = async () => {
    if (!permissionGranted) {
      const ok = await requestPermission()
      if (!ok) return
    }
    saveSession({ name: participantName.trim(), email: participantEmail.trim().toLowerCase() })
    beginStage({ stageIndex: 0, layerIndex: null })
  }

  // ── Restart ────────────────────────────────────────────────────
  const handleRestart = () => {
    clearSession()
    transcriptsRef.current = {}
    pendingTranscriptionsRef.current = []
    setStage1Results(null)
    setStage2Results(null)
    setStage3Results(null)
    setStage4Results(null)
    setStage5Results(null)
    setStage6Results(null)
    setSelectedExpression(null)
    setConfirmedPrediction(null)
    setCategoryResults(null)
    setPosition({ stageIndex: 0, layerIndex: null, stemIndex: 0 })
    setFlowError(null)
    stage5ResultsRef.current = null
    setPathDefDone(false)
    setAvatarGenerated(false)
    setScreen('landing')
  }

  // ── Selection bridge handler ───────────────────────────────────
  const handleSelection2 = (option) => {
    const label = typeof option === 'string' ? option : option.label || option.text || String(option)
    setConfirmedPrediction(label)
    saveSession({ confirmedPrediction: label })
    // Skip Layer 2 — go straight to results
    setTimeout(() => setScreen('results_2'), 400)
  }

  // ── Error retry ────────────────────────────────────────────────
  const handleRetryProcessing = () => {
    setFlowError(null)
    if (processingStageKey === 4) {
      // Archetype retry — re-run Stage 1 processing which includes archetype
      triggerProcessing(0, null)
    } else {
      triggerProcessing(position.stageIndex, position.layerIndex)
    }
  }

  // ── Pause / Resume / Start Over ──────────────────────────────
  const handlePause = useCallback(() => {
    if (stemTimerRef.current) { clearInterval(stemTimerRef.current); stemTimerRef.current = null }
    if (countdownRef.current) { clearInterval(countdownRef.current); countdownRef.current = null }
    currentStemIdRef.current = null // prevent partial blob from being transcribed
    stop()
    setPaused(true)
  }, [stop])

  const handleResume = useCallback(() => {
    setPaused(false)
    if (currentStem) {
      startCountdownThenRecord(currentStem.id)
    }
  }, [currentStem, startCountdownThenRecord])

  const handleStartOver = () => {
    setPaused(false)
    if (countdownRef.current) { clearInterval(countdownRef.current); countdownRef.current = null }
    if (stemTimerRef.current) { clearInterval(stemTimerRef.current); stemTimerRef.current = null }
    stop()
    setScreen('landing')
  }

  // ── Save essence profile to DB (any mode, if authenticated) ──

  const saveEssenceProfile = useCallback(async (finalName) => {
    if (!user?.id) return
    const s4 = stage4Results
    if (!s4?.primaryArchetype?.id) return
    const primaryData = getArchetype(s4.primaryArchetype.id)
    const secondaryData = getArchetype(s4.secondaryArchetype?.id)

    // essence_profiles upsert
    supabase.from('essence_profiles').upsert({
      user_id: user.id,
      primary_archetype: s4.primaryArchetype.id,
      secondary_archetype: s4.secondaryArchetype?.id || null,
      blended_name: finalName,
      blended_narrative: blendResult?.blended_essence || null,
      blended_superpower: blendResult?.blended_superpower || null,
      blended_wound: blendResult?.blended_wound || null,
      question_responses: {
        source: 'voice_stems',
        stage1: stage1Results ? { expression: selectedExpression } : null,
        stage2: stage2Results ? { prediction: confirmedPrediction } : null,
      },
      updated_at: new Date().toISOString(),
    }, { onConflict: 'user_id' }).then(({ error }) => {
      if (error) console.error('essence_profiles upsert error:', error)
    })

    // lead_flow_profiles insert (latest row wins on read side)
    // Includes onboarding promotion data: protective voice, wound, dimensions
    const displayName = user.user_metadata?.display_name || user.user_metadata?.name || null
    const s2 = stage2Results
    const s3 = stage3Results
    supabase.from('lead_flow_profiles').insert({
      user_id: user.id,
      email: user.email,
      user_name: displayName,
      essence_archetype: primaryData?.name || s4.primaryArchetype.name,
      custom_essence_name: finalName,
      custom_essence_fields: {
        tagline: blendResult?.blended_essence || primaryData?.essence,
        essence: blendResult?.blended_essence || primaryData?.poetic_line,
        superpower: blendResult?.blended_superpower || primaryData?.superpower,
        wound: blendResult?.blended_wound || primaryData?.essence_wound,
        vision: blendResult?.blended_vision || primaryData?.poetic_vision,
        north_star: primaryData?.north_star,
        energetic_transmission: primaryData?.energetic_transmission,
        recognition_pattern: primaryData?.recognition_pattern,
        vision_in_action: primaryData?.vision_in_action,
        inner_child: primaryData?.inner_child_desire,
        characters: primaryData?.characters?.join(', '),
        secondary_archetype: secondaryData?.name || null,
      },
      detected_protective_voice: s2?.protectiveVoice?.id || null,
      wound_data: s2 ? {
        woundStage: s2.woundStage,
        woundScene: s2.woundScene,
        rule: s2.rule,
        protectivePattern: s2.protectivePattern,
        nsLabel: s2.nsLabel,
        nsArchetype: s2.nsArchetype,
      } : null,
      onboarding_dimensions: s3?.dimensions || null,
      onboarding_snapshot: (stage1Results || s2 || s3) ? {
        stage1: stage1Results || null,
        stage2: s2 || null,
        stage3: s3 || null,
        captured_at: new Date().toISOString(),
      } : null,
      promoted_at: new Date().toISOString(),
    }).then(({ error }) => {
      if (error) console.error('lead_flow_profiles insert error:', error)
    })
  }, [user, stage4Results, blendResult, stage1Results, stage2Results, stage3Results, selectedExpression, confirmedPrediction])

  // ── Signup + Dome Ratings Bridge ──────────────────────────────

  const handleSignupComplete = useCallback(async (authedUser) => {
    if (!authedUser?.id) return

    // Persist email so subsequent saves (category stems etc.) merge into the correct public_leads row
    if (authedUser.email) {
      saveSession({ email: authedUser.email })
    }

    // Build dome ratings from stage 5+6 results
    const s5 = stage5ResultsRef.current
    const s6 = stage6Results
    if (!s5) {
      setScreen(isOnboarding ? 'choose_quests' : 'download_app')
      return
    }

    const rows = []
    const now = new Date().toISOString()
    // Stage 6 path activities = fun + wants to get paid
    ;(s6?.path || []).forEach(a => {
      rows.push({ user_id: authedUser.id, node_id: a.id, ns_state: 'fun', want_paid: true, updated_at: now })
    })
    // Stage 6 passion activities = fun + doesn't want to get paid
    ;(s6?.hobby || []).forEach(a => {
      rows.push({ user_id: authedUser.id, node_id: a.id, ns_state: 'fun', want_paid: false, updated_at: now })
    })
    // Fun activities not in stage 6 results (skipped paid filter or no paid filter in onboarding)
    const s6Ids = new Set([...(s6?.path || []).map(a => a.id), ...(s6?.hobby || []).map(a => a.id)])
    ;(s5.fun || []).forEach(a => {
      if (!s6Ids.has(a.id)) {
        rows.push({ user_id: authedUser.id, node_id: a.id, ns_state: 'fun', want_paid: null, updated_at: now })
      }
    })
    // Not fun = bored
    ;(s5.notFun || []).forEach(a => {
      rows.push({ user_id: authedUser.id, node_id: a.id, ns_state: 'bored', want_paid: false, updated_at: now })
    })

    if (rows.length > 0) {
      const { error } = await supabase
        .from('experience_dome_ratings')
        .upsert(rows, { onConflict: 'user_id,node_id' })
      if (error) {
        console.error('Failed to save dome ratings:', error)
      }
    }

    setScreen(isOnboarding ? 'choose_quests' : 'download_app')
  }, [stage6Results, isOnboarding]) // eslint-disable-line react-hooks/exhaustive-deps

  // ── Meditation handlers ────────────────────────────────────────

  async function handleStartMeditation() {
    const questId = pathDefQuests[pathDefIndex]?.id
    if (!user?.id || !questId) return
    setMeditationPhase('recording')
    await meditation.startMeditation(user.id, questId)
  }

  async function handleStopMeditation() {
    setMeditationPhase('processing')
    const result = await meditation.stopMeditation()

    if (result?.fullTranscript) {
      try {
        const questId = pathDefQuests[pathDefIndex]?.id
        const context = {
          questLabel: selectedQuestLabel || pathDefQuests[pathDefIndex]?.label || '',
          primaryArchetype: stage4Results?.primaryArchetype?.name || '',
          protectiveVoice: stage2Results?.protectiveVoice?.id || stage2Results?.protectivePattern || '',
          confirmedPrediction: confirmedPrediction || '',
          questId,
        }
        const extractionResults = await processMeditationTranscript(
          result.recordingId,
          result.fullTranscript,
          context
        )
        if (questId) {
          const gameData = await mergeExtractionToGame(user.id, questId, extractionResults)
          setMeditationResults({ ...extractionResults, gameData })
        } else {
          setMeditationResults(extractionResults)
        }
      } catch (err) {
        console.warn('Meditation processing failed:', err)
        // Non-fatal: interactive block can still proceed
      }
    }

    setMeditationPhase('done')
    // Continue to place screen (hour 2 interactive block)
    setScreen('place')
  }

  // ── Render ─────────────────────────────────────────────────────

  // Show loading while fetching remote session
  if (resumeLoading) {
    return (
      <div className="vs">
        <div className="vs-container">
          <ProcessingScreen stage={1} />
        </div>
      </div>
    )
  }

  return (
    <div className="vs">
      <div className="vs-container">

        {/* LANDING */}
        {screen === 'landing' && (
          <div className="vs-landing">
            <div className="vs-landing-label">Essence Journey</div>
            <h1>Suppression → Essence</h1>
            <p className="vs-landing-desc">
              {isOnboarding
                ? "Speak fast. Don't think. First thing that comes. 5 stages, about 20 minutes."
                : "You'll complete sentences out loud. Speak fast. Don't think. First thing that comes. 33 questions, 5 stages, about 20 minutes."
              }
            </p>

            {isInApp && (
              <div className="vs-inapp-warning">
                Open this in Safari or Chrome. In-app browsers don&apos;t support microphone recording.
              </div>
            )}

            <div className="vs-landing-stages">
              {[
                { n: 1, label: 'Living from Essence', desc: '6 questions — who you were as a kid' },
                { n: 2, label: 'Essence Suppressed', desc: '13 questions — what shut it down and why' },
                { n: 3, label: 'Consequences', desc: '10 questions — the cost of suppression now' },
                { n: 4, label: 'What Makes You Different', desc: '5 questions — your unique angle' },
                { n: 5, label: 'Essence Challenge', desc: 'test your prediction this week' },
                ...(isOnboarding ? [
                  { n: 6, label: 'The Experience Game', desc: '87 activities — what lights you up' },
                ] : []),
              ].map(s => (
                <div key={s.n} className="vs-stage-pill">
                  <div className="vs-stage-pill-num">{s.n}</div>
                  <div className="vs-stage-pill-info">
                    <strong>{s.label}</strong>
                    <span>{s.desc}</span>
                  </div>
                </div>
              ))}
            </div>

            {!isOnboarding && (
              <div className="vs-landing-form">
                <input
                  type="text"
                  placeholder="Your name"
                  value={participantName}
                  onChange={(e) => setParticipantName(e.target.value)}
                  className="vs-input"
                />
                <input
                  type="email"
                  placeholder="Your email"
                  value={participantEmail}
                  onChange={(e) => setParticipantEmail(e.target.value)}
                  className="vs-input"
                />
              </div>
            )}

            {recError && <div className="vs-error-msg">{recError}</div>}

            <button
              className="vs-btn-primary"
              onClick={handleStart}
              disabled={isInApp || (!isOnboarding && (!participantName.trim() || !participantEmail.trim()))}
            >
              {permissionGranted ? 'Begin' : 'Allow microphone and begin'}
            </button>
          </div>
        )}

        {/* PAUSED OVERLAY */}
        {paused && (
          <div className="vs-stem-screen">
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', flex: 1, gap: 16, padding: 24 }}>
              <h2 style={{ color: 'var(--vs-text)', margin: 0 }}>Paused</h2>
              <p style={{ color: 'var(--vs-muted)', margin: 0, textAlign: 'center' }}>
                Take your time. When you are ready, pick up where you left off.
              </p>
              <button className="vs-btn-primary" onClick={handleResume} style={{ marginTop: 12 }}>
                Resume
              </button>
              <button className="vs-btn-ghost" onClick={handleStartOver}>
                Start over
              </button>
            </div>
          </div>
        )}

        {/* COUNTDOWN */}
        {screen === 'countdown' && !paused && currentStem && (
          <div className="vs-stem-screen">
            <ProgressBar label={stageLabel} percent={progressPercent} />
            <CountdownOverlay count={countdownNum} stemText={currentStem.text} />
            <button
              className="vs-btn-ghost"
              onClick={handlePause}
              style={{ position: 'absolute', top: 16, right: 16, fontSize: '0.85rem' }}
            >
              Pause
            </button>
          </div>
        )}

        {/* STEM (recording active) */}
        {screen === 'stem' && !paused && currentStem && (
          <div className="vs-stem-screen">
            <ProgressBar label={stageLabel} percent={progressPercent} />
            <div className="vs-stem-text">{currentStem.text}</div>
            <RecordingZone
              secondsLeft={stemSeconds}
              onDone={handleStemDone}
              audioLevel={audioLevel}
            />
            <button
              className="vs-btn-ghost"
              onClick={handlePause}
              style={{ position: 'absolute', top: 16, right: 16, fontSize: '0.85rem' }}
            >
              Pause
            </button>
          </div>
        )}

        {/* TRANSITION (brief "got it") */}
        {screen === 'transition' && !paused && (
          <div className="vs-stem-screen">
            <div className="vs-transition">
              <div className="vs-got-it">Got it.</div>
              <div className="vs-transcribing-label">Transcribing...</div>
            </div>
          </div>
        )}

        {/* PROCESSING */}
        {screen === 'processing' && !flowError && (
          <ProcessingScreen stage={processingStageKey} />
        )}

        {/* PROCESSING ERROR (stages 1-4 only) */}
        {screen === 'processing' && flowError && (
          <div className="vs-processing">
            <div className="vs-error-msg" style={{ maxWidth: 360 }}>{flowError}</div>
            <button className="vs-btn-primary" onClick={handleRetryProcessing} style={{ marginTop: 16 }}>
              Retry
            </button>
          </div>
        )}


        {/* SELECTION 1 — pick essence theme */}
        {screen === 'selection_1' && stage1Results && (
          <SelectionBridge
            type="theme"
            options={
              (stage1Results.patterns || []).map(p => p.label) ||
              (stage1Results.themes || stage1Results.essenceThemes || []).map(t => t.label || t)
            }
            prompt="Which of these feels most alive right now?"
            onSelect={(selected) => {
              setSelectedExpression(selected)
              saveSession({ selectedExpression: selected })
              beginStage({ stageIndex: 1, layerIndex: 0 })
            }}
          />
        )}

        {/* RESULTS 1 — stage 1 summary (lean: energy + patterns + mirror) */}
        {screen === 'results_1' && stage1Results && (
          <Stage1Results
            results={stage1Results}
            onContinue={() => setScreen('archetype_reveal')}
          />
        )}

        {/* ARCHETYPE REVEAL — separate emotional moment after results_1 */}
        {screen === 'archetype_reveal' && stage4Results && (
          <EssenceReveal
            results={stage4Results}
            blendResult={blendResult}
            essenceName={essenceName}
            onEssenceNameChange={(name) => {
              setEssenceName(name)
              saveSession({ essenceName: name })
            }}
            onContinue={() => {
              saveEssenceProfile(essenceName)
              beginStage({ stageIndex: 1, layerIndex: 0 })
            }}
          />
        )}

        {/* SELECTION 2 — confirm prediction */}
        {screen === 'selection_2' && stage2Results && (
          <SelectionBridge
            type="prediction"
            options={
              stage2Results.predictions ||
              stage2Results.dominantPredictions ||
              (stage2Results.dominantPrediction ? [stage2Results.dominantPrediction] : ['I will be judged', 'I will fail', 'I will be rejected'])
            }
            onSelect={handleSelection2}
          />
        )}

        {/* RESULTS 2 — full thread */}
        {screen === 'results_2' && stage2Results && (
          <Stage2Results
            results={stage2Results}
            selectedExpression={selectedExpression}
            confirmedPrediction={confirmedPrediction}
            onContinue={() => beginStage({ stageIndex: 2, layerIndex: null })}
          />
        )}

        {/* RESULTS 3 — radar */}
        {screen === 'results_3' && stage3Results && (
          <Stage3Results
            results={stage3Results}
            onContinue={() => setScreen(isOnboarding ? 'experience_intro' : 'category_intro')}
          />
        )}


        {/* ── EXPERIENCE GAME (Stage 5) ─────────────────────────── */}

        {/* EXPERIENCE INTRO */}
        {screen === 'experience_intro' && (
          <div className="vs-exp-intro">
            <div className="vs-results-card">
              <div className="vs-results-label">Stage 4</div>
              <h2 className="vs-results-title">The Experience Game</h2>
              <p className="vs-exp-intro-desc">
                Activities will appear one at a time. For each one, say <strong>&quot;fun&quot;</strong> or <strong>&quot;not fun&quot;</strong> (or yes/no). Go fast. Trust your gut.
              </p>
              <p className="vs-exp-intro-sub">
                {TAXONOMY_ACTIVITIES.length} activities. About 4 minutes.
              </p>
            </div>
            <div className="vs-bottom-action">
              <DoubleConfirmButton
                onConfirm={() => setScreen('exp_live')}
                label="Start the game"
                confirmLabel="Ready? Tap to begin"
              />
            </div>
          </div>
        )}

        {/* EXPERIENCE GAME LIVE — one at a time */}
        {screen === 'exp_live' && (
          <ExperienceGameLive
            activities={TAXONOMY_ACTIVITIES}
            onComplete={(results) => {
              setStage5Results(results)
              stage5ResultsRef.current = results
              saveSession({ stage5Results: results })
              setScreen(isOnboarding ? 'signup_gate' : 'experience_results')
            }}
          />
        )}

        {/* EXPERIENCE RESULTS */}
        {screen === 'experience_results' && stage5Results && (
          <div className="vs-results">
            <div className="vs-results-header">
              <div className="vs-results-label">Stage 4 Complete</div>
              <h2>Your Experiences</h2>
            </div>
            <div className="vs-results-card">
              <h4>Fun ({(stage5Results.fun || []).length})</h4>
              <div className="vs-exp-result-list">
                {(stage5Results.fun || []).map(a => (
                  <span key={a.id} className="vs-exp-tag vs-exp-tag-fun">{a.label}</span>
                ))}
              </div>
            </div>
            {(stage5Results.uncertain || []).length > 0 && (
              <div className="vs-results-card">
                <h4>Uncertain ({stage5Results.uncertain.length})</h4>
                <div className="vs-exp-result-list">
                  {stage5Results.uncertain.map(a => (
                    <span key={a.id} className="vs-exp-tag vs-exp-tag-uncertain">{a.label}</span>
                  ))}
                </div>
              </div>
            )}
            <DoubleConfirmButton
              onConfirm={() => setScreen(isOnboarding ? 'signup_gate' : 'paid_intro')}
              label="Continue"
              confirmLabel="Ready? Tap to continue"
            />
          </div>
        )}

        {/* ── PAID FILTER (Stage 6) ──────────────────────────────── */}

        {/* PAID INTRO */}
        {screen === 'paid_intro' && (
          <div className="vs-exp-intro">
            <div className="vs-results-card">
              <div className="vs-results-label">Stage 5</div>
              <h2 className="vs-results-title">The Paid Filter</h2>
              <p className="vs-exp-intro-desc">
                For each activity you said was fun, we will ask: <strong>would you want to get paid for this?</strong>
              </p>
              <p className="vs-exp-intro-desc" style={{ marginTop: 12 }}>
                Say <strong>&quot;yes&quot;</strong> or <strong>&quot;no&quot;</strong> (or tap the buttons). No wrong answers.
              </p>
              <p className="vs-exp-intro-sub">
                {(stage5Results?.fun || []).length} activities. About {Math.ceil((stage5Results?.fun || []).length * 2 / 60)} minutes.
              </p>
            </div>
            <div className="vs-bottom-action">
              <DoubleConfirmButton
                onConfirm={() => setScreen('paid_live')}
                label="Start"
                confirmLabel="Ready? Tap to begin"
              />
            </div>
          </div>
        )}

        {/* PAID GAME LIVE */}
        {screen === 'paid_live' && (
          <ExperienceGameLive
            activities={stage5Results?.fun || []}
            mode="paid"
            onComplete={(results) => {
              const path = (results.fun || [])       // yes = would get paid
              const hobby = (results.notFun || [])    // no = just a hobby
              const s6 = { path, hobby }
              setStage6Results(s6)
              saveSession({ stage6Results: s6 })
              setScreen('signup_gate')
            }}
          />
        )}

        {/* SIGNUP GATE (after Stage 6, before download) */}
        {screen === 'signup_gate' && (
          <SignupGate
            prefillEmail={(() => { try { const s = JSON.parse(localStorage.getItem(STORAGE_KEY)); return s?.email || '' } catch { return '' } })()}
            onComplete={handleSignupComplete}
          />
        )}

        {/* CHOOSE QUESTS (onboarding only, after signup) */}
        {screen === 'choose_quests' && (
          <div style={{
            position: 'fixed', top: 0, left: 0, right: 0, bottom: 0,
            background: '#f5f5f0', overflowY: 'auto', zIndex: 10,
          }}>
            <ChooseQuestsFlow onComplete={async () => {
              // Fetch user's quests for category stems + path definition
              if (user?.id) {
                const { data: quests } = await supabase
                  .from('quests')
                  .select('id, label, dome_node_ids, branch, precursor_level')
                  .eq('user_id', user.id)
                  .is('precursor_level', null)
                  .order('created_at', { ascending: true })
                if (quests?.length > 0) {
                  setPathDefQuests(quests)
                  saveSession({ pathDefQuests: quests })
                  if (quests.length === 1) {
                    // Single quest — skip picker, go straight to category stems
                    setPathDefIndex(0)
                    setSelectedQuestLabel(quests[0].label)
                    saveSession({ selectedQuestLabel: quests[0].label })
                    setScreen('category_intro')
                  } else {
                    // Multiple quests — show picker first
                    setPathDefIndex(-1)
                    setScreen('path_definition')
                  }
                  return
                }
              }
              setScreen('avatar')
            }} />
          </div>
        )}

        {/* PATH DEFINITION — fallback if quests not loaded */}
        {screen === 'path_definition' && pathDefQuests.length === 0 && (
          <div className="vs-exp-intro">
            <div className="vs-results-card">
              <h2 className="vs-results-title">Almost there</h2>
              <p className="vs-exp-intro-desc">Your paths are loading...</p>
            </div>
            <button className="vs-btn-primary" onClick={() => setScreen('avatar')} style={{ marginTop: 16 }}>
              Skip to avatar
            </button>
          </div>
        )}

        {/* PATH DEFINITION PICKER — ranked by monetisation ease */}
        {screen === 'path_definition' && pathDefQuests.length > 0 && pathDefIndex === -1 && (() => {
          // Compute career matches per quest, sort by best quadrant
          const quadrantOrder = { gold: 0, gold_local: 1, worth_investing: 2, quick_but_limited: 3, avoid: 4 }
          const rankedQuests = pathDefQuests.map((q, originalIndex) => {
            const matches = getCareerMatches(q.dome_node_ids || [])
            const topCareer = matches[0] || null
            const bestQuadrant = topCareer?.monetisation_quadrant || 'avoid'
            return { quest: q, originalIndex, topCareer, matches, bestQuadrant }
          }).sort((a, b) => {
            const qa = quadrantOrder[a.bestQuadrant] ?? 4
            const qb = quadrantOrder[b.bestQuadrant] ?? 4
            if (qa !== qb) return qa - qb
            return (b.topCareer?.bls_median_wage || 0) - (a.topCareer?.bls_median_wage || 0)
          })

          const RANK_RECS = [
            'Start here. This path gets you earning fastest.',
            'Strong second path. Build this alongside or after.',
            'Your long game. Invest in this once the others pay.',
          ]

          return (
            <div className="vs-quest-picker-overlay">
              <div className="vs-quest-picker">
                <h2 className="vs-quest-picker-title">Your paths, ranked</h2>
                <p className="vs-quest-picker-desc">
                  Based on how quickly each path can pay you. Pick one to set up now.
                </p>
                <div className="vs-quest-picker-list">
                  {rankedQuests.map((rq, rank) => {
                    const meta = rq.topCareer ? (QUADRANT_META[rq.bestQuadrant] || QUADRANT_META.avoid) : null
                    const precursor = questPrecursors[rq.quest.id] || null
                    return (
                      <div
                        key={rq.quest.id}
                        className={`vs-quest-picker-card ${rank === 0 ? 'vs-quest-picker-card-top' : ''}`}
                      >
                        <div
                          className="vs-quest-picker-card-main"
                          onClick={() => {
                            // Save precursor to Supabase then navigate
                            if (precursor && rq.quest.id) {
                              supabase.from('quests').update({ precursor_level: precursor })
                                .eq('id', rq.quest.id)
                                .then(({ error }) => {
                                  if (error) console.error('Precursor save error:', error)
                                })
                            }
                            setPathDefIndex(rq.originalIndex)
                            setSelectedQuestLabel(rq.quest.label)
                            saveSession({ selectedQuestLabel: rq.quest.label })
                            setScreen(categoryResults ? 'path_definition' : 'category_intro')
                          }}
                        >
                          <span className="vs-quest-picker-rank">{rank + 1}</span>
                          <div className="vs-quest-picker-info">
                            <strong className="vs-quest-picker-label">{rq.quest.label || `Path ${rq.originalIndex + 1}`}</strong>
                            {rq.topCareer && (
                              <div className="vs-quest-picker-career">
                                <span className="vs-quest-picker-career-name">{rq.topCareer.label}</span>
                                <span className="vs-quest-picker-quadrant" style={{ color: meta?.color }}>
                                  {meta?.tag}
                                </span>
                              </div>
                            )}
                            {rank < 3 && (
                              <span className="vs-quest-picker-rec">{RANK_RECS[rank]}</span>
                            )}
                          </div>
                        </div>
                        <div className="vs-precursor-section">
                          <div className="vs-precursor-label">Have you started this?</div>
                          <div className="vs-precursor-chips">
                            {PRECURSOR_LEVELS.map(level => (
                              <button
                                key={level.id}
                                className={`vs-precursor-chip ${precursor === level.id ? 'vs-precursor-chip-active' : ''}`}
                                onClick={(e) => {
                                  e.stopPropagation()
                                  setQuestPrecursors(prev => ({ ...prev, [rq.quest.id]: level.id }))
                                }}
                              >
                                {level.label}
                              </button>
                            ))}
                          </div>
                        </div>
                      </div>
                    )
                  })}
                </div>
                <button
                  className="vs-quest-picker-skip"
                  onClick={() => setScreen('avatar')}
                >
                  Skip for now
                </button>
              </div>
            </div>
          )
        })()}

        {/* PATH DEFINITION FLOW (onboarding only, single quest) */}
        {screen === 'path_definition' && pathDefQuests.length > 0 && pathDefIndex >= 0 && (
          <div style={{
            position: 'fixed', top: 0, left: 0, right: 0, bottom: 0,
            background: 'var(--bg-page)', overflowY: 'auto', zIndex: 10,
          }}>
            <PathDefinitionFlow
              key={pathDefQuests[pathDefIndex]?.id}
              questId={pathDefQuests[pathDefIndex]?.id}
              onComplete={() => { setPathDefDone(true); setScreen('avatar') }}
              essenceOverride={blendResult ? {
                name: essenceName || blendResult.blended_name,
                superpower: blendResult.blended_superpower,
                vision: blendResult.blended_vision,
              } : null}
            />
          </div>
        )}

        {/* DOWNLOAD APP (after signup, user picks up in-app) */}
        {screen === 'download_app' && (
          <DownloadApp
            userEmail={user?.email}
            essenceArchetype={stage4Results?.primaryArchetype?.name}
            pathActivities={stage6Results?.path}
          />
        )}

        {/* CATEGORY INTRO */}
        {screen === 'category_intro' && (
          <div className="vs-exp-intro">
            <div className="vs-results-card">
              <div className="vs-results-label">{isOnboarding && selectedQuestLabel ? selectedQuestLabel : 'Stage 4'}</div>
              <h2 className="vs-results-title">What Makes You Different</h2>
              <p className="vs-exp-intro-desc">
                {isOnboarding && selectedQuestLabel
                  ? <>Let&apos;s find out what makes your approach to <strong>{selectedQuestLabel}</strong> different.</>
                  : <>You just met yourself. Now let&apos;s find out what you&apos;re here to do.</>
                }
              </p>
              <p className="vs-exp-intro-desc" style={{ marginTop: 12 }}>
                5 questions. Take your time on these. There&apos;s no wrong answer.
              </p>
            </div>
            <div className="vs-bottom-action">
              <DoubleConfirmButton
                onConfirm={() => beginStage({ stageIndex: 3 })}
                label="Start"
                confirmLabel="Ready? Tap to begin"
              />
            </div>
          </div>
        )}

        {/* CATEGORY REVEAL */}
        {screen === 'category_reveal' && categoryResults && (
          <CategoryReveal
            results={categoryResults}
            onContinue={async () => {
              if (!isOnboarding) { setScreen('nudges'); return }
              // Load quests for path definition if not already loaded
              if (pathDefQuests.length === 0 && user?.id) {
                const { data: quests } = await supabase
                  .from('quests')
                  .select('id, label, is_current_job, dome_node_ids, branch, precursor_level')
                  .eq('user_id', user.id)
                  .is('precursor_level', null)
                  .order('created_at', { ascending: true })
                  .then(({ data, error }) => ({
                    data: data?.filter(q => q.is_current_job !== true) || [],
                    error,
                  }))
                if (quests?.length > 0) {
                  setPathDefQuests(quests)
                  saveSession({ pathDefQuests: quests })
                  setPathDefIndex(quests.length === 1 ? 0 : -1)
                }
              }
              setScreen('meditation')
            }}
          />
        )}

        {/* MEDITATION BLOCK (onboarding only, between category reveal and economics) */}
        {screen === 'meditation' && isOnboarding && (
          <>
            {!meditationPhase && (
              <div className="vs-screen vs-results-screen" style={{ textAlign: 'center' }}>
                <p className="vs-results-label" style={{ marginBottom: 24 }}>
                  Now close your eyes. We are going to visit the life you just named.
                </p>
                <button className="vs-btn vs-btn-primary" onClick={handleStartMeditation}>
                  Begin meditation
                </button>
                <button
                  className="vs-btn vs-btn-ghost"
                  style={{ marginTop: 12 }}
                  onClick={() => setScreen('place')}
                >
                  Skip (no meditation)
                </button>
              </div>
            )}

            {meditationPhase === 'recording' && (
              <>
                <MeditationScreen
                  essenceAvatar={(() => { try { return JSON.parse(localStorage.getItem(STORAGE_KEY))?.avatar_url } catch { return null } })()}
                  isRecording={meditation.isRecording}
                  duration={meditation.duration}
                  audioLevel={meditation.audioLevel}
                  chunkCount={meditation.chunkCount}
                />
                <FacilitatorPanel
                  audioLevel={meditation.audioLevel}
                  transcript={meditation.transcript}
                  duration={meditation.duration}
                  chunkCount={meditation.chunkCount}
                  isRecording={meditation.isRecording}
                />
                <button
                  className="vs-btn vs-btn-secondary"
                  style={{ position: 'fixed', top: 16, right: 16, zIndex: 120 }}
                  onClick={handleStopMeditation}
                >
                  End meditation
                </button>
              </>
            )}

            {meditationPhase === 'processing' && (
              <div className="vs-screen vs-results-screen" style={{ textAlign: 'center' }}>
                <div className="vs-processing-label">Processing your meditation...</div>
              </div>
            )}
          </>
        )}

        {/* ECONOMICS SCREEN (onboarding only, between category reveal and path definition) */}
        {screen === 'economics' && (
          <EconomicsScreen
            questLabel={pathDefQuests[pathDefIndex]?.label || 'this path'}
            domeId={(() => {
              const quest = pathDefQuests[pathDefIndex]
              const domeIds = quest?.dome_node_ids || []
              return domeIds[0] || null
            })()}
            domeIds={pathDefQuests[pathDefIndex]?.dome_node_ids || []}
            locationKey={(() => { try { return JSON.parse(localStorage.getItem(STORAGE_KEY))?.dreamLocation || 'bali' } catch { return 'bali' } })()}
            locationLabel={(() => { try { const k = JSON.parse(localStorage.getItem(STORAGE_KEY))?.dreamLocation; return k ? LIVING_COSTS[k]?.label : 'Bali' } catch { return 'Bali' } })()}
            crosswalkNode={(() => {
              const quest = pathDefQuests[pathDefIndex]
              const domeIds = quest?.dome_node_ids || []
              if (domeIds.length) return lookupData.crosswalk?.[domeIds[0]] || null
              const branch = quest?.branch?.[0]
              if (!branch) return null
              return Object.values(lookupData.crosswalk || {}).find(n => n.dome_branch === branch) || null
            })()}
            suggestedNaics={categoryResults?.suggestedNaics || null}
            onComplete={async (data) => {
              setEconomicsData(data)
              saveSession({ economicsData: data })
              if (pathDefQuests[pathDefIndex]?.id) {
                await supabase.from('quests').update({
                  path_type: data.pathType,
                  credential_status: data.credentialStatus,
                  business_model: data.businessModel,
                  delivery_frequency: data.deliveryFrequency,
                  earning_estimate_low: data.earningEstimateLow,
                  earning_estimate_high: data.earningEstimateHigh,
                }).eq('id', pathDefQuests[pathDefIndex].id)

                // Save current income to income_self_reports
                if (data.currentIncome != null && data.currentIncome > 0) {
                  const now = new Date()
                  const monthYear = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`
                  const questId = pathDefQuests[pathDefIndex].id
                  const { data: { user } } = await supabase.auth.getUser()
                  if (user) {
                    const { data: existing } = await supabase.from('income_self_reports')
                      .select('amount_cents, source')
                      .eq('user_id', user.id)
                      .eq('month_year', monthYear)
                      .maybeSingle()
                    let sources = []
                    try { sources = JSON.parse(existing?.source || '[]') } catch { sources = [] }
                    sources = sources.filter(s => s.quest_id !== questId)
                    sources.push({ quest_id: questId, amount: data.currentIncome, currency: data.incomeCurrency || 'USD', type: 'economics_screen' })
                    const totalCents = sources.reduce((sum, s) => sum + Math.round((s.amount || 0) * 100), 0)
                    await supabase.from('income_self_reports').upsert({
                      user_id: user.id,
                      month_year: monthYear,
                      amount_cents: totalCents,
                      currency: data.incomeCurrency || 'USD',
                      source: JSON.stringify(sources),
                    }, { onConflict: 'user_id,month_year' })
                  }
                }
              }
              setScreen('path_definition')
            }}
          />
        )}

        {/* PLACE FLOW — Stage 19 (onboarding, hour 2) */}
        {screen === 'place' && (
          <PlaceFlow
            questId={pathDefQuests[pathDefIndex]?.id}
            onComplete={(data) => {
              setPlaceData(data)
              saveSession({ placeData: data })
              setScreen('dimension_picker')
            }}
          />
        )}

        {/* DIMENSION PICKER — Stage 20 (onboarding, hour 2) */}
        {screen === 'dimension_picker' && (
          <DimensionPicker
            questId={pathDefQuests[pathDefIndex]?.id}
            precursorLevel={pathDefQuests[pathDefIndex]?.precursor_level || 'not_yet'}
            onComplete={(data) => {
              setDimensionData(data)
              saveSession({ dimensionData: data })
              setScreen('frequency')
            }}
          />
        )}

        {/* FREQUENCY PICKER — Stage 21 (onboarding, hour 2) */}
        {screen === 'frequency' && (
          <FrequencyPicker
            questId={pathDefQuests[pathDefIndex]?.id}
            ladderType={null /* Plan A: get from careerLadders.js */}
            onComplete={(data) => {
              setFrequencyData(data)
              saveSession({ frequencyData: data })
              setScreen('money_making')
            }}
          />
        )}

        {/* MONEY MAKING — Stage 22 (onboarding, hour 2) */}
        {screen === 'money_making' && (
          <MoneyMaking
            questId={pathDefQuests[pathDefIndex]?.id}
            questLabel={pathDefQuests[pathDefIndex]?.label || 'this path'}
            dreamLocation={placeData?.dreamLocation || 'bali'}
            ladderType={null /* Plan A: get from careerLadders.js */}
            careerMatches={[]}
            precursorLevel={pathDefQuests[pathDefIndex]?.precursor_level || 'not_yet'}
            deliveryFrequency={frequencyData?.deliveryFrequency}
            suggestedNaics={categoryResults?.suggestedNaics || null}
            domeIds={pathDefQuests[pathDefIndex]?.dome_node_ids || []}
            onComplete={(data) => {
              setMoneyData(data)
              saveSession({ moneyData: data })
              setScreen('commit')
            }}
          />
        )}

        {/* COMMIT — Stage 23 (onboarding, hour 2) */}
        {screen === 'commit' && (
          <CommitScreen
            questId={pathDefQuests[pathDefIndex]?.id}
            userId={user?.id}
            onComplete={(data) => {
              saveSession({ committedMoves: data.committedMoves })
              setScreen('avatar')
            }}
          />
        )}

        {/* GOLDEN CIRCLE — Stage 25 (onboarding, after avatar) */}
        {screen === 'golden_circle' && (
          <GoldenCircle
            pathLabel={pathDefQuests[pathDefIndex]?.label}
            categoryName={categoryResults?.categoryName}
            protectiveVoiceName={stage2Results?.protectiveVoice?.name || stage2Results?.protectivePattern}
            protectiveRule={stage2Results?.rule || stage2Results?.protectiveRule}
            avatarUrl={(() => { try { return JSON.parse(localStorage.getItem('voice_stems_session'))?.avatar_url } catch { return null } })()}
            personaName={personaName || essenceName}
            onContinue={() => setScreen('download_app')}
          />
        )}

        {/* NUDGE DARES (workshop only) */}
        {screen === 'nudges' && categoryResults && (
          <NudgeCards
            nudges={categoryResults.nudgeSuggestions}
            categoryName={categoryResults.categoryName}
            onContinue={() => setScreen('avatar')}
          />
        )}

        {/* FINAL RESULTS */}
        {screen === 'final_results' && (
          <FinalResults
            stage1={stage1Results}
            stage2={stage2Results}
            stage3={stage3Results}
            stage4={stage4Results}
            selectedExpression={selectedExpression}
            confirmedPrediction={confirmedPrediction}
            onRestart={handleRestart}
            onCreateAvatar={() => setScreen('avatar')}
          />
        )}

        {/* AVATAR GENERATION */}
        {screen === 'avatar' && (
          <AvatarScreen
            stage4Results={stage4Results}
            onSkip={() => setScreen(isOnboarding ? 'golden_circle' : 'final_results')}
            onGenerated={() => setAvatarGenerated(true)}
            essenceName={essenceName}
            onPersonaNameSave={(name) => {
              setPersonaName(name)
              saveSession({ personaName: name })
              // Save to quest
              const qid = pathDefQuests[pathDefIndex]?.id
              if (qid) {
                supabase.from('quests').update({ persona_name: name }).eq('id', qid)
              }
            }}
          />
        )}

      </div>

      {/* ONBOARDING SIDEBAR — progress tracker */}
      {isOnboarding && (
        <OnboardingSidebar
          currentScreen={screen}
          position={position}
          stageResults={{
            stage1Results,
            stage2Results,
            stage3Results,
            blendResult,
            stage5Results,
            categoryResults,
            pathDefQuests,
            avatar_generated: avatarGenerated,
            pathDefDone,
          }}
          user={user}
          quest={null}
          onNavigate={(screenName) => setScreen(screenName)}
          onBeginStage={beginStage}
        />
      )}
    </div>
  )
}

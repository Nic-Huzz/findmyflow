// src/components/game/ReceiptScanner.jsx
import { useState, useEffect, useRef } from 'react'
import { supabase } from '../../lib/supabaseClient'
import { computeScore, prepImages, cleanLine, blobToBase64, formatMoney, TESTS } from '../../lib/receiptScoring'
import { saveBranchCheckin } from '../../lib/branchCheckinService'
import { hapticLight } from '../../lib/haptics'
import { isNativeApp } from '../../lib/platform'
import './ReceiptScanner.css'

function todayStr() {
  return new Date().toISOString().split('T')[0]
}

function scoreClass(score) {
  if (score === null || score === undefined) return 'none'
  if (score >= 70) return 'good'
  if (score >= 40) return 'mid'
  return 'bad'
}

function formatDate(dateStr) {
  if (!dateStr) return ''
  try {
    const d = new Date(dateStr + 'T00:00:00')
    return d.toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' })
  } catch {
    return dateStr
  }
}

function daysDiff(dateStr) {
  if (!dateStr) return null
  try {
    const receipt = new Date(dateStr + 'T00:00:00')
    const today = new Date(todayStr() + 'T00:00:00')
    return Math.round((today - receipt) / (1000 * 60 * 60 * 24))
  } catch {
    return null
  }
}

export default function ReceiptScanner({ userId, onScoreChange }) {
  const [phase, setPhase] = useState('idle') // idle | processing | result | error
  const [progressLines, setProgressLines] = useState(0)
  const [errorMsg, setErrorMsg] = useState('')
  const [currentReceipt, setCurrentReceipt] = useState(null)
  const [todayReceipts, setTodayReceipts] = useState([])
  const [expandedLine, setExpandedLine] = useState(null)
  const [dateChoice, setDateChoice] = useState(null) // null = not asked, 'receipt' | 'today'
  const fileRef = useRef(null)
  const abortRef = useRef(null)
  const saveTimer = useRef(null)
  const mountedRef = useRef(true)
  const currentReceiptRef = useRef(currentReceipt)

  useEffect(() => { currentReceiptRef.current = currentReceipt }, [currentReceipt])

  useEffect(() => {
    mountedRef.current = true
    return () => {
      mountedRef.current = false
      if (saveTimer.current) clearTimeout(saveTimer.current)
      if (abortRef.current) abortRef.current.abort()
    }
  }, [])

  // Load today's receipts on mount
  useEffect(() => {
    if (!userId) return
    loadTodayReceipts()
  }, [userId])

  async function loadTodayReceipts() {
    const { data } = await supabase
      .from('receipt_scores')
      .select('*')
      .eq('user_id', userId)
      .eq('scanned_date', todayStr())
      .order('created_at', { ascending: false })
    if (!mountedRef.current) return
    // Normalize DB shape: line_items (DB column) → lines (component convention)
    const receipts = (data || []).map(r => ({
      ...r,
      lines: r.line_items || [],
    }))
    setTodayReceipts(receipts)
    if (receipts.length > 0 && !currentReceiptRef.current) {
      setCurrentReceipt(receipts[0])
      setPhase('result')
    }
  }

  // Compute day score from all today's receipts
  function computeDayScore(receipts) {
    let sumWeighted = 0
    let sumClassified = 0
    for (const r of receipts) {
      if (r.score !== null && r.score !== undefined && r.classified_spend > 0) {
        sumWeighted += r.score * r.classified_spend
        sumClassified += Number(r.classified_spend)
      }
    }
    return sumClassified > 0 ? Math.round(sumWeighted / sumClassified) : null
  }

  // Save receipt to DB + update branch_checkins
  async function saveReceipt(receipt, targetDate) {
    const lines = receipt.lines || []
    const scoreResult = computeScore(lines)
    const scannedDate = targetDate || todayStr()

    const row = {
      user_id: userId,
      score: scoreResult.score,
      classified_spend: scoreResult.classified,
      line_items: lines,
      receipt_date: receipt.date || null,
      scanned_date: scannedDate,
      retailer: receipt.retailer || null,
      currency: receipt.currency || null,
      updated_at: new Date().toISOString(),
    }

    let savedId = receipt.id
    if (savedId) {
      // Update existing
      await supabase
        .from('receipt_scores')
        .update(row)
        .eq('id', savedId)
    } else {
      // Insert new
      const { data } = await supabase
        .from('receipt_scores')
        .insert(row)
        .select('id')
        .single()
      if (data) savedId = data.id
    }

    // Recompute daily weighted average for the target date
    const { data: allForDay } = await supabase
      .from('receipt_scores')
      .select('score, classified_spend')
      .eq('user_id', userId)
      .eq('scanned_date', scannedDate)

    const dayReceipts = allForDay || []
    const dayScore = computeDayScore(dayReceipts)

    await saveBranchCheckin(userId, 'nourishment', dayScore, {
      receipt_count: dayReceipts.length,
      total_classified_spend: dayReceipts.reduce((s, r) => s + Number(r.classified_spend || 0), 0),
    }, scannedDate)

    if (onScoreChange) onScoreChange(dayScore)
    hapticLight()

    return savedId
  }

  // Handle file selection
  async function handleFile(file) {
    if (!file || phase === 'processing') return
    setPhase('processing')
    setProgressLines(0)
    setErrorMsg('')
    setExpandedLine(null)
    setDateChoice(null)

    const controller = new AbortController()
    abortRef.current = controller

    try {
      // Prep images (slice tall receipts)
      const blobs = await prepImages(file, 4)
      const images = await Promise.all(blobs.map(b => blobToBase64(b)))

      // Get auth token
      const { data: { session } } = await supabase.auth.getSession()
      if (!session?.access_token) {
        throw new Error('Sign in to scan receipts')
      }

      const supabaseUrl = import.meta.env.VITE_SUPABASE_URL
      const response = await fetch(
        `${supabaseUrl}/functions/v1/score-receipt`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${session.access_token}`,
            'apikey': import.meta.env.VITE_SUPABASE_ANON_KEY,
          },
          body: JSON.stringify({ images }),
          signal: controller.signal,
        }
      )

      if (!response.ok) {
        const err = await response.json().catch(() => ({}))
        throw new Error(err.error || `HTTP ${response.status}`)
      }

      // Read SSE stream
      const reader = response.body.getReader()
      const decoder = new TextDecoder()
      let buffer = ''
      let result = null

      while (true) {
        const { done, value } = await reader.read()
        if (done) break
        buffer += decoder.decode(value, { stream: true })
        const lines = buffer.split('\n')
        buffer = lines.pop() || ''

        for (const line of lines) {
          if (!line.startsWith('data: ')) continue
          const data = line.slice(6)
          if (data === '[DONE]') break
          try {
            const parsed = JSON.parse(data)
            if (parsed.progress && mountedRef.current) {
              setProgressLines(parsed.progress)
            }
            if (parsed.result) {
              result = parsed.result
            }
            if (parsed.error) {
              throw new Error(parsed.error)
            }
          } catch (e) {
            if (e.message && !e.message.includes('JSON')) throw e
          }
        }
      }

      if (!result || !Array.isArray(result.lines)) {
        throw new Error('No items could be read. Retake the photo flat and in focus.')
      }

      // Clean lines
      const cleanedLines = result.lines
        .filter(x => x && typeof x === 'object')
        .slice(0, 200)
        .map(cleanLine)
        .filter(l => l.raw || l.price)

      if (cleanedLines.length === 0) {
        throw new Error('No items could be read. Retake the photo flat and in focus.')
      }

      const receipt = {
        retailer: String(result.retailer || '').slice(0, 60),
        country: String(result.country || '').slice(0, 2),
        date: /^\d{4}-\d{2}-\d{2}$/.test(result.date) ? result.date : '',
        currency: /^[A-Za-z]{3}$/.test(result.currency) ? result.currency.toUpperCase() : '',
        lines: cleanedLines,
      }

      // Save to DB
      const savedId = await saveReceipt(receipt, todayStr())
      receipt.id = savedId

      if (!mountedRef.current) return
      setCurrentReceipt(receipt)
      setPhase('result')
      await loadTodayReceipts()

    } catch (err) {
      if (!mountedRef.current) return
      if (err.name === 'AbortError') {
        setErrorMsg('Stopped')
      } else {
        setErrorMsg(err.message || 'Something went wrong. Try again.')
      }
      setPhase('error')
    }
  }

  // Correction: change a line's tier
  function correctLine(lineIndex, newTier) {
    if (!currentReceipt) return
    const lines = [...currentReceipt.lines]
    const line = { ...lines[lineIndex] }

    if (newTier === 'notfood') {
      line.food = false
    } else {
      line.food = true
      line.tier = newTier
      line.test = 'none'
    }
    line.by = 'user'
    line.why = ''
    lines[lineIndex] = line

    const updated = { ...currentReceipt, lines }
    setCurrentReceipt(updated)

    // Debounced save
    if (saveTimer.current) clearTimeout(saveTimer.current)
    saveTimer.current = setTimeout(async () => {
      const scannedDate = dateChoice === 'receipt' && updated.date ? updated.date : todayStr()
      const savedId = await saveReceipt(updated, scannedDate)
      if (mountedRef.current && !updated.id) {
        setCurrentReceipt(prev => ({ ...prev, id: savedId }))
      }
      await loadTodayReceipts()
    }, 500)
  }

  // Date picker: choose which day to count the receipt toward
  async function pickDate(choice) {
    if (!currentReceipt) return
    setDateChoice(choice)
    const targetDate = choice === 'receipt' && currentReceipt.date ? currentReceipt.date : todayStr()

    // Re-save with the chosen scanned_date
    if (currentReceipt.id) {
      await supabase
        .from('receipt_scores')
        .update({ scanned_date: targetDate, updated_at: new Date().toISOString() })
        .eq('id', currentReceipt.id)

      // Recompute for BOTH days (old and new) if they differ
      for (const date of new Set([todayStr(), targetDate])) {
        const { data: allForDay } = await supabase
          .from('receipt_scores')
          .select('score, classified_spend')
          .eq('user_id', userId)
          .eq('scanned_date', date)
        const dayScore = computeDayScore(allForDay || [])
        await saveBranchCheckin(userId, 'nourishment', dayScore, {
          receipt_count: (allForDay || []).length,
          total_classified_spend: (allForDay || []).reduce((s, r) => s + Number(r.classified_spend || 0), 0),
        }, date)
        if (date === todayStr() && onScoreChange) onScoreChange(dayScore)
      }

      hapticLight()
      await loadTodayReceipts()
    }
  }

  // Open camera/file picker
  function triggerCapture() {
    if (isNativeApp()) {
      // Capacitor Camera -- opaque string prevents Vite from resolving at dev time
      const camPkg = '@capacitor/' + 'camera'
      import(/* @vite-ignore */ camPkg).then(({ Camera, CameraResultType, CameraSource }) => {
        Camera.getPhoto({
          quality: 90,
          allowEditing: false,
          resultType: CameraResultType.Uri,
          source: CameraSource.Camera,
        }).then(photo => {
          // Convert URI to File
          fetch(photo.webPath).then(r => r.blob()).then(blob => {
            const file = new File([blob], 'receipt.jpg', { type: 'image/jpeg' })
            handleFile(file)
          })
        }).catch(() => {
          // User cancelled
        })
      }).catch(() => {
        // Fallback to file input
        fileRef.current?.click()
      })
    } else {
      fileRef.current?.click()
    }
  }

  function cancelScan() {
    if (abortRef.current) abortRef.current.abort()
  }

  // --- Render helpers ---

  function renderIdle() {
    const dayScore = computeDayScore(todayReceipts)
    const hasReceipts = todayReceipts.length > 0

    return (
      <>
        {hasReceipts && (
          <div className="receipt-scanner-day-score">
            <div className={`receipt-scanner-day-score-num ${scoreClass(dayScore)}`}>
              {dayScore !== null ? dayScore : '\u2013'}
            </div>
            <div className="receipt-scanner-day-score-label">
              From {todayReceipts.length} receipt{todayReceipts.length !== 1 ? 's' : ''} today
            </div>
          </div>
        )}
        <button
          className="receipt-scanner-scan-btn"
          onClick={triggerCapture}
        >
          {hasReceipts ? 'Scan another' : 'Scan a receipt'}
        </button>
      </>
    )
  }

  function renderProcessing() {
    return (
      <div className="receipt-scanner-processing">
        <div className="receipt-scanner-spinner" />
        <div className="receipt-scanner-processing-text">
          {progressLines > 0
            ? `Reading your receipt. ${progressLines} line${progressLines !== 1 ? 's' : ''} so far.`
            : 'Reading your receipt...'}
        </div>
        <button className="receipt-scanner-cancel-btn" onClick={cancelScan}>
          Cancel
        </button>
      </div>
    )
  }

  function renderError() {
    return (
      <div className="receipt-scanner-error">
        <div className="receipt-scanner-error-msg">{errorMsg}</div>
        <button
          className="receipt-scanner-retry-btn"
          onClick={() => setPhase('idle')}
        >
          Try again
        </button>
      </div>
    )
  }

  function renderResult() {
    if (!currentReceipt) return null
    const lines = currentReceipt.lines || []
    const s = computeScore(lines)
    const cur = currentReceipt.currency

    // Date picker logic
    const diff = daysDiff(currentReceipt.date)
    const showDatePicker = diff !== null && diff >= 1 && diff <= 3 && dateChoice === null

    const tierNames = { native: 'Native', adapted: 'Adapted', foreign: 'Foreign', unknown: 'Not sorted' }

    return (
      <>
        <div className="receipt-scanner-slip">
          <div className="receipt-scanner-slip-head">
            <span>{currentReceipt.retailer || 'Receipt'}</span>
            <span>{currentReceipt.date ? formatDate(currentReceipt.date) : ''}</span>
          </div>

          {/* Score */}
          <div className="receipt-scanner-score-row">
            <div className={`receipt-scanner-score-num ${scoreClass(s.score)}`}>
              {s.score !== null ? s.score : '\u2013'}
            </div>
            <div className="receipt-scanner-score-of">
              / 100<br />native to<br />the body
            </div>
            <div className={`receipt-scanner-coverage ${s.coverage !== null && s.coverage < 80 ? 'low' : 'ok'}`}>
              {s.coverage !== null ? <>{s.coverage}% of food<br />spend sorted</> : 'No food lines'}
            </div>
          </div>

          {/* Date picker */}
          {showDatePicker && (
            <div className="receipt-scanner-date-prompt">
              This receipt is from {formatDate(currentReceipt.date)}.
              <div className="receipt-scanner-date-prompt-btns">
                <button
                  className={`receipt-scanner-date-btn${dateChoice === 'receipt' ? ' active' : ''}`}
                  onClick={() => pickDate('receipt')}
                >
                  {formatDate(currentReceipt.date)}
                </button>
                <button
                  className={`receipt-scanner-date-btn${dateChoice === 'today' ? ' active' : ''}`}
                  onClick={() => pickDate('today')}
                >
                  Today
                </button>
              </div>
            </div>
          )}

          {/* Spend bar */}
          <div className="receipt-scanner-bar">
            {['native', 'adapted', 'foreign', 'unknown'].map(tier => {
              const pct = s.food > 0 ? (s.totals[tier] / s.food) * 100 : 0
              if (pct === 0) return null
              return (
                <div
                  key={tier}
                  className={`receipt-scanner-bar-seg ${tier}`}
                  style={{ width: `${pct}%` }}
                />
              )
            })}
          </div>

          {/* Legend */}
          <div className="receipt-scanner-legend">
            {['native', 'adapted', 'foreign', 'unknown'].map(tier => {
              const val = s.totals[tier]
              if (tier === 'unknown' && !val) return null
              const pct = s.food > 0 ? Math.round((val / s.food) * 100) : 0
              return [
                <span key={`d-${tier}`} className={`receipt-scanner-dot ${tier}`} />,
                <span key={`l-${tier}`} className="receipt-scanner-legend-label">{tierNames[tier]}</span>,
                <span key={`v-${tier}`} className="receipt-scanner-legend-value">
                  {formatMoney(val, cur)}  {pct}%
                </span>,
              ]
            })}
          </div>

          {/* Lines */}
          <div className="receipt-scanner-lines-title">Every line. Tap one to change it.</div>
          <div>
            {lines.map((line, i) => {
              const isExpanded = expandedLine === i
              const why = [line.food ? TESTS[line.test] : '', line.why].filter(Boolean).join(': ')
              return (
                <div key={i} className={`receipt-scanner-line${!line.food ? ' not-food' : ''}`}>
                  <div
                    className="receipt-scanner-line-summary"
                    onClick={() => setExpandedLine(isExpanded ? null : i)}
                  >
                    <span className={`receipt-scanner-dot ${line.food ? line.tier : 'unknown'}`} />
                    <span className="receipt-scanner-line-product">{line.product}</span>
                    <span className="receipt-scanner-line-price">
                      {line.price ? formatMoney(line.price, cur) : ''}
                    </span>
                  </div>
                  {isExpanded && (
                    <div className="receipt-scanner-line-detail">
                      <div>Printed as: {line.raw || 'not read'}</div>
                      {why && <div>{why}{line.by === 'user' ? ' (changed by you)' : ''}</div>}
                      <div className="receipt-scanner-tier-btns">
                        {[['native', 'Native'], ['adapted', 'Adapted'], ['foreign', 'Foreign'], ['notfood', 'Not food']].map(([val, label]) => (
                          <button
                            key={val}
                            className="receipt-scanner-tier-btn"
                            aria-pressed={String(val === 'notfood' ? !line.food : line.food && line.tier === val)}
                            onClick={() => correctLine(i, val)}
                          >
                            {label}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )
            })}
          </div>

          <div className="receipt-scanner-slip-foot">
            {currentReceipt.id ? 'Saved' : ''}
          </div>
        </div>

        {/* Today's receipts list (when > 1) */}
        {todayReceipts.length > 1 && (
          <div className="receipt-scanner-today-list">
            <div className="receipt-scanner-today-title">
              Today's receipts (day score: {computeDayScore(todayReceipts) ?? '\u2013'})
            </div>
            {todayReceipts.map(r => (
              <div
                key={r.id}
                className="receipt-scanner-today-item"
                onClick={() => { setCurrentReceipt(r); setExpandedLine(null); setDateChoice(r.scanned_date !== r.receipt_date && r.receipt_date ? 'resolved' : null) }}
              >
                <span>{r.retailer || 'Receipt'}</span>
                <span className="receipt-scanner-today-item-score">{r.score ?? '\u2013'}</span>
                <span className="receipt-scanner-today-item-meta">
                  {(r.lines || []).length} lines
                </span>
              </div>
            ))}
          </div>
        )}

        {/* Scan another button below result (file input is at component root) */}
        <button
          className="receipt-scanner-scan-btn"
          onClick={triggerCapture}
          style={{ marginTop: 8 }}
        >
          Scan another
        </button>
      </>
    )
  }

  return (
    <div className="receipt-scanner">
      {/* Single file input instance -- shared across all phases via ref */}
      <input
        ref={fileRef}
        type="file"
        accept="image/*"
        capture="environment"
        className="receipt-scanner-file-input"
        onChange={e => {
          const f = e.target.files?.[0]
          if (f) handleFile(f)
          e.target.value = ''
        }}
      />
      {phase === 'idle' && renderIdle()}
      {phase === 'processing' && renderProcessing()}
      {phase === 'error' && renderError()}
      {phase === 'result' && renderResult()}
    </div>
  )
}

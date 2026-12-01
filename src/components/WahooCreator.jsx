/**
 * WahooCreator.jsx
 *
 * Courage challenge creation — step-by-step flow.
 * Steps: freetext → dimensions (drill-in for levels) → body → voice → submit.
 *
 * CSS prefix: wc-
 */

import { useState, useEffect, useRef, useCallback } from 'react'
import { supabase } from '../lib/supabaseClient'
import { createGroanChallenge, acceptGroanChallenge } from '../lib/crm/groanChallengeService'
import { DOME_DIMENSIONS, DIFFICULTY_SCALE, calculateCourageScore, getDimensionById } from '../data/domeDimensions'
import { hapticLight, hapticSuccess } from '../lib/haptics'
import { getCached, generate as generatePassionChallenge, markAccepted as markRecAccepted, markDismissed as markRecDismissed } from '../lib/passionChallengeEngine'
import QuestSelector from './QuestSelector'
import HealingFlowModal from './HealingFlowModal'
import { getVoiceOptions } from '../data/protectiveVoices'
import './WahooCreator.css'

const VOICE_LIES = getVoiceOptions().map(v => ({
  voice: v.id, icon: v.icon, lie: v.lie
}))

const DIM_SUBS = {
  people: 'More people watching or involved',
  money: 'Charging or asking for money',
  vulnerability: 'Being more visible',
  stakes: 'More at risk if it goes wrong',
  rarity: 'Standing out from the crowd',
  identity: 'Becoming someone new',
  context: 'Stepping outside familiar conditions',
  business_commitment: 'Going deeper into your business',
}

function getDimLevelLabel(dim, level) {
  if (!dim || !level) return ''
  if (dim.type === 'numeric') {
    const tier = dim.tiers?.[level - 1]
    if (tier === undefined) return `Level ${level}`
    if (dim.id === 'money') return `$${tier.toLocaleString()}`
    return tier.toLocaleString()
  }
  const lvl = dim.levels?.find(l => l.level === level)
  return lvl?.label || `Level ${level}`
}

function getGapPrompt(dimId, nextLevel, nextLabel) {
  if (dimId === 'people') return `What could you do to get in front of ${nextLabel} people?`
  if (dimId === 'money') return `How could you earn ${nextLabel}? Charge more per customer or attract more customers?`
  if (dimId === 'vulnerability') return `What would being '${nextLabel}' look like for you?`
  if (dimId === 'stakes') return `What would a '${nextLabel}' situation look like?`
  if (dimId === 'rarity') {
    if (nextLevel === 2) return `What could you do that your peers would get, but most people wouldn't?`
    return `What could you do that's '${nextLabel}'?`
  }
  if (dimId === 'identity') {
    if (nextLevel <= 2) return `What could you try that's a small shift from who you are?`
    return `What would '${nextLabel}' look like for you?`
  }
  if (dimId === 'context') return `What could you try where '${nextLabel}'?`
  if (dimId === 'business_commitment') return `What would reaching '${nextLabel}' look like?`
  return ''
}

const STEPS_WITH_AI = ['ai_suggest', 'dimensions', 'body', 'voice']
const STEPS_MANUAL = ['freetext', 'dimensions', 'body', 'voice']

export default function WahooCreator({
  userId,
  bucketList = [],
  initialText = '',
  initialQuestId = null,
  initialSourceLabel = null,
  initialExpId = null,
  onWahooAccepted,
  onClose,
}) {
  // AI suggest state
  const [aiRec, setAiRec] = useState(null)
  const [aiLoading, setAiLoading] = useState(false)
  const [aiFailed, setAiFailed] = useState(false)
  const [userChoseFreetext, setUserChoseFreetext] = useState(false)
  const aiGeneratingRef = useRef(false) // synchronous guard against double-tap
  const hasQuestForAI = !!initialQuestId

  // Start on ai_suggest if quest is linked and no pre-filled text, else freetext
  const [step, setStep] = useState(hasQuestForAI && !initialText ? 'ai_suggest' : 'freetext')
  const [freeText, setFreeText] = useState(initialText)
  const [linkedQuestId, setLinkedQuestId] = useState(initialQuestId)
  const [generating, setGenerating] = useState(false)
  const [error, setError] = useState(null)
  const [protectiveVoice, setProtectiveVoice] = useState(null)
  const [wantsHealing, setWantsHealing] = useState(null) // null | 'yes' | 'no'
  const [healingOpen, setHealingOpen] = useState(false)
  const [healingTaskId, setHealingTaskId] = useState(null)
  const [expansionDims, setExpansionDims] = useState([])
  const [dimensionValues, setDimensionValues] = useState({})
  const [selectedExpId, setSelectedExpId] = useState(initialExpId)
  const [questExperiences, setQuestExperiences] = useState([])
  const [predictedDifficulty, setPredictedDifficulty] = useState(null)
  // Drill-in: which dimension is currently being leveled (null = show grid)
  const [drilledDim, setDrilledDim] = useState(null)
  // Quest dimension gaps (for gap nudge on dimension grid)
  const [questDims, setQuestDims] = useState(null) // { current: {}, dream: {} }
  // All quests' dimension gaps (for step 1 inspiration)
  const [allQuestGaps, setAllQuestGaps] = useState([])
  const successTimerRef = useRef(null)
  const drillTimer = useRef(null)

  // ── Load AI recommendation on mount (if quest-linked) ──
  useEffect(() => {
    if (!hasQuestForAI || initialText) return
    const cached = getCached(initialQuestId)
    if (cached) {
      setAiRec(cached)
      return
    }
    // No cache — generate
    setAiLoading(true)
    generatePassionChallenge(initialQuestId, userId)
      .then(rec => {
        if (rec) setAiRec(rec)
        else { setAiFailed(true); setStep('freetext') }
      })
      .catch(() => { setAiFailed(true); setStep('freetext') })
      .finally(() => setAiLoading(false))
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  // Load ALL active quests' dimension gaps on mount (for step 1 inspiration)
  useEffect(() => {
    if (!userId) return
    supabase.from('quests')
      .select('id, label, current_dimensions, dream_dimensions')
      .eq('user_id', userId)
      .eq('status', 'active')
      .then(({ data }) => {
        if (!data?.length) return
        const dimGaps = {}
        data.forEach(q => {
          if (!q.current_dimensions || !q.dream_dimensions) return
          DOME_DIMENSIONS.forEach(d => {
            const current = q.current_dimensions[d.id] || 0
            const dream = q.dream_dimensions[d.id] || 0
            const gap = dream - current
            if (gap > 0 && (!dimGaps[d.id] || gap > dimGaps[d.id].gap)) {
              dimGaps[d.id] = { gap, current, dream, questLabel: q.label }
            }
          })
        })
        const sorted = Object.entries(dimGaps)
          .map(([id, info]) => {
            const dim = DOME_DIMENSIONS.find(d => d.id === id)
            const nextLevel = Math.min(info.current + 1, dim?.maxLevel || 5)
            const nextLabel = getDimLevelLabel(dim, nextLevel)
            return {
              id, ...info,
              icon: dim?.icon,
              label: dim?.label,
              currentLabel: getDimLevelLabel(dim, info.current),
              nextLabel,
              dreamLabel: getDimLevelLabel(dim, info.dream),
              showNext: nextLevel < info.dream,
              prompt: getGapPrompt(id, nextLevel, nextLabel),
            }
          })
          .sort((a, b) => b.gap - a.gap)
          .slice(0, 3)
        setAllQuestGaps(sorted)
      })
  }, [userId])

  // Load quest dimensions + experiences when quest is linked
  useEffect(() => {
    if (!linkedQuestId) { setQuestDims(null); setQuestExperiences([]); setSelectedExpId(null); return }
    supabase.from('quests')
      .select('current_dimensions, dream_dimensions')
      .eq('id', linkedQuestId)
      .single()
      .then(({ data }) => {
        if (data?.current_dimensions && data?.dream_dimensions) {
          setQuestDims({ current: data.current_dimensions, dream: data.dream_dimensions })
        } else {
          setQuestDims(null)
        }
      })
    supabase.from('quest_experiences')
      .select('id, label')
      .eq('quest_id', linkedQuestId)
      .eq('status', 'active')
      .order('sort_order')
      .then(({ data }) => {
        setQuestExperiences(data || [])
        // Only reset selection if initialExpId wasn't provided or doesn't belong to this quest
        if (initialExpId && data?.some(e => e.id === initialExpId)) {
          setSelectedExpId(initialExpId)
        } else {
          setSelectedExpId(null)
        }
      })
  }, [linkedQuestId]) // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    return () => {
      if (successTimerRef.current) clearTimeout(successTimerRef.current)
      if (drillTimer.current) clearTimeout(drillTimer.current)
    }
  }, [])

  const activeSteps = !userChoseFreetext && (step === 'ai_suggest' || (hasQuestForAI && !aiFailed && !initialText)) ? STEPS_WITH_AI : STEPS_MANUAL
  const stepIndex = activeSteps.indexOf(step)
  const totalSteps = activeSteps.length

  const goBack = useCallback(() => {
    if (drillTimer.current) { clearTimeout(drillTimer.current); drillTimer.current = null }
    if (step === 'dimensions' && drilledDim) {
      // Back from drill-in: if no value was set, remove the dimension
      if (dimensionValues[drilledDim] == null) {
        setExpansionDims(prev => prev.filter(x => x !== drilledDim))
      }
      setDrilledDim(null)
    } else if (step === 'voice') setStep('body')
    else if (step === 'body') setStep('dimensions')
    else if (step === 'dimensions') {
      // Go back to ai_suggest if we came from there, otherwise freetext
      if (hasQuestForAI && aiRec && !aiFailed && !userChoseFreetext) {
        setStep('ai_suggest')
      } else {
        setStep('freetext')
      }
    } else if (step === 'freetext' && hasQuestForAI && aiRec && !aiFailed) {
      setUserChoseFreetext(false)
      setStep('ai_suggest')
    }
  }, [step, drilledDim, dimensionValues, hasQuestForAI, aiRec, aiFailed, userChoseFreetext])

  // The dimension object for the current drill-in
  const drilledDimObj = drilledDim ? DOME_DIMENSIONS.find(d => d.id === drilledDim) : null

  // Handle tapping a dimension card
  // Not selected → select + drill in. Already selected → drill in to change level.
  // Deselect only via × button on tags.
  const handleDimTap = useCallback((dimId) => {
    hapticLight()
    if (!expansionDims.includes(dimId)) {
      setExpansionDims(prev => [...prev, dimId])
    }
    setDrilledDim(dimId)
  }, [expansionDims])

  // Handle picking a level inside drill-in (qualitative)
  const handleDrillLevel = useCallback((dimId, level) => {
    hapticLight()
    setDimensionValues(prev => ({ ...prev, [dimId]: level }))
    // Auto-return to grid after short delay
    if (drillTimer.current) clearTimeout(drillTimer.current)
    drillTimer.current = setTimeout(() => {
      drillTimer.current = null
      setDrilledDim(null)
    }, 250)
  }, [])

  // Get level label for a selected dimension
  const getLevelLabel = useCallback((dimId) => {
    const dim = DOME_DIMENSIONS.find(d => d.id === dimId)
    const val = dimensionValues[dimId]
    if (!dim || val == null) return null
    if (dim.type === 'numeric') return val
    const tier = dim.levels?.find(l => l.level === val)
    return tier?.label || `Level ${val}`
  }, [dimensionValues])

  async function handleSubmit() {
    if (!freeText.trim() || !linkedQuestId || generating) return
    setGenerating(true)
    setError(null)
    let resolvedHealingTaskId = null

    try {
      let sourceLabel = initialSourceLabel
      if (!sourceLabel && linkedQuestId) {
        const { data: q } = await supabase.from('quests').select('label').eq('id', linkedQuestId).maybeSingle()
        sourceLabel = q?.label || 'Courage'
      }

      const { data: dbRecord, error: saveError } = await createGroanChallenge({
        userId,
        title: freeText.trim(),
        description: freeText.trim(),
        visibilityLayer: 'screen',
        sourceType: 'skill',
        sourceLabel: sourceLabel || 'Courage',
        depthLevel: null,
        visibilityLayers: [],
        questId: linkedQuestId || null,
        expansionDimensions: expansionDims,
        dimensionValues,
        predictedDifficulty,
        predictedVoice: protectiveVoice || null,
      })
      if (saveError || !dbRecord) throw saveError || new Error('Challenge was not saved')

      const { error: acceptError } = await acceptGroanChallenge(dbRecord.id)
      if (acceptError) throw acceptError

      if (linkedQuestId) {
        try {
          await supabase.from('quest_tasks').insert({
            quest_id: linkedQuestId,
            user_id: userId,
            text: freeText.trim(),
            is_courage_challenge: true,
            groan_challenge_id: dbRecord.id,
            experience_id: selectedExpId || null,
            sort_order: 0,
          })
        } catch (e) { /* non-blocking */ }
      }

      // Save healing intention if voice was identified and user wants to explore
      if (protectiveVoice && linkedQuestId && wantsHealing === 'yes') {
        try {
          const { data: taskRow } = await supabase
            .from('quest_tasks')
            .select('id')
            .eq('groan_challenge_id', dbRecord.id)
            .maybeSingle()
          if (taskRow) {
            await supabase.from('healing_intentions').upsert({
              quest_task_id: taskRow.id,
              user_id: userId,
              protective_voice: protectiveVoice,
              pattern: protectiveVoice,
              healing_stage: 'in_progress',
              updated_at: new Date().toISOString(),
            }, { onConflict: 'quest_task_id' })
            resolvedHealingTaskId = taskRow.id
            setHealingTaskId(taskRow.id)
          }
        } catch (e) { /* non-blocking */ }
      }

      hapticSuccess()

      if (wantsHealing === 'yes' && protectiveVoice && resolvedHealingTaskId) {
        // Show success briefly then open healing flow
        setStep('success')
        successTimerRef.current = setTimeout(() => {
          setHealingOpen(true)
        }, 800)
      } else {
        onWahooAccepted?.(null, protectiveVoice || null)
        setStep('success')
        successTimerRef.current = setTimeout(() => onClose?.(), 1500)
      }
    } catch (err) {
      console.error('Accept Wahoo error:', err)
      setError('Failed to save. Try again.')
    } finally {
      setGenerating(false)
    }
  }

  // ── Success ──
  if (step === 'success') {
    return (
      <div className="wc-container">
        <div className="wc-success">
          <div className="wc-success-icon">🔥</div>
          <p className="wc-success-text">Challenge accepted!</p>
          <p className="wc-success-sub">Go make it happen.</p>
        </div>
      </div>
    )
  }

  // ── Bucket list ──
  if (step === 'fromlist') {
    return (
      <div className="wc-container">
        <button className="wc-back" onClick={() => setStep('freetext')}>← Back</button>
        <div className="wc-card">
          <h3 className="wc-card-title">Your Courage List</h3>
          <p className="wc-card-sub">Pick one to activate this week.</p>
          <div className="wc-suggestions-list">
            {bucketList.map(w => (
              <button
                key={w.id}
                className="wc-suggestion-card"
                onClick={async () => {
                  hapticLight()
                  setGenerating(true)
                  try {
                    await acceptGroanChallenge(w.id)
                    const questId = w.quest_id || linkedQuestId
                    if (questId) {
                      const { data: existing } = await supabase.from('quest_tasks')
                        .select('id').eq('groan_challenge_id', w.id).limit(1)
                      if (!existing?.length) {
                        await supabase.from('quest_tasks').insert({
                          quest_id: questId,
                          user_id: userId,
                          text: w.title || w.challenge_text,
                          is_courage_challenge: true,
                          groan_challenge_id: w.id,
                          experience_id: selectedExpId || null,
                          sort_order: 0,
                        })
                      }
                    }
                    hapticSuccess()
                    onWahooAccepted?.()
                    setStep('success')
                    successTimerRef.current = setTimeout(() => onClose?.(), 1500)
                  } catch (err) {
                    console.error('Accept from list error:', err)
                    setError('Failed to activate. Try again.')
                  } finally {
                    setGenerating(false)
                  }
                }}
                disabled={generating}
              >
                <div className="wc-suggestion-title">{w.title || w.challenge_text}</div>
              </button>
            ))}
          </div>
          {error && <p className="wc-error">{error}</p>}
        </div>
      </div>
    )
  }

  // ── Main flow ──
  return (
    <div className="wc-container">
      {/* Progress bar */}
      <div className="wc-progress-bar">
        <div
          className="wc-progress-fill"
          style={{ width: `${((stepIndex + 1) / totalSteps) * 100}%` }}
        />
      </div>

      {/* Back button (close handled by parent modal) */}
      {step !== 'ai_suggest' && ((step !== 'freetext' || (hasQuestForAI && aiRec && !aiFailed)) || drilledDim) && (
        <button className="wc-back" onClick={goBack}>← Back</button>
      )}

      {/* ═══ STEP 0: AI Suggestion ═══ */}
      {step === 'ai_suggest' && (
        <div className="wc-step-screen" key="ai_suggest">
          <h2 className="wc-headline">Your next move</h2>
          <p className="wc-sub">Based on your path and comfort zone gaps.</p>

          {aiLoading && (
            <div className="wc-ai-loading">
              <div className="wc-ai-spinner" />
              <p className="wc-ai-loading-text">Thinking about your next edge...</p>
              <button className="wc-text-link" onClick={() => {
                hapticLight()
                setUserChoseFreetext(true)
                setStep('freetext')
              }}>
                or write your own
              </button>
            </div>
          )}

          {aiRec && !aiLoading && (
            <div className="wc-ai-card">
              <div className="wc-ai-challenge">"{aiRec.challenge}"</div>

              {aiRec.stretches?.length > 0 && (
                <div className="wc-ai-dims">
                  {aiRec.stretches.map(dimId => {
                    const dim = getDimensionById(dimId)
                    if (!dim) return null
                    return <span key={dimId} className="wc-ai-dim">{dim.icon} {dim.label}</span>
                  })}
                </div>
              )}

              {aiRec.permission && (
                <div className="wc-ai-permission">{aiRec.permission}</div>
              )}
              {aiRec.closer && (
                <div className="wc-ai-closer">{aiRec.closer}</div>
              )}

              <div className="wc-ai-actions">
                <button className="wc-next-btn" onClick={() => {
                  hapticLight()
                  markRecAccepted(initialQuestId, userId).catch(() => {})
                  setFreeText(aiRec.challenge)
                  // Pre-fill expansion dims from AI stretches
                  if (aiRec.stretches?.length) {
                    setExpansionDims(aiRec.stretches)
                  }
                  // Pre-select experience if AI identified one
                  if (aiRec.experience_label) {
                    const match = questExperiences.find(e => e.label === aiRec.experience_label)
                    if (match) setSelectedExpId(match.id)
                  }
                  setStep('dimensions')
                }}>
                  Let's do it →
                </button>

                <button
                  className="wc-text-link"
                  disabled={aiLoading}
                  onClick={async () => {
                    if (aiGeneratingRef.current) return
                    aiGeneratingRef.current = true
                    hapticLight()
                    setAiLoading(true)
                    try {
                      await markRecDismissed(initialQuestId, userId)
                      const rec = await generatePassionChallenge(initialQuestId, userId)
                      if (rec) setAiRec(rec)
                      else { setAiFailed(true); setStep('freetext') }
                    } catch { setAiFailed(true); setStep('freetext') }
                    finally { aiGeneratingRef.current = false; setAiLoading(false) }
                  }}
                >
                  {aiLoading ? 'Thinking...' : 'Show me another'}
                </button>

                <button className="wc-text-link" onClick={() => {
                  hapticLight()
                  setUserChoseFreetext(true)
                  setStep('freetext')
                }}>
                  I'll write my own
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* ═══ STEP 1: What's the brave action? ═══ */}
      {step === 'freetext' && (
        <div className="wc-step-screen" key="freetext">
          <h2 className="wc-headline">What's the courageous thing?</h2>
          <p className="wc-sub">Something you'd love to do that scares you a little.</p>

          {allQuestGaps.length > 0 && (
            <div className="wc-gap-inspire">
              {allQuestGaps.map(g => (
                <div key={g.id} className="wc-gap-card">
                  <div className="wc-gap-card-header">
                    <span className="wc-gap-card-icon">{g.icon}</span>
                    <span className="wc-gap-card-label">{g.label}</span>
                    <span className="wc-gap-card-badge">+{g.gap}</span>
                  </div>
                  <div className="wc-gap-card-levels">
                    <span className="wc-gap-card-current">Now: {g.currentLabel || 'Not started'}</span>
                    <span className="wc-gap-card-arrow">→</span>
                    {g.showNext && (
                      <>
                        <span className="wc-gap-card-next">Next: {g.nextLabel}</span>
                        <span className="wc-gap-card-arrow">→</span>
                      </>
                    )}
                    <span className="wc-gap-card-dream">Dream: {g.dreamLabel}</span>
                  </div>
                  <p className="wc-gap-card-prompt">{g.prompt}</p>
                </div>
              ))}
            </div>
          )}

          <textarea
            className="wc-textarea"
            placeholder="I want to..."
            value={freeText}
            onChange={e => setFreeText(e.target.value)}
            rows={2}
            autoFocus
          />

          {!initialQuestId && (
            <QuestSelector userId={userId} value={linkedQuestId}
              onChange={(id) => setLinkedQuestId(id)} />
          )}

          {questExperiences.length > 0 && (
            <div className="wc-exp-picker">
              <div className="wc-exp-label">Project</div>
              <div className="wc-exp-pills">
                {questExperiences.map(exp => (
                  <button key={exp.id}
                    className={`wc-exp-pill ${selectedExpId === exp.id ? 'active' : ''}`}
                    onClick={() => { hapticLight(); setSelectedExpId(selectedExpId === exp.id ? null : exp.id) }}>
                    {exp.label}
                  </button>
                ))}
              </div>
            </div>
          )}

          <div className="wc-step-footer">
            <button
              className="wc-next-btn"
              disabled={!freeText.trim() || !linkedQuestId}
              onClick={() => { hapticLight(); setStep('dimensions') }}
            >
              Next →
            </button>

            {bucketList.length > 0 && (
              <button
                className="wc-text-link"
                onClick={() => { hapticLight(); setError(null); setStep('fromlist') }}
              >
                Or pick from your list ({bucketList.length})
              </button>
            )}
          </div>
        </div>
      )}

      {/* ═══ STEP 2: Dimensions with drill-in ═══ */}
      {step === 'dimensions' && !drilledDim && (
        <div className="wc-step-screen" key="dimensions-grid">
          <h2 className="wc-headline">Where are you stretching?</h2>
          <p className="wc-sub">Tap to pick, then set the level.</p>

          {/* Gap nudge: show top growth areas from quest radar */}
          {questDims && (() => {
            const gaps = DOME_DIMENSIONS
              .map(d => ({ id: d.id, icon: d.icon, label: d.label, gap: (questDims.dream[d.id] || 0) - (questDims.current[d.id] || 0) }))
              .filter(g => g.gap > 0)
              .sort((a, b) => b.gap - a.gap)
              .slice(0, 2)
            if (!gaps.length) return null
            return (
              <div className="wc-gap-nudge">
                <span className="wc-gap-nudge-label">Biggest growth areas:</span>
                {gaps.map(g => <span key={g.id} className="wc-gap-nudge-dim">{g.icon} {g.label}</span>)}
              </div>
            )
          })()}

          <div className="wc-dim-grid">
            {DOME_DIMENSIONS.map(d => {
              const active = expansionDims.includes(d.id)
              const levelLabel = getLevelLabel(d.id)
              const gap = questDims ? (questDims.dream[d.id] || 0) - (questDims.current[d.id] || 0) : 0
              const isTopGap = gap > 0 && questDims && (() => {
                const sorted = DOME_DIMENSIONS
                  .map(dim => (questDims.dream[dim.id] || 0) - (questDims.current[dim.id] || 0))
                  .sort((a, b) => b - a)
                return gap >= sorted[1] // top 2
              })()
              return (
                <button
                  key={d.id}
                  className={`wc-dim-card ${active ? 'active' : ''} ${isTopGap && !active ? 'wc-dim-gap' : ''}`}
                  onClick={() => handleDimTap(d.id)}
                >
                  <span className="wc-dim-emoji">{d.icon}</span>
                  <span className="wc-dim-label">{d.label}</span>
                  {active && levelLabel && (
                    <span className="wc-dim-level-badge">{levelLabel}</span>
                  )}
                </button>
              )
            })}
          </div>

          {/* Selected dimensions as tags */}
          {expansionDims.length > 0 && (
            <div className="wc-dim-selected-list">
              {expansionDims.map(id => {
                const d = DOME_DIMENSIONS.find(x => x.id === id)
                const levelLabel = getLevelLabel(id)
                return d ? (
                  <div key={id} className="wc-dim-selected-tag">
                    <span>{d.icon} {d.label}{levelLabel ? `: ${levelLabel}` : ''}</span>
                    <button
                      className="wc-dim-remove"
                      onClick={(e) => {
                        e.stopPropagation()
                        hapticLight()
                        setExpansionDims(prev => prev.filter(x => x !== id))
                        setDimensionValues(prev => { const n = { ...prev }; delete n[id]; return n })
                      }}
                    >
                      ×
                    </button>
                  </div>
                ) : null
              })}
            </div>
          )}

          <div className="wc-step-footer">
            <button
              className="wc-next-btn"
              disabled={expansionDims.length === 0 || expansionDims.some(id => dimensionValues[id] == null)}
              onClick={() => { hapticLight(); setStep('body') }}
            >
              Next →
            </button>
          </div>
        </div>
      )}

      {/* ═══ STEP 2b: Drill-in level picker ═══ */}
      {step === 'dimensions' && drilledDim && drilledDimObj && (
        <div className="wc-step-screen" key={`drill-${drilledDim}`}>
          <div className="wc-level-icon">{drilledDimObj.icon}</div>
          <h2 className="wc-headline">{drilledDimObj.question || drilledDimObj.label}</h2>
          <p className="wc-sub">{DIM_SUBS[drilledDim]}</p>

          <div className="wc-level-options">
            {drilledDimObj.type === 'numeric' ? (
              <>
                <input
                  className="wc-level-input"
                  type="number"
                  inputMode="numeric"
                  min="0"
                  placeholder={drilledDimObj.placeholder}
                  value={dimensionValues[drilledDim] ?? ''}
                  onChange={e => {
                    const raw = e.target.value
                    if (raw === '') {
                      setDimensionValues(prev => { const n = { ...prev }; delete n[drilledDim]; return n })
                    } else {
                      setDimensionValues(prev => ({ ...prev, [drilledDim]: Number(raw) }))
                    }
                  }}
                  autoFocus
                />
                <div className="wc-step-footer">
                  <button
                    className="wc-next-btn"
                    disabled={dimensionValues[drilledDim] == null}
                    onClick={() => { hapticLight(); setDrilledDim(null) }}
                  >
                    Done →
                  </button>
                </div>
              </>
            ) : (
              drilledDimObj.levels.map(lv => (
                <button
                  key={lv.level}
                  className={`wc-level-option ${dimensionValues[drilledDim] === lv.level ? 'selected' : ''}`}
                  onClick={() => handleDrillLevel(drilledDim, lv.level)}
                >
                  <span className="wc-level-option-label">{lv.label}</span>
                  {lv.description && (
                    <span className="wc-level-option-desc">{lv.description}</span>
                  )}
                </button>
              ))
            )}
          </div>
        </div>
      )}

      {/* ═══ STEP 3: Body prediction ═══ */}
      {step === 'body' && (
        <div className="wc-step-screen" key="body">
          <h2 className="wc-headline">How does your body feel thinking about this?</h2>
          <p className="wc-sub">Not what you think. What you feel.</p>

          <div className="wc-body-options">
            {DIFFICULTY_SCALE.map(ds => (
              <button
                key={ds.level}
                className={`wc-body-card ${predictedDifficulty === ds.level ? 'selected' : ''}`}
                onClick={() => {
                  hapticLight()
                  setPredictedDifficulty(ds.level)
                  setTimeout(() => setStep('voice'), 300)
                }}
              >
                <span className="wc-body-emoji">{ds.icon}</span>
                <span className="wc-body-label">{ds.label}</span>
                {ds.description && (
                  <span className="wc-body-desc">{ds.description}</span>
                )}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* ═══ STEP 4: Voice (optional) ═══ */}
      {step === 'voice' && (
        <div className="wc-step-screen" key="voice">
          <h2 className="wc-headline">Any voice holding you back?</h2>
          <p className="wc-sub">The thing your brain says to talk you out of it. (Optional)</p>

          <div className="wc-voice-options">
            {VOICE_LIES.map(v => (
              <button
                key={v.voice}
                className={`wc-voice-btn ${protectiveVoice === v.voice ? 'active' : ''}`}
                onClick={() => {
                  hapticLight()
                  const next = protectiveVoice === v.voice ? null : v.voice
                  setProtectiveVoice(next)
                  if (!next) setWantsHealing(null)
                }}
              >
                <span className="wc-voice-icon">{v.icon}</span>
                <span className="wc-voice-lie">{v.lie}</span>
              </button>
            ))}
          </div>

          {/* Healing prompt — appears when a voice is selected */}
          {protectiveVoice && wantsHealing === null && (
            <div className="wc-healing-prompt">
              <div className="wc-healing-label">Want to explore what's creating this voice?</div>
              <div className="wc-healing-buttons">
                <button className="wc-healing-btn yes" onClick={() => { hapticLight(); setWantsHealing('yes') }}>
                  Yes, dig in
                </button>
                <button className="wc-healing-btn no" onClick={() => { hapticLight(); setWantsHealing('no') }}>
                  No, just the challenge
                </button>
              </div>
            </div>
          )}

          {Object.keys(dimensionValues).length > 0 && (
            <div className="wc-courage-preview">
              Courage score: {calculateCourageScore(dimensionValues).toFixed(1)}
            </div>
          )}

          {error && <p className="wc-error">{error}</p>}

          <div className="wc-step-footer">
            <button
              className="wc-submit-btn"
              disabled={generating || (protectiveVoice && wantsHealing === null)}
              onClick={handleSubmit}
            >
              {generating ? 'Saving...' : 'Add courage challenge 🔥'}
            </button>
          </div>
        </div>
      )}

      {/* ═══ Healing Flow Modal (opens after save if user chose "dig in") ═══ */}
      {healingOpen && (
        <div className="wc-healing-overlay">
          <HealingFlowModal
            taskText={freeText}
            userId={userId}
            questTaskId={healingTaskId}
            existingData={{ pattern: protectiveVoice }}
            onComplete={() => { setHealingOpen(false); onWahooAccepted?.(null, protectiveVoice); onClose?.() }}
            onClose={() => { setHealingOpen(false); onWahooAccepted?.(null, protectiveVoice); onClose?.() }}
          />
        </div>
      )}
    </div>
  )
}

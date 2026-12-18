/**
 * WeeklyReview.jsx
 *
 * 7-question weekly self-audit of T4 multipliers.
 * Single scrollable form, all questions on one page.
 * 15 RP on completion, +5 RP for sharing.
 * Does NOT affect Capacity Score.
 *
 * CSS prefix: wr-
 * Created: 2026-06-14
 */

import { useState, useEffect } from 'react'
import { supabase } from '../lib/supabaseClient'
import { getWeekStartLocal } from '../lib/dateUtils'
import { getVoiceOptions } from '../data/protectiveVoices'
import { hapticLight, hapticSuccess } from '../lib/haptics'
import { postFeedEvent } from '../lib/communityFeed'
import { getDimensionById, getNumericTier } from '../data/domeDimensions'
import { ESSENCE_ARCHETYPES } from '../data/essenceArchetypes'
import confetti from 'canvas-confetti'
import WeeklyReviewCard from './WeeklyReviewCard'
import './WeeklyReview.css'

const CURRENCIES = [
  { code: 'USD', symbol: '$' },
  { code: 'AUD', symbol: 'A$' },
  { code: 'GBP', symbol: '£' },
  { code: 'EUR', symbol: '€' },
  { code: 'IDR', symbol: 'Rp' },
]

export default function WeeklyReview({ userId, weekStart, heroStage = 0, onComplete, onClose }) {
  const [compoundingText, setCompoundingText] = useState('')
  const [incomeEntries, setIncomeEntries] = useState([]) // [{ questId, amount, currency }]
  const [activeQuests, setActiveQuests] = useState([])
  const [saving, setSaving] = useState(false)
  const [savedReview, setSavedReview] = useState(null)
  const [aftertasteReviews, setAftertasteReviews] = useState([]) // 'not_sure' challenges from this week
  const [essenceName, setEssenceName] = useState(null)
  const [voiceWon, setVoiceWon] = useState(null) // null | true | false
  const [voiceWhich, setVoiceWhich] = useState(null)
  const [voiceText, setVoiceText] = useState('')

  // Universe check: prior-week 'not_sure' universe responses
  const [universeReviews, setUniverseReviews] = useState([]) // [{ id, title, answer, note }]

  // Coping pattern: old uncompleted challenges
  const [incompleteChallenges, setIncompleteChallenges] = useState([]) // [{ id, title, answer }]

  // New You Protocol + Identity Reframe
  const [newYouVision, setNewYouVision] = useState('')
  const [identityDeclaration, setIdentityDeclaration] = useState('I am someone who ')

  // Per-path fuel reviews: { questId: { choice: bool, connection: bool, mastery: bool, meaning: bool } | 'skip' }
  const [pathFuels, setPathFuels] = useState({})

  // Client acquisition tracking
  const [clientEntries, setClientEntries] = useState([]) // [{ name, channel }]
  const [referredBy, setReferredBy] = useState(null)

  // Load referred_by for Gershon & Jiang nudge
  useEffect(() => {
    if (!userId || heroStage < 8) return
    supabase.from('user_stage_progress')
      .select('referred_by')
      .eq('user_id', userId)
      .maybeSingle()
      .then(({ data }) => {
        if (data?.referred_by) setReferredBy(data.referred_by)
      })
  }, [userId, heroStage])

  // Load active quests for income tagging
  useEffect(() => {
    if (!userId) return
    supabase.from('quests')
      .select('id, label')
      .eq('user_id', userId)
      .eq('status', 'active')
      .order('created_at', { ascending: false })
      .then(({ data }) => {
        if (data?.length) setActiveQuests(data)
      })
  }, [userId])

  // Load essence archetype name
  useEffect(() => {
    if (!userId) return
    supabase.from('lead_flow_profiles')
      .select('custom_essence_name, essence_archetype')
      .eq('user_id', userId)
      .order('created_at', { ascending: false })
      .limit(1)
      .maybeSingle()
      .then(({ data }) => {
        if (data) {
          setEssenceName(data.custom_essence_name || data.essence_archetype)
        } else {
          // Fallback: check if archetype is in any quests or stage progress
          supabase.from('quests')
            .select('label')
            .eq('user_id', userId)
            .limit(1)
            .then(() => {}) // essence not critical, just nice to have
        }
      })
  }, [userId])

  // Load 'not_sure' aftertaste challenges from previous week (second clock)
  // The weekly review asks "a week on..." so we look at the PRIOR week, not current
  useEffect(() => {
    if (!userId || !weekStart) return
    let cancelled = false
    const priorWeekStart = new Date(weekStart + 'T00:00:00')
    priorWeekStart.setDate(priorWeekStart.getDate() - 7)
    supabase
      .from('quest_completions')
      .select('id, quest_id, reflection_text, aftertaste')
      .eq('user_id', userId)
      .eq('quest_category', 'Groans')
      .eq('aftertaste', 'not_sure')
      .is('aftertaste_week_later', null)
      .gte('created_at', priorWeekStart.toISOString())
      .lt('created_at', weekStart + 'T00:00:00')
      .then(({ data }) => {
        if (cancelled || !data) return
        const reviews = data.map(row => {
          let title = null
          try {
            const parsed = JSON.parse(row.reflection_text)
            title = parsed?.source_label || parsed?.challenge_id
          } catch {}
          return { id: row.id, title: title || 'a courage challenge' }
        })
        setAftertasteReviews(reviews)
      })
    return () => { cancelled = true }
  }, [userId, weekStart])

  // Load 'not_sure' universe response challenges from previous week
  useEffect(() => {
    if (!userId || !weekStart) return
    let cancelled = false
    const priorWeekStart = new Date(weekStart + 'T00:00:00')
    priorWeekStart.setDate(priorWeekStart.getDate() - 7)
    supabase
      .from('groan_challenges')
      .select('id, title, source_label, quest_id, quests(label)')
      .eq('user_id', userId)
      .eq('status', 'completed')
      .eq('universe_response', 'not_sure')
      .gte('completed_at', priorWeekStart.toISOString())
      .lt('completed_at', weekStart + 'T00:00:00')
      .then(({ data }) => {
        if (cancelled || !data) return
        setUniverseReviews(data.map(row => ({
          id: row.id,
          title: row.source_label || row.title || 'a courage challenge',
          questLabel: row.quests?.label || null,
          answer: null,
          note: '',
        })))
      })
    return () => { cancelled = true }
  }, [userId, weekStart])

  // Load uncompleted challenges created before this week (coping pattern)
  useEffect(() => {
    if (!userId || !weekStart) return
    let cancelled = false
    supabase
      .from('groan_challenges')
      .select('id, title, source_label, quest_id, quests(label)')
      .eq('user_id', userId)
      .eq('status', 'active')
      .is('coping_mechanism', null)
      .lt('created_at', weekStart + 'T00:00:00')
      .order('created_at', { ascending: false })
      .limit(10)
      .then(({ data }) => {
        if (cancelled || !data) return
        setIncompleteChallenges(data.map(row => ({
          id: row.id,
          title: row.source_label || row.title || 'a courage challenge',
          questLabel: row.quests?.label || null,
          answer: null,
        })))
      })
    return () => { cancelled = true }
  }, [userId, weekStart])

  // Compute per-quest dome growth this week
  const [weeklyGrowth, setWeeklyGrowth] = useState([]) // [{ questLabel, dims: [{ label, from, to }] }]
  useEffect(() => {
    if (!userId || !weekStart) return
    let cancelled = false

    async function computeGrowth() {
      // Get this week's completed groans with quest + dims + NS outcome
      const { data: groans } = await supabase.from('groan_challenges')
        .select('id, quest_id, dimension_values, expansion_dimensions')
        .eq('user_id', userId)
        .eq('status', 'completed')
        .not('dimension_values', 'is', null)
        .gte('completed_at', weekStart + 'T00:00:00')

      if (cancelled || !groans?.length) return

      // Get NS check-ins for these challenges (need integrated state)
      const ids = groans.map(g => g.id)
      const { data: checkins } = await supabase.from('nervous_system_checkins')
        .select('source_challenge_id, after_state')
        .in('source_challenge_id', ids)
        .not('after_state', 'is', null)

      const stateMap = {}
      ;(checkins || []).forEach(ci => {
        if (!stateMap[ci.source_challenge_id]) stateMap[ci.source_challenge_id] = ci.after_state
      })

      // Get quest labels
      const questIds = [...new Set(groans.map(g => g.quest_id).filter(Boolean))]
      const { data: quests } = questIds.length
        ? await supabase.from('quests').select('id, label').in('id', questIds)
        : { data: [] }
      const questMap = {}
      ;(quests || []).forEach(q => { questMap[q.id] = q.label })

      // Get prior dome edges (before this week) for comparison
      const { data: priorGroans } = await supabase.from('groan_challenges')
        .select('id, dimension_values')
        .eq('user_id', userId)
        .eq('status', 'completed')
        .not('dimension_values', 'is', null)
        .lt('completed_at', weekStart + 'T00:00:00')

      const { data: priorCheckins } = (priorGroans?.length)
        ? await supabase.from('nervous_system_checkins')
          .select('source_challenge_id, after_state')
          .in('source_challenge_id', priorGroans.map(g => g.id))
          .not('after_state', 'is', null)
        : { data: [] }

      const priorStateMap = {}
      ;(priorCheckins || []).forEach(ci => {
        if (!priorStateMap[ci.source_challenge_id]) priorStateMap[ci.source_challenge_id] = ci.after_state
      })

      // Compute prior dome edges per dimension
      const priorEdges = {}
      ;(priorGroans || []).forEach(c => {
        const state = priorStateMap[c.id]
        if (!state || !['vibe_rise', 'ventral'].includes(state)) return
        Object.entries(c.dimension_values || {}).forEach(([dimId, val]) => {
          const dim = getDimensionById(dimId)
          if (!dim) return
          const level = dim.type === 'numeric' ? getNumericTier(dimId, val) : val
          if (level > 0) priorEdges[dimId] = Math.max(priorEdges[dimId] || 0, level)
        })
      })

      // Group this week's integrated groans by quest, find new highs
      const byQuest = {}
      groans.forEach(g => {
        const state = stateMap[g.id]
        if (!state || !['vibe_rise', 'ventral'].includes(state)) return
        const qId = g.quest_id || '_unlinked'
        if (!byQuest[qId]) byQuest[qId] = []
        byQuest[qId].push(g)
      })

      const growth = []
      for (const [qId, qGroans] of Object.entries(byQuest)) {
        const dimGrowth = []
        const weekEdges = {}

        qGroans.forEach(g => {
          Object.entries(g.dimension_values || {}).forEach(([dimId, val]) => {
            const dim = getDimensionById(dimId)
            if (!dim) return
            const level = dim.type === 'numeric'
              ? getNumericTier(dimId, val)
              : val
            if (level > 0) weekEdges[dimId] = Math.max(weekEdges[dimId] || 0, level)
          })
        })

        for (const [dimId, newLevel] of Object.entries(weekEdges)) {
          const prior = priorEdges[dimId] || 0
          if (newLevel > prior) {
            const dim = getDimensionById(dimId)
            dimGrowth.push({ label: dim?.label || dimId, from: prior, to: newLevel })
          }
        }

        if (dimGrowth.length > 0) {
          growth.push({
            questLabel: questMap[qId] || 'General',
            dims: dimGrowth,
          })
        }
      }

      if (!cancelled) setWeeklyGrowth(growth)
    }

    computeGrowth().catch(() => {})
    return () => { cancelled = true }
  }, [userId, weekStart])

  const isValid = compoundingText.trim().length > 0

  async function handleSubmit() {
    if (!isValid || saving) return
    setSaving(true)
    try {
      const { data, error } = await supabase
        .from('weekly_reviews')
        .insert({
          user_id: userId,
          week_start: weekStart,
          narrative_revision: null,
          identity_did: voiceWon,
          identity_text: voiceWon ? `${voiceWhich || 'unknown'}: ${voiceText.trim()}` : null,
          compounding_text: compoundingText.trim() || null,
          new_you_vision: newYouVision.trim() || null,
          identity_declaration: identityDeclaration.trim() !== 'I am someone who' ? identityDeclaration.trim() || null : null,
        })
        .select()
        .single()
      if (error) throw error

      await supabase.rpc('increment_scores', {
        p_user_id: userId,
        p_project_id: null,
        p_category: 'healing',
        p_points: 15,
        p_week_start: getWeekStartLocal(),
      })

      // Save per-quest income (accumulates into monthly total)
      const validEntries = incomeEntries.filter(e => parseFloat(e.amount) > 0)
      if (validEntries.length > 0) {
        const now = new Date()
        const monthYear = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`
        const totalCents = validEntries.reduce((sum, e) => sum + Math.round(parseFloat(e.amount) * 100), 0)

        // Accumulate into monthly total
        const { data: existing } = await supabase.from('income_self_reports')
          .select('amount_cents').eq('user_id', userId).eq('month_year', monthYear).maybeSingle()

        // Per-quest breakdown stored in source field as JSON
        const sourceData = JSON.stringify(validEntries.map(e => ({
          quest_id: e.questId,
          amount: parseFloat(e.amount),
          currency: e.currency,
        })))

        await supabase.from('income_self_reports').upsert({
          user_id: userId,
          month_year: monthYear,
          amount_cents: (existing?.amount_cents || 0) + totalCents,
          currency: validEntries[0].currency,
          source: sourceData,
        }, { onConflict: 'user_id,month_year' }).catch(() => {})
      }

      // Save client acquisition entries
      const validClients = clientEntries.filter(e => e.name.trim())
      if (validClients.length > 0) {
        await supabase.from('acquisition_events').insert(
          validClients.map(e => ({
            user_id: userId,
            event_type: 'client_acquired',
            channel: e.channel,
            referrer_name: e.channel === 'referral' ? e.name.trim() : null,
            source_detail: e.channel !== 'referral' ? e.name.trim() : null,
          }))
        ).catch(() => {})
      }

      // Save per-path fuel reviews
      const fuelRows = Object.entries(pathFuels)
        .filter(([, val]) => val && val !== 'skip' && typeof val === 'object')
        .map(([questId, fuels]) => ({
          user_id: userId,
          quest_id: questId,
          week_of: weekStart,
          choice: fuels.choice ?? null,
          connection: fuels.connection ?? null,
          mastery: fuels.mastery ?? null,
          meaning: fuels.meaning ?? null,
        }))
      if (fuelRows.length > 0) {
        await supabase.from('path_fuel_reviews')
          .upsert(fuelRows, { onConflict: 'user_id,quest_id,week_of' })
          .catch(() => {})
      }

      hapticSuccess()
      confetti({ particleCount: 80, spread: 60, origin: { y: 0.6 } })
      setSavedReview(data)

      // Mystery box: 4th weekly review
      supabase.from('weekly_reviews')
        .select('id', { count: 'exact', head: true })
        .eq('user_id', userId)
        .then(({ count }) => {
          if (count === 4) import('../lib/mysteryBoxes').then(m => m.earnMysteryBox(userId, 'weekly_review_streak_4', 'silver'))
        }).catch(() => {})

      onComplete?.()
    } catch (err) {
      console.error('Weekly review save error:', err)
    } finally {
      setSaving(false)
    }
  }

  // Format week label
  const weekLabel = (() => {
    const d = new Date(weekStart + 'T00:00:00')
    return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
  })()

  async function handleShare() {
    if (!savedReview) return
    try {
      await supabase
        .from('weekly_reviews')
        .update({ shared: true })
        .eq('id', savedReview.id)
      await supabase.rpc('increment_scores', {
        p_user_id: userId,
        p_project_id: null,
        p_category: 'healing',
        p_points: 5,
        p_week_start: getWeekStartLocal(),
      })
      postFeedEvent(userId, 'shared_weekly_review',
        `Shared their weekly review (${weekLabel})`,
        savedReview?.narrative_revision?.slice(0, 140) || null)
      onComplete?.()
    } catch (err) {
      console.error('Share bonus error:', err)
    }
  }

  if (savedReview) {
    return (
      <div className="wr-overlay" onClick={onClose}>
        <div className="wr-modal" onClick={e => e.stopPropagation()}>
          <WeeklyReviewCard
            review={savedReview}
            weekLabel={weekLabel}
            onShare={handleShare}
            onClose={onClose}
          />
        </div>
      </div>
    )
  }

  return (
    <div className="wr-overlay" onClick={onClose}>
      <div className="wr-modal" onClick={e => e.stopPropagation()}>
        <div className="wr-header">
          <div className="wr-header-left">
            <div className="wr-header-icon">⚡</div>
            <div>
              <h2 className="wr-title">Weekly Multipliers</h2>
              <p className="wr-week">Week of {weekLabel}</p>
            </div>
          </div>
          <button className="wr-close" onClick={onClose}>&times;</button>
        </div>

        <div className="wr-progress">
          <div className="wr-progress-fill" style={{ width: `${Math.round(([voiceWon !== null, compoundingText.trim()].filter(Boolean).length / 2) * 100)}%` }} />
        </div>

        <div className="wr-form">
          {/* Second Clock: aftertaste follow-up for 'not_sure' challenges */}
          {aftertasteReviews.length > 0 && (
            <div className="wr-question">
              <div className="wr-question-top">
                <span className="wr-question-icon">🔁</span>
                <span className="wr-question-label">A week on...</span>
              </div>
              {aftertasteReviews.map(review => (
                <div key={review.id} className="wr-aftertaste-item">
                  <p className="wr-question-text">
                    You did <strong>{review.title}</strong> and weren't sure if you wanted to do it again. A week later, has that changed?
                  </p>
                  <div className="wr-option-row">
                    {[
                      { value: 'yes', label: '🔥 Yes, I want to' },
                      { value: 'no', label: '😶 No, it\'s faded' },
                      { value: 'still_not_sure', label: '🤷 Still not sure' },
                    ].map(opt => (
                      <button
                        key={opt.value}
                        type="button"
                        className={`wr-option-btn ${review.answer === opt.value ? 'selected' : ''}`}
                        disabled={!!review.answer}
                        onClick={() => {
                          hapticLight()
                          setAftertasteReviews(prev => prev.map(r => r.id === review.id ? { ...r, answer: opt.value } : r))
                          supabase.from('quest_completions').update({ aftertaste_week_later: opt.value }).eq('id', review.id).then(() => {})
                        }}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* Universe Check: delayed universe responses from prior week */}
          {universeReviews.length > 0 && (
            <div className="wr-question">
              <div className="wr-question-top">
                <span className="wr-question-icon">✨</span>
                <span className="wr-question-label">Universe check</span>
              </div>
              {universeReviews.map(review => (
                <div key={review.id} className="wr-aftertaste-item">
                  <p className="wr-question-text">
                    You did <strong>{review.title}</strong>{review.questLabel ? ` on ${review.questLabel}` : ''} last week. Did the universe speak back since then?
                  </p>
                  <div className="wr-option-row wr-option-wrap">
                    {[
                      { value: 'compliment', label: 'Compliment' },
                      { value: 'opportunity', label: 'Opportunity' },
                      { value: 'both', label: 'Both' },
                      { value: 'none', label: 'Nope' },
                    ].map(opt => (
                      <button
                        key={opt.value}
                        type="button"
                        className={`wr-option-btn ${review.answer === opt.value ? 'selected' : ''}`}
                        disabled={!!review.answer}
                        onClick={() => {
                          hapticLight()
                          setUniverseReviews(prev => prev.map(r => r.id === review.id ? { ...r, answer: opt.value } : r))
                          const updateFields = {
                            universe_response: opt.value,
                            universe_response_updated_at: new Date().toISOString(),
                          }
                          supabase.from('groan_challenges').update(updateFields).eq('id', review.id).then(() => {})
                        }}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                  {review.answer && review.answer !== 'none' && (
                    <input
                      type="text"
                      className="wr-text-input"
                      value={review.note}
                      onChange={e => setUniverseReviews(prev => prev.map(r => r.id === review.id ? { ...r, note: e.target.value } : r))}
                      onBlur={() => {
                        setUniverseReviews(prev => {
                          const current = prev.find(r => r.id === review.id)
                          if (current) {
                            supabase.from('groan_challenges').update({
                              universe_response_note: current.note.trim() || null,
                            }).eq('id', review.id).then(() => {})
                          }
                          return prev
                        })
                      }}
                      placeholder="What happened?"
                      maxLength={200}
                    />
                  )}
                </div>
              ))}
            </div>
          )}

          {/* Coping Pattern: uncompleted challenges from prior weeks */}
          {incompleteChallenges.length > 0 && (
            <div className="wr-question">
              <div className="wr-question-top">
                <span className="wr-question-icon">🪞</span>
                <span className="wr-question-label">Coping pattern</span>
              </div>
              <p className="wr-question-text">
                You created these but haven't done them yet. Why not?
              </p>
              {incompleteChallenges.map(ch => (
                <div key={ch.id} className="wr-aftertaste-item">
                  <p className="wr-question-text">
                    <strong>{ch.title}</strong>{ch.questLabel ? <span style={{ fontWeight: 400, color: '#6b7280' }}> · {ch.questLabel}</span> : ''}
                  </p>
                  <div className="wr-option-row wr-option-wrap">
                    {[
                      { value: 'learning', label: 'Learning' },
                      { value: 'procrastination', label: 'Procrastination' },
                      { value: 'avoidance', label: 'Avoidance' },
                      { value: 'people_pleasing', label: 'People pleasing' },
                      { value: 'external_block', label: 'External block' },
                    ].map(opt => (
                      <button
                        key={opt.value}
                        type="button"
                        className={`wr-option-btn ${ch.answer === opt.value ? 'selected' : ''}`}
                        disabled={!!ch.answer}
                        onClick={() => {
                          hapticLight()
                          setIncompleteChallenges(prev => prev.map(c => c.id === ch.id ? { ...c, answer: opt.value } : c))
                          supabase.from('groan_challenges').update({
                            coping_mechanism: opt.value,
                          }).eq('id', ch.id).then(() => {})
                        }}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* Q2: Protective Voice */}
          <div className="wr-question">
            <div className="wr-question-top">
              <span className="wr-question-icon">🛡️</span>
              <span className="wr-question-label">Protective Voice</span>
            </div>
            <p className="wr-question-text">Were there moments your protective voice won this week?</p>
            <div className="wr-option-row">
              <button
                type="button"
                className={`wr-option-btn ${voiceWon === true ? 'selected wr-option-negative' : ''}`}
                onClick={() => { hapticLight(); setVoiceWon(true) }}
              >
                Yes
              </button>
              <button
                type="button"
                className={`wr-option-btn ${voiceWon === false ? 'selected' : ''}`}
                onClick={() => { hapticLight(); setVoiceWon(false) }}
              >
                No
              </button>
            </div>
            {voiceWon && (
              <>
                <p className="wr-question-sub">Which voice showed up?</p>
                <div className="wr-voice-row">
                  {getVoiceOptions().map(v => ({ id: v.id, icon: v.icon, label: v.name })).map(v => (
                    <button
                      key={v.id}
                      type="button"
                      className={`wr-voice-btn ${voiceWhich === v.id ? 'selected' : ''}`}
                      onClick={() => { hapticLight(); setVoiceWhich(v.id) }}
                    >
                      <span>{v.icon}</span>
                      <span>{v.label}</span>
                    </button>
                  ))}
                </div>
                <textarea
                  className="wr-textarea wr-textarea-conditional"
                  value={voiceText}
                  onChange={e => setVoiceText(e.target.value)}
                  placeholder="What happened?"
                  maxLength={200}
                />
              </>
            )}
          </div>

          {/* Q3: Essence honour */}
          <div className="wr-question">
            <div className="wr-question-top">
              <span className="wr-question-icon">✨</span>
              <span className="wr-question-label">{essenceName || 'Your Essence'}</span>
            </div>
            <p className="wr-question-text">
              How did you honour your {essenceName ? <strong>{essenceName}</strong> : 'true self'} this week?
            </p>
            <textarea
              className="wr-textarea"
              value={compoundingText}
              onChange={e => setCompoundingText(e.target.value)}
              placeholder="I showed up as my true self when..."
              maxLength={200}
            />
          </div>

          {/* Q3b: Life fuel per path */}
          {activeQuests.length > 0 && (
            <div className="wr-question">
              <div className="wr-question-top">
                <span className="wr-question-icon">⛽</span>
                <span className="wr-question-label">Life Fuel</span>
              </div>
              <p className="wr-question-text">For each path, what was true this week?</p>
              {activeQuests.map(q => {
                const fuel = pathFuels[q.id]
                const skipped = fuel === 'skip'
                return (
                  <div key={q.id} className="wr-fuel-quest">
                    <div className="wr-fuel-quest-name">{q.label}</div>
                    {!skipped ? (
                      <>
                        {[
                          { id: 'choice', emoji: '🔓', text: 'I did this because I wanted to' },
                          { id: 'connection', emoji: '🤝', text: 'The people felt like my tribe' },
                          { id: 'mastery', emoji: '📈', text: 'I used or grew a skill I love' },
                          { id: 'meaning', emoji: '✨', text: 'This served something I care about' },
                        ].map(f => {
                          const val = fuel?.[f.id]
                          return (
                            <div key={f.id} className="wr-fuel-row">
                              <span className="wr-fuel-emoji">{f.emoji}</span>
                              <span className="wr-fuel-text">{f.text}</span>
                              <div className="wr-fuel-toggle">
                                <button
                                  className={`wr-fuel-btn ${val === true ? 'yes' : ''}`}
                                  onClick={() => {
                                    hapticLight()
                                    setPathFuels(prev => ({
                                      ...prev,
                                      [q.id]: { ...(typeof prev[q.id] === 'object' ? prev[q.id] : {}), [f.id]: val === true ? null : true }
                                    }))
                                  }}>Yes</button>
                                <button
                                  className={`wr-fuel-btn ${val === false ? 'no' : ''}`}
                                  onClick={() => {
                                    hapticLight()
                                    setPathFuels(prev => ({
                                      ...prev,
                                      [q.id]: { ...(typeof prev[q.id] === 'object' ? prev[q.id] : {}), [f.id]: val === false ? null : false }
                                    }))
                                  }}>No</button>
                              </div>
                            </div>
                          )
                        })}
                        <button className="wr-fuel-skip" onClick={() => {
                          hapticLight()
                          setPathFuels(prev => ({ ...prev, [q.id]: 'skip' }))
                        }}>I didn't work on this path</button>
                      </>
                    ) : (
                      <button className="wr-fuel-unskip" onClick={() => {
                        hapticLight()
                        setPathFuels(prev => ({ ...prev, [q.id]: {} }))
                      }}>Skipped. Tap to undo.</button>
                    )}
                  </div>
                )
              })}
            </div>
          )}

          {/* Dome growth this week — per quest */}
          {weeklyGrowth.length > 0 && (
            <div className="wr-question">
              <div className="wr-question-top">
                <span className="wr-question-icon">🫧</span>
                <span className="wr-question-label">Comfort zone growth this week</span>
              </div>
              {weeklyGrowth.map((quest, qi) => (
                <div key={qi} className="wr-growth-quest">
                  <div className="wr-growth-quest-name">{quest.questLabel}</div>
                  {quest.dims.map((d, di) => (
                    <div key={di} className="wr-growth-dim">
                      <span className="wr-growth-dim-label">{d.label}</span>
                      <span className="wr-growth-dim-change">level {d.from} → {d.to}</span>
                    </div>
                  ))}
                </div>
              ))}
            </div>
          )}

          {/* Q4: Weekly income by path (stage 8+ only) */}
          {heroStage >= 8 && activeQuests.length > 0 && (
            <div className="wr-question">
              <div className="wr-question-top">
                <span className="wr-question-icon">💰</span>
                <span className="wr-question-label">Income</span>
              </div>
              <p className="wr-question-text">Did you earn anything from your paths this week?</p>

              {incomeEntries.map((entry, i) => (
                <div key={i} className="wr-income-entry">
                  <select
                    className="wr-income-quest"
                    value={entry.questId}
                    onChange={e => {
                      setIncomeEntries(prev => prev.map((en, j) => j === i ? { ...en, questId: e.target.value } : en))
                    }}
                  >
                    {activeQuests.map(q => (
                      <option key={q.id} value={q.id}>{q.label}</option>
                    ))}
                  </select>
                  <div className="wr-income-row">
                    <select
                      className="wr-income-currency"
                      value={entry.currency}
                      onChange={e => {
                        setIncomeEntries(prev => prev.map((en, j) => j === i ? { ...en, currency: e.target.value } : en))
                      }}
                    >
                      {CURRENCIES.map(c => (
                        <option key={c.code} value={c.code}>{c.symbol} {c.code}</option>
                      ))}
                    </select>
                    <input
                      className="wr-income-input"
                      type="number"
                      inputMode="decimal"
                      placeholder="0"
                      value={entry.amount}
                      onChange={e => {
                        setIncomeEntries(prev => prev.map((en, j) => j === i ? { ...en, amount: e.target.value } : en))
                      }}
                    />
                    <button
                      className="wr-income-remove"
                      onClick={() => setIncomeEntries(prev => prev.filter((_, j) => j !== i))}
                    >
                      ×
                    </button>
                  </div>
                </div>
              ))}

              <button
                className="wr-income-add"
                onClick={() => {
                  hapticLight()
                  setIncomeEntries(prev => [...prev, {
                    questId: activeQuests[0]?.id,
                    amount: '',
                    currency: 'USD',
                  }])
                }}
              >
                + Add income from a path
              </button>
            </div>
          )}

          {/* Q5: Client acquisition (stage 8+) */}
          {heroStage >= 8 && (
            <div className="wr-question">
              <div className="wr-question-top">
                <span className="wr-question-icon">🤝</span>
                <span className="wr-question-label">New clients</span>
              </div>
              <p className="wr-question-text">
                Any new clients or attendees this week? How did they find you?
              </p>
              {referredBy && (
                <p className="wr-income-hint">
                  Remember, {referredBy} referred you here. Referred clients refer 31-57% more people.
                </p>
              )}

              {clientEntries.map((entry, i) => (
                <div key={i} className="wr-income-entry">
                  <div className="wr-income-row">
                    <input
                      className="wr-income-input"
                      type="text"
                      placeholder={entry.channel === 'referral' ? 'Who referred them?' : 'Their name'}
                      value={entry.name}
                      onChange={e => setClientEntries(prev => prev.map((en, j) => j === i ? { ...en, name: e.target.value } : en))}
                      style={{ fontSize: 14, fontWeight: 500 }}
                    />
                    <button
                      className="wr-income-remove"
                      onClick={() => setClientEntries(prev => prev.filter((_, j) => j !== i))}
                    >
                      ×
                    </button>
                  </div>
                  <select
                    className="wr-income-quest"
                    value={entry.channel}
                    onChange={e => setClientEntries(prev => prev.map((en, j) => j === i ? { ...en, channel: e.target.value } : en))}
                  >
                    <option value="referral">Someone referred them</option>
                    <option value="instagram">Instagram</option>
                    <option value="google">Google search</option>
                    <option value="event">Came to an event</option>
                    <option value="facebook">Facebook</option>
                    <option value="email">Email list</option>
                    <option value="other">Other</option>
                  </select>
                </div>
              ))}

              <button
                className="wr-income-add"
                onClick={() => {
                  hapticLight()
                  setClientEntries(prev => [...prev, { name: '', channel: 'referral' }])
                }}
              >
                + Add a new client
              </button>
            </div>
          )}

          {/* New You Protocol + Identity Reframe */}
          <div className="wr-question">
            <div className="wr-question-top">
              <span className="wr-question-icon">✨</span>
              <span className="wr-question-label">Next week</span>
            </div>
            <p className="wr-question-text">
              Picture the version of you who already lives next week's focus. What are they doing?
            </p>
            <textarea
              className="wr-textarea"
              value={newYouVision}
              onChange={e => setNewYouVision(e.target.value)}
              placeholder="I see myself..."
              rows={3}
              maxLength={500}
            />
            <p className="wr-question-text" style={{ marginTop: 16 }}>
              Now declare it. Not "I'll try to..." Who are you?
            </p>
            <input
              type="text"
              className="wr-text-input"
              value={identityDeclaration}
              onChange={e => setIdentityDeclaration(e.target.value)}
              maxLength={100}
            />
          </div>

        </div>

        <div className="wr-footer">
          <button
            className="wr-submit"
            disabled={!isValid || saving}
            onClick={handleSubmit}
          >
            {saving ? 'Saving...' : 'Complete Review (+15 RP)'}
          </button>
        </div>
      </div>
    </div>
  )
}

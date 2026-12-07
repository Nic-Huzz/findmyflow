/**
 * useSafetyDome.js — Cumulative comfort zone scoring.
 *
 * Scoring model:
 *   dimScore = SUM(challenge_level) across all completed challenges
 *   maxScore = 100 × CEIL(daysSinceFirstChallenge / 365)
 *   ratio = MIN(dimScore / maxScore, 1.0)
 *
 * Returns 0-1 ratios per dimension, gold set for maxed dims, year number.
 * Also computes gap metrics (prediction error) and total courage score.
 */

import { useState, useEffect } from 'react'
import { supabase } from '../lib/supabaseClient'
import { DOME_DIMENSIONS, getNumericTier, calculateCourageScore, calculateGap } from '../data/domeDimensions'

function calculateCeiling(firstDate) {
  if (!firstDate) return 100
  const days = Math.max(0, (Date.now() - new Date(firstDate).getTime()) / 86400000)
  return 100 * Math.max(1, Math.ceil(days / 365))
}

export default function useSafetyDome(userId) {
  const [domeScores, setDomeScores] = useState({})
  const [goldDims, setGoldDims] = useState(new Set())
  const [yearNumber, setYearNumber] = useState(1)
  const [gapMetrics, setGapMetrics] = useState({ averageGap: null, totalCourageScore: 0 })
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (!userId) { setLoading(false); return }

    async function compute() {
      const { data: challenges, error } = await supabase
        .from('groan_challenges')
        .select('id, dimension_values, predicted_difficulty, experienced_difficulty, completed_at')
        .eq('user_id', userId)
        .eq('status', 'completed')
        .not('dimension_values', 'is', null)

      if (error) {
        console.warn('useSafetyDome: query failed', error)
        setLoading(false)
        return
      }

      if (!challenges?.length) {
        setLoading(false)
        return
      }

      // Dynamic ceiling from earliest challenge
      const dates = challenges.map(c => c.completed_at).filter(Boolean)
      const firstDate = dates.length > 0 ? dates.reduce((min, d) => d < min ? d : min) : null
      const ceiling = calculateCeiling(firstDate)
      const year = firstDate
        ? Math.max(1, Math.ceil((Date.now() - new Date(firstDate).getTime()) / 86400000 / 365))
        : 1
      setYearNumber(year)

      // Cumulative scores per dimension
      const cumulative = {}
      for (const c of challenges) {
        if (!c.dimension_values) continue
        for (const [dimId, rawValue] of Object.entries(c.dimension_values)) {
          const dim = DOME_DIMENSIONS.find(d => d.id === dimId)
          if (!dim) continue
          const level = dim.type === 'numeric' ? getNumericTier(dimId, rawValue) : rawValue
          if (!level || level <= 0) continue
          cumulative[dimId] = (cumulative[dimId] || 0) + level
        }
      }

      // Convert to 0-1 ratios
      const scores = {}
      const gold = new Set()
      for (const dim of DOME_DIMENSIONS) {
        const pts = cumulative[dim.id] || 0
        if (pts > 0) {
          const ratio = Math.min(pts / ceiling, 1.0)
          scores[dim.id] = ratio
          if (ratio >= 1.0) gold.add(dim.id)
        }
      }

      setDomeScores(scores)
      setGoldDims(gold)

      // Gap metrics (unchanged logic)
      let gapSum = 0, gapCount = 0, totalScore = 0
      for (const c of challenges) {
        if (c.dimension_values) totalScore += calculateCourageScore(c.dimension_values)
        if (c.predicted_difficulty && c.experienced_difficulty) {
          const gap = calculateGap(c.predicted_difficulty, c.experienced_difficulty)
          if (gap != null) { gapSum += gap; gapCount++ }
        }
      }

      setGapMetrics({
        averageGap: gapCount > 0 ? Math.round((gapSum / gapCount) * 100) / 100 : null,
        totalCourageScore: Math.round(totalScore * 100) / 100,
      })

      setLoading(false)
    }

    compute().catch(err => {
      console.warn('useSafetyDome error:', err)
      setLoading(false)
    })
  }, [userId])

  return { domeScores, goldDims, yearNumber, gapMetrics, loading }
}

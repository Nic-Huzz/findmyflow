// src/lib/meditationPipeline.js
// Orchestrates the meditation transcript processing pipeline:
// 1. Split transcript into 9 stages
// 2. Extract data from 3 parallel calls (A, B, C)
// 3. Return merged results

import { supabase } from './supabaseClient'
import { updateMeditationRecording } from './meditationStorage'

/**
 * Split the full transcript into 9 labelled stages.
 * @param {string} transcript - Full meditation transcript
 * @returns {Promise<{stages: Array}>}
 */
async function splitTranscript(transcript) {
  const { data, error } = await supabase.functions.invoke('split-meditation-transcript', {
    body: { transcript },
  })
  if (error) throw new Error(`Transcript split failed: ${error.message}`)
  return data
}

/**
 * Run one extraction call (A, B, or C).
 * @param {'A'|'B'|'C'} call
 * @param {object} stageMap - Map of stage number to transcript text
 * @param {object} context - Quest context (archetype, protective voice, etc.)
 * @returns {Promise<object>}
 */
async function extractCall(call, stageMap, context) {
  const { data, error } = await supabase.functions.invoke('extract-meditation-stages', {
    body: { call, stages: stageMap, context },
  })
  if (error) throw new Error(`Extraction call ${call} failed: ${error.message}`)
  return data
}

/**
 * Full meditation processing pipeline.
 *
 * @param {string} recordingId - The meditation_recordings.id
 * @param {string} transcript - Full assembled transcript
 * @param {object} context - Quest context:
 *   { questLabel, primaryArchetype, protectiveVoice, confirmedPrediction, questId }
 * @returns {Promise<{callA: object, callB: object, callC: object, stages: Array}>}
 */
export async function processMeditationTranscript(recordingId, transcript, context) {
  // Step 1: Split transcript into stages
  const splitResult = await splitTranscript(transcript)
  const stages = splitResult.stages || []

  // Build stage map: { '10': 'text...', '11': 'text...', ... }
  const stageMap = {}
  for (const s of stages) {
    stageMap[String(s.stage)] = s.text || ''
  }

  // Save split result to recording
  await updateMeditationRecording(recordingId, {
    transcript_split: { stages, method: splitResult.method },
  })

  // Step 2: Run 3 extraction calls in parallel
  // Call A gets stages 10-12 (ambition, identity, beliefs)
  // Call B gets stages 13-15 (daily, people, loss)
  // Call C gets stages 16-18 (healing, projection, education)
  // Note: Call C needs futureBeliefs from Call A. We run A first, then B+C in parallel.

  const callAResult = await extractCall('A', stageMap, context)

  // Pass futureBeliefs from Call A into Call C context
  const contextForC = {
    ...context,
    futureBeliefs: callAResult.futureBeliefs || [],
  }

  const [callBResult, callCResult] = await Promise.all([
    extractCall('B', stageMap, context),
    extractCall('C', stageMap, contextForC),
  ])

  // Save merged results to recording
  const extractionResults = {
    callA: callAResult,
    callB: callBResult,
    callC: callCResult,
  }

  await updateMeditationRecording(recordingId, {
    extraction_results: extractionResults,
    status: 'completed',
  })

  return { callA: callAResult, callB: callBResult, callC: callCResult, stages }
}

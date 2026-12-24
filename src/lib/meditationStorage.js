// src/lib/meditationStorage.js
// Handles uploading audio chunks and transcript assembly for meditation recordings.
import { supabase } from './supabaseClient'

/**
 * Create a meditation recording row in the database.
 * @param {string} userId
 * @param {string} questId
 * @returns {Promise<{id: string, storagePath: string}>}
 */
export async function createMeditationRecording(userId, questId) {
  const { data, error } = await supabase
    .from('meditation_recordings')
    .insert({
      user_id: userId,
      quest_id: questId,
      status: 'recording',
      storage_path: `${userId}/`,
    })
    .select('id')
    .single()

  if (error) throw new Error(`Failed to create recording: ${error.message}`)

  // Update storage_path to include the recording ID
  const storagePath = `${userId}/${data.id}/`
  await supabase
    .from('meditation_recordings')
    .update({ storage_path: storagePath })
    .eq('id', data.id)

  return { id: data.id, storagePath }
}

/**
 * Upload an audio chunk to Supabase Storage.
 * @param {string} storagePath - Base path: {userId}/{recordingId}/
 * @param {number} chunkIndex - Zero-based chunk number
 * @param {Blob} audioBlob - The audio chunk
 * @param {string} mimeType - e.g. 'audio/webm' or 'audio/mp4'
 * @returns {Promise<string>} The storage file path
 */
export async function uploadAudioChunk(storagePath, chunkIndex, audioBlob, mimeType) {
  const ext = mimeType.includes('mp4') ? 'm4a' : 'webm'
  const filePath = `${storagePath}chunk_${String(chunkIndex).padStart(4, '0')}.${ext}`

  const { error } = await supabase.storage
    .from('meditation-audio')
    .upload(filePath, audioBlob, {
      contentType: mimeType,
      upsert: false,
    })

  if (error) {
    console.warn(`Chunk ${chunkIndex} upload failed:`, error.message)
    // Non-fatal: we have the transcript as backup
  }

  return filePath
}

/**
 * Update the meditation recording row with progress.
 * @param {string} recordingId
 * @param {object} updates
 */
export async function updateMeditationRecording(recordingId, updates) {
  const { error } = await supabase
    .from('meditation_recordings')
    .update({ ...updates, updated_at: new Date().toISOString() })
    .eq('id', recordingId)

  if (error) console.warn('Recording update failed:', error.message)
}

/**
 * Assemble the full transcript from chunk transcripts.
 * Adds computed timestamps based on chunk index and duration.
 * @param {Array<{chunkIndex: number, transcript: string, utterances: Array}>} chunkResults
 * @param {number} chunkDurationMs - Duration of each chunk in ms (30000)
 * @returns {{fullTranscript: string, timedSegments: Array}}
 */
export function assembleTranscript(chunkResults, chunkDurationMs = 30000) {
  const sorted = [...chunkResults].sort((a, b) => a.chunkIndex - b.chunkIndex)
  const chunkDurationSec = chunkDurationMs / 1000

  const timedSegments = []
  const transcriptParts = []

  for (const chunk of sorted) {
    const baseTimestamp = chunk.chunkIndex * chunkDurationSec

    if (chunk.utterances && chunk.utterances.length > 0) {
      for (const utt of chunk.utterances) {
        timedSegments.push({
          text: utt.transcript || utt.text || '',
          start: baseTimestamp + (utt.start || 0),
          end: baseTimestamp + (utt.end || 0),
          speaker: utt.speaker ?? null,
        })
      }
    }

    if (chunk.transcript) {
      transcriptParts.push(chunk.transcript)
    }
  }

  return {
    fullTranscript: transcriptParts.join(' '),
    timedSegments,
  }
}

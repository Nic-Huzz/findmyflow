// src/hooks/useMeditationRecorder.js
// Long-running audio recording for the meditation block.
// Records in 30s chunks, uploads each to Storage, transcribes each via Deepgram,
// and assembles a progressive transcript.

import { useState, useRef, useCallback, useEffect } from 'react'
import { transcribeAudio } from '../lib/deepgramClient'
import {
  createMeditationRecording,
  uploadAudioChunk,
  updateMeditationRecording,
  assembleTranscript,
} from '../lib/meditationStorage'

const CHUNK_DURATION_MS = 30000 // 30 seconds per chunk

function getSupportedMimeType() {
  if (typeof MediaRecorder === 'undefined') return null
  const candidates = [
    'audio/webm;codecs=opus',
    'audio/mp4;codecs=aac',
    'audio/mp4',
    '',
  ]
  return candidates.find(t => t === '' || MediaRecorder.isTypeSupported(t)) ?? null
}

export function useMeditationRecorder() {
  const [isRecording, setIsRecording] = useState(false)
  const [duration, setDuration] = useState(0) // seconds
  const [chunkCount, setChunkCount] = useState(0)
  const [transcript, setTranscript] = useState('')
  const [audioLevel, setAudioLevel] = useState(0)
  const [error, setError] = useState(null)
  const [recordingId, setRecordingId] = useState(null)

  const mediaRecorderRef = useRef(null)
  const streamRef = useRef(null)
  const audioContextRef = useRef(null)
  const analyserRef = useRef(null)
  const animFrameRef = useRef(null)
  const durationTimerRef = useRef(null)
  const wakeLockRef = useRef(null)
  const storagePathRef = useRef(null)
  const chunkIndexRef = useRef(0)
  const chunkResultsRef = useRef([]) // Array of { chunkIndex, transcript, utterances }
  const mimeTypeRef = useRef(null)
  const pendingUploadsRef = useRef([]) // Track in-flight uploads/transcriptions
  const startTimeRef = useRef(null)

  // Initialize MIME type
  useEffect(() => {
    mimeTypeRef.current = getSupportedMimeType()
  }, [])

  /**
   * Request Wake Lock to prevent screen timeout during meditation.
   */
  const requestWakeLock = useCallback(async () => {
    try {
      if ('wakeLock' in navigator) {
        wakeLockRef.current = await navigator.wakeLock.request('screen')
        wakeLockRef.current.addEventListener('release', () => {
          // Re-acquire if released (e.g. tab switch)
          if (mediaRecorderRef.current?.state === 'recording') {
            navigator.wakeLock.request('screen').then(lock => {
              wakeLockRef.current = lock
            }).catch(() => {})
          }
        })
      }
    } catch (err) {
      console.warn('Wake Lock not available:', err.message)
    }
  }, [])

  const releaseWakeLock = useCallback(() => {
    if (wakeLockRef.current) {
      wakeLockRef.current.release().catch(() => {})
      wakeLockRef.current = null
    }
  }, [])

  /**
   * Process a single audio chunk: upload to Storage + transcribe via Deepgram.
   * Both run in parallel. Neither is blocking.
   */
  const processChunk = useCallback(async (blob, index) => {
    const mimeType = mimeTypeRef.current || 'audio/webm'

    // Fire-and-forget upload to Storage
    const uploadPromise = uploadAudioChunk(
      storagePathRef.current,
      index,
      blob,
      mimeType
    ).catch(err => console.warn(`Chunk ${index} storage upload failed:`, err))

    // Transcribe via existing Deepgram edge function
    const transcribePromise = transcribeAudio(blob)
      .then(result => {
        const chunkResult = {
          chunkIndex: index,
          transcript: result?.transcript || '',
          utterances: result?.utterances || [],
        }
        chunkResultsRef.current.push(chunkResult)

        // Update progressive transcript
        const { fullTranscript } = assembleTranscript(chunkResultsRef.current, CHUNK_DURATION_MS)
        setTranscript(fullTranscript)

        return chunkResult
      })
      .catch(err => {
        console.warn(`Chunk ${index} transcription failed:`, err)
        return null
      })

    pendingUploadsRef.current.push(uploadPromise, transcribePromise)

    return transcribePromise
  }, [])

  /**
   * Start the meditation recording.
   * @param {string} userId
   * @param {string} questId
   */
  const startMeditation = useCallback(async (userId, questId) => {
    if (!mimeTypeRef.current && mimeTypeRef.current !== '') {
      setError('Your browser does not support audio recording.')
      return false
    }

    setError(null)
    setDuration(0)
    setChunkCount(0)
    setTranscript('')
    setAudioLevel(0)
    chunkIndexRef.current = 0
    chunkResultsRef.current = []
    pendingUploadsRef.current = []
    startTimeRef.current = Date.now()

    try {
      // 1. Create the recording row + storage path
      const recording = await createMeditationRecording(userId, questId)
      setRecordingId(recording.id)
      storagePathRef.current = recording.storagePath

      // 2. Request Wake Lock
      await requestWakeLock()

      // 3. Get audio stream
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true })
      streamRef.current = stream

      // 4. Set up audio level monitoring via Web Audio API
      const audioContext = new (window.AudioContext || window.webkitAudioContext)()
      const source = audioContext.createMediaStreamSource(stream)
      const analyser = audioContext.createAnalyser()
      analyser.fftSize = 512
      source.connect(analyser)
      audioContextRef.current = audioContext
      analyserRef.current = analyser

      const dataArray = new Float32Array(analyser.fftSize)
      let lastLevelUpdate = 0

      const monitorLevel = () => {
        if (!analyserRef.current) return
        analyserRef.current.getFloatTimeDomainData(dataArray)
        const rms = Math.sqrt(dataArray.reduce((sum, v) => sum + v * v, 0) / dataArray.length)
        const now = Date.now()
        if (!lastLevelUpdate || now - lastLevelUpdate > 100) {
          lastLevelUpdate = now
          setAudioLevel(Math.min(rms * 5, 1))
        }
        animFrameRef.current = requestAnimationFrame(monitorLevel)
      }
      animFrameRef.current = requestAnimationFrame(monitorLevel)

      // 5. Set up MediaRecorder with 30s timeslice
      const mimeType = mimeTypeRef.current
      const recorder = new MediaRecorder(stream, mimeType ? { mimeType } : {})
      mediaRecorderRef.current = recorder

      recorder.ondataavailable = (e) => {
        if (e.data && e.data.size > 0 && e.data.size < 10 * 1024 * 1024) {
          const index = chunkIndexRef.current
          chunkIndexRef.current += 1
          setChunkCount(prev => prev + 1)
          processChunk(e.data, index)
        }
      }

      recorder.onstop = () => {
        setIsRecording(false)
        setAudioLevel(0)

        // Cleanup audio monitoring
        if (animFrameRef.current) cancelAnimationFrame(animFrameRef.current)
        if (audioContextRef.current) {
          audioContextRef.current.close().catch(() => {})
          audioContextRef.current = null
        }
        if (streamRef.current) {
          streamRef.current.getTracks().forEach(t => t.stop())
          streamRef.current = null
        }
      }

      // Start recording with 30s timeslice
      recorder.start(CHUNK_DURATION_MS)
      setIsRecording(true)

      // 6. Duration timer (updates every second)
      durationTimerRef.current = setInterval(() => {
        setDuration(Math.floor((Date.now() - startTimeRef.current) / 1000))
      }, 1000)

      return true
    } catch (err) {
      setError('Could not start recording. Please check your microphone.')
      console.warn('Meditation recording start error:', err)
      releaseWakeLock()
      return false
    }
  }, [processChunk, requestWakeLock, releaseWakeLock])

  /**
   * Stop the meditation recording. Returns the assembled transcript data.
   * @returns {Promise<{recordingId: string, fullTranscript: string, timedSegments: Array}>}
   */
  const stopMeditation = useCallback(async () => {
    // Stop the recorder (triggers onstop which cleans up stream/audio)
    if (mediaRecorderRef.current?.state === 'recording') {
      mediaRecorderRef.current.stop()
    }

    // Stop duration timer
    if (durationTimerRef.current) {
      clearInterval(durationTimerRef.current)
      durationTimerRef.current = null
    }

    // Release Wake Lock
    releaseWakeLock()

    // Wait for all in-flight uploads and transcriptions to complete
    await Promise.allSettled(pendingUploadsRef.current)

    // Assemble the final transcript
    const { fullTranscript, timedSegments } = assembleTranscript(
      chunkResultsRef.current,
      CHUNK_DURATION_MS
    )

    const finalDuration = Math.floor((Date.now() - startTimeRef.current) / 1000)

    // Save final transcript to the recording row
    if (recordingId) {
      await updateMeditationRecording(recordingId, {
        status: 'processing',
        transcript_raw: fullTranscript,
        duration_seconds: finalDuration,
        chunk_count: chunkResultsRef.current.length,
        completed_at: new Date().toISOString(),
      })
    }

    return {
      recordingId,
      fullTranscript,
      timedSegments,
      durationSeconds: finalDuration,
    }
  }, [recordingId, releaseWakeLock])

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (mediaRecorderRef.current?.state === 'recording') {
        mediaRecorderRef.current.stop()
      }
      if (animFrameRef.current) cancelAnimationFrame(animFrameRef.current)
      if (audioContextRef.current) audioContextRef.current.close().catch(() => {})
      if (streamRef.current) streamRef.current.getTracks().forEach(t => t.stop())
      if (durationTimerRef.current) clearInterval(durationTimerRef.current)
      if (wakeLockRef.current) wakeLockRef.current.release().catch(() => {})
    }
  }, [])

  return {
    startMeditation,
    stopMeditation,
    isRecording,
    duration,
    chunkCount,
    transcript,
    audioLevel,
    error,
    recordingId,
  }
}

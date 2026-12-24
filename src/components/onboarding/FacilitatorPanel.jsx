// src/components/onboarding/FacilitatorPanel.jsx
// V1 facilitator dashboard: audio waveform, rolling transcript, duration timer.
// Answers: "Is the mic picking up?" and "Are words being captured?"

import { useMemo } from 'react'
import './FacilitatorPanel.css'

const BAR_COUNT = 16

function formatDuration(totalSeconds) {
  const mins = Math.floor(totalSeconds / 60)
  const secs = totalSeconds % 60
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`
}

export default function FacilitatorPanel({
  audioLevel = 0,
  transcript = '',
  duration = 0,
  chunkCount = 0,
  isRecording = false,
}) {
  const isSilent = audioLevel < 0.02

  // Generate waveform bars
  const barHeights = useMemo(() => {
    return Array.from({ length: BAR_COUNT }, (_, i) => {
      const center = BAR_COUNT / 2
      const dist = Math.abs(i - center) / center
      const base = 4
      const amplitude = audioLevel * 24 * (1 - dist * 0.5)
      return Math.max(base, amplitude)
    })
  }, [audioLevel])

  // Show last ~200 chars of transcript
  const previewText = transcript.length > 200
    ? '...' + transcript.slice(-200)
    : transcript

  return (
    <div className="facilitator-panel theme-bioluminescent">
      <div className="facilitator-panel-row">
        <div className={`facilitator-status-dot ${isRecording ? 'facilitator-status-dot--recording' : 'facilitator-status-dot--idle'}`} />

        <div className="facilitator-waveform">
          {barHeights.map((h, i) => (
            <div
              key={i}
              className={`facilitator-waveform-bar ${isSilent ? 'facilitator-waveform-bar--silent' : ''}`}
              style={{ height: `${h}px` }}
            />
          ))}
        </div>

        <div className="facilitator-timer">
          {formatDuration(duration)}
        </div>

        <div className="facilitator-chunk-badge">
          {chunkCount} chunks
        </div>
      </div>

      <div className={`facilitator-transcript-preview ${!previewText ? 'facilitator-transcript-preview--empty' : ''}`}>
        {previewText || 'Waiting for audio...'}
      </div>
    </div>
  )
}

// src/components/onboarding/MeditationScreen.jsx
// Ambient recording screen shown during the eyes-closed meditation block.
// No buttons, no prompts. Screen stays on via Wake Lock.
// Shows essence avatar with soft pulse or waveform if no avatar.

import { useMemo } from 'react'
import './MeditationScreen.css'

function formatDuration(totalSeconds) {
  const mins = Math.floor(totalSeconds / 60)
  const secs = totalSeconds % 60
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`
}

const WAVEFORM_BAR_COUNT = 24

export default function MeditationScreen({
  essenceAvatar,
  isRecording,
  duration,
  audioLevel,
  _chunkCount,
}) {
  // Generate waveform bar heights from audioLevel
  const barHeights = useMemo(() => {
    return Array.from({ length: WAVEFORM_BAR_COUNT }, (_, i) => {
      // Create organic wave pattern centered in the middle
      const center = WAVEFORM_BAR_COUNT / 2
      const dist = Math.abs(i - center) / center
      const base = 8
      const amplitude = audioLevel * 60 * (1 - dist * 0.6)
      // Add slight randomness for organic feel
      const jitter = Math.sin(i * 1.3 + duration * 0.5) * 4
      return Math.max(base, amplitude + jitter)
    })
  }, [audioLevel, duration])

  return (
    <div className="meditation-screen theme-bioluminescent">
      {essenceAvatar ? (
        <div className="meditation-avatar-container">
          <div className="meditation-avatar-ring" />
          <img
            src={essenceAvatar}
            alt="Your essence"
            className="meditation-avatar"
          />
        </div>
      ) : (
        <div className="meditation-waveform-container">
          {barHeights.map((h, i) => (
            <div
              key={i}
              className="meditation-waveform-bar"
              style={{ height: `${h}px` }}
            />
          ))}
        </div>
      )}

      <div className="meditation-timer">
        {formatDuration(duration)}
      </div>

      {isRecording && (
        <div className="meditation-status">
          <span className="meditation-recording-dot" />
          Recording
        </div>
      )}
    </div>
  )
}

import { useState, useMemo } from 'react'
import { getLocationOptions } from '../lib/earningBandEngine'
import './DreamLocationPicker.css'

export default function DreamLocationPicker({ onSelect }) {
  const [showFallback, setShowFallback] = useState(false)
  const { nomadHubs, homeCountries } = useMemo(() => getLocationOptions(), [])

  return (
    <div className="dlp">
      <div className="dlp-container">
        <h2 className="dlp-title">Where's the dream?</h2>
        <p className="dlp-subtitle">
          Pick the place you want to be living. We'll use it to check if your paths can pay for the life you want there.
        </p>

        <div className="dlp-section">
          <div className="dlp-section-label">Popular with nomads</div>
          <div className="dlp-grid">
            {nomadHubs.map(loc => (
              <button
                key={loc.key}
                className="dlp-option"
                onClick={() => onSelect(loc.key)}
              >
                <span className="dlp-option-label">{loc.label}</span>
                <span className="dlp-option-cost">
                  ~${loc.monthlyComfortable.toLocaleString()}/mo
                </span>
              </button>
            ))}
          </div>
        </div>

        <div className="dlp-section">
          <div className="dlp-section-label">Home countries</div>
          <div className="dlp-grid">
            {homeCountries.map(loc => (
              <button
                key={loc.key}
                className="dlp-option"
                onClick={() => onSelect(loc.key)}
              >
                <span className="dlp-option-label">{loc.label}</span>
                <span className="dlp-option-cost">
                  ~${loc.monthlyComfortable.toLocaleString()}/mo
                </span>
              </button>
            ))}
          </div>
        </div>

        <button
          className="dlp-dont-know"
          onClick={() => setShowFallback(true)}
        >
          I don't know yet
        </button>

        {showFallback && (
          <div className="dlp-fallback">
            <p className="dlp-fallback-text">No worries. Where are you living now?</p>
            <div className="dlp-grid">
              {[...nomadHubs, ...homeCountries].map(loc => (
                <button
                  key={loc.key}
                  className="dlp-option dlp-option-small"
                  onClick={() => onSelect(loc.key)}
                >
                  <span className="dlp-option-label">{loc.label}</span>
                </button>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  )
}

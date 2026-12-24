/**
 * GoldenCircle.jsx — Stage 25: Final visualization
 *
 * Three concentric rings:
 * - Outer: path label + category name (what you are building)
 * - Middle: protective voice name + rule (what has been stopping you)
 * - Inner: avatar image + persona name (who is going to do it)
 *
 * Share/download captures the visualization as an image using Canvas API.
 * No new data saved here. This is a visualization of data already captured.
 */
import { useRef, useCallback } from 'react'
import './GoldenCircle.css'

export default function GoldenCircle({
  pathLabel,
  categoryName,
  protectiveVoiceName,
  protectiveRule,
  avatarUrl,
  personaName,
  onContinue,
}) {
  const vizRef = useRef(null)

  const handleDownload = useCallback(async () => {
    if (!vizRef.current) return

    try {
      // Use html2canvas if available, otherwise fall back to a simple screenshot approach
      const { default: html2canvas } = await import('html2canvas').catch(() => ({ default: null }))

      if (html2canvas) {
        // Use computed style for bg color (--vs-bg resolves to #09090F in bioluminescent theme)
        const bgColor = getComputedStyle(document.documentElement).getPropertyValue('--vs-bg').trim() || '#09090F'
        const canvas = await html2canvas(vizRef.current, {
          backgroundColor: bgColor,
          scale: 2,
          useCORS: true,
        })
        const link = document.createElement('a')
        link.download = 'golden-circle.png'
        link.href = canvas.toDataURL('image/png')
        link.click()
      } else {
        // Fallback: try native share API for mobile
        if (navigator.share) {
          await navigator.share({ title: 'My Golden Circle', text: `${personaName} is building ${pathLabel}` })
        }
      }
    } catch (err) {
      console.warn('Download failed:', err)
      // Fallback: try share API
      if (navigator.share) {
        try {
          await navigator.share({ title: 'My Golden Circle', text: `${personaName} is building ${pathLabel}` })
        } catch { /* user cancelled */ }
      }
    }
  }, [pathLabel, personaName])

  return (
    <div className="vs-golden">
      <div className="vs-golden-label">Your Golden Circle</div>

      <div className="vs-golden-viz" ref={vizRef}>
        {/* Outer ring: path */}
        <div className="vs-golden-outer">
          <div className="vs-golden-outer-text">
            <span className="vs-golden-path">{pathLabel || 'Your Path'}</span>
            {categoryName && <span className="vs-golden-category">{categoryName}</span>}
          </div>
        </div>

        {/* Middle ring: protective voice */}
        <div className="vs-golden-middle">
          <div className="vs-golden-middle-text">
            {protectiveVoiceName && (
              <span className="vs-golden-voice">{protectiveVoiceName}</span>
            )}
            {protectiveRule && (
              <span className="vs-golden-rule">"{protectiveRule}"</span>
            )}
          </div>
        </div>

        {/* Inner ring: avatar + persona */}
        <div className="vs-golden-inner">
          {avatarUrl ? (
            <img src={avatarUrl} alt={personaName} className="vs-golden-avatar" />
          ) : (
            <div className="vs-golden-avatar-placeholder">
              {(personaName || '?')[0]}
            </div>
          )}
          <span className="vs-golden-persona">{personaName || 'You'}</span>
        </div>
      </div>

      <p className="vs-golden-quote">
        This is <em>what you are building</em>. This is what has been stopping you. And this is <em>who is going to do it</em>.
      </p>

      <div className="vs-golden-actions">
        <button className="vs-btn-primary" onClick={handleDownload}>
          Share / Download
        </button>
        <button className="vs-btn-ghost" onClick={onContinue}>
          Continue
        </button>
      </div>
    </div>
  )
}

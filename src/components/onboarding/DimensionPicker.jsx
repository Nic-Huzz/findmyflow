/**
 * DimensionPicker.jsx — Stage 20: Path Definition (dimension selection)
 *
 * Shows all 8 dome dimensions. User taps current level + dream level per dimension.
 * Precursor level pre-fills current dimensions from PRECURSOR_DEFAULTS.
 * No precursor question here (already captured in path picker, Stage 7).
 *
 * Saves: current_dimensions, dream_dimensions to quests table
 */
import { useState, useMemo } from 'react'
import { DOME_DIMENSIONS } from '../../data/domeDimensions'
import { PRECURSOR_DEFAULTS } from '../../data/precursorDefaults'
import { supabase } from '../../lib/supabaseClient'
import './DimensionPicker.css'

export default function DimensionPicker({ questId, precursorLevel, onComplete }) {
  const defaults = PRECURSOR_DEFAULTS[precursorLevel] || PRECURSOR_DEFAULTS.not_yet

  const [currentDims, setCurrentDims] = useState(() => ({ ...defaults }))
  const [dreamDims, setDreamDims] = useState(() => {
    // Default dream dimensions: max level for qualitative, empty for numeric (user fills in)
    const d = {}
    DOME_DIMENSIONS.forEach(dim => {
      if (dim.type === 'numeric') d[dim.id] = ''
      else d[dim.id] = dim.maxLevel
    })
    return d
  })
  const [saving, setSaving] = useState(false)

  // Check all dims have both current and dream (numeric dims must be > 0, not empty string)
  const allSet = useMemo(() => {
    return DOME_DIMENSIONS.every(dim => {
      const c = currentDims[dim.id]
      const d = dreamDims[dim.id]
      if (dim.type === 'numeric') return typeof c === 'number' && c > 0 && typeof d === 'number' && d > 0
      return c != null && d != null
    })
  }, [currentDims, dreamDims])

  const handleSave = async () => {
    setSaving(true)
    if (questId) {
      await supabase.from('quests').update({
        current_dimensions: currentDims,
        dream_dimensions: dreamDims,
      }).eq('id', questId)
    }
    setSaving(false)
    onComplete({ currentDimensions: currentDims, dreamDimensions: dreamDims })
  }

  const renderTierOptions = (dim, mode) => {
    const values = mode === 'current' ? currentDims : dreamDims
    const setValues = mode === 'current' ? setCurrentDims : setDreamDims
    const selectedClass = mode === 'current' ? 'vs-dims-tier-current' : 'vs-dims-tier-dream'

    if (dim.type === 'numeric') {
      return (
        <input
          type="number"
          className="vs-dims-numeric-input"
          placeholder={dim.placeholder}
          value={values[dim.id] || ''}
          onChange={(e) => {
            const val = parseInt(e.target.value, 10)
            setValues(prev => ({ ...prev, [dim.id]: isNaN(val) ? '' : val }))
          }}
          inputMode="numeric"
        />
      )
    }

    // Qualitative dimensions: show level buttons
    return (
      <div className="vs-dims-tiers">
        {dim.levels.map(lvl => (
          <button
            key={lvl.level}
            className={`vs-dims-tier-btn${values[dim.id] === lvl.level ? ` ${selectedClass}` : ''}`}
            onClick={() => setValues(prev => ({ ...prev, [dim.id]: lvl.level }))}
            title={lvl.description}
          >
            {lvl.label}
          </button>
        ))}
      </div>
    )
  }

  return (
    <div className="vs-dims">
      <div className="vs-dims-label">Path Definition</div>
      <h2 className="vs-dims-title">Where are you now, and where is the dream?</h2>
      <p className="vs-dims-desc">
        For each area, pick where you are today and where you want to be.
      </p>

      <div className="vs-dims-legend">
        <div className="vs-dims-legend-item">
          <span className="vs-dims-legend-dot current" />
          Now
        </div>
        <div className="vs-dims-legend-item">
          <span className="vs-dims-legend-dot dream" />
          Dream
        </div>
      </div>

      <div className="vs-dims-list">
        {DOME_DIMENSIONS.map(dim => (
          <div key={dim.id} className="vs-dims-row">
            <div className="vs-dims-row-header">
              <span className="vs-dims-row-icon">{dim.icon}</span>
              <span className="vs-dims-row-name">{dim.label}</span>
            </div>
            <p className="vs-dims-row-question">
              {dim.startQuestion || dim.question}
            </p>

            <div className="vs-dims-tier-row">
              <div className="vs-dims-tier-label">Now</div>
              {renderTierOptions(dim, 'current')}
            </div>

            <div className="vs-dims-tier-row">
              <div className="vs-dims-tier-label">Dream</div>
              {renderTierOptions(dim, 'dream')}
            </div>
          </div>
        ))}
      </div>

      <button
        className="vs-btn-primary"
        onClick={handleSave}
        disabled={!allSet || saving}
      >
        {saving ? 'Saving...' : 'Continue'}
      </button>
    </div>
  )
}

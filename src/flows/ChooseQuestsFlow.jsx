/**
 * ChooseQuestsFlow.jsx — /choose-quests
 *
 * Phase 1→2 bridge: Dome experiences → AI project ideas → path creation.
 * Flow: Intro → Select → AI → Projects → (Path Formats → Refine) → Paths Review → Save → Done
 * Path definition (dimensions, fuels, commitment) happens separately at /path-definition/:questId.
 */
import { useState, useEffect, useCallback } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../auth/AuthProvider'
import { useDomeData } from '../hooks/useDomeData'
import { getDomeExperiencesForBridge, groupByPrimal, formatDomeForPrompt } from '../lib/domeSummary'
import { getSubNodesForNode as getSubNodes } from '../lib/taxonomyConfig'
import { supabase } from '../lib/supabaseClient'
import { hapticLight, hapticSuccess } from '../lib/haptics'
import DreamLocationPicker from '../components/DreamLocationPicker'
import EarningPreviewCard from '../components/EarningPreviewCard'
import { getEarningPreview } from '../lib/earningBandEngine'
import { getCareerMatches } from '../lib/careerMatchEngine'
import { computeTimeToFirstDollar } from '../lib/timeToFirstDollar'
import { getLadderForCareer } from '../data/careerLadders'
import { LIVING_COSTS } from '../data/livingCosts'
import './ChooseQuestsFlow.css'

const STEPS = {
  DREAM_LOCATION: 'dream_location',
  INTRO: 'intro',
  SELECT: 'select',
  PROCESSING: 'processing',
  PROJECTS: 'projects',
  PATH_FORMATS: 'path_formats',
  REFINING: 'refining',
  PATHS_REVIEW: 'paths_review',
  SAVING: 'saving',
  DONE: 'done',
}

export default function ChooseQuestsFlow({ onComplete } = {}) {
  const { user } = useAuth()
  const navigate = useNavigate()
  const { domeStates, wantPaidStates, loading: domeLoading } = useDomeData(user?.id)
  // Hide bottom toolbar
  useEffect(() => {
    document.body.classList.add('hide-toolbar')
    return () => document.body.classList.remove('hide-toolbar')
  }, [])

  const [step, setStep] = useState(STEPS.INTRO)
  const [essenceArchetype, setEssenceArchetype] = useState(null)
  const [dreamLocation, setDreamLocation] = useState(null)

  // Select step
  const [selectedIds, setSelectedIds] = useState(new Set())
  const [showFun, setShowFun] = useState(false)

  // Format selections — { activityId: Set<formatId> }
  const [formatSelections, setFormatSelections] = useState({})
  const [refinedProjects, setRefinedProjects] = useState(null)

  // Projects step (AI-generated project ideas)
  const [projects, setProjects] = useState([])
  const [removedProjects, setRemovedProjects] = useState(new Set())
  const [aiError, setAiError] = useState(null)
  const [customProjectInput, setCustomProjectInput] = useState('')
  const [showCustomProject, setShowCustomProject] = useState(false)

  // Paths (from projects, optionally refined with format data)
  const [paths, setPaths] = useState([])
  const [selectedPaths, setSelectedPaths] = useState(new Set())
  const [movePopover, setMovePopover] = useState(null) // { fromPath, projectIdx }
  const [shouldSave, setShouldSave] = useState(false)

  // Load essence archetype
  useEffect(() => {
    if (!user?.id) return
    supabase.from('lead_flow_profiles')
      .select('custom_essence_name, essence_archetype')
      .eq('user_id', user.id)
      .order('created_at', { ascending: false })
      .limit(1)
      .then(({ data }) => {
        if (data?.[0]) setEssenceArchetype(data[0].custom_essence_name || data[0].essence_archetype)
      })
  }, [user?.id])

  // Guard: redirect if no positive dome ratings
  useEffect(() => {
    if (domeLoading) return
    const hasPositive = Object.values(domeStates).some(s => s === 'vibe_rise' || s === 'fun')
    if (!hasPositive && !onComplete) navigate('/experience-game', { replace: true })
  }, [domeLoading, domeStates, navigate])

  // Build experience lists — split by want_paid (path activities vs passions)
  // If no paid data (onboarding skips paid filter), treat all fun activities as path activities
  const { pathActivities: rawPath, passions: rawPassions } = getDomeExperiencesForBridge(domeStates, wantPaidStates)
  const noPaidData = Object.keys(wantPaidStates).length === 0
  const pathActivities = noPaidData ? [...rawPath, ...rawPassions] : rawPath
  const passions = noPaidData ? [] : rawPassions
  const pathGroups = groupByPrimal(pathActivities)
  const passionGroups = groupByPrimal(passions)

  // Get selected path objects
  const chosenPaths = paths.filter((_, i) => selectedPaths.has(i))

  // ── Enrich paths with earning preview ──
  const enrichPathsWithPreview = (rawPaths) => {
    const allExps = [...pathActivities, ...passions]
    return rawPaths.map(path => {
      // Collect dome IDs from draws_from text matching against selected experiences
      const drawsText = ((path.draws_from || '') + ' ' + (path.projects || []).map(p => p.draws_from || '').join(' ')).toLowerCase()
      const pathNameLower = (path.name || '').toLowerCase()
      const domeIds = allExps
        .filter(e => selectedIds.has(e.id))
        .filter(e => drawsText.includes(e.label.toLowerCase()) || pathNameLower.includes(e.label.toLowerCase()))
        .map(e => e.id)

      const earningPreview = domeIds.length ? getEarningPreview(domeIds, null) : null

      // Compute time-to-first-dollar from top career match
      let timeToFirstDollar = null
      let ladderType = null
      if (domeIds.length) {
        const matches = getCareerMatches(domeIds)
        const topCareer = matches[0] || null
        if (topCareer) {
          const ttfd = computeTimeToFirstDollar(topCareer)
          timeToFirstDollar = ttfd.label
          const ladder = getLadderForCareer(topCareer.id)
          ladderType = ladder?.label || null
        }
      }

      return {
        ...path,
        domeNodeIds: domeIds,
        earningPreview,
        timeToFirstDollar,
        ladderType,
      }
    })
  }

  const goTo = useCallback((s) => {
    setStep(s)
    window.scrollTo(0, 0)
  }, [])

  // ── Select handlers ──
  const toggleExp = useCallback((id) => {
    hapticLight()
    setSelectedIds(prev => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
  }, [])

  // ── Match experiences to a project (by label or token overlap) ──
  const getPathActivities = useCallback((project) => {
    const allExps = [...pathActivities, ...passions]
    const selected = allExps.filter(e => selectedIds.has(e.id))

    // Preferred: exact label match via experiences array (if AI returned it)
    if (project.experiences?.length) {
      const expSet = new Set(project.experiences.map(e => e.toLowerCase()))
      return selected.filter(a => expSet.has(a.label.toLowerCase()))
    }

    // Fallback: token overlap on draws_from
    const drawsFrom = (project.draws_from || '').toLowerCase()
    const drawsTokens = drawsFrom.split(/[\s,/()]+/).filter(t => t.length >= 3)
    return selected.filter(a => {
      const labelTokens = a.label.toLowerCase().split(/[\s,/()]+/).filter(t => t.length >= 3)
      return labelTokens.some(tok => drawsTokens.includes(tok))
    })
  }, [pathActivities, passions, selectedIds])

  // ── Check if any kept project has format sub-nodes to show ──
  const chosenPathsHaveFormats = useCallback(() => {
    const active = projects.filter((_, i) => !removedProjects.has(i))
    return active.some(project => {
      const acts = getPathActivities(project)
      return acts.some(a => getSubNodes(a.id).length > 0)
    })
  }, [projects, removedProjects, getPathActivities])

  // ── AI call: generate project ideas ──
  const callAI = useCallback(async () => {
    goTo(STEPS.PROCESSING)
    setAiError(null)

    const allExps = [...pathActivities, ...passions]
    const selectedLabels = allExps.filter(e => selectedIds.has(e.id)).map(e => e.label)
    const domeProfile = formatDomeForPrompt(selectedLabels, domeStates, essenceArchetype, null, allExps)

    try {
      const { data, error } = await supabase.functions.invoke('suggest-life-paths', {
        body: { domeProfile },
      })
      if (error) throw error
      if (data?.error) throw new Error(data.error)
      if (data?.projects?.length) {
        setProjects(data.projects)
        setRemovedProjects(new Set())
        goTo(STEPS.PROJECTS)
      } else {
        throw new Error('No projects returned')
      }
    } catch (err) {
      console.error('Life path suggestions failed:', err)
      setAiError(err.message)
      goTo(STEPS.PROJECTS)
    }
  }, [selectedIds, pathActivities, passions, domeStates, essenceArchetype, goTo])

  // ── Remove/restore a project ──
  const toggleRemoveProject = useCallback((idx) => {
    hapticLight()
    setRemovedProjects(prev => {
      const next = new Set(prev)
      if (next.has(idx)) next.delete(idx)
      else next.add(idx)
      return next
    })
  }, [])

  // ── Get active (non-removed) projects ──
  const activeProjects = projects.filter((_, i) => !removedProjects.has(i))

  // ── Proceed from projects: branch on formats ──
  const proceedFromProjects = useCallback(() => {
    const active = projects.filter((_, i) => !removedProjects.has(i))
    if (active.length === 0) return

    setFormatSelections({})
    setRefinedProjects(null)

    if (chosenPathsHaveFormats()) {
      goTo(STEPS.PATH_FORMATS)
    } else {
      // No sub-nodes to show — skip formats, go straight to review
      const directPaths = enrichPathsWithPreview(active.map(p => ({
        name: p.name, description: p.description, draws_from: p.draws_from, projects: [p],
      })))
      setPaths(directPaths)
      const allSel = new Set()
      directPaths.forEach((_, i) => allSel.add(i))
      setSelectedPaths(allSel)
      goTo(STEPS.PATHS_REVIEW)
    }
  }, [projects, removedProjects, chosenPathsHaveFormats, goTo])

  // ── AI call v2: refine paths with format data ──
  const fetchRefinedPaths = useCallback(async () => {
    goTo(STEPS.REFINING)
    setAiError(null)

    const active = projects.filter((_, i) => !removedProjects.has(i))

    try {
      // Build per-path format data (same pattern as DebFlow)
      const projectsWithFormats = active.map(project => {
        const acts = getPathActivities(project)
        const perPathFormats = acts.map(a => {
          const fmts = formatSelections[a.id]
          if (!fmts?.size) return { label: a.label }
          const subNodes = getSubNodes(a.id)
          const formatLabels = subNodes
            .filter(s => fmts.has(s.id))
            .map(s => s.label)
          return formatLabels.length
            ? { label: a.label, formats: formatLabels }
            : { label: a.label }
        })
        return { ...project, perPathFormats }
      })

      const allExps = [...pathActivities, ...passions]
      const selectedLabels = allExps.filter(e => selectedIds.has(e.id)).map(e => e.label)
      const domeProfile = formatDomeForPrompt(selectedLabels, domeStates, essenceArchetype, null, allExps)

      const { data, error } = await supabase.functions.invoke('suggest-life-paths', {
        body: {
          mode: 'refine',
          domeProfile,
          selectedProjects: projectsWithFormats,
        },
      })
      if (error) throw error
      if (data?.projects?.length) {
        setRefinedProjects(data.projects)
        const refined = enrichPathsWithPreview(data.projects.map((p, i) => ({
          name: p.name, description: p.description,
          draws_from: active[i]?.draws_from || p.draws_from, // Keep original v1 draws_from for activity matching
          projects: [p],
        })))
        setPaths(refined)
        const allSel = new Set()
        refined.forEach((_, i) => allSel.add(i))
        setSelectedPaths(allSel)
        goTo(STEPS.PATHS_REVIEW)
      } else {
        throw new Error('No refined projects returned')
      }
    } catch (err) {
      console.error('Path refinement failed:', err)
      // Fallback: use original v1 projects as-is (same as DebFlow)
      setRefinedProjects(active)
      const fallback = enrichPathsWithPreview(active.map(p => ({
        name: p.name, description: p.description, draws_from: p.draws_from, projects: [p],
      })))
      setPaths(fallback)
      const allSel = new Set()
      fallback.forEach((_, i) => allSel.add(i))
      setSelectedPaths(allSel)
      goTo(STEPS.PATHS_REVIEW)
    }
  }, [projects, removedProjects, formatSelections, getPathActivities, selectedIds, pathActivities, passions, domeStates, essenceArchetype, goTo])

  // ── Confirm paths → filter to selected non-empty, then save ──
  const confirmPaths = useCallback(() => {
    const kept = paths.filter((_, i) => selectedPaths.has(i) && paths[i].projects?.length > 0)
    setPaths(kept)
    const newSelected = new Set()
    kept.forEach((_, i) => newSelected.add(i))
    setSelectedPaths(newSelected)
    // saveQuests will be called on next render via effect
    setShouldSave(true)
  }, [paths, selectedPaths])

  // Save trigger — fires after confirmPaths updates state
  useEffect(() => {
    if (shouldSave) {
      setShouldSave(false)
      saveQuests()
    }
  }, [shouldSave]) // eslint-disable-line react-hooks/exhaustive-deps

  // ── Save quests ──
  const saveQuests = useCallback(async () => {
    if (!user?.id) return
    goTo(STEPS.SAVING)

    try {
      const chosenArr = paths.filter((_, i) => selectedPaths.has(i))

      // Read detected protective voice from DB (promoted at signup)
      let detectedVoice = null
      try {
        const { data: profile } = await supabase
          .from('lead_flow_profiles')
          .select('detected_protective_voice')
          .eq('user_id', user.id)
          .order('created_at', { ascending: false })
          .limit(1)
          .maybeSingle()
        detectedVoice = profile?.detected_protective_voice || null
      } catch { /* ignore */ }
      // Fallback to localStorage for users who onboarded before this change
      if (!detectedVoice) {
        try {
          const session = JSON.parse(localStorage.getItem('voice_stems_session') || '{}')
          detectedVoice = session?.stage2Results?.protectiveVoice?.id || null
        } catch { /* ignore */ }
      }

      for (let idx = 0; idx < chosenArr.length; idx++) {
        const path = chosenArr[idx]
        if (!path) continue

        // Collect format labels from formatSelections using getPathActivities
        const questFormats = []
        const acts = getPathActivities(path.projects?.[0] || path)
        for (const act of acts) {
          const fmts = formatSelections[act.id]
          if (!fmts?.size) continue
          getSubNodes(act.id).filter(s => fmts.has(s.id)).forEach(s => {
            if (!questFormats.includes(s.label)) questFormats.push(s.label)
          })
        }

        // Create quest (discovery data only, no path definition)
        const { data: newQuest } = await supabase.from('quests').insert({
          user_id: user.id,
          label: path.name,
          career_id: `dome-bridge-${Date.now()}-${idx}`,
          predicted_state: 'vibe_rise',
          status: 'active',
          career_vector: 'do_it',
          format_picks: questFormats.length ? questFormats : null,
          protective_voice: detectedVoice,
          dome_node_ids: path.domeNodeIds?.length ? path.domeNodeIds : null,
        }).select('id').single()

        const questId = newQuest?.id
        if (!questId) continue

        // Create quest_experiences for each project under the path
        if (path.projects?.length) {
          await supabase.from('quest_experiences').insert(
            path.projects.map((p, j) => ({
              quest_id: questId,
              user_id: user.id,
              label: p.name,
              status: 'active',
              sort_order: j,
            }))
          )
        }

        // Auto-tag skills (non-blocking)
        import('../lib/questSkillTagger').then(async (m) => {
          const tags = await m.tagQuestSkills(questId, path.name)
          if (tags?.skill_tags?.length) {
            import('../lib/clusterQuestLinker').then(linker =>
              linker.linkNewQuestToClusters(user.id, questId, tags.skill_tags)
            ).catch(() => {})
          }
        }).catch(() => {})
      }

      // Write life_path_sessions row so Paths tab auto-unlocks
      await supabase.from('life_path_sessions').insert({
        client_name: user.email || user.id,
        client_email: user.email || null,
        careers: chosenArr.map((p, i) => ({ id: `dome-${i}`, label: p.name, predictedState: 'vibe_rise' })),
        stuck_points: [],
        step: 'complete',
      }).then(() => {}).catch(() => {})

      hapticSuccess()
      goTo(STEPS.DONE)
    } catch (err) {
      console.error('Quest creation failed:', err)
      goTo(STEPS.PROJECTS)
    }
  }, [user, paths, selectedPaths, goTo, pathActivities, passions, selectedIds, formatSelections, getPathActivities])

  // ── Loading ──
  if (domeLoading) {
    return <div className="cqf"><div className="cqf-container" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', minHeight: '60dvh' }}><div className="cqf-spinner" /></div></div>
  }

  // ── DREAM LOCATION ──
  if (step === STEPS.DREAM_LOCATION) {
    return (
      <div className="cqf">
        <DreamLocationPicker onSelect={(key) => {
          setDreamLocation(key)
          // Persist to localStorage so VoiceStemFlow can read it later
          try {
            const STORAGE_KEY = 'voice_stems_session'
            const existing = JSON.parse(localStorage.getItem(STORAGE_KEY) || '{}')
            existing.dreamLocation = key
            localStorage.setItem(STORAGE_KEY, JSON.stringify(existing))
          } catch { /* non-fatal */ }
          goTo(STEPS.INTRO)
        }} />
      </div>
    )
  }

  // ── INTRO ──
  if (step === STEPS.INTRO) {
    return (
      <div className="cqf">
        <div className="cqf-container">
          <div className="cqf-intro">
            <div className="cqf-intro-dome">🎯</div>
            <h1>Your dome knows<br/><span>what lights you up</span></h1>
            <p>Let's turn those experiences into life paths you can actually pursue.</p>
            <div className="cqf-steps">
              <div className="cqf-step"><div className="cqf-step-num">1</div><div className="cqf-step-text">Which experiences do you want to have</div></div>
              <div className="cqf-step"><div className="cqf-step-num">2</div><div className="cqf-step-text">We suggest life paths</div></div>
              <div className="cqf-step"><div className="cqf-step-num">3</div><div className="cqf-step-text">Choose your quests</div></div>
            </div>
            <div className="cqf-fixed">
              <button className="cqf-cta cqf-cta-gold" onClick={() => goTo(STEPS.SELECT)}>Let's go →</button>
            </div>
          </div>
        </div>
      </div>
    )
  }

  // ── SELECT EXPERIENCES ──
  if (step === STEPS.SELECT) {
    const n = selectedIds.size
    return (
      <div className="cqf">
        <div className="cqf-container">
          <div className="cqf-select-header">
            <h2>Which of these do you want<br/>more of in your life?</h2>
            <p>Pick the experiences that made you feel most alive.</p>
          </div>
          <div className="cqf-count">{n === 0 ? '0 selected' : `${n} selected`}</div>

          {pathGroups.length > 0 && (
            <>
              <div className="cqf-divider"><span>Things you'd get paid for</span><hr/></div>
              {pathGroups.map(group => (
                <div key={group.primal}>
                  <div className="cqf-primal">{group.label}</div>
                  {group.items.map(exp => (
                    <div key={exp.id} className={`cqf-exp ${selectedIds.has(exp.id) ? 'selected' : ''}`} onClick={() => toggleExp(exp.id)}>
                      <div className="cqf-exp-check">✓</div>
                      <span className="cqf-exp-name">{exp.label}</span>
                    </div>
                  ))}
                </div>
              ))}
            </>
          )}

          {passionGroups.length > 0 && (
            <>
              <div className="cqf-fun-toggle">
                <button onClick={() => setShowFun(!showFun)}>
                  {showFun ? 'Hide passions ▴' : 'Also show passions ▾'}
                </button>
              </div>
              {showFun && (
                <>
                  <div className="cqf-divider fun"><span>Just for fun</span><hr/></div>
                  {passionGroups.map(group => (
                    <div key={group.primal}>
                      <div className="cqf-primal">{group.label}</div>
                      {group.items.map(exp => (
                        <div key={exp.id} className={`cqf-exp ${selectedIds.has(exp.id) ? 'selected' : ''}`} onClick={() => toggleExp(exp.id)}>
                          <div className="cqf-exp-check">✓</div>
                          <span className="cqf-exp-name">{exp.label}</span>
                        </div>
                      ))}
                    </div>
                  ))}
                </>
              )}
            </>
          )}

          <div className="cqf-fixed">
            <button className="cqf-cta cqf-cta-gold" disabled={n === 0} onClick={callAI}>
              {n === 0 ? 'Select at least 1 →' : 'Show me paths →'}
            </button>
          </div>
        </div>
      </div>
    )
  }

  // ── PROCESSING ──
  if (step === STEPS.PROCESSING) {
    const allExps = [...pathActivities, ...passions]
    const selectedLabels = allExps.filter(e => selectedIds.has(e.id)).map(e => e.label)
    return (
      <div className="cqf">
        <div className="cqf-container">
          <div className="cqf-processing">
            <div className="cqf-spinner" />
            <h2>Finding your life paths...</h2>
            <p>Based on what makes you feel alive, here's what you could pursue.</p>
            <div className="cqf-tags">
              {selectedLabels.map(l => <span key={l} className="cqf-tag">{l}</span>)}
            </div>
          </div>
        </div>
      </div>
    )
  }

  // ── PROJECTS (user removes ones they don't want) ──
  if (step === STEPS.PROJECTS) {
    const activeCount = activeProjects.length
    return (
      <div className="cqf">
        <div className="cqf-container">
          <div className="cqf-paths-header">
            <h2>Projects you could pursue</h2>
            <p>Remove any that don't excite you. Keep the ones that make you think "yes, that."</p>
          </div>

          {aiError && (
            <div className="cqf-error">
              Something went wrong generating projects.
              <button onClick={callAI}>Try again</button>
            </div>
          )}

          {projects.map((project, i) => (
            <div key={i} className={`cqf-path ${removedProjects.has(i) ? 'cqf-path-removed' : 'selected'}`} onClick={() => toggleRemoveProject(i)}>
              <div className="cqf-path-top">
                <div className="cqf-path-check">{removedProjects.has(i) ? '✕' : '✓'}</div>
                <div>
                  <div className="cqf-path-name">{project.name}</div>
                  <div className="cqf-path-desc">{project.description}</div>
                  {project.draws_from && (
                    <div className="cqf-path-sources">
                      {project.draws_from
                        .split(/[,+.]/)
                        .map(s => s.trim()
                          .replace(/^(and|or|SELECTED:|Vibe Rise:|Fun:|Growth edge:)\s*/gi, '')
                          .replace(/^\(.*?\)\s*/, '')
                        )
                        .filter(s => s.length > 1 && !s.toLowerCase().includes('wild card'))
                        .map((s, j) => <span key={j} className="cqf-path-source">{s}</span>)
                      }
                    </div>
                  )}
                  {project.draws_from?.toLowerCase().includes('wild card') && (
                    <div className="cqf-path-wild">Wild card</div>
                  )}
                </div>
              </div>
            </div>
          ))}

          <div className="cqf-add-own">
            {!showCustomProject ? (
              <button onClick={() => setShowCustomProject(true)}>+ Add your own project</button>
            ) : (
              <div className="cqf-custom-input">
                <input type="text" value={customProjectInput} onChange={e => setCustomProjectInput(e.target.value)}
                  onKeyDown={e => {
                    if (e.key === 'Enter' && customProjectInput.trim()) {
                      setProjects(prev => [...prev, { name: customProjectInput.trim(), description: 'Your own project idea', draws_from: 'custom' }])
                      setCustomProjectInput('')
                      setShowCustomProject(false)
                      hapticLight()
                    }
                  }}
                  placeholder="Type your project idea..." autoFocus />
                <button disabled={!customProjectInput.trim()} onClick={() => {
                  if (!customProjectInput.trim()) return
                  setProjects(prev => [...prev, { name: customProjectInput.trim(), description: 'Your own project idea', draws_from: 'custom' }])
                  setCustomProjectInput('')
                  setShowCustomProject(false)
                  hapticLight()
                }}>Add</button>
              </div>
            )}
          </div>

          <div className="cqf-fixed">
            <button className="cqf-cta cqf-cta-gold" disabled={activeCount === 0} onClick={proceedFromProjects}>
              {activeCount === 0 ? 'Keep at least 1 →' : 'Continue →'}
            </button>
            <button className="cqf-cta cqf-cta-secondary" onClick={() => { setProjects([]); setRemovedProjects(new Set()); goTo(STEPS.SELECT) }}>← Change experiences</button>
          </div>
        </div>
      </div>
    )
  }

  // ── PATH FORMATS (format sub-nodes per kept project, grouped by experience) ──
  if (step === STEPS.PATH_FORMATS) {
    const active = projects.filter((_, i) => !removedProjects.has(i))

    const pathSections = active.map(project => {
      const acts = getPathActivities(project)
      const activitiesWithFormats = acts.filter(a => getSubNodes(a.id).length > 0)
      return { project, activitiesWithFormats }
    }).filter(s => s.activitiesWithFormats.length > 0)

    const toggleFormat = (activityId, fmtId) => {
      hapticLight()
      setFormatSelections(prev => {
        const existing = prev[activityId] || new Set()
        const next = new Set(existing)
        if (next.has(fmtId)) next.delete(fmtId)
        else next.add(fmtId)
        return { ...prev, [activityId]: next }
      })
    }

    const totalFormatsSelected = Object.values(formatSelections)
      .reduce((sum, s) => sum + (s?.size || 0), 0)

    return (
      <div className="cqf">
        <div className="cqf-container">
          <div className="cqf-paths-header">
            <h2>What formats specifically?</h2>
            <p>This helps us sharpen your paths. Tap the ones you love most.</p>
          </div>

          {pathSections.map(({ project, activitiesWithFormats }, i) => (
            <div key={i} className="cqf-pf-path">
              <div className="cqf-pf-path-name">{project.name}</div>

              {activitiesWithFormats.map(activity => {
                const subNodes = getSubNodes(activity.id)
                const selected = formatSelections[activity.id] || new Set()
                return (
                  <div key={activity.id} className="cqf-pf-exp">
                    <div className="cqf-pf-exp-name">{activity.label}</div>
                    <div className="cqf-dd-options">
                      {subNodes.map(sub => (
                        <div
                          key={sub.id}
                          className={`cqf-dd-chip ${selected.has(sub.id) ? 'selected' : ''}`}
                          onClick={() => toggleFormat(activity.id, sub.id)}
                        >
                          <div className="cqf-dd-chip-check">✓</div>
                          <span>{sub.label}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )
              })}
            </div>
          ))}

          <div className="cqf-fixed">
            <button className="cqf-cta cqf-cta-gold" onClick={fetchRefinedPaths}>
              {totalFormatsSelected === 0 ? 'Skip, show my paths →' : 'Sharpen my paths →'}
            </button>
            <button className="cqf-cta cqf-cta-secondary" onClick={() => goTo(STEPS.PROJECTS)}>
              ← Back to projects
            </button>
          </div>
        </div>
      </div>
    )
  }

  // ── REFINING (AI refine loading) ──
  if (step === STEPS.REFINING) {
    return (
      <div className="cqf">
        <div className="cqf-container">
          <div className="cqf-processing">
            <div className="cqf-spinner" />
            <h2>Sharpening your paths...</h2>
            <p>Using your format preferences to make these more personal.</p>
          </div>
        </div>
      </div>
    )
  }

  // ── PATHS REVIEW ──
  if (step === STEPS.PATHS_REVIEW) {
    const updatePathName = (idx, newName) => {
      setPaths(prev => prev.map((p, i) => i === idx ? { ...p, name: newName } : p))
    }
    const togglePathSelection = (idx) => {
      hapticLight()
      setSelectedPaths(prev => {
        const next = new Set(prev)
        if (next.has(idx)) next.delete(idx)
        else next.add(idx)
        return next
      })
    }
    const moveProject = (fromPathIdx, projectIdx, toPathIdx) => {
      hapticLight()
      setPaths(prev => {
        const next = prev.map(p => ({ ...p, projects: [...(p.projects || [])] }))
        const [project] = next[fromPathIdx].projects.splice(projectIdx, 1)
        next[toPathIdx].projects.push(project)
        // Remove empty paths, rebuild clean
        const cleaned = next.filter(p => p.projects.length > 0)
        // Reindex selectedPaths to match cleaned array
        const newSelected = new Set()
        cleaned.forEach((_, ci) => newSelected.add(ci))
        // Use setTimeout to avoid nested setState in updater
        setTimeout(() => setSelectedPaths(newSelected), 0)
        return cleaned
      })
      setMovePopover(null)
    }
    const activePaths = paths.filter((_, i) => selectedPaths.has(i))

    // Only show move option when there are 2+ paths
    const canMove = paths.length >= 2
    return (
      <div className="cqf">
        <div className="cqf-container">
          <div className="cqf-paths-header">
            <h2>Your life paths</h2>
            <p>{canMove ? 'Rename paths, move projects between them, or remove a path.' : 'All your projects are under one path.'}</p>
          </div>

          {paths.map((path, i) => (
            <div key={i} className={`cqf-path ${selectedPaths.has(i) ? 'selected' : 'cqf-path-removed'}`}>
              <div className="cqf-path-top">
                <div className="cqf-path-check" onClick={() => togglePathSelection(i)}>
                  {selectedPaths.has(i) ? '✓' : '✕'}
                </div>
                <div style={{ flex: 1 }}>
                  <input
                    className="cqf-path-name-edit"
                    value={path.name}
                    onChange={e => updatePathName(i, e.target.value)}
                  />
                  <div className="cqf-path-desc">{path.description}</div>
                  {path.projects?.length > 0 && (
                    <div className="cqf-projects-section">
                      <div className="cqf-projects-label">Projects:</div>
                      {canMove && <div className="cqf-projects-hint">Tap to move between paths</div>}
                      <div className="cqf-projects-list">
                        {path.projects.map((p, j) => (
                          <div key={j} className="cqf-project-wrap">
                            <span className="cqf-project-tag" onClick={canMove ? (e) => {
                              e.stopPropagation()
                              const isOpen = movePopover?.fromPath === i && movePopover?.projectIdx === j
                              setMovePopover(isOpen ? null : { fromPath: i, projectIdx: j })
                            } : undefined}>
                              {p.name}{canMove ? ' ↕' : ''}
                            </span>
                            {canMove && movePopover?.fromPath === i && movePopover?.projectIdx === j && (
                              <div className="cqf-move-popover">
                                <div className="cqf-move-label">Move to:</div>
                                {paths.map((op, oi) => oi !== i && (
                                  <button key={oi} className="cqf-move-option" onClick={(e) => {
                                    e.stopPropagation()
                                    moveProject(i, j, oi)
                                  }}>
                                    {op.name}
                                  </button>
                                ))}
                              </div>
                            )}
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                  {path.earningPreview && (
                    <EarningPreviewCard
                      preview={path.earningPreview}
                      locationLabel={null}
                      locationKey={null}
                      timeToFirstDollar={path.timeToFirstDollar}
                      ladderType={path.ladderType}
                    />
                  )}
                </div>
              </div>
            </div>
          ))}

          {paths.some(p => p.earningPreview) && (
            <p className="cqf-refine-note">These are broad ranges. We'll refine them after you define your unique angle.</p>
          )}

          <div className="cqf-fixed">
            <button className="cqf-cta cqf-cta-gold" disabled={activePaths.length === 0} onClick={confirmPaths}>
              {activePaths.length === 0 ? 'Select at least 1 →' : 'These look right →'}
            </button>
            <button className="cqf-cta cqf-cta-secondary" onClick={() => goTo(chosenPathsHaveFormats() ? STEPS.PATH_FORMATS : STEPS.PROJECTS)}>
              {chosenPathsHaveFormats() ? '← Change formats' : '← Change projects'}
            </button>
          </div>
        </div>
      </div>
    )
  }

  // ── SAVING ──
  if (step === STEPS.SAVING) {
    return (
      <div className="cqf">
        <div className="cqf-container">
          <div className="cqf-processing">
            <div className="cqf-spinner" />
            <h2>Creating your quests...</h2>
          </div>
        </div>
      </div>
    )
  }

  // ── DONE ──
  if (step === STEPS.DONE) {
    return (
      <div className="cqf">
        <div className="cqf-container">
          <div className="cqf-done">
            <div className="cqf-done-check">✓</div>
            <h2>Paths created</h2>
            <p>Head to your Paths tab to see your active paths and start your first courage challenge.</p>
            <div className="cqf-done-list">
              {chosenPaths.map((path, i) => (
                <div key={i} className="cqf-done-quest">
                  <div className="cqf-done-dot" />
                  <div className="cqf-done-name">{path.name}</div>
                </div>
              ))}
            </div>
            <div className="cqf-fixed">
              <button className="cqf-cta cqf-cta-gold" onClick={() => onComplete ? onComplete() : navigate('/money-map')}>
                Go to my paths →
              </button>
            </div>
          </div>
        </div>
      </div>
    )
  }

  return null
}

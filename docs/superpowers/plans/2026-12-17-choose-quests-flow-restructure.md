# Choose Quests Flow Restructure — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Restructure ChooseQuestsFlow to remove per-experience career vectors, move format selection after path picking, and add a second enriched AI call for sharper path suggestions.

**Architecture:** The current flow asks users to pick formats AND career vectors for each experience individually, then makes one AI call. The new flow removes career vectors entirely (hobbies filter naturally when users skip paths that don't excite them), moves format selection to after the user picks paths from AI v1, then makes a second AI call enriched with format data for sharper results. Also adds "Organising events / experiences" as a new experience node.

**Tech Stack:** React 18, Supabase Edge Functions (Deno), Claude Haiku 4.5

**Spec:** Design agreed in chat — no separate spec file. This plan IS the spec.

## Global Constraints

- Plain language a 12-year-old would understand. No jargon.
- Never use em dashes in user-facing copy.
- CSS colors via `var()` tokens from `src/styles/theme-tokens.css`, never hardcoded hex.
- CSS scoped to parent (`.cqf-` prefix already in use).
- Import dimensions from `src/data/domeDimensions.js`, sub-nodes from `src/data/experienceDomeSubNodes.js`.

## File Map

| File | Action | Responsibility |
|------|--------|----------------|
| `src/data/voiceStems.js` | Modify | Add event organising experience node |
| `src/data/experienceDomeSubNodes.js` | Modify | Add sub-nodes for event organising, delete `CAREER_VECTORS` export |
| `src/flows/ChooseQuestsFlow.jsx` | Modify | Restructure step flow, remove deep dive vectors, add PATH_FORMATS + ENRICHING steps |
| `src/flows/ChooseQuestsFlow.css` | Modify | Add styles for path-grouped format selection |
| `src/lib/domeSummary.js` | Modify | Update `formatDomeForPrompt` — two modes: v1 (labels only) and v2 (with formats) |
| `supabase/functions/suggest-life-paths/index.ts` | Modify | Strip vector logic from `buildExperienceLines`, handle both v1 and v2 payloads |

## Current vs New Flow

```
CURRENT:
  Select → Deep Dive (formats + vectors per exp) → AI call → Projects → Clustering → Paths Review → Save

NEW:
  Select → AI v1 (labels only) → Projects (pick/remove) → Path Formats (format sub-nodes grouped by path) → AI v2 (enriched) → Paths Review → Save
```

## New STEPS enum

```javascript
const STEPS = {
  DREAM_LOCATION: 'dream_location',
  INTRO: 'intro',
  SELECT: 'select',
  PROCESSING: 'processing',        // AI v1 loading
  PROJECTS: 'projects',            // pick/remove projects (unchanged)
  PATH_FORMATS: 'path_formats',    // NEW: format sub-nodes grouped by path
  ENRICHING: 'enriching',          // NEW: AI v2 loading
  PATHS_REVIEW: 'paths_review',    // enriched paths (unchanged UI)
  SAVING: 'saving',
  DONE: 'done',
}
```

Removed: `DEEP_DIVE`, `CLUSTERING`

---

### Task 1: Add Event Organising Experience Node

**Files:**
- Modify: `src/data/voiceStems.js` (Bonds section, ~line 134)
- Modify: `src/data/experienceDomeSubNodes.js` (add sub-nodes block + remove `CAREER_VECTORS`)

**Interfaces:**
- Produces: New experience `exp-event-organising` available in `EXPERIENCE_ACTIVITIES`, with format sub-nodes accessible via `getSubNodes('exp-event-organising')`

- [ ] **Step 1: Add experience node to voiceStems.js**

In `src/data/voiceStems.js`, in the `// ── Bonds (10) ──` section (line 125), add after the last bonds entry (`sub-ordeal-2015`, line 135):

```javascript
  { id: 'exp-event-organising', label: 'Organising events / experiences', branch: 'bonds' },
```

Update the Bonds comment from `(10)` to `(11)`.

- [ ] **Step 2: Add format sub-nodes in experienceDomeSubNodes.js**

In `src/data/experienceDomeSubNodes.js`, add a new entry in the `DOME_SUB_NODES` object. Find a bonds-section entry (e.g. after the `sub-coaching-1937` sub-nodes block) and add:

```javascript
  'exp-event-organising': [
    { id: 'fmt-event-workshops', label: 'Workshops / classes' },
    { id: 'fmt-event-retreats', label: 'Retreats / immersives' },
    { id: 'fmt-event-festivals', label: 'Festivals / multi-day events' },
    { id: 'fmt-event-popups', label: 'Pop-ups / one-night events' },
    { id: 'fmt-event-corporate', label: 'Corporate events / team days' },
    { id: 'fmt-event-online', label: 'Online events / virtual summits' },
  ],
```

- [ ] **Step 3: Remove CAREER_VECTORS export from experienceDomeSubNodes.js**

Delete the entire `CAREER_VECTORS` array (lines 1060-1081 approximately):

```javascript
// DELETE THIS ENTIRE BLOCK:
export const CAREER_VECTORS = [
  {
    id: 'do_it',
    label: 'Doing it myself',
    subtitle: "I'm the one doing it. Living it, leading it, making it.",
  },
  {
    id: 'facilitate_it',
    label: 'Organising the experience',
    subtitle: 'I put it on. I manage the event, others deliver or participate.',
  },
  {
    id: 'build_around',
    label: 'Building around it',
    subtitle: 'Platform, brand, space, content',
  },
  {
    id: 'hobby',
    label: 'Keeping this as a hobby',
    subtitle: "Love it, don't want it as work",
  },
]
```

- [ ] **Step 4: Verify no other files import CAREER_VECTORS**

Run: `grep -r "CAREER_VECTORS" src/ --include="*.jsx" --include="*.js" -l`

Expected: Only `src/flows/ChooseQuestsFlow.jsx` and `src/data/experienceDomeSubNodes.js`. The ChooseQuestsFlow import will be cleaned up in Task 3.

- [ ] **Step 5: Commit**

```bash
git add src/data/voiceStems.js src/data/experienceDomeSubNodes.js
git commit -m "feat: add event organising experience node, remove CAREER_VECTORS"
```

---

### Task 2: Update Edge Function — Remove Vector Logic, Support v1/v2

**Files:**
- Modify: `supabase/functions/suggest-life-paths/index.ts`

**Interfaces:**
- Consumes: `domeProfile` payload from frontend — either v1 (labels only, `selected` is string[]) or v2 (enriched, `selected` is `{ label, formats }[]`)
- Produces: Same output shapes as before — `{ projects: [...] }` for suggest mode, `{ paths: [...] }` for cluster mode

- [ ] **Step 1: Simplify buildExperienceLines — remove vector expansion**

In `supabase/functions/suggest-life-paths/index.ts`, replace the `buildExperienceLines` function (lines 10-46) with:

```typescript
function buildExperienceLines(domeProfile: any): string {
  const lines: string[] = []

  if (!domeProfile?.selected?.length) return ''

  const first = domeProfile.selected[0]
  if (typeof first === 'string') {
    // v1 call: labels only
    lines.push(`SELECTED EXPERIENCES (what makes this person come alive):\n${domeProfile.selected.map((s: string) => `- ${s}`).join('\n')}`)
  } else {
    // v2 call: enriched with formats
    const enrichedLines: string[] = []
    for (const item of domeProfile.selected) {
      let line = `- ${item.label}`
      if (item.formats?.length) {
        line += ` (specifically: ${item.formats.join(', ')})`
      }
      enrichedLines.push(line)
    }
    lines.push(`SELECTED EXPERIENCES (what makes this person come alive, with their preferred formats):\n${enrichedLines.join('\n')}`)
  }

  if (domeProfile.essence) {
    lines.push(`Essence archetype: ${domeProfile.essence}`)
  }

  return lines.join('\n\n')
}
```

- [ ] **Step 2: Update the suggest prompt — remove vector rules**

In the main suggest prompt (lines 188-217), replace the prompt string. The key changes are:
- Remove "whether they want to DO it, FACILITATE it, or BUILD around it" from the intro paragraph
- Remove rules 2-3 about respecting career vectors
- Renumber remaining rules

Replace the full prompt (the string assigned starting at line 188) with:

```typescript
    const prompt = `A person has completed an experience mapping exercise. They ticked real-world experiences they've done, rated each with their nervous system response, then selected the ones that make them come ALIVE.${domeProfile.selected[0] && typeof domeProfile.selected[0] !== 'string' ? ' For each selected experience, they chose specific formats they love.' : ''}

This is the ONLY data you have. Do not invent experiences, modalities, or interests not listed below.

${dataSection}${suggestContextLine}

YOUR TASK: Suggest 5-7 exciting project ideas this person could start pursuing. Each project is a concrete thing they could do or build, like "Silent Disco Events" or "Breathwork Retreats" or "Dance Workshop Series." Think big but specific.

RULES:
1. ONLY use the selected experiences listed above. Never reference activities not in the data.
2. If specific formats are listed (e.g. "specifically: silent disco, morning dance"), reference those formats in the project name, not the generic experience.
3. Each project should combine 1-3 selected experiences. Some projects can draw from just one experience if that experience is specific enough.
4. The essence archetype shapes HOW they'd approach it (their energy/style), not WHAT they do.
5. Name projects in plain language a 12-year-old would understand. Say what the project IS.
   GOOD: "Silent Disco Events", "Breathwork Retreat Series", "Public Speaking Workshops"
   BAD: "The Possibility Lab", "Consciousness Architecture Studio"
6. Focus on DOING things, not owning things. "Run retreats" not "Own a retreat center."
7. Keep descriptions to 1-2 sentences: what this project looks like in practice.
8. Include a mix: some obvious, some stretchy, one wild card (label it). The wild card must still draw from selected experiences, just combined in an unexpected way.
9. Write like a friend explaining the project, not a wellness brochure.
10. NEVER use em dashes. Use commas, full stops, or rephrase.
11. BANNED phrases: "nervous system journey", "curated experience", "transformational space", "holding space", "intentional community".

Respond ONLY as JSON:
{"projects": [{"name": "...", "description": "...", "draws_from": "which selected experiences this combines"}]}`
```

- [ ] **Step 3: Deploy and test**

Run: `supabase functions deploy suggest-life-paths`

Test: The function should still work with both string[] payloads (v1) and enriched object[] payloads (v2). The cluster and mini_analysis modes are unchanged.

- [ ] **Step 4: Commit**

```bash
git add supabase/functions/suggest-life-paths/index.ts
git commit -m "feat: remove career vector logic from suggest-life-paths edge function"
```

---

### Task 3: Update domeSummary.js — Two Formatting Modes

**Files:**
- Modify: `src/lib/domeSummary.js` (the `formatDomeForPrompt` function)

**Interfaces:**
- Consumes: Same inputs as before, but `deepDive` param is now optional (null for v1 calls)
- Produces: `{ selected: string[], essence: string|null }` for v1 (labels only) OR `{ selected: { label, formats }[], essence }` for v2 (enriched with formats)

- [ ] **Step 1: Read the current formatDomeForPrompt function**

Read `src/lib/domeSummary.js` lines 136-175 to confirm current implementation.

- [ ] **Step 2: Update formatDomeForPrompt to support v1 and v2 modes**

The function signature stays the same but behaviour changes:
- When `deepDive` is null/empty → v1 mode: return `{ selected: string[], essence }` (just labels)
- When `deepDive` has format data → v2 mode: return `{ selected: { label, formats }[], essence }` (enriched)
- **Remove all vector logic** (no more filtering out hobby-only, no vector fields)

The file already imports `getSubNodes as getSubNodesFromConfig` on line 9. Replace the function body (lines 136-175) with:

```javascript
export function formatDomeForPrompt(selectedLabels, domeStates, essenceArchetype, deepDive, allExps) {
  if (!domeStates || Object.keys(domeStates).length === 0) return null

  const hasDeepDive = deepDive && Object.keys(deepDive).length > 0

  if (!hasDeepDive) {
    // v1: labels only (no format data yet)
    return {
      selected: selectedLabels,
      essence: essenceArchetype || null,
    }
  }

  // v2: enriched with formats (no vectors — career vectors removed)
  const selected = allExps
    .filter(e => selectedLabels.includes(e.label))
    .map(e => {
      const dd = deepDive[e.id]
      if (!dd) return { nodeId: e.id, label: e.label, formats: null }

      // Resolve format IDs to labels using the existing sync import
      const fmtSet = dd.formats instanceof Set ? dd.formats : new Set(dd.formats || [])
      const formatLabels = fmtSet.size
        ? getSubNodesFromConfig(e.id).filter(s => fmtSet.has(s.id)).map(s => s.label)
        : null

      return {
        nodeId: e.id,
        label: e.label,
        formats: formatLabels?.length ? formatLabels : null,
      }
    })
    .filter(Boolean)

  return {
    selected,
    essence: essenceArchetype || null,
  }
}
```

Note: `getSubNodesFromConfig` is already imported at line 9 of this file. No new imports needed.

- [ ] **Step 3: Commit**

```bash
git add src/lib/domeSummary.js
git commit -m "feat: formatDomeForPrompt supports v1 (labels) and v2 (formats) modes"
```

---

### Task 4: Restructure ChooseQuestsFlow — New Step Sequence

This is the main task. It modifies the flow's step sequence, removes DEEP_DIVE, adds PATH_FORMATS and ENRICHING, and rewires the AI calls.

**Files:**
- Modify: `src/flows/ChooseQuestsFlow.jsx`
- Modify: `src/flows/ChooseQuestsFlow.css`

**Interfaces:**
- Consumes: `getSubNodes` from experienceDomeSubNodes (no more `CAREER_VECTORS`), `formatDomeForPrompt` from domeSummary (v1 and v2 modes), `suggest-life-paths` edge function
- Produces: Same quest data saved to Supabase — `career_vector` defaults to `'do_it'` for all kept paths

#### Sub-task 4a: Update STEPS enum + state + imports

- [ ] **Step 1: Update STEPS enum**

Replace the STEPS object (lines 22-33) with:

```javascript
const STEPS = {
  DREAM_LOCATION: 'dream_location',
  INTRO: 'intro',
  SELECT: 'select',
  PROCESSING: 'processing',
  PROJECTS: 'projects',
  PATH_FORMATS: 'path_formats',
  ENRICHING: 'enriching',
  PATHS_REVIEW: 'paths_review',
  SAVING: 'saving',
  DONE: 'done',
}
```

- [ ] **Step 2: Remove CAREER_VECTORS import**

Change line 13 from:
```javascript
import { getSubNodes, CAREER_VECTORS } from '../data/experienceDomeSubNodes'
```
to:
```javascript
import { getSubNodes } from '../data/experienceDomeSubNodes'
```

- [ ] **Step 3: Remove deep dive state**

Remove these state declarations (around lines 54-57):
```javascript
const [deepDive, setDeepDive] = useState({})
// ...
const deepDiveRef = useRef(deepDive)
useEffect(() => { deepDiveRef.current = deepDive }, [deepDive])
```

Add new state for path-level format selections:
```javascript
const [pathFormats, setPathFormats] = useState({}) // { pathIdx: { nodeId: Set<formatId> } }
const pathFormatsRef = useRef(pathFormats)
useEffect(() => { pathFormatsRef.current = pathFormats }, [pathFormats])
```

Also add state for v2 error tracking:
```javascript
const [enrichError, setEnrichError] = useState(null)
```

Remove `clusterLoading`/`clusterError` state (lines 69-70) — these are only used in the CLUSTERING step which is being deleted. The ENRICHING step uses its own step enum for loading state, and `enrichError` replaces `clusterError`.

- [ ] **Step 4: Remove ddIndex state and ddAutoAdvance logic**

Remove:
```javascript
const [ddIndex, setDdIndex] = useState(0)
```

And remove the auto-advance effect (around lines 241-246):
```javascript
const allExpsForDD = [...pathActivities, ...passions].filter(e => selectedIds.has(e.id))
const ddAutoAdvance = step === STEPS.DEEP_DIVE && allExpsForDD.length > 0 && ddIndex >= allExpsForDD.length
useEffect(() => {
  if (ddAutoAdvance) callAI()
}, [ddAutoAdvance])
```

- [ ] **Step 5: Commit**

```bash
git add src/flows/ChooseQuestsFlow.jsx
git commit -m "refactor: update STEPS enum, remove deep dive state and CAREER_VECTORS import"
```

#### Sub-task 4b: Rewire AI calls — v1 (labels only) and v2 (enriched)

- [ ] **Step 1: Rewrite callAI for v1 (labels only)**

Replace the existing `callAI` function (around lines 143-169) with:

```javascript
const callAI = useCallback(async () => {
  goTo(STEPS.PROCESSING)
  setAiError(null)

  const allExps = [...pathActivities, ...passions]
  const selectedLabels = allExps.filter(e => selectedIds.has(e.id)).map(e => e.label)
  // v1: no deep dive data, just labels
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
```

The key change: passing `null` as the 4th arg (deepDive) to `formatDomeForPrompt` → triggers v1 mode.

- [ ] **Step 2: Add callAIv2 for enriched paths**

Add a new function after `callAI`:

```javascript
const callAIv2 = useCallback(async () => {
  goTo(STEPS.ENRICHING)
  setEnrichError(null)

  const allExps = [...pathActivities, ...passions]
  const selectedLabels = allExps.filter(e => selectedIds.has(e.id)).map(e => e.label)

  // Build deep dive data from pathFormats (convert path-grouped formats back to per-experience format)
  const deepDiveFromPaths = {}
  const pf = pathFormatsRef.current || {}
  for (const pathIdx of Object.keys(pf)) {
    const pathNodeFormats = pf[pathIdx] || {}
    for (const [nodeId, formatSet] of Object.entries(pathNodeFormats)) {
      if (!deepDiveFromPaths[nodeId]) {
        deepDiveFromPaths[nodeId] = { formats: new Set() }
      }
      const fmts = formatSet instanceof Set ? formatSet : new Set(formatSet || [])
      for (const fmtId of fmts) {
        deepDiveFromPaths[nodeId].formats.add(fmtId)
      }
    }
  }

  // v2: enriched with format data
  const domeProfile = formatDomeForPrompt(selectedLabels, domeStates, essenceArchetype, deepDiveFromPaths, allExps)

  // Get active projects for clustering
  const active = projects.filter((_, i) => !removedProjects.has(i))

  try {
    if (active.length === 1) {
      // Single project — re-suggest with enriched data for sharper result
      const { data, error } = await supabase.functions.invoke('suggest-life-paths', {
        body: { domeProfile },
      })
      if (error) throw error
      if (data?.error) throw new Error(data.error)
      // Use enriched description but keep original project structure
      const resultPaths = enrichPathsWithPreview([{
        name: active[0].name,
        description: data?.projects?.[0]?.description || active[0].description,
        draws_from: active[0].draws_from,
        projects: [active[0]],
      }])
      setPaths(resultPaths)
      setSelectedPaths(new Set([0]))
    } else {
      // 2+ projects: cluster with enriched data
      const { data, error } = await supabase.functions.invoke('suggest-life-paths', {
        body: { mode: 'cluster', selectedProjects: active, domeProfile },
      })
      if (error) throw error
      if (data?.error) throw new Error(data.error)
      if (!data?.paths?.length) throw new Error('No paths returned from enrichment')
      const resultPaths = enrichPathsWithPreview(data.paths)
      setPaths(resultPaths)
      const allSel = new Set()
      data.paths.forEach((_, i) => allSel.add(i))
      setSelectedPaths(allSel)
    }

    goTo(STEPS.PATHS_REVIEW)
  } catch (err) {
    console.error('Life path enrichment failed:', err)
    setEnrichError(err.message)
    // Fallback: use v1 projects as-is
    const fallbackPaths = enrichPathsWithPreview(active.map(p => ({
      name: p.name, description: p.description, draws_from: p.draws_from, projects: [p],
    })))
    setPaths(fallbackPaths)
    setSelectedPaths(new Set(fallbackPaths.map((_, i) => i)))
    goTo(STEPS.PATHS_REVIEW)
  }
}, [selectedIds, pathActivities, passions, domeStates, essenceArchetype, projects, removedProjects, goTo])
```

Note: `enrichPathsWithPreview` is defined as a plain function (line 107), not wrapped in `useCallback`. It captures `selectedIds`, `pathActivities`, `passions`, and `dreamLocation` from closure. This is fine — it's called synchronously within the async function, so the closure values are current at call time. Do NOT add it to the deps array (it's not a stable ref).

- [ ] **Step 3: Update proceedFromProjects — go to PATH_FORMATS instead of clustering**

Replace the existing `proceedFromProjects` function (around lines 186-228) with:

```javascript
const proceedFromProjects = useCallback(async () => {
  const active = projects.filter((_, i) => !removedProjects.has(i))
  if (active.length === 0) return

  // Initialize pathFormats for the active projects
  // Group experiences by which projects they feed
  setPathFormats({})
  goTo(STEPS.PATH_FORMATS)
}, [projects, removedProjects, goTo])
```

- [ ] **Step 4: Commit**

```bash
git add src/flows/ChooseQuestsFlow.jsx
git commit -m "feat: add v1/v2 AI call pattern, wire proceedFromProjects to PATH_FORMATS"
```

#### Sub-task 4c: Remove DEEP_DIVE step, add PATH_FORMATS step

- [ ] **Step 1: Delete the entire DEEP_DIVE render block**

Remove the full `if (step === STEPS.DEEP_DIVE) { ... }` block (approximately lines 488-595). This includes:
- The per-experience format chip selection
- The career vector selection
- The toggleFormat and toggleVector handlers
- The canProceed logic based on vectors

- [ ] **Step 2: Update SELECT step CTA — go straight to AI v1**

In the SELECT step (around line 479), change the button onClick from:
```javascript
onClick={() => { setDdIndex(0); goTo(STEPS.DEEP_DIVE) }}
```
to:
```javascript
onClick={callAI}
```

And change the button text from `'Tell us more →'` to `'Show me paths →'`.

- [ ] **Step 3: Add PATH_FORMATS step render block**

Add this new step block after the PROJECTS block (after the closing `}` of `if (step === STEPS.PROJECTS)`). This shows format sub-nodes grouped by path:

```javascript
// ── PATH FORMATS (format sub-nodes per active project, grouped by which experiences feed it) ──
if (step === STEPS.PATH_FORMATS) {
  const active = projects.filter((_, i) => !removedProjects.has(i))
  const allExps = [...pathActivities, ...passions]
  const selectedExps = allExps.filter(e => selectedIds.has(e.id))

  // For each active project, find which selected experiences it draws from
  const projectExperiences = active.map((project, pIdx) => {
    const drawsText = (project.draws_from || '').toLowerCase()
    const projectName = (project.name || '').toLowerCase()
    const matchingExps = selectedExps.filter(exp => {
      const expLabel = exp.label.toLowerCase()
      return drawsText.includes(expLabel) || projectName.includes(expLabel)
    })
    return { project, pIdx, experiences: matchingExps }
  })

  const togglePathFormat = (pathIdx, nodeId, fmtId) => {
    hapticLight()
    setPathFormats(prev => {
      const pathData = { ...(prev[pathIdx] || {}) }
      const nodeFormats = new Set(pathData[nodeId] || [])
      if (nodeFormats.has(fmtId)) nodeFormats.delete(fmtId)
      else nodeFormats.add(fmtId)
      pathData[nodeId] = nodeFormats
      return { ...prev, [pathIdx]: pathData }
    })
  }

  // Check if at least one format is selected across all paths
  const hasAnyFormat = Object.values(pathFormats).some(pathData =>
    Object.values(pathData || {}).some(fmts => fmts.size > 0)
  )

  return (
    <div className="cqf">
      <div className="cqf-container">
        <div className="cqf-paths-header">
          <h2>What formats specifically?</h2>
          <p>Pick the specific types within each path that excite you most.</p>
        </div>

        {projectExperiences.map(({ project, pIdx, experiences }) => (
          <div key={pIdx} className="cqf-pf-path">
            <div className="cqf-pf-path-name">{project.name}</div>

            {experiences.length === 0 && (
              <div className="cqf-pf-no-match">No specific formats for this one. That's fine.</div>
            )}

            {experiences.map(exp => {
              const subNodes = getSubNodes(exp.id)
              if (subNodes.length === 0) return null
              const pathData = pathFormats[pIdx] || {}
              const nodeFormats = pathData[exp.id] || new Set()

              return (
                <div key={exp.id} className="cqf-pf-exp">
                  <div className="cqf-pf-exp-name">{exp.label}</div>
                  <div className="cqf-dd-options">
                    {subNodes.map(sub => (
                      <div key={sub.id}
                        className={`cqf-dd-chip ${nodeFormats.has(sub.id) ? 'selected' : ''}`}
                        onClick={() => togglePathFormat(pIdx, exp.id, sub.id)}>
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
          <button className="cqf-cta cqf-cta-gold" onClick={callAIv2}>
            {hasAnyFormat ? 'Sharpen my paths →' : 'Skip formats, keep paths →'}
          </button>
          <button className="cqf-cta cqf-cta-secondary" onClick={() => goTo(STEPS.PROJECTS)}>
            ← Back to projects
          </button>
        </div>
      </div>
    </div>
  )
}
```

- [ ] **Step 4: Add ENRICHING loading step**

Add after the PATH_FORMATS block:

```javascript
// ── ENRICHING (AI v2 loading) ──
if (step === STEPS.ENRICHING) {
  return (
    <div className="cqf">
      <div className="cqf-container">
        <div className="cqf-processing">
          <div className="cqf-spinner" />
          <h2>Sharpening your paths...</h2>
          <p>Using your format preferences to give you more specific suggestions.</p>
        </div>
      </div>
    </div>
  )
}
```

- [ ] **Step 5: Remove CLUSTERING step**

Delete the `if (step === STEPS.CLUSTERING)` block (around lines 700-713).

- [ ] **Step 6: Commit**

```bash
git add src/flows/ChooseQuestsFlow.jsx
git commit -m "feat: replace DEEP_DIVE with PATH_FORMATS step, add ENRICHING loading state"
```

#### Sub-task 4d: Add CSS for PATH_FORMATS

- [ ] **Step 1: Add styles to ChooseQuestsFlow.css**

Append to `src/flows/ChooseQuestsFlow.css`:

```css
/* ── Path Formats step ── */
.cqf-pf-path {
  margin-bottom: 24px;
  padding: 16px;
  background: var(--bg-surface);
  border-radius: 16px;
  border: 1px solid var(--border-light);
}

.cqf-pf-path-name {
  font-size: 1.1rem;
  font-weight: 700;
  color: var(--text-primary);
  margin-bottom: 12px;
}

.cqf-pf-exp {
  margin-bottom: 16px;
}

.cqf-pf-exp:last-child {
  margin-bottom: 0;
}

.cqf-pf-exp-name {
  font-size: 0.9rem;
  font-weight: 600;
  color: var(--text-secondary);
  margin-bottom: 8px;
}

.cqf-pf-no-match {
  font-size: 0.85rem;
  color: var(--text-muted);
  font-style: italic;
}
```

Note: The `.cqf-dd-options` and `.cqf-dd-chip` classes are already defined from the old DEEP_DIVE step and should be reused as-is for the format chips.

- [ ] **Step 2: Commit**

```bash
git add src/flows/ChooseQuestsFlow.css
git commit -m "feat: add PATH_FORMATS step styles"
```

#### Sub-task 4e: Update saveQuests — remove vector logic

- [ ] **Step 1: Simplify saveQuests to use pathFormats instead of deepDive**

In the `saveQuests` function (around lines 257-374), make these changes:

Replace the entire vector counting + format collection block (lines 290-316, from `const vectorCounts = {}` through `const questVector = ...`) with:

```javascript
        // Collect formats from pathFormats (the path-grouped format selection)
        // pathFormats is keyed by the project index in the active (non-removed) projects array
        // which was set during PATH_FORMATS step. Each path contains projects —
        // we match by project name to find the corresponding pathFormats index.
        const questFormats = []
        const pf = pathFormatsRef.current || {}
        const allExpsLocal = [...pathActivities, ...passions].filter(e => selectedIds.has(e.id))

        // Collect all format selections from pathFormats that belong to experiences
        // feeding this path (match via draws_from text, same as enrichPathsWithPreview)
        const drawsText = ((path.draws_from || '') + ' ' + (path.projects || []).map(p => (p.draws_from || '')).join(' ')).toLowerCase()
        const pathNameLower = (path.name || '').toLowerCase()

        for (const [, pathData] of Object.entries(pf)) {
          if (!pathData) continue
          for (const [nodeId, formatSet] of Object.entries(pathData)) {
            // Check this nodeId's experience feeds this path
            const exp = allExpsLocal.find(e => e.id === nodeId)
            if (!exp) continue
            const expLabel = exp.label.toLowerCase()
            if (!drawsText.includes(expLabel) && !pathNameLower.includes(expLabel)) continue

            const fmtSet = formatSet instanceof Set ? formatSet : new Set(formatSet || [])
            if (fmtSet.size) {
              getSubNodes(nodeId).filter(s => fmtSet.has(s.id)).forEach(s => {
                if (!questFormats.includes(s.label)) questFormats.push(s.label)
              })
            }
          }
        }
```

And change the quest insert to default `career_vector` to `'do_it'`:

```javascript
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
          dream_location: dreamLocation,
        }).select('id').single()
```

- [ ] **Step 2: Remove the old deepDiveRef.current references**

Search for any remaining references to `deepDiveRef` or `deepDive` in the file and remove them. The `dd` variable (line 262) is no longer needed.

- [ ] **Step 3: Update confirmPaths to work with enriched paths**

The `confirmPaths` function (line 231) stays the same — it already works with whatever `paths` state contains, which by PATHS_REVIEW will be the v2 enriched paths (or v1 fallback). No changes needed:

```javascript
const confirmPaths = useCallback(() => {
  const kept = paths.filter((_, i) => selectedPaths.has(i) && paths[i].projects?.length > 0)
  setPaths(kept)
  const newSelected = new Set()
  kept.forEach((_, i) => newSelected.add(i))
  setSelectedPaths(newSelected)
  setShouldSave(true)
}, [paths, selectedPaths])
```

- [ ] **Step 4: Update the file header comment**

Change line 5 from:
```
 * Flow: Intro → Select → Deep Dive → Processing → Projects → (Clustering) → Paths Review → Save → Done
```
to:
```
 * Flow: Intro → Select → AI v1 → Projects → Path Formats → AI v2 → Paths Review → Save → Done
```

- [ ] **Step 5: Commit**

```bash
git add src/flows/ChooseQuestsFlow.jsx
git commit -m "feat: wire saveQuests to pathFormats, default career_vector to do_it"
```

---

### Task 5: Update PATHS_REVIEW Back Button + Skip Path

- [ ] **Step 1: Update PATHS_REVIEW back button**

In the PATHS_REVIEW step (around line 830), change the back button from:
```javascript
<button className="cqf-cta cqf-cta-secondary" onClick={() => goTo(STEPS.PROJECTS)}>
  ← Go back and change projects
</button>
```
to:
```javascript
<button className="cqf-cta cqf-cta-secondary" onClick={() => goTo(STEPS.PATH_FORMATS)}>
  ← Change format details
</button>
```

- [ ] **Step 2: Handle skip-formats path**

If the user clicks "Skip formats, keep paths →" in PATH_FORMATS, `callAIv2` still runs but with no format data. The v2 call with no formats should still cluster/review the paths.

Add a fallback in `callAIv2`: if `pathFormats` is empty, skip the v2 AI call entirely and go straight to PATHS_REVIEW using the v1 projects as single-project paths:

At the top of `callAIv2` (before the existing `goTo(STEPS.ENRICHING)` line), add an early-return branch:

```javascript
const pf = pathFormatsRef.current || {}
const hasFormats = Object.values(pf).some(pathData =>
  Object.values(pathData || {}).some(fmts => fmts instanceof Set ? fmts.size > 0 : false)
)

if (!hasFormats) {
  // No formats selected — skip v2 AI call, cluster with v1 data only
  const active = projects.filter((_, i) => !removedProjects.has(i))
  if (active.length === 1) {
    // Single project — wrap as a path directly
    const directPaths = enrichPathsWithPreview([{
      name: active[0].name,
      description: active[0].description,
      draws_from: active[0].draws_from,
      projects: [active[0]],
    }])
    setPaths(directPaths)
    setSelectedPaths(new Set([0]))
    goTo(STEPS.PATHS_REVIEW)
    return
  }

  // Multiple projects — still need clustering
  goTo(STEPS.ENRICHING)
  const allExps = [...pathActivities, ...passions]
  const selectedLabels = allExps.filter(e => selectedIds.has(e.id)).map(e => e.label)
  const domeProfile = formatDomeForPrompt(selectedLabels, domeStates, essenceArchetype, null, allExps)
  try {
    const { data, error } = await supabase.functions.invoke('suggest-life-paths', {
      body: { mode: 'cluster', selectedProjects: active, domeProfile },
    })
    if (error) throw error
    if (data?.paths?.length) {
      setPaths(enrichPathsWithPreview(data.paths))
      const allSel = new Set()
      data.paths.forEach((_, i) => allSel.add(i))
      setSelectedPaths(allSel)
    }
  } catch (err) {
    console.error('Clustering failed:', err)
    // Fallback: each project becomes its own path
    const fallbackPaths = enrichPathsWithPreview(active.map(p => ({
      name: p.name, description: p.description, draws_from: p.draws_from, projects: [p],
    })))
    setPaths(fallbackPaths)
    setSelectedPaths(new Set(fallbackPaths.map((_, i) => i)))
  }
  goTo(STEPS.PATHS_REVIEW)
  return
}
// --- end skip-formats early return ---
```

- [ ] **Step 3: Commit**

```bash
git add src/flows/ChooseQuestsFlow.jsx
git commit -m "feat: wire PATHS_REVIEW back button, handle skip-formats fallback"
```

---

### Task 6: Smoke Test + Cleanup

- [ ] **Step 1: Run build**

```bash
npm run build
```

Fix any import errors, unused variables, or missing references.

- [ ] **Step 2: Manual smoke test the full flow**

Open `http://localhost:5173/try/onboarding` (or `/choose-quests` directly if testing in isolation).

Verify:
1. SELECT step shows experiences, clicking "Show me paths" triggers AI v1
2. PROJECTS step shows project cards, pick/remove works
3. PATH_FORMATS step shows format sub-nodes grouped under each project, with experience subheadings
4. "Sharpen my paths" triggers AI v2, loading state shows
5. PATHS_REVIEW shows enriched paths
6. "Skip formats" path works (goes to PATHS_REVIEW without v2 call or with clustering)
7. Save creates quests with `career_vector: 'do_it'` and `format_picks` from path-level selections
8. The new "Organising events / experiences" node appears in the experience game and has format sub-nodes

- [ ] **Step 3: Verify event organising node appears in experience game**

The experience game (`ExperienceGameLive`) reads from `EXPERIENCE_ACTIVITIES` in `voiceStems.js`. Confirm the new node renders in the bonds section during the game.

- [ ] **Step 4: Clean up any dead code**

Search for and remove:
- Any remaining `CAREER_VECTORS` references
- Any remaining `deepDive` / `deepDiveRef` / `setDeepDive` references
- The `ddIndex` / `setDdIndex` state if not already removed
- The `allExpsForDD` derived variable and `ddAutoAdvance` logic
- The old `DEEP_DIVE` and `CLUSTERING` step constants
- `clusterLoading` / `setClusterLoading` / `clusterError` / `setClusterError` state — replace `clusterError` in PATHS_REVIEW (line 758) with `enrichError`
- The `showFun` toggle in SELECT may reference deep dive — verify it still works

```bash
grep -rn "CAREER_VECTORS\|deepDive\|deepDiveRef\|setDeepDive\|ddIndex\|setDdIndex\|DEEP_DIVE\|CLUSTERING\|clusterLoading\|clusterError\|allExpsForDD\|ddAutoAdvance" src/flows/ChooseQuestsFlow.jsx
```

Each match must be removed or replaced. Zero matches = clean.

- [ ] **Step 5: Final commit**

```bash
git add -A
git commit -m "chore: clean up dead code from choose quests flow restructure"
```

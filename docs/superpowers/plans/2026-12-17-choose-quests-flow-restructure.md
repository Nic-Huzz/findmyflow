# Choose Quests Flow Restructure — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Restructure ChooseQuestsFlow to remove per-experience career vectors, move format selection after path picking, and use the existing `refine` mode in the edge function for format-enriched path sharpening.

**Architecture:** DebFlow (`/try/deb`) already has the exact flow we need: v1 AI → pick paths → format refinement → `mode: 'refine'` v2 AI → refined paths. We adapt this proven pattern into ChooseQuestsFlow. Career vectors are deleted entirely — hobbies filter naturally when users don't pick them as paths. Also adds "Organising events / experiences" as a new experience node.

**Tech Stack:** React 18, Supabase Edge Functions (Deno), Claude Haiku 4.5

**Spec:** Design agreed in chat — no separate spec file.

**Reference implementation:** `src/flows/DebFlow.jsx` lines 266-371 (getPathActivities, fetchRefinedPaths, chosenPathsHaveFormats) and lines 812-966 (format refinement + refined paths UI).

## Global Constraints

- Plain language a 12-year-old would understand. No jargon.
- Never use em dashes in user-facing copy.
- CSS colors via `var()` tokens from `src/styles/theme-tokens.css`, never hardcoded hex.
- CSS scoped to parent (`.cqf-` prefix already in use).

## File Map

| File | Action | Responsibility |
|------|--------|----------------|
| `src/data/voiceStems.js` | Modify | Add event organising experience node |
| `src/data/experienceDomeSubNodes.js` | Modify | Add sub-nodes for event organising, delete `CAREER_VECTORS` export |
| `src/flows/ChooseQuestsFlow.jsx` | Modify | Restructure step flow: remove DEEP_DIVE, add PATH_FORMATS + REFINING, use `mode: 'refine'` |
| `src/flows/ChooseQuestsFlow.css` | Modify | Add styles for path-grouped format selection (extract from DebFlow inline styles) |
| `supabase/functions/suggest-life-paths/index.ts` | Modify | Strip vector rules from `suggest` prompt and `buildExperienceLines` |

**NOT modified:** `src/lib/domeSummary.js` — `formatDomeForPrompt` only needs labels-only mode (pass `null` for deepDive). The `refine` mode builds its own format context from `perPathFormats`, so v2 enrichment in domeSummary is unnecessary.

## Current vs New Flow

```
CURRENT:
  Select → Deep Dive (formats + vectors per exp) → AI call → Projects → Clustering → Paths Review → Save

NEW:
  Select → AI suggest (labels only) → Projects (pick/remove) → branch:
    has formats? → Path Formats → Refine AI → Paths Review → Save
    no formats?  → skip to Paths Review → Save
```

## New STEPS enum

```javascript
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
```

Removed: `DEEP_DIVE`, `CLUSTERING`. Added: `PATH_FORMATS`, `REFINING`.

---

### Task 1: Add Event Organising Experience Node

**Files:**
- Modify: `src/data/voiceStems.js` (Bonds section, ~line 134)
- Modify: `src/data/experienceDomeSubNodes.js` (add sub-nodes block + remove `CAREER_VECTORS`)

**Interfaces:**
- Produces: New experience `exp-event-organising` available in `EXPERIENCE_ACTIVITIES`, with format sub-nodes via `getSubNodes('exp-event-organising')`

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
  { id: 'do_it', label: 'Doing it myself', subtitle: "I'm the one doing it. Living it, leading it, making it." },
  { id: 'facilitate_it', label: 'Organising the experience', subtitle: 'I put it on. I manage the event, others deliver or participate.' },
  { id: 'build_around', label: 'Building around it', subtitle: 'Platform, brand, space, content' },
  { id: 'hobby', label: 'Keeping this as a hobby', subtitle: "Love it, don't want it as work" },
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

### Task 2: Strip Vector Logic from Edge Function

**Files:**
- Modify: `supabase/functions/suggest-life-paths/index.ts`

**Interfaces:**
- Consumes: `domeProfile` with `selected` as string[] (labels only). The `refine` mode (lines 131-180) is already built and unchanged.
- Produces: Same output shapes as before

- [ ] **Step 1: Simplify buildExperienceLines — remove vector expansion**

Replace the `buildExperienceLines` function (lines 10-46) with:

```typescript
function buildExperienceLines(domeProfile: any): string {
  const lines: string[] = []

  if (!domeProfile?.selected?.length) return ''

  const first = domeProfile.selected[0]
  if (typeof first === 'string') {
    lines.push(`SELECTED EXPERIENCES (what makes this person come alive):\n${domeProfile.selected.map((s: string) => `- ${s}`).join('\n')}`)
  } else {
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

Replace the suggest prompt string (lines 188-217) with:

```typescript
    const prompt = `A person has completed an experience mapping exercise. They ticked real-world experiences they've done, rated each with their nervous system response, then selected the ones that make them come ALIVE.

This is the ONLY data you have. Do not invent experiences, modalities, or interests not listed below.

${dataSection}${suggestContextLine}

YOUR TASK: Suggest 5-7 exciting project ideas this person could start pursuing. Each project is a concrete thing they could do or build, like "Silent Disco Events" or "Breathwork Retreats" or "Dance Workshop Series." Think big but specific.

RULES:
1. ONLY use the selected experiences listed above. Never reference activities not in the data.
2. Each project should combine 1-3 selected experiences. Some projects can draw from just one experience if that experience is specific enough.
3. The essence archetype shapes HOW they'd approach it (their energy/style), not WHAT they do.
4. Name projects in plain language a 12-year-old would understand. Say what the project IS.
   GOOD: "Silent Disco Events", "Breathwork Retreat Series", "Public Speaking Workshops"
   BAD: "The Possibility Lab", "Consciousness Architecture Studio"
5. Focus on DOING things, not owning things. "Run retreats" not "Own a retreat center."
6. Keep descriptions to 1-2 sentences: what this project looks like in practice.
7. Include a mix: some obvious, some stretchy, one wild card (label it). The wild card must still draw from selected experiences, just combined in an unexpected way.
8. Write like a friend explaining the project, not a wellness brochure.
9. NEVER use em dashes. Use commas, full stops, or rephrase.
10. BANNED phrases: "nervous system journey", "curated experience", "transformational space", "holding space", "intentional community".

Respond ONLY as JSON:
{"projects": [{"name": "...", "description": "...", "draws_from": "which selected experiences this combines"}]}`
```

- [ ] **Step 3: Deploy**

Run: `supabase functions deploy suggest-life-paths`

The `refine` mode (lines 131-180) and `cluster` mode (lines 86-128) are unchanged.

- [ ] **Step 4: Commit**

```bash
git add supabase/functions/suggest-life-paths/index.ts
git commit -m "feat: remove career vector logic from suggest-life-paths edge function"
```

---

### Task 3: Restructure ChooseQuestsFlow

This is the main task. Adapts the proven DebFlow pattern (v1 → pick → formats → refine → review) into ChooseQuestsFlow.

**Files:**
- Modify: `src/flows/ChooseQuestsFlow.jsx`
- Modify: `src/flows/ChooseQuestsFlow.css`

**Interfaces:**
- Consumes: `getSubNodes` from experienceDomeSubNodes, `formatDomeForPrompt` from domeSummary, `suggest-life-paths` edge function (`suggest` and `refine` modes)
- Produces: Quests saved to Supabase with `career_vector: 'do_it'` and `format_picks` from path-level format selections

**Reference:** `src/flows/DebFlow.jsx` — `getPathActivities` (line 266), `fetchRefinedPaths` (line 314), `chosenPathsHaveFormats` (line 365), format refinement screen (line 812).

#### Sub-task 3a: Update STEPS, state, and imports

- [ ] **Step 1: Update STEPS enum**

Replace lines 22-33 with:

```javascript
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

- [ ] **Step 3: Replace deep dive state with format selection state**

Remove these lines (around lines 54-57):
```javascript
const [deepDive, setDeepDive] = useState({})
const [ddIndex, setDdIndex] = useState(0)
const deepDiveRef = useRef(deepDive)
useEffect(() => { deepDiveRef.current = deepDive }, [deepDive])
```

Replace with (adapted from DebFlow line 223):
```javascript
const [formatSelections, setFormatSelections] = useState({}) // { activityId: Set<formatId> }
const [refinedProjects, setRefinedProjects] = useState(null)
```

Also remove `clusterLoading` and `clusterError` state (lines 69-70) — CLUSTERING step is being removed. Keep `movePopover` and `setMovePopover` (used in PATHS_REVIEW).

- [ ] **Step 4: Remove ddAutoAdvance logic**

Delete the block around lines 241-246:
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
git commit -m "refactor: update STEPS enum, replace deep dive state with format selections"
```

#### Sub-task 3b: Add helper functions (adapted from DebFlow)

- [ ] **Step 1: Add getPathActivities**

Add after the state declarations, adapted from DebFlow lines 266-283. This matches selected experiences to a project:

```javascript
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
```

- [ ] **Step 2: Add chosenPathsHaveFormats**

Add after `getPathActivities`, adapted from DebFlow lines 365-371:

```javascript
const chosenPathsHaveFormats = useCallback(() => {
  const active = projects.filter((_, i) => !removedProjects.has(i))
  return active.some(project => {
    const acts = getPathActivities(project)
    return acts.some(a => getSubNodes(a.id).length > 0)
  })
}, [projects, removedProjects, getPathActivities])
```

- [ ] **Step 3: Commit**

```bash
git add src/flows/ChooseQuestsFlow.jsx
git commit -m "feat: add getPathActivities and chosenPathsHaveFormats helpers"
```

#### Sub-task 3c: Rewire AI calls and project flow

- [ ] **Step 1: Update callAI — pass null for deepDive**

Replace the `callAI` function (around lines 143-169). Only change: pass `null` as the 4th arg:

```javascript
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
```

- [ ] **Step 2: Replace proceedFromProjects — branch on formats**

Replace the existing `proceedFromProjects` function (around lines 186-228) with:

```javascript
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
```

Note: `enrichPathsWithPreview` (line 107) is a plain function. It captures `selectedIds`, `pathActivities`, `passions`, and `dreamLocation` from closure. Do NOT add it to the deps array — it's not a stable ref, but it's called synchronously so closure values are current.

- [ ] **Step 3: Add fetchRefinedPaths — calls mode: 'refine'**

Add after `proceedFromProjects`. Adapted from DebFlow lines 314-361:

```javascript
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
      const refined = enrichPathsWithPreview(data.projects.map(p => ({
        name: p.name, description: p.description, draws_from: p.draws_from, projects: [p],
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
```

- [ ] **Step 4: Delete the entire DEEP_DIVE render block**

Remove the full `if (step === STEPS.DEEP_DIVE) { ... }` block (approximately lines 488-595).

- [ ] **Step 5: Delete the CLUSTERING render block**

Remove the full `if (step === STEPS.CLUSTERING) { ... }` block (approximately lines 700-713).

- [ ] **Step 6: Update SELECT step CTA**

Change the button (around line 479) from:
```javascript
<button className="cqf-cta cqf-cta-gold" disabled={n === 0} onClick={() => { setDdIndex(0); goTo(STEPS.DEEP_DIVE) }}>
  {n === 0 ? 'Select at least 1 →' : 'Tell us more →'}
</button>
```
to:
```javascript
<button className="cqf-cta cqf-cta-gold" disabled={n === 0} onClick={callAI}>
  {n === 0 ? 'Select at least 1 →' : 'Show me paths →'}
</button>
```

- [ ] **Step 7: Add PATH_FORMATS step**

Add after the PROJECTS block. Adapted from DebFlow lines 812-901, with inline styles extracted to CSS classes:

```javascript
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

        {pathSections.map(({ project, activitiesWithFormats }) => (
          <div key={project.name} className="cqf-pf-path">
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
```

- [ ] **Step 8: Add REFINING loading step**

Add after PATH_FORMATS:

```javascript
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
```

- [ ] **Step 9: Commit**

```bash
git add src/flows/ChooseQuestsFlow.jsx
git commit -m "feat: restructure flow — remove DEEP_DIVE, add PATH_FORMATS + refine pipeline"
```

**Important:** This commit replaces all function definitions AND render blocks in one go. Intermediate commits between sub-steps would not build (removed state vars referenced in not-yet-deleted render blocks). Do all steps 1-9 before committing.

#### Sub-task 3d: Add CSS for PATH_FORMATS

- [ ] **Step 1: Add styles to ChooseQuestsFlow.css**

Append to `src/flows/ChooseQuestsFlow.css` (extracted from DebFlow's inline styles into proper CSS classes):

```css
/* ── Path Formats step ── */
.cqf-pf-path {
  margin-bottom: 28px;
}

.cqf-pf-path-name {
  font-size: 0.8rem;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.05em;
  color: var(--text-muted);
  margin-bottom: 12px;
  padding-bottom: 6px;
  border-bottom: 1px solid var(--border-light);
}

.cqf-pf-exp {
  margin-bottom: 12px;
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
```

Note: `.cqf-dd-options` and `.cqf-dd-chip` classes already exist and are reused for format chips.

- [ ] **Step 2: Commit**

```bash
git add src/flows/ChooseQuestsFlow.css
git commit -m "feat: add PATH_FORMATS step styles"
```

#### Sub-task 3e: Update saveQuests, confirmPaths, and navigation

- [ ] **Step 1: Simplify saveQuests — use formatSelections, default career_vector**

In the `saveQuests` function (around lines 257-374), replace the vector counting + format collection block (lines 290-316, from `const vectorCounts = {}` through `const questVector = ...`) with:

```javascript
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

- [ ] **Step 2: Remove deepDiveRef references and update saveQuests deps**

Delete `const dd = deepDiveRef.current || {}` (line 262). The new format collection logic replaces it.

Also update the `saveQuests` useCallback deps array (around line 374) — add `formatSelections` and `getPathActivities`:

```javascript
}, [user, paths, selectedPaths, goTo, pathActivities, passions, selectedIds, formatSelections, getPathActivities])
```

Without this, `formatSelections` reads stale closure data.

- [ ] **Step 3: Update PATHS_REVIEW back button**

Change the back button (around line 830) from:
```javascript
<button className="cqf-cta cqf-cta-secondary" onClick={() => goTo(STEPS.PROJECTS)}>
  ← Go back and change projects
</button>
```
to:
```javascript
<button className="cqf-cta cqf-cta-secondary" onClick={() => goTo(chosenPathsHaveFormats() ? STEPS.PATH_FORMATS : STEPS.PROJECTS)}>
  {chosenPathsHaveFormats() ? '← Change formats' : '← Change projects'}
</button>
```

- [ ] **Step 4: Update the file header comment**

Change line 5 from:
```
 * Flow: Intro → Select → Deep Dive → Processing → Projects → (Clustering) → Paths Review → Save → Done
```
to:
```
 * Flow: Intro → Select → AI → Projects → (Path Formats → Refine) → Paths Review → Save → Done
```

- [ ] **Step 5: Commit**

```bash
git add src/flows/ChooseQuestsFlow.jsx
git commit -m "feat: wire saveQuests to formatSelections, default career_vector to do_it"
```

---

### Task 4: Dead Code Cleanup + Smoke Test

- [ ] **Step 1: Grep for all dead references**

```bash
grep -rn "CAREER_VECTORS\|deepDive\|deepDiveRef\|setDeepDive\|ddIndex\|setDdIndex\|DEEP_DIVE\|allExpsForDD\|ddAutoAdvance\|clusterLoading\|setClusterLoading\|clusterError\|setClusterError\|CLUSTERING" src/flows/ChooseQuestsFlow.jsx
```

Every match must be removed or replaced. Zero matches = clean.

- [ ] **Step 2: Run build**

```bash
npm run build
```

Fix any import errors, unused variables, or missing references.

- [ ] **Step 3: Manual smoke test**

Open `http://localhost:5173/choose-quests` (or via `/try/onboarding`).

Verify:
1. SELECT shows experiences, "Show me paths" triggers AI suggest call
2. PROJECTS shows project cards, pick/remove and "Add your own" work
3. If kept projects have sub-nodes: PATH_FORMATS shows format chips grouped by project, with experience subheadings
4. If kept projects have NO sub-nodes: PATH_FORMATS is skipped, goes straight to PATHS_REVIEW
5. "Sharpen my paths" calls `mode: 'refine'`, shows REFINING spinner, then PATHS_REVIEW with sharpened paths
6. "Skip, show my paths" calls refine with no format data — still works, paths come through
7. PATHS_REVIEW back button goes to PATH_FORMATS (if formats exist) or PROJECTS (if not)
8. Save creates quests with `career_vector: 'do_it'` and `format_picks` from selections
9. New "Organising events / experiences" node appears in experience game under Bonds

- [ ] **Step 4: Final commit**

```bash
git add -A
git commit -m "chore: clean up dead code from choose quests flow restructure"
```

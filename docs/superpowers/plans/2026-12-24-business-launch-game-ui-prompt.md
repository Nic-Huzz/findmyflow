# Agent Prompt: Wire Business Launch Outputs into the Game UI

**Purpose:** Show the user's business launch pipeline (position → offer → revenue → lead gen → copy) on the game's Home tab as a visual summary card. Each phase shows its status (designed/tested/confirmed/live) with the key output. Tapping a phase shows the detail.

**Prerequisites:**
- Migration `20261224100000_business_launch_outputs.sql` must be applied first
- The `business_launch_outputs` table stores JSONB per phase with status field
- Read the table schema at `supabase/migrations/20261224100000_business_launch_outputs.sql`

---

## What to Build

A "Business Pipeline" card on the **Game Home tab** (`src/components/game/GameHome.jsx`), positioned between the Big Ambition text and the Equalizer. Shows the 5 `/business-launch` phases as a horizontal pipeline with status indicators.

### Visual Design

```
┌─────────────────────────────────────────────┐
│  YOUR BUSINESS PIPELINE                     │
│                                             │
│  Position → Offer → Revenue → Leads → Copy  │
│     ✓         ✓        ○        ○      ·    │
│                                             │
│  "The 6-Week Breathwork Reset"              │
│  $1,500 · Money-back guarantee              │
│  Attraction: Decoy · Channel: Instagram     │
│                                             │
│  [Continue pipeline →]                      │
└─────────────────────────────────────────────┘
```

**States per phase:**
- `·` = not started (dim dot, `var(--text-muted)`)
- `○` = designed (outline circle, `var(--accent-primary)`)
- `✓` = tested or higher (filled check, `var(--accent-gold)`)

**Summary line:** Shows key data from the most recent completed phase:
- If `offer` exists: show `grand_slam_name`, `pricing`, `guarantee`
- If `revenue` exists: show `attraction.type`, `continuity.type`
- If `lead_gen` exists: show `channel`, `lead_magnet.type`
- If nothing exists: show "Start your business pipeline" with CTA

**CTA button:** "Continue pipeline →" — this is informational only in the app. The actual pipeline runs in Claude conversation via MCP. The CTA could link to a deep link or just indicate next phase.

### Data Flow

1. `useAmbitionMilestones.js` already fetches quest data. Add a parallel fetch for `business_launch_outputs` filtered by user_id + selected quest_id.
2. Return the phases array from the hook so GameHome can render it.
3. The component is read-only — no writes. All writes happen through the MCP's `log_progress` → `save_launch_phase` action.

### Implementation Details

**Files to modify:**
- `src/hooks/useAmbitionMilestones.js` — add `business_launch_outputs` fetch
- `src/components/game/GameHome.jsx` — add BusinessPipeline card component
- `src/components/game/GameHome.css` — styles for the pipeline card

**Hook changes (`useAmbitionMilestones.js`):**

The hook already returns: `{ milestones, tasks, locks, quests, loading, loopScores, selectedQuestId, setSelectedQuestId, getActiveMilestones, getTasksForMilestone, getLocksForMilestone, toggleTask, setTierLevel, saveDimensionRatings, refresh }` (line 189-197).

Add a new state `launchOutputs` and fetch it in the `fetchAll` function (line 36), alongside the existing milestones/tasks/locks queries:

```javascript
const [launchOutputs, setLaunchOutputs] = useState([])

// Inside fetchAll, after the milestone fetch:
const { data: lo } = await supabase
  .from('business_launch_outputs')
  .select('quest_id, phase, status, output, updated_at')
  .eq('user_id', userId)
setLaunchOutputs(lo || [])
```

Note: fetch ALL launch outputs for the user (not filtered by quest), since the user may switch quests in the path picker. Filter by `selectedQuestId` in the component, not the query.

Add `launchOutputs` to the return object at line 190:
```javascript
return {
  milestones, tasks, locks, quests, loading, loopScores, launchOutputs,
  // ... rest unchanged
}
```

**Component (`GameHome.jsx`):**

Add a `BusinessPipeline` component. Render it after the Big Ambition section (line 347, `className="game-home-ambition"`) and before the Equalizer (line 367, `className="game-home-equalizer-wrapper"`).

`GameHome` receives `ambition` prop. Access launch outputs via `ambition.launchOutputs`. Filter by selected quest: `ambition.launchOutputs.filter(lo => lo.quest_id === ambition.selectedQuestId)`.

```jsx
const PIPELINE_PHASES = [
  { id: 'position', label: 'Position', short: 'Pos' },
  { id: 'offer', label: 'Offer', short: 'Offer' },
  { id: 'revenue', label: 'Revenue', short: 'Rev' },
  { id: 'lead_gen', label: 'Leads', short: 'Leads' },
  { id: 'copy', label: 'Copy', short: 'Copy' },
]

function BusinessPipeline({ launchOutputs, questId }) {
  // Filter to selected quest
  const questOutputs = (launchOutputs || []).filter(lo => lo.quest_id === questId)
  
  const phaseMap = {}
  for (const lo of questOutputs) {
    phaseMap[lo.phase] = lo
  }
  
  // Build summary from most advanced phase
  const offer = phaseMap.offer?.output
  const revenue = phaseMap.revenue?.output
  const leadGen = phaseMap.lead_gen?.output
  
  const summaryLines = []
  if (offer?.grand_slam_name) summaryLines.push(offer.grand_slam_name)
  if (offer?.pricing) summaryLines.push(`$${offer.pricing}`)
  if (offer?.guarantee) summaryLines.push(offer.guarantee)
  if (revenue?.attraction?.type) summaryLines.push(`Attraction: ${revenue.attraction.type}`)
  if (leadGen?.channel) summaryLines.push(`Channel: ${leadGen.channel}`)
  
  const hasAnyPhase = questOutputs.length > 0
  
  return (
    <div className="game-home-pipeline">
      <div className="game-home-pipeline-title">Your Business Pipeline</div>
      <div className="game-home-pipeline-track">
        {PIPELINE_PHASES.map((phase, i) => {
          const data = phaseMap[phase.id]
          const status = data?.status || 'not_started'
          return (
            <React.Fragment key={phase.id}>
              {i > 0 && <div className="game-home-pipeline-connector" />}
              <div className={`game-home-pipeline-dot ${status}`}>
                {/* status determines the visual */}
              </div>
            </React.Fragment>
          )
        })}
      </div>
      <div className="game-home-pipeline-labels">
        {PIPELINE_PHASES.map(phase => (
          <span key={phase.id} className="game-home-pipeline-label">{phase.short}</span>
        ))}
      </div>
      {summaryLines.length > 0 ? (
        <div className="game-home-pipeline-summary">
          {summaryLines.map((line, i) => (
            <span key={i} className="game-home-pipeline-summary-item">
              {i > 0 && ' · '}{line}
            </span>
          ))}
        </div>
      ) : (
        <div className="game-home-pipeline-empty">
          Start your business pipeline in Claude
        </div>
      )}
    </div>
  )
}
```

**CSS (`GameHome.css`):**

Follow existing patterns. Use CSS custom properties from `src/styles/theme-tokens.css`. Key tokens:
- `var(--bg-surface)` for card background
- `var(--text-muted)` for not_started dots
- `var(--accent-primary)` for designed dots
- `var(--accent-gold)` for tested/confirmed/live dots
- `var(--border-default)` for connectors
- `var(--text-secondary)` for summary text

Scope all selectors under `.game-home-pipeline`.

### What NOT to Build

- No tap-to-expand detail view (V1 is summary only, detail lives in MCP dashboard)
- No write/edit capability (all writes go through MCP `log_progress`)
- No connection to the Sell Out checklist (that's a separate section, not this card)
- No loading of guru skills from the app (that's Claude's job)
- Do NOT add earning band, pricing benchmarks, or career ladder data to this card — those are MCP dashboard data, not game UI data

### Testing

1. Apply the migration: `supabase db push` or apply via dashboard
2. Insert test data:
```sql
INSERT INTO business_launch_outputs (user_id, quest_id, phase, output, status) VALUES
('ebe69854-2ebd-4236-a437-3a362f5e1af4', '209c9633-4976-45a4-a408-7524e6fa1fb4', 'position', 
 '{"froto_from": "Burnt out corporate worker", "froto_to": "Running breathwork retreats in Bali", "category_name": "Experience Creator Events", "pov": "Healing through play, not therapy"}', 
 'designed'),
('ebe69854-2ebd-4236-a437-3a362f5e1af4', '209c9633-4976-45a4-a408-7524e6fa1fb4', 'offer',
 '{"grand_slam_name": "The 6-Week Breathwork Reset", "pricing": 1500, "guarantee": "Complete all sessions or money back", "magic_name": "Breathwork Reset Challenge", "offer_type": "coaching_package"}',
 'designed');
```
3. Open `/game` → Home tab → Vibe Rise Events quest selected → verify pipeline card renders with 2 dots filled

### Conventions (from CLAUDE.md)

- Never hardcode hex colors — use `var(--token)` from `theme-tokens.css`
- CSS scoped to parent: `.game-home-pipeline .dot { }` not `.dot { }`
- No em dashes in user-facing copy
- Write so a 12-year-old would understand
- Bioluminescent dark theme on `/game` route

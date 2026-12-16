# Resume Prompt: Career Game Board — Phone UI Build

Drop this into a new session to continue.

---

## Context

We designed a career game board over 3 days. The game board replaces the current list-based quest board with a visual landscape of "Monopoly Move" gems, inspired by TTT (Tuk Tuk Tournament) where gems on a map give people direction on what action to take.

**Read these first (in this order):**
1. `docs/session-handoff-2026-12-13-career-systems-map.md` — full session handoff (what was built, all decisions, gotchas)
2. Obsidian `Frameworks/Monopoly Move Framework.md` — the 9-step gem creation flow
3. Obsidian `Frameworks/Career Game Board Framework.md` — the TTT parallel
4. Obsidian `Frameworks/Structure vs Emergence - Game Board Design Principle.md` — map shows possibilities, not prescriptions
5. `docs/superpowers/specs/2026-12-14-career-game-board-design-direction.md` — full design direction spec

**The winning prototype:** `public/career-game-board-landscape.html` — open it in a browser to see what we're building toward.

## What to build next

**The phone game board UI.** Turn the landscape demo into a React component that replaces the current quest board.

### Design decisions already made:
- **One quest/life path per screen**, swipe horizontally between paths
- **Portrait orientation** — user at the bottom, gems fan upward like a mountain
- **Tap a gem** → bottom sheet slides up with detail card (revenue breakdown, KPI, distribution, dimensions)
- **No axes, no graphs** — position implies information (close = accessible, far = dream, big = lucrative)
- **Completed gems** glow green with checkmarks, connected by a path line showing the journey
- **Gems are Monopoly Moves** — specific offerings/experiences, not abstract job titles
- **The game board replaces the current list quest board** — this is the new primary view for each quest

### The Monopoly Move creation flow (9 steps):
```
Experience (make it remarkable):
1. "What are you going to do?" → freetext
2. "How is this YOURS?" (Uniqueness) → nudge detail
3. "Would someone film this?" (Shareability) → nudge spectacle
4. "Say it in one breath" (Simplicity) → compress
   → AI generates gem name from answers

Business (measure it, spread it, monetize it):
5. "What number will prove this worked?" → KPI
6. "Where will you share this?" → Distribution
7. "What will you sell?" → Revenue target

Body (gut check):
8. Dimensions → which comfort zone edges (existing WahooCreator)
9. Body prediction → how scared (1-5)
```

### What the current quest board looks like (what you're replacing):
The current UI is a **list of task cards per quest**. `QuestBoardCard.jsx` renders each quest as a vertical card with: quest title, skill tags, dimension radar preview, and a list of tasks (checkboxes). Tasks can be courage challenges (tagged as `groan_challenges`), healing intentions, or plain tasks. The courage tab (`PlayListTab.jsx`) shows active courage challenges with the WahooCreator for creating new ones. It's functional but NOT engaging — it's a to-do list, not a game. The game board replaces this entire view with the landscape of gems.

### Huzz's data shape (for building the React component):
```sql
-- User: ebe69854-2ebd-4236-a437-3a362f5e1af4
-- 4 active quests with current_dimensions and dream_dimensions (JSONB)
SELECT id, label, branch, status, current_dimensions, dream_dimensions FROM quests WHERE user_id = 'ebe69854-...' AND status = 'active';

-- Courage challenges with dimension values
SELECT id, description, status, dimension_values, predicted_difficulty, quest_id, completed_at FROM groan_challenges WHERE user_id = 'ebe69854-...' ORDER BY created_at DESC;

-- Quest completions with aftertaste (the fun/not fun signal)
SELECT quest_id, aftertaste, created_at FROM quest_completions WHERE user_id = 'ebe69854-...';
```

Key tables: `quests` (life paths), `groan_challenges` (courage challenges / Monopoly Moves), `quest_completions` (completion + aftertaste), `nervous_system_checkins` (NS state before/after), `quest_tasks` (plain tasks, may be deprecated by game board).

### Key files to reference:
- Current quest board: `src/components/QuestBoardCard.jsx`, `src/pages/LevelTab.jsx`
- Current WahooCreator: `src/components/WahooCreator.jsx`
- Dome dimensions: `src/data/domeDimensions.js`
- Passion challenge engine: `src/lib/passionChallengeEngine.js`
- Existing courage flow: `src/flows/StrikeDesignFlow.jsx`
- Landscape prototype: `public/career-game-board-landscape.html`
- Gem generation pipeline: `scripts/generate-game-board-gems.py`

### What the gem needs from the database:
- Stored in `groan_challenges` table (existing)
- New fields needed: `gem_name` (AI generated), `kpi_target`, `distribution_plan`, `revenue_target`, `uniqueness_score`, `shareability_score`, `simplicity_score`
- Existing fields used: `dimension_values`, `predicted_difficulty`, `quest_id`, `status`, `completed_at`

### Open design decision: Business question nudges (steps 5-7)

Steps 5-7 need nudges for users who don't know their number. NOT flows. One-question nudges that get to a number in under 10 seconds.

**Step 5 — KPI ("What number will prove this worked?")**
- Quick input: text field + dropdown suggestions (attendance, signups, shares, repeat rate, NPS, revenue)
- Nudge if blank: "Pick the one thing that would make you say 'that worked': How many people showed up? How many signed up for next time? How many shared it? How much money came in?"
- Could anchor to customer acquisition benchmarks (`docs/superpowers/specs/2026-12-16-customer-acquisition-economics-spec.md`)

**Step 6 — Distribution ("Where will you share this?")**
- Quick input: platform picker (Instagram, YouTube, LinkedIn, TikTok, Email, Word of mouth) + expected reach number
- Nudge if blank: "Where do the people you want to reach hang out? Pick ONE platform. How many will see this?"
- NarrativeBuilderFlow (`src/flows/NarrativeBuilderFlow.jsx`) has 3 vehicle types but is too long for per-gem. Extract the core question only.

**Step 7 — Revenue ("What will you sell?")**
- Quick input: dollar amount + "free" button
- Nudge if blank: "What's the offer at the end? Ticket to next event? A product? A service? Nothing yet?" → If something: "Price x expected buyers = ?"
- Could anchor to `experiencePricing.js` (94 experiences, 4 pricing tiers) and IRS/ATO data for realistic ranges
- AccessArchitectureFlow (`src/flows/AccessArchitectureFlow.jsx`) has 5-barrier audit but that's separate from setting a target

**Principle:** Each nudge = ONE question → a number. Not a flow. If they need deeper help, they go to the full flow (NarrativeBuilder, AccessArchitecture) separately from the game board.

### Two boards:
1. **Financial Security Board** — one per user, uses Career Map data (BLS occupations, three-day income). Gems are employed roles.
2. **Passion Path Board** — one per quest, uses experiencePricing + IRS/ATO data. Gems are offerings/experiences. This is the primary build.

### Branch state:
- Key files (landscape HTML, data JSONs, build scripts) are now on **main** — committed as `61e79bbe`
- Full prototype history (all 6 rejected prototypes, iteration commits) remains on `worktree-career-systems-map` branch
- You can start building the React component directly on main or a new feature branch

### The vision in one paragraph:
Every life path gets a visual landscape of Monopoly Moves. The user sees all possibilities at once, from beach discos for 20 friends (close, small, accessible) to headlining a 500-person event (far, large, dream). They pick the gem that pulls them, sharpen it with the U x S x S questions until it's remarkable, attach business metrics, and do it. The completed gems trace a green path showing the journey in hindsight. The game doesn't tell you what career to choose. It lets you play until your career finds you.

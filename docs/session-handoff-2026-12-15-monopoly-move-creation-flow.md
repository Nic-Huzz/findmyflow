# Monopoly Move Creation Flow — Design Brief

**Date:** 2026-12-15
**Purpose:** Design and build the 9-step Monopoly Move creation flow for the game board. This replaces the current WahooCreator as the primary way users create courage challenges.

## What's already built (open these in a browser)

| File | What it is | Open with |
|------|-----------|-----------|
| `public/career-game-board-landscape.html` | **THE game board prototype.** Mountain landscape, gems sized by revenue, positioned by accessibility, real economic breakdowns on hover. This is the visual target for the phone UI. | `open public/career-game-board-landscape.html` (needs `python3 -m http.server 8080` from `public/` for data loading) |
| `public/career-systems-map.html` | 831-occupation career map with 3 zoom levels, filters, search. Standalone 1.3MB. | `open public/career-systems-map.html` (works from file://) |
| `scripts/generate-game-board-gems.py` | Generates experience-gems from dimension gaps + coaching directions + BLS pay data + completed challenges | `python3 scripts/generate-game-board-gems.py` |
| `scripts/build-career-map-data.py` | Processes raw BLS/Census data into unified JSON | `python3 scripts/build-career-map-data.py` |
| `public/data/career-map-data.json` | 831 occupations, 7,963 cross-tab rows, 20 industries (1.3MB) | JSON, consumed by HTML files |
| `public/data/huzz-gems.json` | 49 generated + 20 completed gems for user Huzz | JSON, consumed by game board |
| `public/data/career-map-manual.json` | 12 RBT branch mappings, 22 families, 20 industries in plain English | JSON |

**5 rejected prototypes** are on branch `worktree-career-systems-map` only (radar, XY scatter, Fun x Brave, Self-Actualisation, branching paths). Don't look at them. See dead ends section in `docs/session-handoff-2026-12-13-career-systems-map.md` for why each was rejected.

## Context

Read these for the broader game board context:
- `docs/session-handoff-2026-12-13-career-systems-map-resume-prompt.md` — the game board design and phone UI decisions
- `docs/session-handoff-2026-12-13-career-systems-map.md` — full session handoff with all decisions and dead ends
- Obsidian `Frameworks/Monopoly Move Framework.md` — the full framework
- `src/components/WahooCreator.jsx` — the CURRENT creation flow being replaced/extended

## What is a Monopoly Move?

Every gem on the game board is a Monopoly Move. It's a courage challenge that builds your personal monopoly. Some are small (beach disco for 20 friends). Some are massive (headline your own 500-person event). Each one makes you more known for your thing.

## The 9-Step Flow

```
EXPERIENCE (make it remarkable):
1. "What are you going to do?" → freetext
2. "How is this YOURS?" (Uniqueness) → nudge to add detail
3. "Would someone film this?" (Shareability) → nudge spectacle
4. "Say it in one breath" (Simplicity) → compress
   → AI generates gem name from answers 1-4

BUSINESS (measure it, spread it, monetize it):
5. "What number will prove this worked?" → KPI
6. "Where will you share this?" → Distribution
7. "What will you sell?" → Revenue target

BODY (gut check before it becomes real):
8. Dimensions → which comfort zone edges
9. Body prediction → how scared (1-5)
```

## Steps 1-4: The Experience (U x S x S Sharpening)

These questions aren't scoring. They're UPGRADING. Each one extracts detail that transforms a generic action into a remarkable one.

**Step 1: "What are you going to do?"**
- Freetext input
- Placeholder: "Describe the thing you're going to do this week"
- This is often generic: "Speech at my event", "Host a workshop", "Post on Instagram"

**Step 2: "How is this YOURS?" (Uniqueness)**
- The user rates 1-5: "How many others do this thing THIS way?"
- Scale:
  - 1: "Everyone does this exact thing"
  - 2: "Common, with a small twist"
  - 3: "Noticeably different from the norm"
  - 4: "Very few people do it this way"
  - 5: "Nobody else does this"
- **If rated 1-2, nudge:** "What would make this different from anyone else doing the same thing? Add one specific detail that's uniquely YOU."
- The user then edits their Step 1 answer with the detail
- Example: "Speech at my event" → user rates 2 → nudge → updates to "Stop the music mid-party and make 100 people breathe with their eyes closed while I share why I quit VC"

**Step 3: "Would someone film this?" (Shareability)**
- Rate 1-5: "If a stranger saw this, would they tell a friend?"
- Scale:
  - 1: "Nobody would mention it"
  - 2: "They might say 'oh that was nice'"
  - 3: "They'd tell one friend about it"
  - 4: "They'd post about it on social media"
  - 5: "They'd film it without being asked"
- **If rated 1-2, nudge:** "Can you make it bolder, weirder, or more visual? What would make someone pull out their phone?"

**Step 4: "Say it in one breath" (Simplicity)**
- Rate 1-5: "Could a stranger get it in under 10 seconds?"
- Scale:
  - 1: "It takes 5 minutes to explain"
  - 2: "Takes a paragraph"
  - 3: "Takes two sentences"
  - 4: "One sentence"
  - 5: "Five words or less"
- **If rated 1-2, nudge:** "Strip it to the one line someone would text a friend. If you can't compress it, it needs to be simpler."

**After Step 4: AI Gem Name Generation**
- Take the user's (possibly updated) description from Step 1 + the detail added from Steps 2-4
- AI generates a punchy gem name (action verb, specific, under 15 words)
- User can edit the generated name
- Example output: "Stop the music and make 100 strangers breathe together"

## Steps 5-7: The Business (KPI, Distribution, Revenue)

Always shown. Even at stage 1. The answers grow as the user grows, but the QUESTIONS train the mindset from day one.

**Step 5: "What number will prove this worked?" (KPI)**
- Text input field
- Dropdown suggestions to help them think: Attendance, Signups for next time, Social shares, Repeat visitors, Revenue, Net Promoter Score, Other
- Nudge if blank or they hesitate: "Pick the ONE thing that would make you say 'that worked.' How many people showed up? How many signed up for next time? How many shared it? How much money came in?"
- Example answers: "30 people attend", "10 email signups", "5 Instagram stories by attendees", "$750 revenue"
- Could anchor to customer acquisition benchmarks if data is wired (see `docs/superpowers/specs/2026-12-16-customer-acquisition-economics-spec.md`)
- Valid answer: any specific number. "3 friends say they loved it" is fine for early stages.

**Step 6: "Where will you share this?" (Distribution)**
- Platform picker (multi-select): Instagram, YouTube, TikTok, LinkedIn, Email newsletter, Word of mouth, Podcast, Other
- Number field: "Expected reach" (how many people will see this content)
- Nudge if blank: "Where do the people you want to reach actually hang out? Pick ONE platform. How many of your followers or subscribers will see this?"
- Reference data: NarrativeBuilderFlow (`src/flows/NarrativeBuilderFlow.jsx`) has 3 vehicle types (Results, Medium, Action) — extract the core question, not the full flow
- Valid answer: "Instagram, 200 reach" is fine for early stages. "Nothing, I won't share it" is also valid but gets a gentle nudge: "Even a photo on your story counts. The move happened, let people know."

**Step 7: "What will you sell?" (Revenue Target)**
- Quick buttons: "Free (no offer)", "Tickets", "Product/Service", "Subscription", "Other"
- If not "Free": price field + expected buyers field → auto-calculates revenue target
- Nudge if unsure about price: "What would you charge if you HAD to? Start with that number. You can change it."
- Reference data: `src/data/experiencePricing.js` has 94 experiences with 4 pricing tiers (employed, per_session, group_program, workshop_retreat). Could show: "People in your space typically charge $X-Y per session"
- Reference data: IRS/ATO sole prop data (`src/data/soiSolePropData.json`, `src/data/atoSolePropData.json`) for realistic earnings ranges
- Valid answer: "$0, free" trains the same muscle as "$3,000 from 100 tickets"

**Principle for all 3:** Each nudge = ONE question that gets to a number in under 10 seconds. Not a flow. If they need deeper help, they go to the full flow (NarrativeBuilder, AccessArchitecture) separately.

## Steps 8-9: The Body (existing WahooCreator)

These are the EXISTING steps from WahooCreator. Keep them as-is.

**Step 8: Dimensions**
- 8 selectable dimensions from `src/data/domeDimensions.js`: People, Money, Vulnerability, Stakes, Rarity, Identity, Context, Business Commitment
- User taps which dimensions this move pushes
- Drill-in level picker for each selected dimension
- Gap nudge showing top growth areas from their quest's current vs dream dimensions
- See `src/components/WahooCreator.jsx` step "dimensions" for the exact current implementation

**Step 9: Body Prediction**
- 5-point scale tied to bodily sensations:
  - 1: Relaxed (I could do this in my sleep)
  - 2: Alert (slight butterflies)
  - 3: Butterflies (noticeably nervous)
  - 4: Racing (heart pounding, sweaty palms)
  - 5: Frozen (I might not do it)
- This maps to `predicted_difficulty` in the database
- See `src/components/WahooCreator.jsx` step "body" for exact implementation

## Worked Example: Huzz creating a Monopoly Move

```
Step 1: "What are you going to do?"
→ "Speech at my Vibe Rise event"

Step 2: Uniqueness — "How is this YOURS?" → rates 2/5
   Nudge: "What would make this different from anyone else?"
→ Updates to: "Stop the music mid-party, get 100 people 
   to close their eyes, tell them why I quit VC while 
   they breathe together"
→ Re-rates: 4/5

Step 3: Shareability — "Would someone film this?" → 5/5
   "Stopping the music mid-party = phones come out"

Step 4: Simplicity — "Say it in one breath" → 4/5
   "He stopped the music and made 100 people breathe"

→ AI generates gem name: "Stop the music and make 
   100 strangers breathe together"
→ Huzz edits to: "Stop the music and make 100 strangers 
   breathe with their eyes closed"

Step 5: KPI → picks "Attendance" from dropdown, types "80"
   (his events usually get 50-60, 80 would be a push)

Step 6: Distribution → picks "Instagram", reach: "500"
   (his following is ~1,200, expects 40% to see the story)

Step 7: Revenue → picks "Tickets", $30 x 80 = "$2,400"

Step 8: Dimensions → taps: People (level 5: 100 people), 
   Vulnerability (level 5: nothing to hide behind), 
   Stakes (level 3: real consequences)

Step 9: Body prediction → 3/5 (butterflies)

→ Gem appears on game board:
   Name: "Stop the music and make 100 strangers breathe 
         with their eyes closed"
   Size: medium-large ($2,400 revenue target)
   Position: medium distance (pushing People + Stakes)
   Brightness: high (U:4, S:5, S:4)
   Legend on tap: KPI 80 attendance | IG 500 reach | $2,400 target
```

**Total creation time: ~2 minutes.** Steps 2-4 added 30 seconds and transformed "speech at my event" into something people would film and talk about. Steps 5-7 added 20 seconds and attached real business metrics. Steps 8-9 are the existing WahooCreator flow.

**Compare to if they skipped U x S x S:**
Gem name would be: "Speech at my Vibe Rise event"
Nobody films that. Nobody talks about it. The gem is generic. The U x S x S sharpening is what makes the difference.

## What Happens After Creation

The Monopoly Move gem appears on the game board landscape, positioned by:
- **SIZE** = Revenue target (step 7)
- **POSITION** = Comfort zone distance from user's current dimensions (step 8)
- **BRIGHTNESS** = U x S x S sharpness (steps 2-4)
- **HOVER LEGEND** = KPI (step 5), Distribution (step 6), Revenue (step 7), all dimension details

## Post-Completion Flow (unchanged)

When the user completes a Monopoly Move, the existing post-courage flow runs:
1. NS classification (what state is your nervous system in?)
2. Aftertaste ("Do you want to do that again?" — yes / not sure / no)
3. Gap check (predicted vs experienced difficulty)
4. Optional: "Did you hit your KPI?" (compare target to actual)
5. Optional: "Revenue from this?" (compare target to actual)

The gem turns green with a checkmark. The journey path extends.

## Database Changes Needed

Add to `groan_challenges` table:
- `gem_name` TEXT — AI-generated gem name
- `uniqueness_score` SMALLINT (1-5)
- `shareability_score` SMALLINT (1-5)
- `simplicity_score` SMALLINT (1-5)
- `kpi_target` TEXT — the KPI they set
- `kpi_actual` TEXT — filled post-completion
- `distribution_platform` TEXT[] — array of platforms
- `distribution_reach_target` INTEGER — expected reach
- `distribution_reach_actual` INTEGER — filled post-completion
- `revenue_target` INTEGER — cents
- `revenue_actual` INTEGER — filled post-completion

Existing fields used as-is:
- `dimension_values` JSONB
- `predicted_difficulty` SMALLINT (1-5)
- `quest_id` UUID
- `status` TEXT
- `completed_at` TIMESTAMPTZ

## Existing Code to Reference

| File | What to steal |
|------|--------------|
| `src/components/WahooCreator.jsx` | Steps 8-9 (dimensions + body) — keep as-is, integrate into new flow |
| `src/flows/RemarkableFlow.jsx` | The U x S x S scoring UI (ScoreRow component, the nudge-if-low pattern) |
| `src/flows/StrikeDesignFlow.jsx` | Strike type selector, 3-pillar check pattern, outcome selector |
| `src/flows/NarrativeBuilderFlow.jsx` | Vehicle type diagnostics (for Distribution question design) |
| `src/flows/AccessArchitectureFlow.jsx` | 5-barrier audit (for Revenue nudge design) |
| `src/lib/passionChallengeEngine.js` | AI challenge generation (for gem name generation endpoint) |
| `src/data/domeDimensions.js` | 8 dimensions + DIMENSION_COACHING + level scales |
| `src/data/experiencePricing.js` | 94 experiences with pricing tiers (for Revenue nudge anchoring) |
| `supabase/functions/generate-passion-challenge/index.ts` | Existing AI prompt patterns for challenge generation |

## Open Questions for This Session

1. **Should the AI gem name generation be a Supabase edge function or client-side?** The existing `generate-passion-challenge` is an edge function using Claude Haiku. Same pattern?
2. **How does the flow handle editing?** If a user taps an existing gem on the board, can they re-enter the flow and update their answers? Or is creation one-way?
3. **What happens to existing WahooCreator challenges?** Migration: do old challenges get `gem_name` retroactively generated? Or do they stay as legacy format?
4. **Should the U x S x S nudges be blocking or non-blocking?** Currently proposed as nudges (suggestions). Could be gates (can't proceed until score >= 3). Which drives better behavior without killing engagement?

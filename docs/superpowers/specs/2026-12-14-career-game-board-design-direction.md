# Career Game Board — Design Direction

**Date:** 2026-12-14
**Status:** Direction set, needs refinement before implementation
**Builds on:** Career Systems Map POC (`public/career-systems-map.html`), Category Viability Game spec, TTT game mechanics
**Framework:** Obsidian `Frameworks/Career Game Board Framework.md`

## The Shift

The Career Systems Map v1 is a **visualization you look at.** The Career Game Board turns it into a **game you play.** Same data, different relationship. The map shows you the landscape. The game board gives you a reason to move through it.

This is exactly what TTT does for travel. Cambodia is overwhelming without the game. With gems on the map, every location has a purpose, a challenge, and a reward. The career landscape is the same problem: 831 occupations across 20 industries, paralysing without direction. The game board is what turns data into action.

## What Exists Today

### Career Systems Map (built, branch `worktree-career-systems-map`)
- 831 occupations with pay, education gates, three-day income, Open Door Score, AI exposure
- 7,963 occupation-x-industry cross-tab rows
- 20 industries with small business data
- 12 RBT branch mappings (human needs lens)
- Zoomable circle-pack: continents → neighborhoods → street view
- Filters: three-day income (default on), no degree, low AI, laptop, freelance, growing, open doors

### TTT Game Mechanics (proven, shipped)
- Gems on Google Maps with color-coded types and point values
- Challenges at each location
- Team competition + leaderboard
- Live feed of activity
- Quest system for multi-step objectives
- Timer/race format creating urgency

### FindMyFlow Game Systems (built in app)
- Experience Dome: 77 nodes across 12 primal branches (what energizes you)
- Dome of Safety: 8-dimension radar expanding through courage challenges
- Quest Board: life paths with tasks, some tagged as courage challenges
- Interior Scoreboard: Clarity x Action Score
- Courage challenges with NS classification, prediction error, aftertaste
- Weekly review cycle
- RP (Rise Points) progression system

## The Game Board Design

### The Board

Instead of abstract circles (v1), the board is a **landscape of gems** representing occupations. Each gem is an invitation to act.

**Gem properties (from existing data):**

| Property | Source | Visual |
|----------|--------|--------|
| Occupation | `occupations_joined.csv` | Gem label |
| Education gate | `occupationEducation.json` | Gem color: green (walk in), amber (soft gate), red (hard gate) |
| Three-day income viable | Computed | Gold glow/ring |
| Open Door Score | Computed | Gem size |
| Industry | OEWS cross-tab | Region on the board |
| RBT branch | Manual mapping | Alternative grouping |
| AI exposure | CSV | Cool/warm indicator |
| Dome match | User's Experience Dome results | Gem brightness (bright = matches your dome, dim = doesn't) |

**The key difference from v1:** Gems that match your dome profile GLOW. Gems that don't are dim. The board is personalized. You see the whole economy, but YOUR path lights up.

### The Gem Types (borrowing from TTT)

TTT has rubies, emeralds, diamonds with different point values. The career board has:

| Gem Type | What it represents | Color | How you earn it |
|----------|-------------------|-------|-----------------|
| **Explorer** | An occupation you've investigated | Blue | Read the detail card, understand the role |
| **Shadow** | An occupation you've tried or observed | Green | Complete a "shadow" courage challenge (try it for a day) |
| **Earner** | An occupation you've earned money from | Gold | Report actual income from this role |
| **Master** | An occupation you've built a category around | Purple | Category Multiplier > 2x on this path |

This creates a progression: Explore → Shadow → Earn → Master. Same gem, different level. You collect gems by actually engaging with the career landscape, not just reading about it.

### The Courage Challenges (at each gem)

Every occupation-gem has an attached courage challenge. These are generated from the occupation data:

**For green-gate (walk in) occupations:**
- "Shadow: Spend one day watching someone do this job. Report what surprised you."
- "Try: Do the smallest version of this work. Build one website. Teach one class. Fix one thing."
- "Earn: Get paid for this skill, even $50. The first dollar is the hardest."

**For amber-gate (soft gate) occupations:**
- "Research: Talk to someone in this role who doesn't have a degree. How did they get in?"
- "Skill: Complete one course/certification in this area. What did you learn?"
- "Portfolio: Create one piece of work that proves you can do this. Show it to someone who hires for this role."

**For red-gate (hard gate) occupations:**
- "Understand: What's the actual licensing path? How long, how much, what's required?"
- "Adjacent: What green-gate occupation gives you experience in the same industry?"
- "Bridge: Is there a path from an adjacent role into this one over time?"

Each challenge completed = dome expansion + RP + the gem levels up.

### The Personalization Layer (Dome → Board)

This is what makes it a game board instead of a database:

1. User completes Experience Dome (Phase 1 onboarding, already built)
2. Dome results = which primal branches light up (Movement, Healing, Tools, etc.)
3. Career board highlights industries mapped to those branches (RBT mapping, already built)
4. Within those industries, occupations matching the user's dome experiences glow brightest
5. The `domeToSocMapping.js` bridge connects dome nodes → SOC codes → occupation gems
6. Open Door Score further filters: green-gate, growing, three-day-viable gems rise to the top

**The result:** Out of 831 occupations, maybe 30-50 glow brightly for THIS user. Those are their gems. That's their game board. It's not "here are 831 jobs." It's "here are YOUR 47 gems. Which one do you want to explore first?"

### The Map View

**Two options to explore:**

**Option A — Abstract game board (evolve the circle-pack)**
Keep the current circle-pack metaphor but add gem styling, personalization glow, and challenge attachments. Industries are "regions" on an abstract map. Faster to build, stays within the existing POC.

**Option B — Literal map metaphor (like TTT)**
Place occupation-gems on a spatial layout that FEELS like a map, even though it's not geographic. Could use a force-directed graph where proximity = skill overlap, or a treemap where area = employment. Gems scattered across "terrain" like TTT's gems on Google Maps. More immersive, harder to build.

**Option C — Hybrid**
The zoomed-out view is abstract (regions/continents). When you zoom into an industry, the occupations scatter across the space like gems on a local map. Clicking a gem opens the detail card with its courage challenge.

### The Game Loop

```
1. DISCOVER (what energizes you)
   Experience Dome → primal branches identified
   
2. SEE YOUR BOARD (the economy, filtered for you)
   Career Game Board → 30-50 gems glow based on your dome
   Green gems = walk in. Gold glow = 3-day income. Big = high Open Door.
   
3. PICK A GEM (choose what to explore)
   Tap a gem → see the occupation detail + courage challenge
   "Electricians earn $48K on 3 days. 93% don't have a degree.
    Your challenge: shadow an electrician for one day."

4. PLAY (complete the courage challenge)
   Shadow → Try → Earn progression
   Each level expands your dome + earns RP + levels up the gem
   
5. LEARN (what did your body tell you?)
   Post-courage flow: NS classification → aftertaste → gap check
   "Do you want to do that again?" Yes/Not sure/No
   Aftertaste = essence alignment filter (the Groan Zone thesis)
   
6. ADAPT (the board reshapes)
   Completed challenges reveal adjacent gems (new occupations nearby)
   "You liked electrical work. Here are 5 related roles: HVAC, solar installer, building inspector..."
   The board GROWS as you play — new gems appear based on what you've tried
   
7. CONVERGE (find your path)
   After enough gems collected, patterns emerge
   "You've tried 8 roles. Your strongest aftertaste: construction trades.
    Your three-day income sweet spot: $45-55K.
    Your dome expanded most on People and Stakes dimensions.
    Ready to make this a quest?"
   
8. MULTIPLY (Category Game kicks in)
   Quest created → Earning Potential Band shows current vs ceiling
   Category Multiplier shows what's capping you
   Research assignments + Lightning Strikes to break through
```

### Integration Points (what already exists in the codebase)

| Component | Status | Role in Game Board |
|-----------|--------|-------------------|
| Experience Dome (`experienceDomeConfig.js`) | Built | Determines which gems glow |
| Dome-to-SOC bridge (`domeToSocMapping.js`) | Built | Maps dome picks to occupation gems |
| Career Map data (`career-map-data.json`) | Built | The gem database (831 occupations, all metadata) |
| RBT branch mapping (`career-map-manual.json`) | Built | Groups gems by human need |
| Quest Board (`QuestBoardCard.jsx`) | Built | Where gems become life path quests |
| Courage challenges (`groan_challenges` table) | Built | The challenge system gems attach to |
| Dome of Safety (`useSafetyDome.js`) | Built | Expands when challenges completed |
| NS classification (`nervous_system_checkins`) | Built | Post-challenge body feedback |
| Aftertaste system (`quest_completions.aftertaste`) | Built | Essence alignment filter |
| Interior Scoreboard (`scoreUtilities.js`) | Built | Clarity x Action tracking |
| RP system | Built | Points for challenge completion |
| Weekly Review | Built | Reflection + second clock on "not sure" |
| Direction Bridge (`directionEngine.js`) | Built | Skills + Problems + Dome Fuel assembly |
| Category Viability Game | Designed | The earning multiplier layer |

**Almost everything needed already exists.** The game board is primarily a NEW INTERFACE on top of existing systems, not a new system. The main new things are:
1. The gem visualization (career data rendered as collectible gems)
2. The personalization layer (dome results → gem brightness)
3. The auto-generated courage challenges per occupation
4. The gem progression system (Explorer → Shadow → Earner → Master)
5. The board adaptation (new gems appearing based on completed challenges)

## The Map Surface (decided Dec 14)

The game board is NOT a top-down view of the economy. It's a **side-on view of YOUR future, branching outward from today.**

### The Life Paths Visual

```
THE PAST          TODAY          THE FUTURE
                    |
  ╲               |            ╱ ── 🟢 gem ── 🟢 ── 🟢
   ╲              |           ╱ ── 🟢
    ── your ──── ● ─────── ╱ ── 🟢 ── 🟢 gem
       path       |     ╱ ── 🟢
                  |   ╱
                  | ╱ ── 🟡 (dim, less aligned)
                  |
              Fun ──────────────────────
              Not Fun ──────────────────
```

**Left side:** Your past. One path. The choices you already made.

**Center:** Today. A dot marking where you are now. Above the line = Fun (this path energizes you). Below = Not Fun (it drains you).

**Right side:** Your future. Green branches spreading outward. Each branch is a career path populated with occupation-gems from the career data. Branches above the Fun line glow brighter. Branches below are dim.

**How it works:**
1. User scrolls RIGHT into their future
2. Each branch = an industry or occupation cluster, determined by their Experience Dome results
3. Gems sit along branches like TTT gems on a road
4. Branch thickness = employment size / opportunity density
5. Branch brightness = dome alignment (how much this matches what energizes you)
6. Gems glow gold = three-day income viable
7. Gem color = education gate (green walk-in, amber soft, red hard)
8. Completing a courage challenge at a gem → branch thickens (more adjacent occupations revealed)
9. Aftertaste = "not fun" → branch thins and drops below the line
10. Aftertaste = "fun" / "vibe rise" → branch stays above, new gems appear along it

**The vertical axis is simple: Fun / Not Fun.** Not four states. Just two. Above the line = this path energizes you. Below = it doesn't. The game is about discovering which branches are above YOUR line, then following them outward with gems.

**The Experience Dome populates the branches.** Each dome experience maps to industries (via RBT branch mapping) which map to occupations (via OEWS cross-tab). The user's dome answers determine which branches EXIST on their board. No dome picks in Movement? No Transport/Sports branches appear.

**The career data populates the gems.** Each occupation along a branch carries its full data: pay, three-day income, education gate, Open Door Score, AI exposure, self-employment rate. The gem properties come from the 831-occupation dataset we already built.

**The courage challenges are the game.** Each gem has an attached challenge. Completing it = you've explored that occupation. Your aftertaste response (fun / not sure / not fun) determines whether the branch grows or shrinks. After enough gems, patterns emerge and you're ready to commit to a quest.

---

## Sequencing Model: The Radar IS the Map (decided Dec 14)

The gems aren't scattered randomly along a line. Each branch's **Dome of Safety radar IS the map surface** for that path. The user's current dimensions are the explored territory. Gems sit at positions on the radar based on what dimensions they require. Expanding your dome reveals new gems.

### How It Works

Each quest already has `current_dimensions` and `dream_dimensions` across 8 axes:
- People (audience size)
- Money (revenue tier)
- Vulnerability (visibility/exposure)
- Stakes (what's at risk)
- Rarity (how unique)
- Identity (how much it changes you)
- Context (geographic/platform reach)
- Business Commitment (time/resource investment)

Each occupation-gem has implicit dimension requirements derived from its data:
- **People** = typical audience/team size for this role
- **Money** = median wage tier (mapped to 1-10 scale)
- **Vulnerability** = public-facing score (from laptop score, self-employment rate)
- **Stakes** = credential gate + career transfer rate
- **Rarity** = how common the role is (inverse of employment count)
- **Identity** = how much it differs from their current path
- **Context** = remote capability (laptop score)
- **Business Commitment** = self-employment rate + typical experience needed

### The Choose-Your-Own-Adventure Mechanic

The user looks at their quest's radar and sees:
1. **Filled area** = current dimensions (what you've done)
2. **Gems inside the filled area** = "You can do this NOW" (accessible)
3. **Gems just outside** = "Push one dimension to reach this" (next steps)
4. **Gems at the outer ring** = "This is your dream level" (aspirational)

The choice: **which dimension do you push next?** Each direction reveals different gems.

```
Push PEOPLE first (bigger audiences):     Push MONEY first (start charging):
→ Workshop facilitator gem appears         → Charge for workshops gem appears
→ Panel moderator gem appears              → Brand deal outreach gem appears
→ Festival MC gem appears                  → Paid MC gigs gem appears
```

### Why This Works

- **TTT parallel:** In TTT, your physical location determines which gems are "next." Here, your dome dimensions determine which occupation-gems are "next." Same mechanic, different axis.
- **Progressive reveal:** You can't see all gems at once. As you complete courage challenges and expand your dome, new gems appear at the edges.
- **Natural sequencing:** Low-dimension gems first (open mic night, $0, 20 people), high-dimension gems later (keynote speaker, $10K, 5000 people). The progression is built into the data.
- **Aftertaste as navigation:** Complete a challenge, rate the aftertaste. Fun? This dimension's branch of gems grows. Not fun? Those gems dim and the radar suggests a different direction.
- **Everything connects:** Dome of Safety (radar) = map surface. Courage challenges = exploration. Occupation gems = discoveries. Aftertaste = compass. All existing systems, one new interface.

### Data Connections

| System | Role in Sequencing |
|--------|-------------------|
| `domeDimensions.js` | The 8 axes of the radar |
| `quests.current_dimensions` | The filled area (explored territory) |
| `quests.dream_dimensions` | The outer boundary (aspiration) |
| `groan_challenges.dimension_values` | How challenges expand specific dimensions |
| `quest_completions.aftertaste` | Fun/not fun compass for which direction to push |
| `career-map-data.json` | Occupation attributes mapped to dimension requirements |
| `domeToSocMapping.js` | Bridge from dome experiences to SOC occupation codes |

---

## Core Design Principle: Structure vs Emergence (decided Dec 14)

**The map shows possibilities, not prescriptions.**

Too much structure = university pathway ("do step 1, then 2, then 3"). Too much emergence = aimless wandering. TTT holds both: the map shows ALL gems, you can't get them all, your route emerges from play.

**Three layers:**
1. **The Map** (what's possible) = all offerings/experiences visible as gems on the Fun x Brave surface
2. **The Legend** (what it takes) = reverse-engineered numbers on hover (audience needed, cost, revenue, time)
3. **The Path** (what you chose) = completed gems connected in hindsight, the pattern IS your career path

**Gems are specific offerings/experiences, not abstract challenges.** Beach disco for 30 people, venue event for 100, festival slot for 5,000, corporate wellness contract, online course, franchise model. Each with real numbers: revenue, audience required, startup cost, time to first gig.

**No prescribed order.** The user looks at the landscape and picks what PULLS them. The route emerges from gems collected. After 10 gems, the user looks back and sees "oh, I went beach then venue then festival. That's my path."

**The reverse-engineered numbers are the LEGEND, not the MAP.** On hover: "To fill a festival slot you need ~5,000 people to know about you. Right now ~200 people have seen your work. The gap is 4,800." Information, not prescription.

**Pick the NEXT gem based on:**
- What's accessible from where I am now (comfort zone proximity)
- What looks fun (aftertaste prediction / dome alignment)
- What pays enough to keep going (three-day income filter)

See: Obsidian `Frameworks/Structure vs Emergence - Game Board Design Principle.md`

---

## Gem Creation: The Monopoly Move (decided Dec 15)

Every gem on the game board is a **Monopoly Move**. No tiers. One name. Each move builds your personal monopoly.

### The 9-Step Creation Flow

**Experience (make it remarkable):**
1. "What are you going to do?" → freetext
2. "How is this YOURS?" (Uniqueness) → nudge detail
3. "Would someone film this?" (Shareability) → nudge spectacle
4. "Say it in one breath" (Simplicity) → compress
   → AI generates gem name from answers

**Business (measure it, spread it, monetize it):**
5. "What number will prove this worked?" → KPI
6. "Where will you share this?" → Distribution
7. "What will you sell?" → Revenue target

**Body (gut check before it becomes real):**
8. Dimensions → which comfort zone edges (existing WahooCreator)
9. Body prediction → how scared (1-5)

→ Monopoly Move appears on game board

Steps 1-4 SHARPEN the action from generic to remarkable. Steps 5-7 attach business metrics from day one. Steps 8-9 ground it in the body. The U×S×S questions aren't scoring, they're upgrading. Each nudge extracts the detail that makes the action worth talking about and shapes the AI-generated gem name.

All 9 steps always shown. Even stage 1 users answer KPI ("3 friends loved it"), Distribution ("my Instagram story"), and Revenue ("$0, free"). The habit trains the mindset. The numbers grow as the user grows.

### Gem Properties from the 9 Fields

| Field | Gem property on game board |
|-------|---------------------------|
| AI gem name (from steps 1-4) | Label on hover |
| Revenue target (step 7) | Gem SIZE |
| Dimensions (step 8) | Gem POSITION (comfort zone distance) |
| Body prediction (step 9) | Gem COLOR intensity |
| KPI (step 5) | Shown in hover legend |
| Distribution (step 6) | Shown in hover legend |
| U×S×S sharpness | Gem BRIGHTNESS |

See: Obsidian `Frameworks/Monopoly Move Framework.md`

---

## Open Questions

1. **Gem density.** 831 occupations is too many to show at once. TTT Cambodia has ~200 gems. How aggressively do we filter? Only dome-matched gems? Only green-gate + gold-glow? Or show all dimly with matches bright?

2. **Challenge generation.** TTT challenges are hand-crafted per location. 831 auto-generated challenges risk feeling generic. Can AI make them specific enough? "Shadow an electrician" is good. "Shadow someone in SOC 47-2111" is not.

3. **Geographic layer.** TTT gems are on REAL places you physically go. Career gems are abstract. Does the board lose the magic without physical grounding? Or is the "game board" metaphor strong enough? Could we add geographic data later (which cities have the most electricians)?

4. **Multiplayer/social.** TTT is team-based. Is the career board solo or social? "My friend collected 12 gems this month, I collected 8." Could create healthy competition. But career exploration is personal. Tension to resolve.

5. **When does the board appear?** After Experience Dome? After choosing quests? As a standalone exploration tool? The earlier it appears, the more it shapes the journey. But too early and it's overwhelming.

6. **Mobile-first?** TTT is a mobile app. The career POC is a desktop HTML file. The game board mechanic is inherently mobile (tap gems, quick challenges, on-the-go exploration). Should this be a React route in the Vibe Rise app from the start?

## The One-Line Pitch

**"University is one $252K quest with one gem at the end. The Career Game Board is hundreds of gems you collect through play, each one teaching you something about yourself and the world. The game doesn't tell you what career to choose. It lets you play until your career finds you."**

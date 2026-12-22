# "That's Flow" Design Brief

*Inspired by Charlie Rocket's Identity Shifting Masterclass. Mapped to FindMyFlow app + book.*

---

## The Unlock Sequence (Full Journey in FMF Language)

```
1. The Acorn → Name who you're becoming
   (Essence Mirror → Hero Name → "Old you is gone")

2. The Golden Circle → Shift from "want" to "am"
   (Dome ratings + Protective Voice + Identity Declaration as one visual)

3. That's Flow → Stay in the game daily
   (Micro-logging flow moments + resistance reframe + ease signal)

4. The 62 → Never judge before escape velocity
   (Rep counter on quests + pin action tracker + Protective Voice intercept)

5. The Domino → Focus on the one thing that matters
   (Pin Action identified in onboarding call → flagged in app → 62 tracker applied)
```

---

## A. Essence Mirror — Separation Beat (1 screen)

**What:** After hero name reveal, add one screen:

> *"[Old name] had history. [Hero Name] has none. Everything that happened to you — that was someone else's story. What [Hero Name] does next is the only chapter that matters."*

**Implementation:** One new step in `EssenceMirrorFlow.jsx`. No new data model. Narrative text that uses the already-generated hero name. Place it after archetype reveal, before hero profile save.

---

## B. Golden Circle View (new visualization)

**What:** Concentric circle diagram showing three layers:
- **Outer ring:** Top Vibe Rise experiences (from dome ratings)
- **Middle ring:** Active protective voice + `buts[]` (already on quests)
- **Inner ring:** `identity_declaration` (already on quests)

**Where:** Mirror page (`/mirror`) AND quest creation flow.

**Quest creation reframe:** When the flow asks for `identity_declaration`, show the Golden Circle and say:

> *"Most people stop at 'I want to.' The ones who make it say 'I am.' What's your 'I am'?"*

**Data:** All fields already exist. This is purely a visualization + copy change.

**Why it matters:** The app builds all three layers but never shows the user the relationship between them as a single visual. The user doesn't see: "You WANT dance (outer), but your Perfectionist says 'I'm not ready' (middle), and you haven't declared 'I AM a dancer' (inner)." The `buts[]` array on quests is literally Charlie's middle ring — it already captures "But I'm overweight... But I'm not like those people." The data model is there. The visualization connecting all three layers isn't.

---

## C. "That's Flow" Micro-Logging

**What:** Single-tap interaction (FAB or widget) to log "That's Flow" moments throughout the day. No form — just tap, optionally add one line.

**Feeds:** Action Score (currently only counts courage challenges). These moments count as aligned action evidence.

**New data:** `flow_moments` table: `id, user_id, note (optional text), created_at`

**The reframe (from Charlie's Winning Streak):**

| Charlie's Frame | FMF Frame |
|---|---|
| "I'm on a winning streak" | "That's flow" / "I'm in flow" |
| Coffee for $2? Winning. | Small joy noticed? That's flow. |
| Bad parking spot? More steps = winning. | Resistance? Positive redirection. The dome is recalibrating. |
| Brain tumor? Nike will want my story. | Protective voice showed up? That's the edge of your dome expanding. |
| Find all reasons I'm a winner | Find all evidence I'm in flow |

---

## D. Resistance Reframe in Post-Completion Flow ✅ BUILT

**What:** Language changes in `GroanCompletionModal.jsx`:

**When `experienced > predicted` (harder than expected):**
> *"The fact that it was harder means you went further than your dome knew you could. That's not a loss. That's your edge expanding."*

**When `aftertaste = "no"` (don't want to do it again):**
> *"That's not failure. That's redirection. Your body is saying: not this path. The flow is somewhere else."*

**When `aftertaste = "yes"` AND `experienced < predicted` (easier than expected):**
> *"This was easier than you thought. That's your flow. When it's yours, it's easy."*

**Implementation (Dec 22, 2026):** Gold italic reframe text on screen 3 (voice check) of `GroanCompletionModal.jsx`, shown after aftertaste selection. Reads `challenge.experienced_difficulty` and `challenge.predicted_difficulty` (or `preaction_difficulty`) to determine gap direction. CSS class `.gcm-reframe` with dark theme override.

---

## E. Law of 62 Counter Component ✅ BUILT (Map)

**What:** Progress bar showing completed monopoly moves per quest toward 62 reps.

**Built in ONE place so far:**

1. **✅ Map page** (`GameMap.jsx`) — gold progress bar at bottom of `/game/map`. Counts completed moves for the selected quest. Shows `X/62` with phase-appropriate copy:
   - 0-19: "No judging yet"
   - 20-39: "Gravity is still pulling"
   - 40-61: "Almost weightless"
   - 62+: "Escape velocity reached"

**Still to build:**

2. **Pin Action reps** — count of reps on the specific pin action task. "You're at mile 23. Gravity is still pulling. Keep going." Requires `is_pin_action: true` flag on `quest_tasks` (set during second onboarding call).

**Deferred visual:** Rocket climbing vertically. Currently a horizontal gold progress bar (simpler, fits the map layout). Rocket visual can be added later.

**Integration with Protective Voices (not yet built):** When count < 20 and user seems to be quitting/stalling:
> *"That's your [Guard name]. They always show up early. [62-count] more reps and then we'll talk."*

**Pin Action flow itself:** Happens in second onboarding call (guided by Huzz, not automated in app). The app captures the result — which task is flagged as `is_pin_action: true` on `quest_tasks`.

**Charlie's proof:** Drake released 62 songs before his first hit. Charlie released 62 songs with his first group → top 20 record, $2M bidding war. 62 runs before Ironman. 62 bike rides. Harvard habit research: ~62 days to form a habit. 62 miles to escape Earth's gravity.

---

## F. "That's Flow" Challenge — Lead Magnet Spec

**The Concept:** A 7-day challenge where participants notice and declare "That's Flow" moments throughout their day. Reframe everything through the lens of ease vs resistance.

**How it works:**

| Day | Concept Tested | Prompt |
|---|---|---|
| 1 | The Invisible Ceiling | What's the thing you want but your body won't let you do? |
| 2 | The Five Guards | Which of the five guards runs your life? |
| 3 | The Groan Zone | Do one thing that's scary AND exciting |
| 4 | That's Flow | Log every "That's Flow" moment — ease = flow, resistance = redirection |
| 5 | The Morning-After Question | Yesterday's groan — do you want to do that again? |
| 6 | The Four Fires | Which of your four fires is dark? |
| 7 | The "I Am" | Declare your "I Am" (not "I want to") |

**The viral mechanic:**
- Participants post daily with #ThatsFlow
- Each day uses a named concept from the book (testing which concepts hit)
- The app is the full version — 7-day challenge is the taste
- Day 3 (Groan Zone) is the content explosion moment — people sharing their scary-AND-exciting thing = emotional gold

**Lead magnet funnel:**
- IG bench videos test one concept per video (your Law of 62 — commit to 62 bench videos before judging)
- When a concept hits, turn it into the 7-day challenge
- Challenge participants get invited to the app
- App has the full system (Dome, 62 tracker, Pin Action, Golden Circle)

---

## G. Named Concepts — Book + Bench Video Testing List

Each concept below is one bench video. 62 videos, one concept per video, following the Law of 62 before judging which ones hit. The ones that resonate become book chapters.

### Part 1: The Crack — "What happened to you?"

| # | Concept Name | One-line hook | Famous proof |
|---|---|---|---|
| 1 | **The 14,000 Hours** | School gave you 14,000 hours of suppression training | Einstein dropped out. Lady Gaga was "too much." Branson was "stupid." |
| 2 | **The Emotional Splinter** | A moment so small it changed how you showed up for 14 years | Ed Sheeran hid behind guitar. Brené Brown almost quit research. |
| 3 | **The Five Guards** | Five personas saving your life at 12, destroying it at 30 | Beyoncé created Sasha Fierce to bypass her Perfectionist. Musk = Controller. |
| 4 | **The Operating System** | You're running on software installed by other people | Oprah ran Achievement=Love for decades. Will Smith ran Perform-or-Punish. |

### Part 2: The Flood — "I know everything but can't move"

| # | Concept Name | One-line hook | Famous proof |
|---|---|---|---|
| 5 | **The Knowledge Wall** | Your bookshelf is full. Your body is empty. | Elizabeth Gilbert knew for years before Eat Pray Love. Knowing ≠ moving. |
| 6 | **The Compass (EAR)** | Internal resistance = push harder. External resistance = wrong door. | Steve Jobs: "You can't connect the dots looking forward." Oprah: "First in whispers." |
| 7 | **The Groan Zone** | If it's scary AND exciting — that's the one | Jerry Seinfeld terrified of stand-up AND couldn't stop. Sara Blakely's billion-dollar groan. |

### Part 3: The Diagonal — "Action from essence"

| # | Concept Name | One-line hook | Famous proof |
|---|---|---|---|
| 8 | **The Invisible Ceiling** | The glass ceiling isn't at work. It's in your nervous system. | Conor McGregor expanded every dome dimension BEFORE the fight. |
| 9 | **The Morning-After Question** | Stop asking "is this my passion?" Start asking "do I want to do that again?" | Phil Knight tried accounting (no). Sold shoes (YES). Built Nike. |
| 10 | **The Four Fires** | You don't need purpose. You need four fires. One of yours is dark. | Simone Biles withdrew when all four went dark. Returned when they re-lit. |
| 11 | **The Flow Formula** | Flow = Action × Self-Knowledge. Zero on either side = zero. | Gary Vee = massive action, low self-knowledge early. Eckhart Tolle = opposite. |
| 12 | **The Map** | There are four zones. Most people are in the wrong one. | Early Zuckerberg = Misguided (high action, low self-knowledge). |
| 13 | **The Gap** | The gap between how scared you were and how easy it actually was — that IS your growth. | David Goggins: "You're only at 40%." |
| 14 | **Surface Area for Magic** | The luckiest people aren't lucky. They just have more surface area. | McConaughey's "Greenlights." Steve Jobs' calligraphy class → Mac typography. |
| 15 | **The Unlock Sequence** | Your expression got locked up. Life is about unlocking your flow again. | The meta concept. The book thesis. Test this one first. |

---

## H. Decisions Still Open

1. **"That's Flow" vs "The Unlock" as meta concept name** — test both in bench videos
2. **Bench video format** — sitting on bench like Charlie, or at Vibe Rise events, or at the studio? Test all three.
3. **Which concepts become the 7-day challenge days** — let the bench video data decide (top 7 by engagement become the 7 days)
4. **Book title** — "Find Your Flow" is the working title. "The Unlock" could replace it. Let the content decide.
5. **62 tracker visual** — ~~rocket vs progress bar vs domino chain. User test.~~ Progress bar shipped on map (Dec 22). Rocket visual deferred.

---

## I. Additional Features Built (Dec 21-22, 2026)

**Map Progress Overlay:** Stats icon button in map header opens full-screen slide-up overlay containing ProgressTab in `gameMode`. Shows: Journey Quadrant Map, Zone Cal, Aliveness baseline + check-in, Observations, Voice patterns, Your Paths (PerQuestRadar). Hides: Hero Card, Essence Card, Onboarding banner, Evidence feed, Income card, Setup checklist.

**Quest Picker on Quests Tab:** Dropdown button above per-path milestones showing selected quest name. Tap to switch quests. Shares `ambition.selectedQuestId` with Home tab equalizer bars.

---

*Source: Charlie Rocket "Identity Shifting Masterclass" podcast (You Choose with Billy Garton Jr. #024) + FindMyFlow app codebase + Obsidian vault IP inventory. Created 2026-12-20. Updated 2026-12-22.*

# Next Session: Merged Onboarding — Execute Plans + Career Ladder Research

**Read the spec first:** `docs/superpowers/specs/2026-12-22-merged-onboarding-spec.md` — this is the binding authority. Plans argue from it. Conflicts resolve against the spec.

## Design-Build Loop Stage Tracker

```
1. Design Brief ✅ (brainstorming)
2. Improve Brief ✅ (evidence-gated improvements)
3. Evidence Gate ✅ (passed)
4. Implementation Plans ✅ (3 plans written: A, B, C)
5. Gun to Head #1 ✅ (structural review — cross-plan dependencies checked)
6. Gun to Head #2 ✅ (execution review — data flow, migrations, interfaces)
7. Evidence Gate ✅ (passed — 4 improvements applied, 2 deferred)
8. Execute ← YOU ARE HERE (use superpowers:subagent-driven-development)
9. QA + Improve (use check skill after execution)
10. Ship (use ship skill)
```

## Git Safety

**14+ uncommitted modified files exist on `feat/ambition-game` from prior sessions.** These are NOT part of this plan. When committing plan work:
- Commit only files touched by the specific task
- Never `git add .` or `git add -A`
- Never revert or checkout files you didn't modify
- If in doubt, `git diff <file>` before staging

## Context

On Dec 22, 2026 we ran Option 3 research across 3 career types (Yoga Instructor, Freelance Copywriter, Event Producer). Found 55+ real people mapped to specific ladder rungs with names, URLs, pricing, backstory. All publicly scrapable with high confidence.

## What We Learned

**The Four Career Ladders** (original IP, Obsidian: `Frameworks/Four Career Ladders.md`):
- Experience: Employed → Per Session → Coaching Package → Group Program → Content → Membership → Certification
- Service: Employed → Freelance Project → Retainer → Productized → Content → Digital Product → Agency
- Creator: Content → Digital Product → Coaching Package → Membership → Certification
- Event: Employed → Ticketed Event → Venue Residency → Content → Membership → Certification

**The breakpoint pattern** — every ladder has ONE rung where revenue breaks from linear to scalable:
- Service: Retainer → Productized (stop selling hours, start selling outcomes)
- Experience: Per Session → Content (stop trading classes, start building audience)
- Event: Own Events → Venue Residency (stop renting, start owning the brand/space)

**Research files in Obsidian:**
- `Business/Career Ladder Research - Freelance Copywriter.md`
- `Business/Career Ladder Research - Yoga Instructor.md`
- `Business/Career Ladder Research - Event Producer.md`

## The Breakpoint Per Ladder (most actionable finding)

| Ladder | Breakpoint Rung | What Changes | Why |
|---|---|---|---|
| **Service** | Retainer → Productized | Stop selling hours, start selling outcomes | Fixed price = you earn more without working more |
| **Experience** | Per Session → Content | Stop trading classes, start building audience | Audience is the leverage that unlocks membership + certification |
| **Creator** | Content → Digital Product | Stop giving everything free, start packaging | First recurring revenue that doesn't require your presence |
| **Event** | Own Events → Venue Residency | Stop renting, start owning the brand/space | The venue relationship IS the moat. Revenue jumps from $3-17K/mo to $50-250K+/mo |

## Why This Matters (the numbers)

| Career | IRS Self-Employed Avg | Top of Ladder | Gap |
|---|---|---|---|
| Yoga Instructor | $7,865/yr | Adriene Mishler ~$47M/yr (Rung 5 membership) | 5,976x |
| Freelance Copywriter | $20,800/yr | Chase Dimond $2-5M/yr (Rung 6 agency) | 100-240x |
| Event Producer | $7,865/yr | House of Yes $2-5M/yr (Rung 2 venue) | 254-636x |

The average is Rung 0-1. The top is Rung 4-6. The ladder IS the gap. Showing users where they are and what's next is the entire value.

## Already Done (don't repeat)

- 3 careers fully researched: Yoga Instructor, Freelance Copywriter, Event Producer (Obsidian Business/ folder)
- 4 ladder types identified and mapped: Experience, Service, Creator, Event (`Frameworks/Four Career Ladders.md`)
- All 44 careers assigned to a ladder type in Plan A (`src/data/careerLadders.js`)
- Time-to-first-dollar formula designed (spec section 8.1)

## What This Session Should Cover

### 1. Scale to All 44 Careers
We tested 3. There are 44 careers in `src/data/career_paths.json`. Prioritise the "gold" and "gold_local" monetisation quadrant careers first (fastest to earn, most likely user picks). These are:

**Gold quadrant (high demand, low barrier, remote + AI-accelerated):** Freelance Web Developer, Freelance Copywriter, Graphic Designer, UX/UI Designer, Data Analyst, Video Editor, Online Tutor, Virtual Bookkeeper, Social Media Manager, Music Producer

**Gold_local (high demand, low barrier, needs physical presence):** Personal Trainer, Yoga Instructor, Dance Instructor, Massage Therapist, Event Producer, Tour Guide, Photographer

That's 17 careers. 3 done. 14 to scrape. Each needs 2-3 real people per rung.

### 2. Feed Into the Game
The Ambition Game spec has Get Paid milestone tier tracks. The ladder research gives us REAL examples at each tier. How does this data show up in the game?
- Quest tasks per rung: "Here's what people at Rung 2 did to get to Rung 3"
- Aspiration cards: show the person one rung ahead as inspiration
- The breakpoint: highlight the specific rung that changes everything for their ladder type

### 3. Acquisition Funnels Per Rung
From the Dec 22 session: "how acquisition funnels feed quest task recommendations per ladder rung." The Guru Stack has sales/marketing skills. Each rung has a natural acquisition method:
- Rung 0: Job boards, studio walk-ins, word of mouth
- Rung 1: Local community, venue partnerships, social proof
- Rung 2: Referrals, content, inbound reputation
- Rung 3+: Content flywheel, paid ads, partnerships

Map Guru Stack skills to rungs. The game says "you're here." The skills help you DO what this rung requires.

### 4. Content Opportunity
"We analysed the top 20 people in 44 careers and mapped exactly how they make money." This is:
- Carousel series: "The 4 Ladders to Making Money Doing What You Love"
- Video: "Stop following the wrong business advice" (advice for one ladder fails on another)
- Thread: "I analysed 55 people across 3 careers and found the same pattern"
- Lead magnet: "Which ladder are you on?" quiz → feeds into app onboarding

### 5. The Agency Model (Option 1)
We parked this earlier. With ladder research done, revisit: does Huzz run an agency at Rung 1-2 that distributes client work to users? The research shows what clients need at each rung. The agency could be the bridge.

## Key Files
- Spec: `docs/superpowers/specs/2026-12-22-merged-onboarding-spec.md`
- Game spec: `docs/superpowers/specs/2026-12-19-ambition-game-design.md`
- Career data: `src/data/career_paths.json` (44 careers)
- Ladder data: `src/data/careerLadders.js` (4 types, to be built in Plan A)
- Insight: `Obsidian: Insights/Self-Employed Averages Are Misleading for Career Guidance.md`
- Framework: `Obsidian: Frameworks/Four Career Ladders.md`

## PRIORITY 1: Execute Implementation Plans

Three plans are written, reviewed (Gun to Head #1 + #2 passed), and ready for execution. **No tasks have been dispatched yet.**

**Execution order:** Plan A first (data layer dependency), then B and C in parallel.

| Plan | File | Tasks | What it builds |
|---|---|---|---|
| **A** | `docs/superpowers/plans/2026-12-22-merged-onboarding-plan-a.md` | 8 | DB migration, remove DreamLocation from ChooseQuests, skip Suppression L2, skip Economics Screen, precursor on path picker, timeToFirstDollar.js, careerLadders.js, enrich EarningPreviewCard |
| **B** | `docs/superpowers/plans/2026-12-22-merged-onboarding-plan-b.md` | 9 | Meditation recording screen, Wake Lock + streaming MediaRecorder, Deepgram live, Supabase Storage chunks, facilitator confidence indicator, transcript splitter, parallel extraction pipeline, game data merge |
| **C** | `docs/superpowers/plans/2026-12-22-merged-onboarding-plan-c.md` | 10 | PlaceFlow, DimensionPicker, FrequencyPicker, MoneyMaking, CommitScreen, Avatar + persona rename, GoldenCircle, Download screen, 62 Tracker, VoiceStemFlow wiring |

**Use:** `superpowers:subagent-driven-development` to execute. Fresh subagent per task, review between tasks.

**SDD workspace already exists:** `.superpowers/sdd/2026-12-22-merged-onboarding-plan-a/progress.md` has the pre-flight scan completed. No execution log entries yet. Resume from Task 1.

**Branch:** `feat/ambition-game` (current HEAD: `4e850c8f`)

**Cross-plan notes:**
- Plan A creates quest columns + careerLadders.js. Plans B and C depend on these.
- Plan B's quest column migration overlaps with Plan A — if Plan A runs first, Plan B's `IF NOT EXISTS` is a no-op.
- Plan C falls back gracefully if Plan A's careerLadders.js isn't done yet (uses universal ladder).

## Also Check
- Suppression Layer 1 stem review (noted in memory: `project_onboarding_merge_notes.md`)
- Career ladder type assignment verification (Plan A Task 7 maps all 44 careers — verify against research)

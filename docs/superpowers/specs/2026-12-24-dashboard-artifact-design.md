# Co-Pilot Artifact Design

**Date:** 2026-12-24
**Status:** Design in progress
**Purpose:** Visual Claude Doc artifact that acts as an AI co-pilot — not a reporting dashboard. Shows the gap between where you are and the life you want, what's blocking you, and what to do next.

---

## Core Principle

The user wants one thing: **get paid doing what they love, living where they want, as fast as possible.**

The co-pilot's job is to show the gap, name the block, and give the move. Every time they open Claude, the artifact updates to reflect where they are RIGHT NOW and what stands between them and that life.

One persistent Claude Doc per user. Updated each session. Not a report to read. A coach that sees everything.

---

## The Three Questions (priority order)

```
1. THE GAP   — where you are vs where you want to be
2. THE BLOCK — what's stopping you right now  
3. THE MOVE  — what to do about it
```

That's it. Everything else is supporting evidence for these three.

---

## The Artifact

```
┌──────────────────────────────────────────────────────┐
│                                                      │
│  THE LIFE YOU DESCRIBED                              │
│  "Run retreats across Southeast Asia that change     │
│   how people breathe"                                │
│                                                      │
│  GET PAID        $1,200/mo → $5,000/mo               │
│  ████░░░░░░░░░░  24% there                           │
│                                                      │
│  MASTER IT       3 sessions → 50 sessions            │
│  ██░░░░░░░░░░░░  6% there                            │
│                                                      │
│  LIVE THERE      Trial week → Based in Bali          │
│  █░░░░░░░░░░░░░  Afford: yes ($2.1K/mo threshold)   │
│                                                      │
├──────────────────────────────────────────────────────┤
│                                                      │
│  WHAT'S BLOCKING YOU                                 │
│                                                      │
│  Your per-head is $50. The benchmark is $75-150.     │
│  You're filling sessions (24 people this month!)     │
│  but leaving $600-2,400/mo on the table.             │
│                                                      │
│  🔒 "If I charge more, people won't come"            │
│  This belief has stopped you 3 times. It showed up   │
│  when you tried to raise prices in October and       │
│  when you launched the workshop series.              │
│                                                      │
├──────────────────────────────────────────────────────┤
│                                                      │
│  YOUR MOVE                                           │
│                                                      │
│  Redesign your pricing at $75/head.                  │
│  At your current fill rate (12 avg), that's          │
│  $3,600/mo instead of $2,400. Gap closes to $1,400. │
│                                                      │
│  Courage cost: Money ●●●●● (this will be hard)      │
│                                                      │
│  [Redesign pricing with Hormozi →]                   │
│                                                      │
│  or                                                  │
│                                                      │
│  [Clear the lock first →] (book reconsolidation)     │
│                                                      │
└──────────────────────────────────────────────────────┘
```

### Section 1: THE GAP

Shows the big ambition (their words, from onboarding or Second Call) and progress toward each relevant milestone as a gap — not a score.

**What it needs:**
- `quests.big_ambition` — the spoken dream
- `milestone_tasks` — current tier values for Get Paid (monthly income, single sale) + Master It (sessions, size) + Live There (afford it, time there)
- `earningBandEngine` — covers-location check
- Formatting: show current → target, with a bar. "24% there" not "Tier 1/4"

**How it's different from the game:** The game shows tier 1/4 with gem circles. The co-pilot shows "$1,200/mo → $5,000/mo, 24% there." Same data, human framing. The game is the game. The co-pilot is the coach.

**What to show when empty:** "You haven't set your ambition yet. What does the biggest version of this path look like?" → trigger the Second Call or a quick ambition-setting conversation.

### Section 2: THE BLOCK

The co-pilot's most valuable section. It diagnoses what's actually stopping progress and names it.

**Block types (in priority order):**

1. **Pricing gap** — earning below benchmark for their career. Claude computes: "your per-head is $50, benchmark is $75-150, you're leaving $X/mo on the table."
2. **Lock** — a belief from `milestone_locks` that keeps surfacing. Claude checks: has this lock been connected to failed actions before? ("This belief stopped you 3 times.")
3. **Stall** — no moves logged in 14+ days. Claude says: "You haven't delivered anything in 2 weeks. What happened?"
4. **Pipeline gap** — a Sell Out step they've been stuck on. Claude says: "You've been on 'Build landing page' for 3 weeks."
5. **Missing foundation** — no Remarkable, no offer, no lead gen. Claude says: "You don't have a core offer yet. That's why you can't charge."

**What it needs:**
- `milestone_locks` — belief text, cleared status, recurrence (how many times has this voice shown up on overlapping dimensions?)
- `monopoly_moves` — last move date (for stall detection)
- `ecosystem_system_progress` — sell out step durations
- `benchmarks` table — career pricing benchmarks
- `quest_completions` / `groan_challenges` — voice pattern detection (how many times has this lock's protective voice appeared?)

**What it does NOT do:** List all blocks. It picks THE ONE that's most blocking progress right now. One block. One conversation. If the block is a lock, the CTA is "clear it." If the block is a pricing gap, the CTA is "redesign pricing." If the block is a stall, the CTA is "log your latest move."

### Section 3: THE MOVE

One action. The thing that closes the gap the fastest given the current block.

**Move selection logic:**

```
If block is pricing gap → "Redesign pricing" (load hormozi-offers)
If block is lock → "Clear the lock" (book reconsolidation session)  
                   OR "Do it anyway" (the courage challenge)
If block is stall → "Log your latest move" or "Plan your next session"
If block is pipeline gap → next Sell Out step (load relevant guru)
If block is missing foundation → next business-launch phase
If no block → next career playbook action for current rung
```

**Two CTAs max:** The primary move and an alternative. For locks: "Redesign pricing with Hormozi" OR "Clear the lock first." The user picks the path they're ready for. Sometimes you need to clear the belief before you can take the action. Sometimes you just need to do it scared.

**Courage cost preview:** Show the dome dimensions this move will push. "Money ●●●●●" means this will be hard on the Money dimension. The user knows before they start.

---

## What the Co-Pilot Is NOT

- **Not a report.** No monthly summaries, no channel breakdowns, no funnel metrics unless the user asks.
- **Not the game.** No gem circles, no equalizer bars, no milestone cards. The app does that.
- **Not a checklist.** No "you've completed 3/18 Sell Out steps." Instead: "you're stuck on step 7 because of a pricing lock."
- **Not neutral.** The co-pilot has an opinion. "You're undercharging. Here's why. Here's what to do." It's a coach, not a mirror.

---

## When Claude Updates the Artifact

| Trigger | What updates |
|---|---|
| User says "how am I doing?" | Full refresh: gap + block + move |
| User completes a move (`log_progress`) | Gap section: revenue/sessions update. Move section: next action. |
| User clears a lock (`clear_lock`) | Block section: next block surfaces. Move section: may change. |
| User completes a Sell Out step | Move section: next step in pipeline. |
| User runs `/business-launch` phase | Gap section: offer/pricing data populates. Block section: may resolve "missing foundation." |
| Monthly check-in | Full refresh + Claude adds narrative: "This month you..." |

---

## MCP Server Instructions (updated)

```
Vibe Rise co-pilot. Guides experience creators toward getting paid
doing what they love, living where they want.

Pipeline: Remarkable → Moves → Sell Out → Guru Stack.

ALWAYS call get_next_step first. It tells you where the user is.

After calling get_next_step + get_game_state, create or update the
user's co-pilot artifact with three sections:

1. THE GAP: big ambition + progress bars showing current vs target
   for Get Paid, Master It, and Live There. Use human framing
   ("$1,200/mo → $5,000/mo") not game framing ("Tier 1/4").

2. THE BLOCK: diagnose what's actually stopping them. Pick ONE.
   Check: pricing below benchmark? Lock that keeps recurring?
   No moves in 14+ days? Pipeline stalled? Missing foundation?
   Name it specifically with evidence.

3. THE MOVE: one action that closes the gap fastest given the block.
   Load the right guru skill. Show the courage cost.
   Offer an alternative if the block is a lock (clear it or do it anyway).

The artifact is a persistent Claude Doc. Update it, don't create a new one.
The tone is coach, not reporter. Have an opinion. Name the hard thing.
```

---

## Open Design Questions

- Claude Doc formatting: can we do progress bars? Or text-based like `████░░░░░░` ?
- How does "pick the ONE block" work in practice? The MCP returns raw data. Claude reasons about which block is most impactful. Does `get_next_step` do the reasoning, or does Claude?
- Should the artifact show the user's Remarkable positioning (FROTO, simple language) as context? It's not gap/block/move, but it reminds them of their angle.
- Mobile rendering of Claude Docs — does the artifact work on phone?

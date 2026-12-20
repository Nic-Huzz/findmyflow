# Session Handoff: Receipt Score Integration

## Goal

Build the Nourishment branch check-in for the Live Well milestone. Users photograph a supermarket receipt, Claude classifies each line as Native/Adapted/Foreign, and a 0-100 score feeds into the Live Well daily check-in.

## Status

No brainstorm, no spec, no plan. This needs the full cycle: brainstorm → spec → plan → build.

## What exists

### The HTML tool (source of truth for scoring logic)
`/Users/nichuzz/Downloads/New Folder With Items 3/Receipt Score.html` (755 lines)

Features in the HTML tool:
- Photo upload → Claude API reads receipt lines
- Each line classified: Native (counts 1), Adapted (counts 0.5), Foreign (counts 0)
- Score = `100 * (native + 0.5 * adapted) / classified_food`
- Spend-weighted (not item-counted)
- Line-by-line correction UI (user can override classification)
- Receipt history (localStorage)
- "Compare products" mode (photograph 2-4 packs)
- "Score a meal" mode (photograph a plate)
- Three classification tests: is the substance new to the body, is the food's structure intact, is it more concentrated than anything in nature

### The canon rules
`/Users/nichuzz/Downloads/New Folder With Items 3/phase-3-canon.md` section 3 "Nourishment rules":
- Three tiers: Native 1, Adapted 0.5, Foreign 0
- Refined seed oils = Foreign. Dairy, whole grains, honey = natural or adapted
- Never assume a packaged product is sweetened or flavoured. Ask for the label.
- For meals made outside the home, assume typical kitchen oils/sauces, mark every assumption

### The spec reference
`/Users/nichuzz/Downloads/New Folder With Items 3/Receipt Score.md` — describes the tool's UX and scoring methodology

### Where it plugs in
- `src/components/game/LiveWellCheckin.jsx` has a placeholder: "Scan a receipt to score your food (coming soon)"
- `src/lib/branchCheckinService.js` has `saveBranchCheckin(userId, 'nourishment', score, rawData)` ready to receive the score
- The Home tab bar for Nourishment (label "E") currently shows minimum height with neutral color
- DB table `branch_checkins` already supports the `nourishment` branch

## Key design decisions to make during brainstorm

1. **Edge function vs client-side Claude call?** The HTML tool calls Claude directly from the browser. For the app, an edge function (`score-receipt`) is more secure (API key server-side) and lets us store receipt data in Supabase.

2. **Photo capture on mobile.** Capacitor camera plugin vs `<input type="file" accept="image/*" capture>`. The app already uses Capacitor 8.

3. **Scope for V1.** The HTML tool has 3 modes (receipt, compare products, meal). V1 should probably just do receipts. Compare + meal are future.

4. **Line correction UI.** The HTML tool lets users tap a line to override the classification. How much of this do we keep in V1?

5. **Receipt history.** The HTML tool stores receipts in localStorage. The app should store in Supabase (one table or extend `branch_checkins.raw_data`?).

6. **Claude prompt.** The HTML tool has a detailed prompt for classification. Extract and use as the edge function's system prompt.

## Branch

Continue on `feat/ambition-game`.

## Files the agent should read first

1. `/Users/nichuzz/Downloads/New Folder With Items 3/Receipt Score.html` — the full tool
2. `/Users/nichuzz/Downloads/New Folder With Items 3/Receipt Score.md` — the spec
3. `/Users/nichuzz/Downloads/New Folder With Items 3/phase-3-canon.md` — section 3 nourishment rules
4. `src/components/game/LiveWellCheckin.jsx` — where it plugs in
5. `src/lib/branchCheckinService.js` — the save function
6. `docs/superpowers/specs/2026-12-20-live-well-daily-checkin-design.md` — section 3.5 Nourishment

## Process

Invoke `superpowers:brainstorming` → spec → `superpowers:writing-plans` → `superpowers:subagent-driven-development`.

# Dimension Coaching Prompt Enrichment — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Enrich the generate-passion-challenge edge function with per-dimension coaching principles, level labels, and transition directions so the AI writes challenges that understand what each comfort zone level actually means and how to grow it.

**Architecture:** The client (`passionChallengeEngine.js`) already sends `dimension_gaps` with numeric levels. We add a new `dimension_coaching` field that includes level labels, the dimension's value, and the principle + direction for the relevant transition. The edge function injects this into the system prompt alongside the existing target dimension lines.

**Tech Stack:** Deno edge function (Supabase), React client-side JS

**Spec:** Designed in conversation — no separate spec doc. The 8 dimension coaching blocks are defined below.

## Global Constraints

- Write so a 12-year-old understands. No jargon. No em dashes in user-facing copy.
- Edge function prompt additions should be as token-efficient as possible (~100-150 extra tokens per call for the 2-3 targeted dimensions).
- Dimension definitions live in `src/data/domeDimensions.js` — single source of truth. Never redefine inline.
- DIMENSION_VALUES lives in `src/data/domeDimensions.js` — already has value mapping per dimension.

---

### Task 1: Add dimension coaching data to domeDimensions.js

**Files:**
- Modify: `src/data/domeDimensions.js`

**Interfaces:**
- Produces: `DIMENSION_COACHING` export — `Record<string, { principle: string, directions: Record<string, string> }>` where keys are dim IDs and direction keys are transition strings like `"1→2"`, `"2→3"`, etc.

- [ ] **Step 1: Add DIMENSION_COACHING constant after DIMENSION_VALUES**

```js
// ── Per-Dimension Coaching (injected into AI challenge prompt) ──────

export const DIMENSION_COACHING = {
  people: {
    principle: 'You can reach more people by promoting harder, but the unlock most people miss is changing the format. A different offer shape naturally attracts more people.',
    directions: {
      '1→10': 'Move from solo to group',
      '10→50': 'Move from private to public',
      '50→100': 'Borrow an existing audience',
      '100→250': 'Make it recurring',
      '250→500': 'Change the container to fit more',
      '500→1000': 'Decouple yourself from delivery',
      '1000→10000': 'Let a medium or platform do the scaling',
    },
  },
  money: {
    principle: 'You can charge more by raising your price, but the unlock most people miss is changing what you offer. A different offer shape unlocks a higher price naturally.',
    directions: {
      '0→100': 'Break the free barrier. Charge anything.',
      '100→250': 'Attach a clear outcome to what you sell',
      '250→500': 'Bundle multiple touchpoints into one offer',
      '500→1000': 'Add a premium tier or deeper access',
      '1000→2500': 'Serve a group at a higher commitment level',
      '2500→5000': 'Go deeper with fewer people',
      '5000→10000': 'Sell the result, not the time',
      '10000→25000': 'Access bigger budgets (B2B, corporate, licensing)',
      '25000→50000': 'Equity, partnerships, or institutional scale',
    },
  },
  vulnerability: {
    principle: 'Expand who sees you, starting where it is easiest. Strangers first, then friends, then family, then screen, then in person. The people closest to you are the scariest audience.',
    directions: {
      '1→2': 'Share with strangers online or a community you don\'t know',
      '2→3': 'Tell close friends. Invite them in.',
      '3→4': 'Show up on a screen. Let people see your face.',
      '4→5': 'Show up live and in person. No screen to hide behind.',
    },
  },
  stakes: {
    principle: 'Listen to your body, not your head. Your biggest breakthroughs come with the highest stakes when your body screams "hell yes." The coaching is not "take bigger risks" but "find what your body is already saying yes to and bet on that."',
    directions: {
      '1→2': 'Notice what your body says hell yes to, even if your head says no',
      '2→3': 'Bet on the hell yes. Put something real on the line for it.',
      '3→4': 'Go all in on what your body has been screaming about',
    },
  },
  rarity: {
    principle: 'Don\'t try to be different. Take what you already enjoy and change the part that bores you. Rarity is a byproduct of following your own excitement, not a strategy.',
    directions: {
      '1→2': 'Take something you already do and change one thing that excites you more',
      '2→3': 'Combine your interests in a way that feels fun, not strategic',
      '3→4': 'Keep following what excites you until nobody can compare you to anyone',
      '4→5': 'Name what you\'ve created. You\'ve defined something new.',
    },
  },
  identity: {
    principle: 'You don\'t decide to become someone new. You stop overriding who you already are. Keep doing the things that light you up and the identity shift happens as a consequence.',
    directions: {
      '1→2': 'Do one thing that lights you up that the old you would have dismissed',
      '2→3': 'Let the things you love change how you describe yourself',
      '3→4': 'Stop apologising for who you\'re becoming',
      '4→5': 'The old you would be terrified and proud of who you are now',
    },
  },
  context: {
    principle: 'Don\'t change everything at once. Change one variable at a time: location, audience, format, tools. Use collaborations, partnerships, and pop-ups to test unfamiliar conditions without building from scratch.',
    directions: {
      '1→2': 'Change one variable. New platform, new room, new tool.',
      '2→3': 'Stack a second variable. Collaboration or partnership in a new setting.',
      '3→4': 'Operate somewhere you have no existing network. Pop-up in a new pond.',
      '4→5': 'Multiple new variables at once with no safety net.',
    },
  },
  business_commitment: {
    principle: 'Protect what you love by giving away what you don\'t. Each level is about keeping more of the work that lights you up and finding others to handle what drains you but matters.',
    directions: {
      '1→2': 'Charge for the part you love doing',
      '2→3': 'Systematise the parts you don\'t love so they repeat without you',
      '3→4': 'Delegate enough that the work you love IS the job',
      '4→5': 'Build a team around your strengths, not around your weaknesses',
    },
  },
}
```

- [ ] **Step 2: Build and verify the export compiles**

Run: `npm run build 2>&1 | tail -3`
Expected: `✓ built` with no errors

- [ ] **Step 3: Commit**

```bash
git add src/data/domeDimensions.js
git commit -m "feat: add DIMENSION_COACHING data for AI challenge generation"
```

---

### Task 2: Enrich the client payload with coaching + level context

**Files:**
- Modify: `src/lib/passionChallengeEngine.js`

**Interfaces:**
- Consumes: `DIMENSION_COACHING` from `src/data/domeDimensions.js`, `DIMENSION_VALUES` from same file, existing `DOME_DIMENSIONS` for level labels
- Produces: New `dimension_coaching` field in edge function request body — `Record<string, { principle, current_label, next_label, dream_label, direction, value }>` keyed by dim ID, only for target dimensions

- [ ] **Step 1: Add import of DIMENSION_COACHING and DIMENSION_VALUES**

In `passionChallengeEngine.js`, update the import line:

```js
import { DOME_DIMENSIONS, getNumericTier, DIMENSION_COACHING, DIMENSION_VALUES } from '../data/domeDimensions'
```

- [ ] **Step 2: Add helper function to build coaching payload for target dimensions**

Add after the `getMoneyModelPosition` function (around line 95):

```js
// ── Coaching context for AI prompt ────────────────────────────────

function buildDimensionCoaching(targetDimensions, gaps) {
  const coaching = {}
  for (const dimId of targetDimensions) {
    const g = gaps[dimId]
    if (!g) continue
    const dim = DOME_DIMENSIONS.find(d => d.id === dimId)
    const coach = DIMENSION_COACHING[dimId]
    const value = DIMENSION_VALUES[dimId]
    if (!dim || !coach) continue

    // Find the relevant transition direction
    const actual = g.actual || 0
    const dream = g.dream || 0
    // "Not started" (0) treated as level 1 for direction lookup.
    // Level 1 is the baseline in all dims — first real growth is 1→2.
    const effectiveActual = Math.max(actual, 1)
    const nextLevel = Math.min(effectiveActual + 1, dim.maxLevel || 5)

    // Get level labels (level is 1-indexed; 0 = "Not started")
    const getLevelLabel = (level) => {
      if (level <= 0) return 'Not started'
      if (dim.type === 'numeric') {
        const tier = dim.tiers?.[level - 1]
        if (tier === undefined) return `Level ${level}`
        if (dim.id === 'money') return `$${tier.toLocaleString()}`
        return tier.toLocaleString()
      }
      const lv = dim.levels?.find(l => l.level === level)
      return lv?.label || `Level ${level}`
    }

    // Find best matching direction key
    let direction = ''
    if (dim.type === 'numeric') {
      // Tiers are 0-indexed, levels are 1-indexed.
      const currentTierVal = dim.tiers?.[effectiveActual - 1] || 0
      const nextTierVal = dim.tiers?.[nextLevel - 1] || dim.tiers?.[dim.tiers.length - 1] || 0
      const dirKey = `${currentTierVal}→${nextTierVal}`
      direction = coach.directions[dirKey] || ''
      // Fallback: find nearest lower key by comparing the "from" tier value
      if (!direction) {
        const keys = Object.keys(coach.directions)
        for (let i = keys.length - 1; i >= 0; i--) {
          const [from] = keys[i].split('→').map(Number)
          if (from <= currentTierVal) { direction = coach.directions[keys[i]]; break }
        }
      }
    } else {
      // For qualitative dims, use level numbers (effectiveActual, not raw actual)
      const dirKey = `${effectiveActual}→${nextLevel}`
      direction = coach.directions[dirKey] || ''
    }

    coaching[dimId] = {
      principle: coach.principle,
      current_label: getLevelLabel(actual),
      next_label: getLevelLabel(nextLevel),
      dream_label: getLevelLabel(dream),
      direction,
      value: value?.value || '',
      value_description: value?.description || '',
    }
  }
  return coaching
}
```

- [ ] **Step 3: Add `dimension_coaching` to the edge function call body**

In the `generate` function, after `const moneyModelPosition = ...` line (~250), add the coaching build and include it in the request body:

```js
    const dimensionCoaching = buildDimensionCoaching(targetDimensions, gaps)
```

Then add `dimension_coaching: dimensionCoaching` to the `body` object in `supabase.functions.invoke`:

```js
    const { data, error } = await supabase.functions.invoke('generate-passion-challenge', {
      body: {
        strike_type: strikeType, target_dimensions: targetDimensions,
        experience_labels: experienceLabels, revenue_pattern: pattern,
        business_stage: stage, dimension_gaps: gaps,
        completed_count: count || 0, quest_label: quest.label,
        money_filter: moneyFilter, money_model_position: moneyModelPosition,
        dimension_coaching: dimensionCoaching,
      },
    })
```

- [ ] **Step 4: Build and verify**

Run: `npm run build 2>&1 | tail -3`
Expected: `✓ built` with no errors

- [ ] **Step 5: Commit**

```bash
git add src/lib/passionChallengeEngine.js
git commit -m "feat: send dimension coaching context to passion challenge edge function"
```

---

### Task 3: Update edge function to use coaching in the AI prompt

**Files:**
- Modify: `supabase/functions/generate-passion-challenge/index.ts`

**Interfaces:**
- Consumes: `dimension_coaching` field from request body (added in Task 2)
- Produces: Enriched system prompt with per-dimension coaching injected into TARGET DIMENSIONS section

- [ ] **Step 1: Destructure `dimension_coaching` from the request body**

Update the destructure block (the `const { strike_type, target_dimensions, ...` block) to include the new field:

```ts
    const {
      strike_type, target_dimensions, experience_labels, revenue_pattern,
      business_stage, dimension_gaps, completed_count, quest_label,
      money_filter, money_model_position, dimension_coaching,
    } = body
```

- [ ] **Step 2: Replace the `targetDimLines` builder with enriched version**

Replace the existing `const targetDimLines = (target_dimensions || Object.keys(dimension_gaps))...join('\n')` block with:

```ts
    const targetDimLines = (target_dimensions || Object.keys(dimension_gaps))
      .filter((d: string) => dimension_gaps[d])
      .map((dim: string) => {
        const g = dimension_gaps[dim]
        const coach = dimension_coaching?.[dim]
        let line = `${dim}: currently ${g.actual}, dream ${g.dream} (gap: ${g.gap})`
        if (coach) {
          if (coach.current_label) line += `\n  Current: "${coach.current_label}" → Next: "${coach.next_label}" → Dream: "${coach.dream_label}"`
          if (coach.value) line += `\n  This dimension is about: ${coach.value} (${coach.value_description})`
          if (coach.principle) line += `\n  Coaching principle: ${coach.principle}`
          if (coach.direction) line += `\n  Direction for this transition: ${coach.direction}`
        }
        return line
      })
      .join('\n\n')
```

- [ ] **Step 3: Add coaching instruction to the RULES section of the system prompt**

After the existing rule `- The challenge must be specific to their experience AND target the gap dimensions.` in the RULES section, add:

```ts
- Use the COACHING PRINCIPLE and DIRECTION for each target dimension. The direction tells you what structural shift unlocks the next level. Apply it to this user's specific experiences.
```

- [ ] **Step 4: Deploy the edge function**

```bash
npx supabase functions deploy generate-passion-challenge --project-ref qlwfcfypnoptsocdpxuv --yes
```

Expected: `Deployed function generate-passion-challenge`

- [ ] **Step 5: Commit**

```bash
git add supabase/functions/generate-passion-challenge/index.ts
git commit -m "feat: inject dimension coaching into passion challenge AI prompt"
```

---

### Task 4: End-to-end verification

**Files:** None (testing only)

- [ ] **Step 1: Build the client**

Run: `npm run build 2>&1 | tail -3`
Expected: `✓ built` with no errors

- [ ] **Step 2: Manual smoke test**

Start dev server with `npm run dev`. Open a quest card, tap "Add challenge". Verify:
1. AI suggestion step loads (shows "Your next move" with a generated challenge)
2. The challenge text references specific aspects of the user's path, not generic advice
3. Dimension pills show on the suggestion card
4. "Let's do it" advances to dimension picker with dims pre-selected
5. "Show me another" generates a new challenge
6. "I'll write my own" goes to freetext

- [ ] **Step 3: Verify coaching in edge function logs**

Check Supabase function logs to confirm `dimension_coaching` is being received and the enriched prompt includes level labels + principles:

```bash
npx supabase functions logs generate-passion-challenge --project-ref qlwfcfypnoptsocdpxuv
```

- [ ] **Step 4: Final build + commit**

```bash
npm run build 2>&1 | tail -3
```

If any fixes were needed during testing, commit them:

```bash
git add -A
git commit -m "fix: address issues found during dimension coaching smoke test"
```

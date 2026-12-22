# Spec: Taxonomy Visuals V2

**Date:** 2026-12-22
**Status:** Spec (not approved, not built)
**Depends on:** taxonomy.json (118 nodes, 393 sub-nodes, three-tier tags)
**Replaces:** DomeRadar.jsx (v1) + RuleBreakTree.jsx (v1)

---

## Context

The app has two visualization components built on the old 12-primal system:

1. **DomeRadar** (`src/components/DomeRadar.jsx`, 304 lines) — SVG radar chart grouping ~100 experience nodes into 11 primals. Dots placed on concentric rings by NS state. Used on the Discover tab and in several flows to show a user's "comfort zone."

2. **Rule Break Tree** (`src/pages/RuleBreakTree.jsx`, 1,056 lines + `ruleBreakTreeData.js`, 3,291 lines) — Full-screen D3 visualization of the innovation tree. 12 primals radiate outward, historical innovations as dots on year-rings, sub-branches as clusters. Users can tap nodes to rate them. Currently behind /rule-break-tree route.

Both read from `experienceDomeConfig.js` and `ruleBreakTreeData.js` (old primal system). The taxonomy migration (Phases 1-7) moved all onboarding, deep dive, scoring, and edge functions to `taxonomy.json`. These two visuals are the last consumers of the old data.

### What changed

| Old (12 primals) | New (taxonomy) |
|---|---|
| movement, nourishment, tools, status, bonds, shelter, story, play, fire, healing, sleep, threat | 5 branches (Movement, Nourishment, Sleep, Bonds, Leisure) + 4 trunk (making, money making, identity, place) + 2 bark (healing, threat fixing) |
| ~100 core nodes + ~400 innovation tree nodes | 118 experience nodes + 393 sub-nodes |
| Nodes grouped by one primal | Nodes tagged across three tiers (can belong to multiple) |
| Branch = single classification | Tags = multi-dimensional (a node can be Leisure + making + healing) |

### V1 files (stay as-is, legacy)

- `src/components/DomeRadar.jsx` + `DomeRadar.css`
- `src/pages/RuleBreakTree.jsx` + `RuleBreakTree.css`
- `src/lib/ruleBreakTreeData.js`
- `src/lib/experienceDomeConfig.js`

---

## V2 Requirements

### 1. Taxonomy Radar (replaces DomeRadar)

**Purpose:** Show a user's experience profile as a visual shape. Used on Discover tab, in flows, and as a shareable card.

**Data source:** `taxonomy.json` via `taxonomyConfig.js`

**Grouping:** 11 groups (5 branches + 4 trunk + 2 bark), same as the experience game. Each group is a spoke on the radar.

**Node placement:**
- Each spoke represents one group
- Nodes sit on concentric rings by NS state: vibe_rise (inner, bright), fun (mid), pressure (outer, dim), bored (edge, faint)
- Unrated nodes not shown (clean radar)
- Multi-tagged nodes: show on their PRIMARY group spoke only (first branch, then first trunk, then first bark)

**Visual design:**
- SVG, same dark theme as v1
- Group colors from `GROUP_CONFIG` in `taxonomyConfig.js`
- Filled polygon connecting the outermost rated node per spoke (the "dome shape")
- Gold dashed edge ring (existing v1 feature) for "where you've been but haven't integrated"
- Group labels on each spoke

**Props (same as v1):**
- `ratings: { [nodeId]: nsState }` — from useDomeData
- `size` — optional, default 300
- `showLabels` — optional, default true
- `mini` — optional, compact mode for cards

**Shareable card:** The radar should render as a standalone card (for screenshots/sharing) with the user's name and date.

### 2. Experience Map (replaces Rule Break Tree)

**Purpose:** A browsable, visual map of all 118 experience nodes and their sub-nodes. Users can explore, tap to rate, and discover new experiences.

**Data source:** `taxonomy.json` via `taxonomyConfig.js`

**Layout options (pick one or propose another):**

**Option A: Cluster map.** 11 group clusters arranged in a ring or grid. Each cluster shows its nodes as dots/cards. Tap a node to see its sub-nodes and rate it. No historical timeline (that was the innovation tree's purpose, not the experience map's).

**Option B: Tag-filtered list.** Full node list with tag filters (branch, trunk, bark). Three filter rows at the top. Selecting a filter highlights matching nodes. Tap to expand sub-nodes.

**Option C: Nested radial.** Similar to v1 Rule Break Tree layout but with 11 groups instead of 12 primals, and experience nodes instead of innovation nodes. No year-rings. Sub-nodes expand on tap.

**Key differences from v1:**
- No historical innovation timeline (year-rings, bridges between primals)
- No "pruned" infrastructure nodes — only the 118 experience nodes
- Sub-nodes come from taxonomy.json, not the innovation tree hierarchy
- Multi-tag awareness: a node tagged Leisure + making shows in both clusters (or is filterable)
- 16 nodes have no sub-nodes — UI handles gracefully (no expand arrow)

**Interaction:**
- Tap node → expand sub-nodes (if any)
- Long-press or second tap → rate with NS state picker
- Ratings save to `experience_dome_ratings` via `useDomeData`
- Filter by group tag
- Search by label

**Route:** `/experience-map` (new) or reuse `/rule-break-tree`

### 3. Shared requirements

- Read all data from `taxonomy.json` via `taxonomyConfig.js` — no imports from old config files
- Use CSS custom properties from `theme-tokens.css` (no hardcoded colors)
- Dark theme (bioluminescent, matches /7-day-challenge route)
- Mobile-first (480px max-width constraint)
- Accessibility: nodes have aria-labels, keyboard navigable

---

## Migration path

1. Build v2 components alongside v1 (new file names: `TaxonomyRadar.jsx`, `ExperienceMap.jsx`)
2. Swap consumers one at a time (Discover tab, flows, etc.)
3. Once no consumer imports v1, delete the old components and their data files
4. Update CLAUDE.md to reference the new components

---

## Open questions for Huzz

1. **Experience Map layout:** Cluster map (A), filtered list (B), or nested radial (C)? Or something else?
2. **Should the radar show all 11 groups as spokes, or only the 5 branches?** Trunk/bark groups make it 11 spokes which may be crowded.
3. **Should the Rule Break Tree (innovation timeline) be kept as a separate "museum" page?** It's a unique visualization of human innovation history. Could live at `/innovation-tree` as a standalone visual, decoupled from the experience system.
4. **Shareable card design:** Any specific look in mind? The current radar screenshot tool exists at `public/radar-screenshot-tool.html`.

---

## Not in scope

- Changing taxonomy.json data (that's Huzz's ruling)
- Rebuilding the experience game (already migrated in Phase 4)
- Database schema changes (dome ratings table stays as-is)
- The innovation tree data itself (`ruleBreakTreeData.js`) — it's a historical dataset, not an experience dataset

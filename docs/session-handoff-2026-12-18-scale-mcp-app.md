# Session Handoff: Scale MCP App Dashboard (2026-12-18)

## What was done

### MCP App Dashboard (new)
- Built interactive MCP App that renders inside Claude's chat as an iframe
- Dashboard HTML: `scale-mcp-worker/dashboard/` (Vite + vite-plugin-singlefile, vanilla TS)
- 6 components: header (coverage ring), vertical 5-node event stepper, KPI grid, insights, 3% reflection, empty state CTA
- Node stepper: Attract → Capture → Convert → Deliver → Grow. Click to expand shows checklist items + module buttons + metric logging buttons
- Capture/Convert show metric buttons (Log clicks, Log signups, Log tickets, Log revenue) instead of checklists — they were always module/metric-only by design
- ext-apps integration: `registerAppTool` on `get_session_context`, `registerAppResource` for `ui://scale/dashboard`
- Files: `dashboard/src/app.ts`, `dashboard/src/styles.css`, `dashboard/index.html`, `dashboard/vite.config.ts`

### Worker migration (McpAgent → createMcpHandler)
- Migrated from deprecated `McpAgent` (Durable Object, stateful) to `createMcpHandler` (stateless, v2 pattern)
- Import: `McpServer` from `@modelcontextprotocol/server`, `createMcpHandler` from `agents/mcp/server`
- All 17 tools converted from `.tool()` to `.registerTool()`
- OAuth flow unchanged (`OAuthProvider` + `SupabaseAuthHandler`)
- Durable Object removed (migration tag v2 deletes ScaleMCP class)
- `server/discover` intercepted at worker level to declare `io.modelcontextprotocol/ui` extension (required for Claude to render the iframe)
- Debug route at `/mcp-debug` with `x-debug-key: scale-debug-2026` header for testing
- File: `scale-mcp-worker/src/index.ts`

### Package upgrades
- `agents`: 0.0.85 → 0.37.1
- `@modelcontextprotocol/server`: new, 2.4.0
- `@modelcontextprotocol/client`: new, 2.4.0
- `@modelcontextprotocol/core`: new, 2.4.0
- `@modelcontextprotocol/ext-apps`: new, 2.2.0
- `zod`: 3.x → 4.x
- Bundle: 4.1MB → 1.6MB

### Prompt rewrite (Prompt Blueprint architecture)
- Rewrote `server_instructions` from 150 tokens to ~2400 tokens following S1/S2/S3 architecture
- S1: Identity, voice, domain knowledge (product suite, Supers, experience types, 3% chain, pipeline stages, "meet them where they are"), conversation rules, boundaries with WHYs, 3 examples + anti-example
- S2: Category Pirates LEAN (7 rules + preamble)
- S3: Tool sequence, dashboard auto-renders, conversation structure
- Scored 21/22 on the audit rubric (from 4.5/22)
- Added computed insights to `get_session_context`: low attendance reframe, days-since nudge, repeat rate signal, missing attraction product, pipeline guidance
- File: `supabase/functions/scale-mcp-server/index.ts` (in worktree)

### Brain cross-read sync
- Guru Stack `getBrain()` checks `creator_brain` by email when FROTO is thin
- Scale `get_session_context` checks `guru_stack_brain` by email when identity fields are thin
- Read-only, never writes to the other table
- Files: `guru-stack/mcp-worker/src/brain.ts`, `supabase/functions/scale-mcp-server/index.ts`

### DB fixes
- `experiences.date` → `experience_date` (7 occurrences in edge function)
- `experiences.type` → `experience_type` (3 occurrences)
- `remarkable_angles.two_worlds` → `combination_insight` (save_field_mapping in guides.ts)
- `narrative_builders.cosign_dream` column added (was missing)
- `user_subscriptions` `.maybeSingle()` bug fixed (multiple rows crashed the query)
- `upcoming.id` added to `get_session_context` response

### Marketing checklist update
- 13 items, clustered by category with emoji prefixes:
  - 📍 Venue Partnership (2): partner with venue, posters + venue promo
  - 🎟️ Guestlist & Word of Mouth (2): invite 20% free, ask to share on socials
  - 🤝 Affiliate (1): free ticket for affiliate promotion
  - 📱 Digital Content (7): booking page, 3 social posts, 3 newsletter/group chat posts
  - ☀️ Warm Outreach (1): DM 10 warm leads
- File: `supabase/functions/scale-mcp-server/experiences/checklistTemplate.ts`

### Language updates
- "AI-powered personal monopoly builder" in ScaleConnectPage, OAuth login, edge function
- File: `src/pages/ScaleConnectPage.jsx`, `scale-mcp-worker/src/supabase-auth-handler.ts`

### Scale connect page + route
- Added `/create/scale` route to AppRouter
- Copied `ScaleConnectPage.jsx` from worktree to main
- File: `src/pages/ScaleConnectPage.jsx`, `src/AppRouter.jsx`

### Subscription fixes
- Added active Scale subscription for huzz@nichuzz.com in `user_subscriptions`
- Fixed `.maybeSingle()` crash when user has multiple subscription rows (added `.limit(1)` + status filter)

## Decisions made

1. **Events-first, not positioning-first.** Scale users are facilitators already running events. The dashboard leads with "When's your next event?" and positioning (Remarkable/Reach/Growth/Readiness) surfaces as modules within event nodes, not as a separate pipeline. WHY: headset facilitators don't need identity discovery — they need help growing what they already do.

2. **MCP App over Claude-generated artifacts.** The dashboard is a real HTML app in an iframe, not Claude generating HTML each time. WHY: instant rendering, interactive buttons, consistent design, works across Claude/ChatGPT/Goose.

3. **createMcpHandler over McpAgent.** Migrated to stateless v2 pattern. WHY: MCP 2.0 is stateless, McpAgent is deprecated, the Guru Stack already uses createMcpHandler, and it's the foundation for marketplace submission.

4. **server/discover intercepted at worker level.** The `agents` wrapper doesn't expose discover customization, so we intercept the `server/discover` JSON-RPC call before OAuth and return a hardcoded response declaring `io.modelcontextprotocol/ui`. WHY: Claude gates on this extension before rendering MCP App iframes.

5. **Capture/Convert are metric nodes, not checklist nodes.** They track clicks/signups/tickets/revenue via `pipeline_metrics` table. They were NEVER checklist-based — this is by design from the original Hormozi pipeline framework. WHY: their work is about logging numbers, not checking tasks.

6. **Brain cross-read is lazy, not trigger-based.** Each product reads the other's table when its own data is thin. No dual-writes, no sync triggers. WHY: separate products, separate subscribers, avoid coupling.

7. **Category Pirates LEAN inlined in prompt, not loaded by reference.** WHY: Supabase Edge Functions have no file system. Inlining is pragmatic. The D11 violation is documented and accepted.

## In progress / next steps

### Immediate (blocked on brainstorm)
- **Module/checklist design for all 5 nodes.** Need to systematically decide what each node contains — which modules, which checklist items, which metrics, what the best UX is for each. The attract checklist is done, capture/convert have metric buttons, deliver/grow have checklists. But the modules need review — many are cert-gated (hidden) and the ones visible may not be the right ones for in-person event creators.

### Ready to build
- **Attraction offer flow rewrite for events.** Spec at `docs/plans/2026-12-18-attraction-offer-events-rewrite.md`. Current 6 offer types are generic business (SaaS, digital). Need 6 event-specific attraction strategies + new questions + scoring matrix. ~4 hours.
- **Dashboard live refresh.** Prompt tells Claude to call `get_session_context` after state changes, which triggers `ontoolresult` in the dashboard. Claude sometimes forgets. May need a polling fallback or better prompt reinforcement.
- **Dashboard visual polish.** Sizing, dark theme tuning, responsive tweaks. The debug tool screenshot showed 946x759px iframe.

### Future
- **Marketplace submission.** The MCP App pattern + `io.modelcontextprotocol/ui` extension is what Claude Marketplace listings use. Scale is structurally ready.
- **McpAgent deprecation cleanup.** The local `src/index.ts` file was reverted to the old McpAgent pattern by the user. The deployed version on Cloudflare is the v2 createMcpHandler version. These need to be reconciled.

## Gotchas discovered

1. **`experience_date` not `date`, `experience_type` not `type`.** The DB column names don't match what the edge function was using. Fixed in this session but any new queries must use the actual column names.

2. **`score_shareability` → `score_culture` in DB.** The readiness flow uses `score_shareability` but the DB column is `score_culture`. The save_field_mapping handles this, but direct queries need the DB column name.

3. **`two_worlds` → `combination_insight` in remarkable_angles.** Same pattern — flow uses one name, DB column is different.

4. **Claude Desktop caches MCP App resources.** Disconnect/reconnect doesn't always clear the cache. Full Cmd+Q restart required. May need resource URI versioning for future updates.

5. **`server/discover` not implemented by agents wrapper.** The `createMcpHandler` from `agents/mcp/server` returns "Method not found" for `server/discover`. We intercept it at the worker level before it reaches the handler. If the agents package is updated, this intercept may conflict.

6. **ext-apps types conflict with SDK v1.** `registerAppTool` and `registerAppResource` import types from `@modelcontextprotocol/server` (v2) but the McpServer instance may be from SDK v1. Used `as any` casts. The v2 migration resolved this for the deployed version but the local files are reverted.

7. **`mcp-app-debug` can't bypass OAuth.** Added a `/mcp-debug` route with a simple header key for testing. This should be removed or secured before marketplace submission.

8. **`ontoolresult` only fires on host-initiated pushes.** When the dashboard calls `callServerTool`, the result comes back as a return value, not through `ontoolresult`. Auto-refresh after dashboard button clicks handles this correctly, but Claude-initiated tool calls that change data need Claude to also call `get_session_context` to trigger a dashboard refresh.

## Recommendations

1. **Do the module/checklist brainstorm next.** This is the highest-leverage design decision — it determines what the dashboard actually shows and what the user experience feels like. Everything else is polish.

2. **Test the dashboard in Claude Desktop.** The `io.modelcontextprotocol/ui` extension fix was the likely blocker. A full Cmd+Q restart + disconnect/reconnect + new conversation should show the new vertical node stepper. If it still shows the old layout, check if Claude Desktop requires the extension in a different format.

3. **Reconcile local files with deployed version.** The local `scale-mcp-worker/src/index.ts` and `wrangler.jsonc` were reverted to the old McpAgent pattern. The deployed Cloudflare worker is on createMcpHandler. This divergence will cause confusion in future sessions.

## Plan docs created this session
- `docs/plans/2026-12-18-scale-mcp-app-dashboard.md` — full implementation plan (completed)
- `docs/plans/2026-12-18-scale-domain-knowledge-map.md` — what domain knowledge goes where
- `docs/plans/2026-12-18-attraction-offer-events-rewrite.md` — spec for event-specific attraction offers
- `docs/superpowers/specs/` — Scale MCP Prompt Rewrite doc (Claude Doc, not local file)

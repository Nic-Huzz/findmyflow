# Scale MCP App Dashboard Plan

**Date:** 2026-12-18
**Status:** Planning
**Goal:** Replace Claude-generated dashboard artifacts with an interactive MCP App that renders inside the chat. Path A: `@modelcontextprotocol/ext-apps` with `registerAppTool`.

---

## Current Architecture

| Layer | Location | Tech | Role |
|-------|----------|------|------|
| Worker | `scale-mcp-worker/` | Cloudflare Workers + `McpAgent` + OAuth | Proxy: receives tool calls from Claude, forwards to edge function |
| Edge Function | `supabase/functions/scale-mcp-server/` | Supabase Edge Functions | Business logic: 17 tools, subscription gate, brain, flows, experiences |
| Frontend | `src/pages/ScaleConnectPage.jsx` | React (Vercel) | Checkout + connect page only |

**SDK versions (current → required):**
- `@modelcontextprotocol/sdk`: 1.32.2 (monolithic, v1) → keep alongside v2
- `@modelcontextprotocol/server`: not installed → **2.4.0 required** (has `registerTool`, which ext-apps needs)
- `@modelcontextprotocol/ext-apps`: not installed → **2.2.0 required** (provides `registerAppTool`, `registerAppResource`)
- `agents` (Cloudflare): 0.0.85 → **0.37.1 required** (peers with both sdk@1.32.2 AND server@2.4.0)
- `zod`: 3.24.4 → **4.x required** (ext-apps peers with zod ^4.2.0)
- `@cloudflare/workers-oauth-provider`: ^0.1.0 (unchanged)

**Tool call flow:**
```
Claude → HTTPS POST → Worker (McpAgent/Durable Object)
  → proxyToSupabase() → JSON-RPC POST → Edge Function
  → Edge Function authenticates, executes handler, returns result
  → Worker extracts result, returns to Claude
```

**Key constraint:** Business logic lives in the edge function, but MCP App UI must be served from the worker. The proxy pattern means the worker needs to handle UI concerns that currently don't exist there.

---

## What Transfers from Creator Portal

| Dashboard Section | Existing Component | Source Files | Port Effort |
|---|---|---|---|
| Pipeline stepper (4 stages) | `BlowUpBrandCard.jsx` + `.ch2-step` CSS | `CreatorHomeV2.css:874-937` | Copy-paste. Same 3 states (done/current/locked). Rename labels. |
| KPI grid (revenue, attendees, repeat rate) | `.ch2-kpi-grid` | `CreatorHomeV2.css` | Copy-paste. 4 stat boxes. Add revenue metric. |
| Brain coverage bars | `.ch2-exp-spots-bar` pattern | `CreatorHomeV2.css` | Copy pattern x4 domains. 8 lines CSS. |
| Experience card + countdown | `.ch2-exp-card` with urgency badges | `CreatorHomeV2.css` | Copy-paste. Pure CSS + HTML. |
| 3% reflection snippet | `.ch2-past-3pct` / `.ch2-chain-note` | `CreatorHomeV2.css` | Copy-paste. Green highlight box. |
| Radar/spider chart | `CreatorRadarChart.jsx` | `CreatorRadarChart.jsx` + `.css` | Port ~50 lines JS (polar math + SVG). No React deps. |
| Action buttons | `.ch2-btn-gold` / `.ch2-btn-outline` | `CreatorHomeV2.css` | Copy-paste. Single-class buttons. |
| Design tokens | `:root` block | `theme-tokens.css` | Copy whole block into HTML `<style>`. |
| Brand header | Purple-gold gradient + radial glow | `CreatorHomeV2.css` | Copy CSS pattern. |

**Nothing visual needs rebuilding.** The rebuild is all plumbing:
- React rendering → vanilla JS (HTML strings or DOM)
- Supabase data fetching → `app.callServerTool()` from ext-apps SDK
- `navigate()` handlers → `app.callServerTool()` or `app.sendOpenLink()`

---

## What Needs Building

### 1. Package upgrades (verified 2026-12-18)

**The core blocker:** `ext-apps@2.2.0` requires `registerTool()` (v2 API via `@modelcontextprotocol/server@^2.0.0`). The current SDK 1.x only has `.tool()` (deprecated). These are different method signatures.

**The upgrade path exists:** `agents@0.37.1` peers with BOTH `@modelcontextprotocol/sdk@1.32.2` AND `@modelcontextprotocol/server@2.4.0`. They can coexist.

**Verified:** `registerAppTool` signature is `(server: Pick<McpServer, "registerTool">, ...)` — it only needs an object with a `registerTool` method. The v2 `McpServer` has this. After upgrading `agents` to 0.37.1 and adding `@modelcontextprotocol/server@2.4.0`, `registerAppTool(this.server, ...)` will work because `McpAgent.server` becomes a v2 `McpServer`.

**Risk (verified 2026-12-18 via spike): LOW.** Agents 0.0.85 → 0.37.1: McpAgent still exists (deprecated but functional). Same `init()`, `server`, `props`, `serve()` API. Zero code changes needed. `McpAgent` is deprecated in favor of `createMcpHandler` factory, but the deprecated class works identically. Migration to v2 patterns is a separate future task.

**Zod 3→4 (verified): NO IMPACT.** All z.* APIs used in the 17 tool schemas (`z.string()`, `z.number()`, `z.object()`, `z.enum()`, `z.record(z.string(), ...)`, `.optional()`) are unchanged in zod 4. The two-arg `z.record()` form the worker uses is preserved.

**TypeScript compilation (verified): ZERO NEW ERRORS.** One pre-existing Hono type error on `defaultHandler` (unrelated to upgrade).

Upgrade sequence:
```bash
npm install agents@0.37.1 @modelcontextprotocol/server@2.4.0 @modelcontextprotocol/ext-apps@2.2.0 zod@4
# Keep @modelcontextprotocol/sdk@1.32.2 (agents still peers with it)
```

### 2. HTML dashboard bundle

Single HTML file built with Vite + `vite-plugin-singlefile`:
```
scale-mcp-worker/
  src/
    dashboard/
      index.html        # Dashboard shell
      app.ts            # ext-apps App class + tool calls
      styles.css        # Extracted from theme-tokens + CreatorHomeV2
      components/
        pipeline.ts     # Stepper (from BlowUpBrandCard)
        kpi-grid.ts     # 4 stat boxes
        brain-bars.ts   # Coverage per domain
        radar-chart.ts  # SVG polar chart (from CreatorRadarChart)
        event-card.ts   # Upcoming event
```

The `App` class handles:
- `app.connect()` — establish host communication
- `app.ontoolresult` — receive initial dashboard data from `get_session_context`
- `app.callServerTool()` — user clicks "Start Remarkable" → calls `get_flow_guide`
- `app.updateContext()` — push structured data back to Claude's context

### 3. Worker routes for serving UI

Add to `supabase-auth-handler.ts` (Hono):
- `registerAppResource` on the `McpServer` with `ui://scale/dashboard` URI
- Resource handler reads the bundled HTML from worker's static assets or KV

### 4. Tool definition update

Change `get_session_context` in the worker's `init()`:
```typescript
registerAppTool(this.server, "get_session_context", {
  title: "Dashboard",
  description: "MUST call first. Shows interactive dashboard with brain, pipeline, events.",
  inputSchema: {},
  _meta: { ui: { resourceUri: "ui://scale/dashboard" } },
}, async () => this.proxyToSupabase("get_session_context", {}));
```

The tool still proxies to the edge function for data. The UI resource renders the data visually.

### 5. Prompt update

Remove from `server_instructions` S3:
- "ALWAYS create/update a dashboard artifact (rendered HTML) after get_session_context..."
- All dashboard artifact rendering instructions

The MCP App handles rendering. Claude focuses on conversation.

---

## Implementation Phases

### Phase 1: Package Upgrade + Smoke Test (30 min) — SPIKE VERIFIED
- Run: `npm install agents@0.37.1 @modelcontextprotocol/sdk@1.32.2 @modelcontextprotocol/ext-apps@2.2.0 zod@4 --legacy-peer-deps`
- Zero code changes expected (verified by spike: tsc passes, all APIs compatible)
- Deploy to Cloudflare, connect from Claude Desktop, call get_session_context
- **Gate:** All 17 tools work exactly as before

### Phase 2: Dashboard HTML (2-3 hours)
- Set up Vite + singlefile bundler in `scale-mcp-worker/src/dashboard/`
- Extract CSS tokens from `theme-tokens.css`
- Port pipeline stepper, KPI grid, brain bars, event card to vanilla JS
- Port radar chart SVG generation
- Wire `App` class: `connect()`, `ontoolresult`, `callServerTool()`
- Test with ext-apps `basic-host` locally

### Phase 3: Worker Integration (1-2 hours)
- Register `get_session_context` as an AppTool with `_meta.ui.resourceUri`
- Register resource handler to serve bundled HTML
- Handle the proxy: tool returns data, UI resource renders it
- Deploy to Cloudflare

### Phase 4: Prompt Cleanup + Test (1 hour)
- Strip dashboard artifact instructions from S3
- Add instruction: "The dashboard renders automatically. Focus on conversation."
- Test full flow: connect → get_session_context → dashboard renders → user interacts
- Verify pipeline stage buttons trigger correct tool calls

### Phase 5: Interactive Features (2-3 hours)
- "Start Flow" buttons in dashboard → `app.callServerTool("get_flow_guide", { stage: "remarkable" })`
- Brain gap indicators → clicking a gap starts the conversation about that field
- Event quick-actions → create event, log attendance from the dashboard
- `app.updateContext()` after user interactions so Claude knows what happened

---

## Open Questions

1. **~~ext-apps + McpAgent compatibility~~** — RESOLVED. `registerAppTool` needs `Pick<McpServer, "registerTool">`. After upgrading agents to 0.37.1 + adding server@2.4.0, `this.server` will have `registerTool`. Verified from type definitions.

2. **~~agents 0.0.85 → 0.37.1 breaking changes~~** — RESOLVED via spike. McpAgent API identical. Zero code changes. `McpAgent` is deprecated (replaced by `createMcpHandler`) but still works.

3. **~~zod 3 → 4 migration~~** — RESOLVED via spike. All 17 schemas compile clean. No API changes affect the worker's usage patterns.

4. **Dark theme** — Claude's chat has a dark background. The MCP App iframe renders inside it. Should the dashboard use the bioluminescent dark theme (`.theme-bioluminescent` from `theme-tokens.css`) or detect the host theme?

5. **Resource serving** — The bundled HTML needs to be served by the worker. Options: embed as a string constant in the worker code, store in Workers KV, or use Cloudflare static assets. KV is simplest for updates without redeploying the worker.

6. **Auth in the iframe** — RESOLVED. MCP App communicates via `postMessage`, not direct HTTP. `app.callServerTool()` goes through the host (Claude), which calls the tool on the worker, which proxies to the edge function. The user's auth is handled by the existing OAuth token. No additional auth needed in the iframe.

7. **Claude Marketplace** — Launched Sep 2026. The MCP App pattern is what marketplace listings use. Building this positions Scale for marketplace submission. Requirements: MCP spec compliance (July 2026), plugin bundle wrapping connector + agent skills.

8. **CSS self-containment** — RESOLVED. All `ch2-*` classes are scoped to CreatorHome components (4 files only). No external dependencies. Safe to extract.

---

## Data the Dashboard Renders

From `get_session_context` response:

```json
{
  "dashboard": {
    "brain": {
      "coverage_pct": 41,
      "domains": {
        "identity": { "filled": 3, "total": 8 },
        "offer": { "filled": 1, "total": 4 },
        "audience": { "filled": 0, "total": 1 },
        "performance": { "filled": 1, "total": 4 }
      }
    },
    "pipeline": {
      "remarkable": { "complete": true, "summary": "Rule: \"...\"" },
      "reach": { "complete": false, "locked": false, "summary": null },
      "growth": { "complete": false, "locked": true, "summary": null },
      "readiness": { "complete": false, "locked": true, "summary": null }
    },
    "experiences": {
      "upcoming": { "name": "Full Moon Circle", "date": "2026-12-28" },
      "completed": 5,
      "total_revenue": 12500000,
      "average_attendees": 18,
      "repeat_rate": 33
    },
    "latest_three_percent": "Next time, start the playlist 10 min before doors open"
  }
}
```

---

## Essential Source Files

| File | What to extract |
|------|----------------|
| `src/styles/theme-tokens.css` | Full `:root` token block + bioluminescent theme |
| `src/components/CreatorHome/CreatorHomeV2.css` | `.ch2-step`, `.ch2-kpi-grid`, `.ch2-exp-card`, `.ch2-btn-gold`, progress bars |
| `src/components/CreatorHome/BlowUpBrandCard.jsx` | Pipeline stepper logic (done/current/locked state machine) |
| `src/components/CreatorHome/CreatorRadarChart.jsx` | `polarToXY` + SVG polygon generation |
| `scale-mcp-worker/src/index.ts` | Current McpAgent tool registrations |
| `supabase/functions/scale-mcp-server/index.ts` | `handleGetSessionContext` response shape, server_instructions prompt |

---

## Implementation Plan

### Decision: McpAgent deprecation

`McpAgent` is deprecated in agents@0.37.1 (replaced by `createMcpHandler` factory). Two options:

- **Stay on deprecated McpAgent:** Zero code changes for the upgrade. Tech debt — will need migration eventually.
- **Migrate to `createMcpHandler` now:** More work (~1-2 hours), but clean foundation for MCP Apps, marketplace listing, and future worker features.

**Decision: Migrate now.** We're touching the worker anyway, and Scale is heading toward a marketplace listing. Migrating the 17 `.tool()` calls to `.registerTool()` while we're here means the ext-apps integration lands on a clean v2 foundation instead of a deprecated shim. The alternative is doing this same migration later under pressure.

This adds ~1-2 hours but removes the "deprecated API" risk from every future step.

---

### Step 1: Upgrade packages + smoke test (30 min)

**Files changed:** `scale-mcp-worker/package.json`

```bash
cd scale-mcp-worker
npm install agents@0.37.1 @modelcontextprotocol/sdk@1.32.2 @modelcontextprotocol/ext-apps@2.2.0 zod@4 --legacy-peer-deps
npx tsc --noEmit  # expect zero new errors (spike verified)
npx wrangler deploy
```

**Test:** Claude Desktop → connect Scale → say anything. All 17 tools respond as before. Zero code changes — just package versions.

**Checkpoint:** If any tool fails, stop and diff. Spike says this won't happen, but verify before touching code.

---

### Step 2: Iframe recon (30 min)

Before building the real dashboard, learn what MCP Apps actually look and feel like in Claude.

```bash
git clone https://github.com/modelcontextprotocol/ext-apps.git /tmp/ext-apps
cd /tmp/ext-apps/examples/basic-server-vanillajs
npm install && npm run build && npm run serve
# In a separate terminal:
npx cloudflared tunnel --url http://localhost:3001
```

Add the cloudflared URL as a custom connector in Claude Desktop. Ask Claude to call the tool. Observe:
- How big is the iframe? (width, height constraints)
- Dark or light background inside the iframe?
- How does `app.callServerTool()` feel? Latency?
- Does `app.updateContext()` actually make Claude respond?
- Any quirks, errors, or rendering issues?

**Write down the constraints.** These inform every CSS and layout decision in Step 4.

**Checkpoint:** You know the iframe dimensions, theme context, and interaction latency before designing anything.

---

### Step 3: Migrate worker to v2 patterns (1-2 hours)

**Files changed:** `scale-mcp-worker/src/index.ts`

**3a. Replace McpAgent with createMcpHandler:**
```typescript
// Before:
import { McpAgent } from "agents/mcp";
export class ScaleMCP extends McpAgent<Env, {}, Props> {
  server = new McpServer({ name: "scale", version: "1.0.0" });
  async init() { /* 17 .tool() calls */ }
}

// After:
import { McpServer } from "@modelcontextprotocol/server";
import { createMcpHandler } from "agents/mcp/server"; // or equivalent v2 pattern
```

**3b. Convert 17 `.tool()` calls to `.registerTool()`:**
```typescript
// Before:
this.server.tool("get_my_brain", "Markdown snapshot...", { domain: z.enum([...]).optional() },
  async (args) => this.proxyToSupabase("get_my_brain", args));

// After:
server.registerTool("get_my_brain", {
  description: "Markdown snapshot...",
  inputSchema: z.object({ domain: z.enum([...]).optional() }),
}, async (args) => proxyToSupabase("get_my_brain", args));
```

Mechanical transformation: description moves into config object, schema wraps in `z.object()` if not already.

**3c. Keep the proxy pattern identical.** `proxyToSupabase()` doesn't change — same HTTP call to the edge function.

**3d. Keep OAuth flow identical.** `OAuthProvider` + `SupabaseAuthHandler` are unrelated to McpAgent.

**Deploy + Test:**
```bash
npx tsc --noEmit
npx wrangler deploy
```
Claude Desktop: connect, test all 17 tools. Same behavior as before, but on v2 foundation.

**Checkpoint:** All 17 tools work on v2 `registerTool`. No behavioral change from the user's perspective.

---

### Step 4: Minimal dashboard skeleton + wire into worker (2-3 hours)

Build the smallest thing that proves the plumbing works, NOT the full dashboard.

**4a. Create dashboard project:**
```
scale-mcp-worker/
  dashboard/
    index.html
    src/app.ts
    src/styles.css
    vite.config.ts
    package.json
    tsconfig.json
```

**4b. Build skeleton dashboard (just 2 components):**

1. **Header** — brain coverage % + user state
2. **KPI grid** — 4 stat boxes (events, revenue, attendees, repeat rate)

Use CSS from iframe recon findings (Step 2). Extract minimal tokens from `theme-tokens.css`.

**4c. Wire ext-apps:**
```typescript
// dashboard/src/app.ts
import { App } from "@modelcontextprotocol/ext-apps";
const app = new App({ name: "Scale Dashboard", version: "1.0.0" });
app.connect();
app.ontoolresult = (result) => {
  const data = JSON.parse(result.content.find(c => c.type === "text")?.text);
  renderDashboard(data.dashboard);
};
```

**4d. Register in worker:**
```typescript
import { registerAppTool, registerAppResource, RESOURCE_MIME_TYPE } from "@modelcontextprotocol/ext-apps/server";
import DASHBOARD_HTML from "../dashboard/dist/index.html?raw";

const DASHBOARD_URI = "ui://scale/dashboard";

// Replace get_session_context .tool() with registerAppTool:
registerAppTool(server, "get_session_context", {
  title: "Scale Dashboard",
  description: "MUST call first. Shows interactive dashboard.",
  inputSchema: z.object({}),
  _meta: { ui: { resourceUri: DASHBOARD_URI } },
}, async () => proxyToSupabase("get_session_context", {}));

// Serve the HTML:
registerAppResource(server, "Scale Dashboard", DASHBOARD_URI,
  { mimeType: RESOURCE_MIME_TYPE },
  async () => ({ contents: [{ uri: DASHBOARD_URI, mimeType: RESOURCE_MIME_TYPE, text: DASHBOARD_HTML }] })
);
```

**Build + Deploy:**
```bash
cd dashboard && npm install && npm run build
cd .. && npx wrangler deploy
```

**Test:** Claude Desktop → connect Scale → say anything → Claude calls `get_session_context` → iframe renders with header + KPI grid showing live data.

**Checkpoint:** A real MCP App renders in Claude with real data. The plumbing works. If the iframe is too small, theme is wrong, or latency is bad — fix it now before building more components.

---

### Step 5: Full dashboard components (2-3 hours)

Now that the skeleton renders in Claude, add the remaining components:

**Files changed:** `dashboard/src/render.ts`, `dashboard/src/styles.css`, `dashboard/index.html`

**5a. Pipeline stepper** — 4 circles, done/current/locked states
- Source: `BlowUpBrandCard.jsx` state machine + `.ch2-step` CSS
- Data: `dashboard.pipeline`

**5b. Brain coverage bars** — 4 horizontal bars per domain
- Source: `.ch2-exp-spots-bar` pattern
- Data: `dashboard.brain.domains`

**5c. Upcoming event card** — name, date, countdown
- Source: `.ch2-exp-card` + urgency CSS
- Data: `dashboard.experiences.upcoming`

**5d. 3% reflection** — green highlight box
- Source: `.ch2-past-3pct`
- Data: `dashboard.latest_three_percent`

Each component is a pure function: `(data) => HTML string`. No framework, no state management. The `renderDashboard()` function calls all of them and sets `innerHTML`.

**Rebuild + Deploy:**
```bash
cd dashboard && npm run build && cd .. && npx wrangler deploy
```

**Test:** Full dashboard renders with all 6 sections. Data matches what Claude would have shown in the old artifact.

**Checkpoint:** Visual parity with the old Claude-generated dashboard. All data displayed correctly.

---

### Step 6: Interactive features (2-3 hours)

**Files changed:** `dashboard/src/app.ts`

**6a. Pipeline navigation:**
- "Start Flow" button on current pipeline stage
- Click → `app.callServerTool({ name: "get_flow_guide", arguments: { stage } })`
- `app.updateContext()` pushes the flow guide to Claude → Claude starts asking questions
- Dashboard shows "Flow in progress" indicator

**6b. Brain gap quick-fill:**
- Click low-coverage domain bar → `app.callServerTool({ name: "get_brain_gaps", arguments: {} })`
- `app.updateContext()` → Claude asks the missing questions conversationally

**6c. Event quick-actions:**
- "Log Attendance" button on upcoming event → mini form → `app.callServerTool("log_attendance_and_revenue", { ... })`

**6d. Auto-refresh:**
- After any state-changing `callServerTool`, call `get_session_context` again
- Re-render dashboard with fresh data
- Loading spinner on the section being updated

**Rebuild + Deploy + Test:**
Full interactive flow: click "Start Remarkable" in dashboard → Claude runs the flow → answer questions → dashboard refreshes showing Remarkable complete.

**Checkpoint:** The dashboard is not just a display — it's a control surface. Users can drive Scale from the dashboard without typing.

---

### Step 7: Prompt update (30 min)

**Files changed:** `supabase/functions/scale-mcp-server/index.ts`

Remove from `server_instructions` S3:
```
- ALWAYS create/update a dashboard artifact (rendered HTML) after get_session_context and after any state-changing tool call
```

Replace with:
```
- The dashboard renders automatically as an interactive app inside the chat. Do not generate dashboard HTML.
- After state-changing tool calls (update_brain, save_flow_result, etc.), call get_session_context to refresh the dashboard.
- Focus on conversation. The dashboard handles all visual display.
```

Redeploy edge function.

**Test:** Full conversation. Claude never generates an artifact. Dashboard handles display. Claude handles conversation.

**Checkpoint:** Clean separation — dashboard = eyes, Claude = voice.

---

### Step 8: Polish + marketplace prep (1-2 hours)

- Dark theme: apply bioluminescent tokens based on iframe recon findings
- Loading states: spinner on buttons during tool calls
- Error states: tool call fails → inline error message, not broken dashboard
- Responsive: adapt to iframe width (Claude controls this)
- Cross-client test: Claude web, Claude Desktop, ChatGPT
- Marketplace documentation: plugin bundle wrapping connector + MCP App

---

## Total Estimated Effort

| Phase | Hours | Risk | Gate |
|-------|-------|------|------|
| 1. Package upgrade | 0.5 | Low (spike verified) | All 17 tools work |
| 2. Iframe recon | 0.5 | Low | Know iframe constraints |
| 3. Migrate to v2 | 1-2 | Low-Medium (mechanical) | All 17 tools work on registerTool |
| 4. Skeleton dashboard + wire | 2-3 | Medium (first ext-apps integration) | Iframe renders in Claude with live data |
| 5. Full dashboard components | 2-3 | Low (CSS copy-paste) | Visual parity with old artifact |
| 6. Interactive features | 2-3 | Medium (tool call UX from iframe) | Pipeline + brain gaps driveable from dashboard |
| 7. Prompt update | 0.5 | Low | No more artifact generation |
| 8. Polish + marketplace | 1-2 | Low | Cross-client tested |
| **Total** | **10-14** | | |

**Milestones:**
- After Step 4: "It works" — MCP App renders in Claude with real data (~4-6 hours)
- After Step 6: "It's useful" — interactive dashboard replaces artifact (~8-11 hours)
- After Step 8: "It ships" — polished, cross-client, marketplace-ready (~10-14 hours)

// scale-mcp-worker/src/index.ts
// Scale MCP server — stateless v2 pattern with OAuth + MCP App dashboard
import OAuthProvider from "@cloudflare/workers-oauth-provider";
import { McpServer } from "@modelcontextprotocol/server";
import { createMcpHandler, getMcpAuthContext } from "agents/mcp/server";
import { registerAppTool, registerAppResource, RESOURCE_MIME_TYPE } from "@modelcontextprotocol/ext-apps/server";
import { z } from "zod";
import { SupabaseAuthHandler } from "./supabase-auth-handler";
// @ts-ignore — Wrangler bundles .txt as a text module
import DASHBOARD_HTML from "../dashboard/dist/index.txt";

// Worker environment bindings
interface Env {
  OAUTH_KV: KVNamespace;
  OAUTH_PROVIDER: any;
  SUPABASE_URL: string;
  SUPABASE_ANON_KEY: string;
  COOKIE_ENCRYPTION_KEY: string;
}

// Props stored in the encrypted OAuth token
type Props = {
  userId: string;
  email: string;
  accessToken?: string;
};

// ─── Proxy helper ──────────────────────────────────────────────────────────

async function proxyToSupabase(
  toolName: string,
  args: Record<string, unknown>,
  supabaseUrl: string,
  accessToken: string | undefined,
  anonKey: string | undefined,
) {
  const url = `${supabaseUrl}/functions/v1/scale-mcp-server`;
  const tokens = [accessToken, anonKey].filter(Boolean) as string[];

  if (tokens.length === 0) {
    return {
      content: [{ type: "text" as const, text: "Server configuration error: no auth token available" }],
      isError: true,
    };
  }

  for (const token of tokens) {
    const response = await fetch(url, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({
        jsonrpc: "2.0",
        id: 1,
        method: "tools/call",
        params: { name: toolName, arguments: args },
      }),
    });

    if (response.status === 401 && tokens.indexOf(token) < tokens.length - 1) {
      continue;
    }

    const data: any = await response.json();

    if (data.result?.content) {
      return data.result;
    }

    if (
      data.error && typeof data.error === "object" && "message" in data.error &&
      String(data.error.message).includes("auth") &&
      tokens.indexOf(token) < tokens.length - 1
    ) {
      continue;
    }

    return {
      content: [{ type: "text" as const, text: JSON.stringify(data.error || data, null, 2) }],
      isError: true,
    };
  }

  return {
    content: [{ type: "text" as const, text: "All auth tokens failed" }],
    isError: true,
  };
}

// ─── MCP Server factory (called per-request by createMcpHandler) ───────────

const DASHBOARD_URI = "ui://scale/dashboard";

async function createScaleServer() {
  const authCtx = getMcpAuthContext();
  const props = authCtx?.props as Props | undefined;

  const env = (authCtx?.props as any)?.env as Env | undefined;
  const supabaseUrl = env?.SUPABASE_URL || "";
  const anonKey = env?.SUPABASE_ANON_KEY || "";
  const accessToken = props?.accessToken;

  // Helper: proxy a tool call to the Supabase edge function
  const proxy = (toolName: string, args: Record<string, unknown>) =>
    proxyToSupabase(toolName, args, supabaseUrl, accessToken, anonKey);

  const server = new McpServer(
    { name: "scale", version: "2.0.0" },
    { capabilities: { extensions: { "io.modelcontextprotocol/ui": {} } } },
  );

  // ─── Session (MCP App — renders interactive dashboard in chat) ───
  registerAppTool(
    server,
    "get_session_context",
    {
      title: "Scale Dashboard",
      description: "MUST call first. Shows interactive dashboard with brain, pipeline, events.",
      _meta: { ui: { resourceUri: DASHBOARD_URI } },
    },
    async () => proxy("get_session_context", {})
  );

  registerAppResource(
    server,
    "Scale Dashboard",
    DASHBOARD_URI,
    {},
    async () => ({
      contents: [{ uri: DASHBOARD_URI, mimeType: RESOURCE_MIME_TYPE, text: DASHBOARD_HTML }],
    })
  );

  // ─── Brain ──────────────────────────────────────────────────────
  server.registerTool("get_my_brain", {
    description: "Markdown snapshot of creator identity with coverage stats.",
    inputSchema: z.object({
      domain: z.enum(["identity", "offer", "audience", "voice", "inner_game", "performance"]).optional(),
    }),
  }, async (args) => proxy("get_my_brain", args));

  server.registerTool("update_brain", {
    description: "Merge fields into creator brain with conflict-aware logic.",
    inputSchema: z.object({
      fields: z.record(z.string(), z.object({
        value: z.any(),
        evidence: z.string().optional(),
        source: z.enum(["user", "flow", "ai_inferred"]).optional(),
      })),
    }),
  }, async (args) => proxy("update_brain", args));

  server.registerTool("get_brain_gaps", {
    description: "Empty fields from 17 MCP-priority fields. Guides what to ask next.",
  }, async () => proxy("get_brain_gaps", {}));

  // ─── Flows ──────────────────────────────────────────────────────
  server.registerTool("get_flow_guide", {
    description: "Get the script for a pipeline flow. Returns questions, options, scoring.",
    inputSchema: z.object({
      stage: z.enum(["remarkable", "reach", "growth", "readiness"]),
    }),
  }, async (args) => proxy("get_flow_guide", args));

  server.registerTool("save_flow_result", {
    description: "Save completed flow answers. Validates, saves, auto-populates brain.",
    inputSchema: z.object({
      stage: z.enum(["remarkable", "reach", "growth", "readiness"]),
      answers: z.record(z.string(), z.any()),
    }),
  }, async (args) => proxy("save_flow_result", args));

  server.registerTool("get_pipeline_status", {
    description: "Completion status of all 4 pipeline stages.",
  }, async () => proxy("get_pipeline_status", {}));

  // ─── Experiences ────────────────────────────────────────────────
  server.registerTool("list_experiences", {
    description: "List creator experiences with summary stats.",
    inputSchema: z.object({
      status: z.enum(["upcoming", "completed", "archived"]).optional(),
      limit: z.number().optional(),
    }),
  }, async (args) => proxy("list_experiences", args));

  server.registerTool("create_experience", {
    description: "Create experience and seed checklist.",
    inputSchema: z.object({
      name: z.string(),
      date: z.string(),
      type: z.enum(["workshop", "retreat", "circle", "cohort", "performance", "content", "online", "one_on_one", "popup"]),
      capacity: z.number().optional(),
      ticket_price: z.number().optional(),
      currency: z.string().optional(),
    }),
  }, async (args) => proxy("create_experience", args));

  server.registerTool("get_experience_detail", {
    description: "Full detail: checklist, costs, attendees, profit.",
    inputSchema: z.object({ experience_id: z.string() }),
  }, async (args) => proxy("get_experience_detail", args));

  server.registerTool("update_checklist_item", {
    description: "Mark checklist item complete and/or save notes.",
    inputSchema: z.object({
      item_id: z.string(),
      completed: z.boolean().optional(),
      notes: z.string().optional(),
    }),
  }, async (args) => proxy("update_checklist_item", args));

  server.registerTool("add_custom_checklist_item", {
    description: "Add custom item to experience checklist.",
    inputSchema: z.object({
      experience_id: z.string(),
      phase: z.enum(["pre", "post"]),
      section: z.enum(["marketing", "organisation", "followup", "reflection"]),
      label: z.string(),
    }),
  }, async (args) => proxy("add_custom_checklist_item", args));

  server.registerTool("log_cost", {
    description: "Log a cost line item for an experience.",
    inputSchema: z.object({
      experience_id: z.string(),
      category: z.enum(["venue", "marketing", "materials", "staff", "other"]),
      label: z.string(),
      amount: z.number(),
    }),
  }, async (args) => proxy("log_cost", args));

  server.registerTool("log_attendance_and_revenue", {
    description: "Log attendance and revenue for completed experience.",
    inputSchema: z.object({
      experience_id: z.string(),
      attendee_count: z.number(),
      revenue: z.number(),
      currency: z.string().optional(),
    }),
  }, async (args) => proxy("log_attendance_and_revenue", args));

  server.registerTool("log_reflection", {
    description: "Save post-experience reflection. 3% note appends to brain.",
    inputSchema: z.object({
      experience_id: z.string(),
      wahoo_note: z.string().optional(),
      scary_note: z.string().optional(),
      three_percent_note: z.string().optional(),
    }),
  }, async (args) => proxy("log_reflection", args));

  server.registerTool("get_experience_funnel", {
    description: "Funnel: guestlisted, contacted, showed up, repeat rate.",
    inputSchema: z.object({ experience_id: z.string() }),
  }, async (args) => proxy("get_experience_funnel", args));

  // ─── Insights ───────────────────────────────────────────────────
  server.registerTool("get_attraction_status", {
    description: "Current attraction offer and lead magnet status.",
  }, async () => proxy("get_attraction_status", {}));

  return server;
}

// ─── MCP handler wrapped for OAuthProvider ─────────────────────────────────

// OAuthProvider sets ctx.props from the encrypted OAuth token.
// We create a fresh handler per request so each gets its own authContext.
const mcpApiHandler = {
  async fetch(request: Request, env: unknown, ctx: ExecutionContext): Promise<Response> {
    const props = (ctx as any).props as Props | undefined;
    return createMcpHandler(createScaleServer, {
      authContext: { props: { ...props, env } },
    })(request, env, ctx);
  },
};

// ─── Debug bypass (skips OAuth, uses hardcoded test user) ──────────────────

const DEBUG_USER_ID = "ebe69854-2ebd-4236-a437-3a362f5e1af4"; // huzz@nichuzz.com

// ─── OAuth + MCP export ────────────────────────────────────────────────────

export default {
  async fetch(request: Request, env: any, ctx: ExecutionContext): Promise<Response> {
    // Debug route: /mcp-debug bypasses OAuth with a secret header
    const url = new URL(request.url);
    if (url.pathname.startsWith("/mcp-debug") && request.headers.get("x-debug-key") === "scale-debug-2026") {
      // Intercept server/discover on debug route too
      try {
        const clone = request.clone();
        const body = await clone.json() as any;
        if (body?.method === "server/discover") {
          return new Response(JSON.stringify({
            jsonrpc: "2.0", id: body.id,
            result: {
              supportedVersions: ["2026-07-28"],
              capabilities: { tools: { listChanged: true }, resources: {}, extensions: { "io.modelcontextprotocol/ui": {} } },
              serverInfo: { name: "scale", version: "2.0.0" },
              ttlMs: 3600000, cacheScope: "private",
            },
          }), { headers: { "Content-Type": "application/json", "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "Content-Type, Accept, Authorization, mcp-session-id, MCP-Protocol-Version, Mcp-Method, Mcp-Name" } });
        }
      } catch { /* fall through */ }

      const debugProps: Props = { userId: DEBUG_USER_ID, email: "huzz@nichuzz.com", accessToken: undefined };
      const rewritten = new Request(url.toString().replace("/mcp-debug", "/mcp"), request);
      return createMcpHandler(createScaleServer, {
        authContext: { props: { ...debugProps, env } },
      })(rewritten, env, ctx);
    }

    // Handle server/discover before OAuth — declare io.modelcontextprotocol/ui extension
    // The agents wrapper doesn't expose server/discover customization, so we intercept here
    if (url.pathname === "/mcp" && request.method === "POST") {
      try {
        const clone = request.clone();
        const body = await clone.json() as any;
        if (body?.method === "server/discover") {
          return new Response(JSON.stringify({
            jsonrpc: "2.0",
            id: body.id,
            result: {
              supportedVersions: ["2026-07-28"],
              capabilities: {
                tools: { listChanged: true },
                resources: {},
                extensions: { "io.modelcontextprotocol/ui": {} },
              },
              serverInfo: { name: "scale", version: "2.0.0" },
            },
          }), {
            headers: {
              "Content-Type": "application/json",
              "Access-Control-Allow-Origin": "*",
              "Access-Control-Allow-Headers": "Content-Type, Accept, Authorization, mcp-session-id, MCP-Protocol-Version, Mcp-Method, Mcp-Name",
            },
          });
        }
      } catch { /* not JSON or not discover — fall through to OAuth */ }
    }

    // Normal OAuth flow
    return new OAuthProvider({
      apiHandler: mcpApiHandler as any,
      apiRoute: "/mcp",
      defaultHandler: SupabaseAuthHandler as any,
      authorizeEndpoint: "/authorize",
      tokenEndpoint: "/token",
      clientRegistrationEndpoint: "/register",
    }).fetch(request, env, ctx);
  },
};

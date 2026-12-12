import OAuthProvider from "@cloudflare/workers-oauth-provider";
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { McpAgent } from "agents/mcp";
import { z } from "zod";
import { SupabaseAuthHandler } from "./supabase-auth-handler";

// Worker environment bindings
interface Env {
  MCP_OBJECT: DurableObjectNamespace;
  OAUTH_KV: KVNamespace;
  OAUTH_PROVIDER: any;
  SUPABASE_URL: string;
  SUPABASE_ANON_KEY: string;
  COOKIE_ENCRYPTION_KEY: string;
}

// Props stored in the encrypted OAuth token — available as this.props in MCP tools
type Props = {
  userId: string;
  email: string;
  accessToken?: string;
};

export class ScaleMCP extends McpAgent<Env, Record<string, never>, Props> {
  server = new McpServer({
    name: "scale",
    version: "1.0.0",
  });

  async init() {
    // ─── Session ────────────────────────────────────────────────────
    this.server.tool(
      "get_session_context",
      "MUST call first. Returns user state, dashboard data, behavioral instruction.",
      {},
      async () => this.proxyToSupabase("get_session_context", {})
    );

    // ─── Brain ──────────────────────────────────────────────────────
    this.server.tool(
      "get_my_brain",
      "Markdown snapshot of creator identity with coverage stats.",
      {
        domain: z
          .enum(["identity", "offer", "audience", "voice", "inner_game", "performance"])
          .optional(),
      },
      async (args) => this.proxyToSupabase("get_my_brain", args)
    );

    this.server.tool(
      "update_brain",
      "Merge fields into creator brain with conflict-aware logic.",
      {
        fields: z.record(
          z.string(),
          z.object({
            value: z.any(),
            evidence: z.string().optional(),
            source: z.enum(["user", "flow", "ai_inferred"]).optional(),
          })
        ),
      },
      async (args) => this.proxyToSupabase("update_brain", args)
    );

    this.server.tool(
      "get_brain_gaps",
      "Empty fields from 17 MCP-priority fields. Guides what to ask next.",
      {},
      async () => this.proxyToSupabase("get_brain_gaps", {})
    );

    // ─── Flows ──────────────────────────────────────────────────────
    this.server.tool(
      "get_flow_guide",
      "Get the script for a pipeline flow. Returns questions, options, scoring.",
      {
        stage: z.enum(["remarkable", "reach", "growth", "readiness"]),
      },
      async (args) => this.proxyToSupabase("get_flow_guide", args)
    );

    this.server.tool(
      "save_flow_result",
      "Save completed flow answers. Validates, saves, auto-populates brain.",
      {
        stage: z.enum(["remarkable", "reach", "growth", "readiness"]),
        answers: z.record(z.string(), z.any()),
      },
      async (args) => this.proxyToSupabase("save_flow_result", args)
    );

    this.server.tool(
      "get_pipeline_status",
      "Completion status of all 4 pipeline stages.",
      {},
      async () => this.proxyToSupabase("get_pipeline_status", {})
    );

    // ─── Experiences ────────────────────────────────────────────────
    this.server.tool(
      "list_experiences",
      "List creator experiences with summary stats.",
      {
        status: z.enum(["upcoming", "completed", "archived"]).optional(),
        limit: z.number().optional(),
      },
      async (args) => this.proxyToSupabase("list_experiences", args)
    );

    this.server.tool(
      "create_experience",
      "Create experience and seed checklist.",
      {
        name: z.string(),
        date: z.string(),
        type: z.enum([
          "workshop",
          "retreat",
          "circle",
          "cohort",
          "performance",
          "content",
          "online",
          "one_on_one",
          "popup",
        ]),
        capacity: z.number().optional(),
        ticket_price: z.number().optional(),
        currency: z.string().optional(),
      },
      async (args) => this.proxyToSupabase("create_experience", args)
    );

    this.server.tool(
      "get_experience_detail",
      "Full detail: checklist, costs, attendees, profit.",
      {
        experience_id: z.string(),
      },
      async (args) => this.proxyToSupabase("get_experience_detail", args)
    );

    this.server.tool(
      "update_checklist_item",
      "Mark checklist item complete and/or save notes.",
      {
        item_id: z.string(),
        completed: z.boolean().optional(),
        notes: z.string().optional(),
      },
      async (args) => this.proxyToSupabase("update_checklist_item", args)
    );

    this.server.tool(
      "add_custom_checklist_item",
      "Add custom item to experience checklist.",
      {
        experience_id: z.string(),
        phase: z.enum(["pre", "post"]),
        section: z.enum(["marketing", "organisation", "followup", "reflection"]),
        label: z.string(),
      },
      async (args) => this.proxyToSupabase("add_custom_checklist_item", args)
    );

    this.server.tool(
      "log_cost",
      "Log a cost line item for an experience.",
      {
        experience_id: z.string(),
        category: z.enum(["venue", "marketing", "materials", "staff", "other"]),
        label: z.string(),
        amount: z.number(),
      },
      async (args) => this.proxyToSupabase("log_cost", args)
    );

    this.server.tool(
      "log_attendance_and_revenue",
      "Log attendance and revenue for completed experience.",
      {
        experience_id: z.string(),
        attendee_count: z.number(),
        revenue: z.number(),
        currency: z.string().optional(),
      },
      async (args) => this.proxyToSupabase("log_attendance_and_revenue", args)
    );

    this.server.tool(
      "log_reflection",
      "Save post-experience reflection. 3% note appends to brain.",
      {
        experience_id: z.string(),
        wahoo_note: z.string().optional(),
        scary_note: z.string().optional(),
        three_percent_note: z.string().optional(),
      },
      async (args) => this.proxyToSupabase("log_reflection", args)
    );

    this.server.tool(
      "get_experience_funnel",
      "Funnel: guestlisted → contacted → showed up → repeat rate.",
      {
        experience_id: z.string(),
      },
      async (args) => this.proxyToSupabase("get_experience_funnel", args)
    );

    // ─── Insights ───────────────────────────────────────────────────
    this.server.tool(
      "get_attraction_status",
      "Current attraction offer and lead magnet status.",
      {},
      async () => this.proxyToSupabase("get_attraction_status", {})
    );
  }

  // Proxy a tool call to the Supabase MCP server
  private async proxyToSupabase(
    toolName: string,
    args: Record<string, unknown>
  ) {
    const url = `${this.env.SUPABASE_URL}/functions/v1/scale-mcp-server`;

    // Try tokens in order: user's Supabase JWT → KV fallback
    let apiKeyFromKV: string | null = null;
    if (!this.props?.accessToken) {
      // Durable Objects may not receive Worker secrets — read from KV as fallback
      apiKeyFromKV = await this.env.OAUTH_KV.get("SUPABASE_ANON_KEY");
    }
    const tokens = [
      this.props?.accessToken,
      apiKeyFromKV,
    ].filter(Boolean) as string[];

    if (tokens.length === 0) {
      return {
        content: [
          {
            type: "text" as const,
            text: "Server configuration error: no auth token available",
          },
        ],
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

      // If auth failed (401), try next token
      if (
        response.status === 401 &&
        tokens.indexOf(token) < tokens.length - 1
      ) {
        continue;
      }

      const data: any = await response.json();

      if (data.result?.content) {
        return data.result;
      }

      // Check if it's an auth error and we have more tokens to try
      if (
        data.error &&
        typeof data.error === "object" &&
        "message" in data.error &&
        String(data.error.message).includes("auth") &&
        tokens.indexOf(token) < tokens.length - 1
      ) {
        continue;
      }

      return {
        content: [
          {
            type: "text" as const,
            text: JSON.stringify(data.error || data, null, 2),
          },
        ],
        isError: true,
      };
    }

    return {
      content: [{ type: "text" as const, text: "All auth tokens failed" }],
      isError: true,
    };
  }
}

export default new OAuthProvider({
  apiHandler: ScaleMCP.serve("/mcp"),
  apiRoute: "/mcp",
  defaultHandler: SupabaseAuthHandler,
  authorizeEndpoint: "/authorize",
  tokenEndpoint: "/token",
  clientRegistrationEndpoint: "/register",
});

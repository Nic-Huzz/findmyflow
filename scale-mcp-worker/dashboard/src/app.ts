// Scale Dashboard — MCP App
// Renders inside Claude's chat as an interactive iframe
// Layout: Header → Event Node Stepper (vertical) → KPIs → 3% Reflection

import { App } from "@modelcontextprotocol/ext-apps";

// ─── Types ─────────────────────────────────────────────────────────────────

interface DashboardData {
  brain: { coverage_pct: number; domains: Record<string, { filled: number; total: number }> };
  pipeline: Record<string, { complete: boolean; locked?: boolean; summary: string | null }>;
  experiences: {
    upcoming: { name: string; date: string; id?: string } | null;
    completed: number; total_revenue: number; average_attendees: number; repeat_rate: number;
  };
  latest_three_percent: string | null;
}

interface SessionData {
  server_instructions: string;
  user_state: "new" | "returning" | "active";
  dashboard: DashboardData;
  insights?: string[];
}

interface ChecklistItem {
  id: string; label: string; completed: boolean; notes: string | null; is_custom: boolean;
}

interface ExperienceDetail {
  experience: { id: string; name: string; date: string; type: string; status: string; capacity: number | null; revenue: number };
  checklist: { pre: Record<string, ChecklistItem[]>; post: Record<string, ChecklistItem[]> };
  attendee_count: number; profit: number;
}

// ─── Node config (matches pipelineConfig.js) ───────────────────────────────

interface NodeMetric {
  key: string;
  label: string;
  prompt: string;
}

interface NodeDef {
  key: string;
  label: string;
  icon: string;
  checklistSection: string | null;
  phase: string | null;
  modules: { key: string; name: string; icon: string }[];
  metrics?: NodeMetric[];
}

const NODES: NodeDef[] = [
  { key: "attract", label: "Tell People", icon: "📣", checklistSection: "marketing", phase: "pre",
    modules: [
      { key: "attraction_offer", name: "Ways to Attract", icon: "🎁" },
      { key: "leads_strategy", name: "Find Your Attendees", icon: "📢" },
      { key: "blow_up_brand", name: "Find What Makes You Different", icon: "🔥" },
    ] },
  { key: "capture", label: "Get Details", icon: "🔗", checklistSection: null, phase: null,
    modules: [
      { key: "funnel_builder", name: "Build Your Capture Page", icon: "🌐" },
    ],
    metrics: [
      { key: "clicks", label: "Link clicks", prompt: "I want to log link clicks for my upcoming event. How many clicks did I get?" },
      { key: "signups", label: "Expressions of interest", prompt: "I want to log signups or expressions of interest for my upcoming event. How many people signed up?" },
    ] },
  { key: "convert", label: "Fill Spots", icon: "💰", checklistSection: null, phase: null,
    modules: [
      { key: "launch_readiness", name: "Launch Readiness", icon: "🚀" },
    ],
    metrics: [
      { key: "tickets", label: "Tickets sold", prompt: "I want to log ticket sales for my upcoming event. How many tickets have been sold?" },
      { key: "revenue", label: "Revenue", prompt: "I want to log revenue for my upcoming event. How much revenue has come in?" },
    ] },
  { key: "deliver", label: "Show Time", icon: "🎪", checklistSection: "organisation", phase: "pre",
    modules: [] },
  { key: "grow", label: "Keep Connected", icon: "🌱", checklistSection: "followup", phase: "post",
    modules: [
      { key: "scale_income", name: "Grow Your Earnings", icon: "📈" },
    ] },
];

// ─── State ──────────────────────────────────────────────────────────────────

const appEl = document.getElementById("app")!;
let sessionData: SessionData | null = null;
let experienceDetail: ExperienceDetail | null = null;
let expandedNode: string | null = null;

const app = new App({ name: "Scale Dashboard", version: "2.0.0" });

app.ontoolresult = (result: any) => {
  try {
    const text = result.content?.find((c: any) => c.type === "text")?.text;
    if (!text) return;
    const data = JSON.parse(text);
    if (data.dashboard) {
      sessionData = data as SessionData;
      experienceDetail = null;
      expandedNode = null;
      render();
      loadEventDetail();
    }
  } catch { /* ignore non-dashboard results */ }
};

app.connect();

// ─── Auto-load event detail after session context ──────────────────────────

async function loadEventDetail() {
  if (!sessionData?.dashboard.experiences.upcoming) return;
  const upcomingId = (sessionData.dashboard.experiences.upcoming as any).id;
  if (!upcomingId) {
    // No ID in upcoming — try list_experiences to get the ID
    try {
      const listResult = await app.callServerTool({ name: "list_experiences", arguments: { status: "upcoming", limit: 1 } });
      const listText = listResult.content?.find((c): c is { type: "text"; text: string } => c.type === "text")?.text;
      if (listText) {
        const listData = JSON.parse(listText);
        const firstExp = listData.experiences?.[0];
        if (firstExp?.id) {
          await fetchEventDetail(firstExp.id);
        }
      }
    } catch { /* silently fail */ }
    return;
  }
  await fetchEventDetail(upcomingId);
}

async function fetchEventDetail(expId: string) {
  try {
    const result = await app.callServerTool({ name: "get_experience_detail", arguments: { experience_id: expId } });
    const text = result.content?.find((c): c is { type: "text"; text: string } => c.type === "text")?.text;
    if (text) {
      experienceDetail = JSON.parse(text);
      render();
    }
  } catch { /* silently fail — dashboard shows without node detail */ }
}

// ─── Click handler ─────────────────────────────────────────────────────────

document.addEventListener("click", async (e) => {
  const target = e.target as HTMLElement;

  // Node expand/collapse
  const nodeEl = target.closest("[data-node]") as HTMLElement | null;
  if (nodeEl && !target.closest("[data-action]")) {
    const key = nodeEl.getAttribute("data-node")!;
    expandedNode = expandedNode === key ? null : key;
    render();
    return;
  }

  // Action buttons
  const btn = target.closest("[data-action]") as HTMLElement | null;
  if (!btn || btn.classList.contains("loading")) return;

  const action = btn.getAttribute("data-action")!;
  const argsStr = btn.getAttribute("data-args") || "{}";
  const args = JSON.parse(argsStr);

  btn.classList.add("loading");
  const originalText = btn.textContent;
  btn.textContent = "Loading...";

  try {
    if (action === "context") {
      await app.sendMessage({ role: "user", content: [{ type: "text", text: args.message }] });
    } else {
      const result = await app.callServerTool({ name: action, arguments: args });
      const textBlock = result.content?.find((c): c is { type: "text"; text: string } => c.type === "text");
      await app.sendMessage({
        role: "user",
        content: [{ type: "text", text: `[Dashboard: ${action}] ${(textBlock?.text || "").slice(0, 500)}` }],
      });

      const stateChanging = ["save_flow_result", "update_brain", "create_experience", "log_attendance_and_revenue", "log_reflection", "update_checklist_item"];
      if (stateChanging.includes(action)) {
        const refreshResult = await app.callServerTool({ name: "get_session_context", arguments: {} });
        try {
          const refreshText = refreshResult.content?.find((c): c is { type: "text"; text: string } => c.type === "text");
          if (refreshText?.text) {
            const refreshData = JSON.parse(refreshText.text) as SessionData;
            if (refreshData.dashboard) { sessionData = refreshData; render(); loadEventDetail(); }
          }
        } catch { /* stale data until next load */ }
      }
    }
  } catch {
    btn.textContent = "Error";
    setTimeout(() => { btn.textContent = originalText; btn.classList.remove("loading"); }, 2000);
    return;
  }

  btn.textContent = originalText;
  btn.classList.remove("loading");
});

// ─── Render ────────────────────────────────────────────────────────────────

function render() {
  if (!sessionData) { appEl.innerHTML = `<div class="loading">Loading dashboard...</div>`; return; }
  const d = sessionData.dashboard;
  const s = sessionData.user_state;

  appEl.innerHTML = [
    renderHeader(d, s),
    renderEventSection(d),
    renderKpiGrid(d),
    renderInsights(sessionData.insights),
    renderThreePercent(d),
  ].join("");
}

// ─── Header ────────────────────────────────────────────────────────────────

function renderHeader(d: DashboardData, state: string): string {
  const labels: Record<string, string> = { new: "New Creator", returning: "In Progress", active: "Active" };
  return `
    <div class="dash-header">
      <div class="dash-header-row">
        <div>
          <div class="dash-header-title">Personal Monopoly</div>
          <span class="dash-state dash-state-${state}">${labels[state] || state}</span>
        </div>
        <div class="dash-coverage-ring">
          <svg viewBox="0 0 36 36" class="dash-ring-svg">
            <path class="dash-ring-bg" d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"/>
            <path class="dash-ring-fill" stroke-dasharray="${d.brain.coverage_pct}, 100" d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"/>
          </svg>
          <div class="dash-ring-text">${d.brain.coverage_pct}%</div>
        </div>
      </div>
    </div>
  `;
}

// ─── Event Section (vertical node stepper) ─────────────────────────────────

function renderEventSection(d: DashboardData): string {
  const up = d.experiences.upcoming;

  if (!up) {
    return `
      <div class="dash-card">
        <div class="dash-card-title">Your Next Event</div>
        <div class="dash-empty">No upcoming events</div>
        <button class="dash-btn-gold" data-action="context" data-args='${JSON.stringify({ message: "I want to create my next event. Ask me about the name, date, and type." })}'>When's your next event?</button>
      </div>
    `;
  }

  const eventDate = new Date(up.date);
  const daysAway = Math.ceil((eventDate.getTime() - Date.now()) / (1000 * 60 * 60 * 24));
  let urgency = "";
  if (daysAway <= 3) urgency = "urgent";
  else if (daysAway <= 7) urgency = "soon";

  return `
    <div class="dash-card">
      <div class="dash-event-header ${urgency}">
        <div>
          <div class="dash-event-name">${up.name}</div>
          <div class="dash-event-meta">${formatDate(up.date)} · ${daysAway <= 0 ? "Today" : `${daysAway}d away`}</div>
        </div>
      </div>
      ${renderNodeStepper()}
    </div>
  `;
}

function renderNodeStepper(): string {
  const cl = experienceDetail?.checklist;

  const nodesHtml = NODES.map((node, i) => {
    const items = getNodeChecklist(node, cl);
    const done = items.filter(it => it.completed).length;
    const total = items.length;
    const pct = total > 0 ? Math.round((done / total) * 100) : (node.checklistSection ? 0 : -1);
    const isExpanded = expandedNode === node.key;
    const isLast = i === NODES.length - 1;

    return `
      <div class="dash-node ${isExpanded ? "expanded" : ""}" data-node="${node.key}">
        <div class="dash-node-row">
          <div class="dash-node-track">
            <div class="dash-node-dot ${pct === 100 ? "done" : pct > 0 ? "active" : ""}">${node.icon}</div>
            ${!isLast ? `<div class="dash-node-line ${pct === 100 ? "done" : ""}"></div>` : ""}
          </div>
          <div class="dash-node-content">
            <div class="dash-node-label">${node.label}</div>
            ${pct >= 0 ? `<div class="dash-node-progress">${done}/${total}</div>` : `<div class="dash-node-progress">—</div>`}
          </div>
          <div class="dash-node-chevron">${isExpanded ? "▾" : "›"}</div>
        </div>
        ${isExpanded ? renderNodeExpanded(node, items) : ""}
      </div>
    `;
  }).join("");

  if (!experienceDetail) {
    return `<div class="dash-nodes-loading">Loading event details...</div>`;
  }

  return `<div class="dash-nodes">${nodesHtml}</div>`;
}

function getNodeChecklist(node: typeof NODES[0], cl: ExperienceDetail["checklist"] | undefined): ChecklistItem[] {
  if (!cl || !node.checklistSection || !node.phase) return [];
  const phase = node.phase as "pre" | "post";
  return cl[phase]?.[node.checklistSection] || [];
}

function renderNodeExpanded(node: NodeDef, items: ChecklistItem[]): string {
  // Checklist items (for nodes that have them)
  const checklistHtml = items.length > 0
    ? items.map(it => `
        <div class="dash-check-item ${it.completed ? "done" : ""}">
          <span class="dash-check-box">${it.completed ? "✓" : "○"}</span>
          <span class="dash-check-label">${it.label}</span>
        </div>
      `).join("")
    : "";

  // Metric tracking buttons (for Capture/Convert)
  const metricsHtml = node.metrics && node.metrics.length > 0
    ? node.metrics.map(m => `
        <button class="dash-metric-btn" data-action="context" data-args='${JSON.stringify({ message: m.prompt })}'>
          <span class="dash-metric-icon">📊</span>
          <span>Log ${m.label}</span>
        </button>
      `).join("")
    : "";

  // Module buttons
  const modulesHtml = node.modules.length > 0
    ? node.modules.map(m => `
        <button class="dash-module-btn" data-action="context" data-args='${JSON.stringify({ message: `I want to work on "${m.name}" for my upcoming event. Guide me through it.` })}'>
          <span>${m.icon}</span> ${m.name}
        </button>
      `).join("")
    : "";

  // Empty state only if no checklist AND no metrics AND no modules
  const emptyHtml = !checklistHtml && !metricsHtml && !modulesHtml
    ? `<div class="dash-node-empty">No items yet</div>`
    : "";

  return `
    <div class="dash-node-expanded">
      ${checklistHtml}
      ${metricsHtml ? `<div class="dash-metrics">${metricsHtml}</div>` : ""}
      ${modulesHtml ? `<div class="dash-modules">${modulesHtml}</div>` : ""}
      ${emptyHtml}
    </div>
  `;
}

// ─── KPI Grid ──────────────────────────────────────────────────────────────

function renderKpiGrid(d: DashboardData): string {
  const exp = d.experiences;
  if (exp.completed === 0) return "";
  const kpis = [
    { val: String(exp.completed), label: "Events" },
    { val: formatRevenue(exp.total_revenue), label: "Revenue" },
    { val: String(exp.average_attendees), label: "Avg Attend" },
    { val: `${exp.repeat_rate}%`, label: "Repeat" },
  ];
  return `
    <div class="dash-kpi-grid">
      ${kpis.map(k => `<div class="dash-kpi"><div class="dash-kpi-val">${k.val}</div><div class="dash-kpi-label">${k.label}</div></div>`).join("")}
    </div>
  `;
}

// ─── Insights ──────────────────────────────────────────────────────────────

function renderInsights(insights?: string[]): string {
  if (!insights || insights.length === 0) return "";
  return `
    <div class="dash-card dash-insights">
      ${insights.map(i => `<div class="dash-insight">${i}</div>`).join("")}
    </div>
  `;
}

// ─── 3% Reflection ─────────────────────────────────────────────────────────

function renderThreePercent(d: DashboardData): string {
  if (!d.latest_three_percent) return "";
  return `
    <div class="dash-card dash-3pct">
      <div class="dash-3pct-label">LATEST 3% IMPROVEMENT</div>
      <div class="dash-3pct-text">"${d.latest_three_percent}"</div>
    </div>
  `;
}

// ─── Helpers ───────────────────────────────────────────────────────────────

function formatRevenue(amount: number): string {
  if (amount === 0) return "0";
  if (amount >= 1_000_000) return `${(amount / 1_000_000).toFixed(1)}M`;
  if (amount >= 1_000) return `${(amount / 1_000).toFixed(1)}k`;
  return String(amount);
}

function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString("en-US", { month: "short", day: "numeric" });
}

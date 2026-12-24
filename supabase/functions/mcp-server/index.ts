// supabase/functions/mcp-server/index.ts
// MCP server V2 for Vibe Rise — 4 tools: get_next_step, get_game_state, get_guru_context, log_progress
// Implements MCP Streamable HTTP (JSON-RPC 2.0) directly. No SDK dependency.

import { authenticateRequest, corsHeaders, type AuthResult } from '../_shared/auth.ts'

// --- Constants ---
const MCP_PROTOCOL_VERSION = '2025-03-26'
const SERVER_INFO = { name: 'viberise', version: '2.0.0' }
const SITE_URL = Deno.env.get('SITE_URL') || 'https://viberise.nichuzz.com'

// --- JSON-RPC helpers ---

function jsonRpcResponse(id: number | string, result: any): Response {
  return new Response(
    JSON.stringify({ jsonrpc: '2.0', id, result }),
    { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
  )
}

function jsonRpcError(id: number | string | null, code: number, message: string): Response {
  return new Response(
    JSON.stringify({ jsonrpc: '2.0', id, error: { code, message } }),
    { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
  )
}

function textResult(data: any): any {
  return { content: [{ type: 'text', text: JSON.stringify(data, null, 2) }] }
}

function errorResult(message: string): any {
  return { content: [{ type: 'text', text: JSON.stringify({ error: message }) }], isError: true }
}

const PARSE_ERROR = -32700
const INVALID_REQUEST = -32600
const METHOD_NOT_FOUND = -32601
const INVALID_PARAMS = -32602
const INTERNAL_ERROR = -32603

// --- Sell Out config (18 steps across 4 phases) ---

const SELLOUT_PHASES = [
  {
    id: 'foundation', label: 'Foundation',
    steps: [
      { id: 'build_core_offer', label: 'Build Your Core Offer', method: 'conversation', guru: 'hormozi-offers' },
      { id: 'package_offer_stack', label: 'Package Your Offer Stack', method: 'conversation', guru: 'hormozi-offers' },
      { id: 'choose_lead_magnet', label: 'Choose Your Lead Magnet', method: 'conversation', guru: 'hormozi-leads' },
      { id: 'choose_leads_strategy', label: 'Choose Your Leads Strategy', method: 'conversation', guru: 'hormozi-leads' },
      { id: 'set_pricing', label: 'Set Pricing', method: 'conversation', guru: 'hormozi-offers' },
    ],
  },
  {
    id: 'attract', label: 'Attract',
    steps: [
      { id: 'content_plan', label: 'Create a Content Plan', method: 'conversation', guru: 'content-strategy' },
      { id: 'build_landing_page', label: 'Build a Landing Page', method: 'conversation', guru: 'landing-page-copy' },
      { id: 'first_posts', label: 'Publish First 3 Posts', method: 'app', link: '/crm/content-create', guru: 'social-content' },
      { id: 'warm_outreach', label: 'Start Warm Outreach', method: 'app', link: '/crm/warm-outreach', guru: 'dm-copy' },
    ],
  },
  {
    id: 'nurture', label: 'Nurture',
    steps: [
      { id: 'add_contacts', label: 'Add First Contacts', method: 'app', link: '/crm/contacts' },
      { id: 'welcome_sequence', label: 'Create Welcome Email Sequence', method: 'conversation', guru: 'email-sequence' },
      { id: 'sales_pipeline', label: 'Set Up Sales Pipeline', method: 'app', link: '/crm/sales' },
      { id: 'sales_script', label: 'Save a Sales Script', method: 'conversation', guru: 'hormozi-offers' },
    ],
  },
  {
    id: 'optimise', label: 'Optimise',
    steps: [
      { id: 'expense_tracking', label: 'Set Up Expense Tracking', method: 'app', link: '/crm/tools/expenses' },
      { id: 'first_report', label: 'Review First Report', method: 'app', link: '/crm/reports' },
      { id: 'design_upsell', label: 'Design Upsell', method: 'conversation', guru: 'hormozi-offers' },
      { id: 'design_downsell', label: 'Design Downsell', method: 'conversation', guru: 'hormozi-offers' },
      { id: 'design_continuity', label: 'Design Continuity', method: 'conversation', guru: 'hormozi-models' },
    ],
  },
]

const STEP_TO_FLOW: Record<string, string> = {
  'build_core_offer': 'attraction-offer',
  'choose_lead_magnet': 'lead-magnet',
  'choose_leads_strategy': 'leads-strategy',
  'design_upsell': 'upsell',
  'design_downsell': 'downsell',
  'design_continuity': 'continuity',
}

// --- Helpers ---

function computeTier(currentCount: number, thresholds: number[]): number {
  if (!thresholds || thresholds.length === 0) return 0
  let tier = 0
  for (let i = 0; i < thresholds.length; i++) {
    if (currentCount >= thresholds[i]) tier = i + 1
    else break
  }
  return tier
}

function computeProgressPct(tasks: any[]): number {
  if (tasks.length === 0) return 0
  const done = tasks.filter((t: any) => {
    if (t.task_type === 'setup') return !!t.completed_at
    if (t.task_type === 'tier') return (t.current_tier || 0) > 0
    return false
  }).length
  return Math.round((done / tasks.length) * 100)
}

function buildSelloutProgress(rows: any[]): Record<string, string> {
  const result: Record<string, string> = {}
  for (const phase of SELLOUT_PHASES) {
    const completedCount = phase.steps.filter(step =>
      rows.some((r: any) => r.phase === phase.id && r.system_id === step.id && r.completed)
    ).length
    result[phase.id] = `${completedCount}/${phase.steps.length}`
  }
  return result
}

function findCurrentSelloutStep(rows: any[]): { phase: string; step: string } | null {
  for (const phase of SELLOUT_PHASES) {
    for (const step of phase.steps) {
      const done = rows.some((r: any) => r.phase === phase.id && r.system_id === step.id && r.completed)
      if (!done) return { phase: phase.id, step: step.id }
    }
  }
  return null
}

function buildTrackShape(t: any): any {
  return {
    label: t.label,
    current_tier: t.current_tier || 0,
    max_tier: t.tier_thresholds?.length || 0,
    current_value: t.current_count || 0,
    next_threshold: t.tier_thresholds?.[(t.current_tier || 0)] ?? null,
  }
}

async function incrementTierTask(
  sb: any, taskId: string, increment: number, opts: { useMax?: boolean } = {}
): Promise<any> {
  const { data: task } = await sb
    .from('milestone_tasks')
    .select('current_count, tier_thresholds')
    .eq('id', taskId)
    .single()

  if (!task) return null

  const newCount = opts.useMax
    ? Math.max(task.current_count || 0, increment)
    : (task.current_count || 0) + increment

  const newTier = computeTier(newCount, task.tier_thresholds || [])

  const { data } = await sb
    .from('milestone_tasks')
    .update({ current_count: newCount, current_tier: newTier, updated_at: new Date().toISOString() })
    .eq('id', taskId)
    .select()
    .single()

  return data
}

/**
 * Reinforcement engine — fires after a monopoly_move is saved.
 * Ported from src/lib/ambitionService.js:225-330.
 */
async function reinforceFromMove(sb: any, move: any, userId: string): Promise<string[]> {
  if (!move || !userId) return []

  const [questMsRes, globalMsRes] = await Promise.all([
    sb.from('ambition_milestones').select('id, milestone_type').eq('user_id', userId).eq('quest_id', move.quest_id),
    sb.from('ambition_milestones').select('id, milestone_type').eq('user_id', userId).is('quest_id', null),
  ])

  const allMilestones = [...(questMsRes.data || []), ...(globalMsRes.data || [])]
  if (allMilestones.length === 0) return []

  const milestoneByType: Record<string, string> = {}
  for (const ms of allMilestones) {
    milestoneByType[ms.milestone_type] = ms.id
  }

  const reinforcedIds: string[] = []

  async function findTask(milestoneType: string, label: string): Promise<any> {
    const milestoneId = milestoneByType[milestoneType]
    if (!milestoneId) return null
    const { data } = await sb.from('milestone_tasks')
      .select('id, current_count, tier_thresholds, task_type')
      .eq('milestone_id', milestoneId).eq('label', label).maybeSingle()
    return data
  }

  // revenue_actual > 0 → Get Paid tracks
  if (move.revenue_actual > 0) {
    const singleSaleTask = await findTask('get_paid', 'Single sale')
    if (singleSaleTask) {
      const updated = await incrementTierTask(sb, singleSaleTask.id, move.revenue_actual, { useMax: true })
      if (updated) reinforcedIds.push(singleSaleTask.id)
    }

    const monthlyIncomeTask = await findTask('get_paid', 'Monthly income')
    if (monthlyIncomeTask) {
      const now = new Date()
      const monthStart = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-01`
      const { data: monthMoves } = await sb.from('monopoly_moves')
        .select('revenue_actual')
        .eq('user_id', userId).eq('quest_id', move.quest_id)
        .gt('revenue_actual', 0).gte('created_at', monthStart)

      const monthlyTotal = (monthMoves || []).reduce((sum: number, m: any) => sum + (m.revenue_actual || 0), 0)
      const newTier = computeTier(monthlyTotal, monthlyIncomeTask.tier_thresholds || [])
      await sb.from('milestone_tasks').update({
        current_count: monthlyTotal,
        current_tier: newTier,
        updated_at: new Date().toISOString(),
      }).eq('id', monthlyIncomeTask.id)
      reinforcedIds.push(monthlyIncomeTask.id)
    }
  }

  // people_actual > 0 → Master It tracks
  if (move.people_actual > 0) {
    const sessionsTask = await findTask('master_it', 'Sessions delivered')
    if (sessionsTask) {
      const updated = await incrementTierTask(sb, sessionsTask.id, 1)
      if (updated) reinforcedIds.push(sessionsTask.id)
    }

    const sizeTask = await findTask('master_it', 'Size of experience')
    if (sizeTask) {
      const updated = await incrementTierTask(sb, sizeTask.id, move.people_actual, { useMax: true })
      if (updated) reinforcedIds.push(sizeTask.id)
    }
  }

  // trunk_tags includes 'be_it' → Be It: accountability cadence
  if (Array.isArray(move.trunk_tags) && move.trunk_tags.includes('be_it')) {
    const accountabilityTask = await findTask('be_it', 'Accountability cadence')
    if (accountabilityTask) {
      const updated = await incrementTierTask(sb, accountabilityTask.id, 1)
      if (updated) reinforcedIds.push(accountabilityTask.id)
    }
  }

  // revenue_actual > 0 → Live There: Afford it (income vs location cost)
  if (move.revenue_actual > 0) {
    const affordTask = await findTask('live_there', 'Afford it')
    if (affordTask) {
      const now = new Date()
      const monthStart = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-01`
      const { data: allMonthMoves } = await sb.from('monopoly_moves')
        .select('revenue_actual')
        .eq('user_id', userId).gt('revenue_actual', 0).gte('created_at', monthStart)
      const monthlyTotal = (allMonthMoves || []).reduce((sum: number, m: any) => sum + (m.revenue_actual || 0), 0)
      // Default location cost fallback (Bali comfortable tier)
      const locationCost = 1500
      let affordLevel = 1
      if (monthlyTotal >= locationCost * 2) affordLevel = 3
      else if (monthlyTotal >= locationCost) affordLevel = 2
      if (affordLevel !== (affordTask.current_count || 0)) {
        const newTier = computeTier(affordLevel, affordTask.tier_thresholds || [])
        await sb.from('milestone_tasks').update({
          current_count: affordLevel, current_tier: newTier, updated_at: new Date().toISOString(),
        }).eq('id', affordTask.id)
        reinforcedIds.push(affordTask.id)
      }
    }
  }

  // Store reinforced task IDs on the move
  if (reinforcedIds.length > 0) {
    await sb.from('monopoly_moves')
      .update({ reinforced_task_ids: reinforcedIds, updated_at: new Date().toISOString() })
      .eq('id', move.id)
  }

  return reinforcedIds
}

// --- Tool Definitions ---

const TOOL_DEFINITIONS = [
  {
    name: 'get_next_step',
    description: 'Returns the full execution dashboard for a quest: categorised task list (SETUP/BUILD/TEST/SYSTEM/MEASURE), gap metrics, locks, and pipeline summary. Claude presents the full list. The user picks what to work on next. NEVER recommend a growth strategy from your own knowledge. ALWAYS use the task list from this tool.',
    inputSchema: {
      type: 'object' as const,
      properties: {
        quest_id: { type: 'string', description: 'UUID of the quest. Defaults to first active quest.' },
      },
      required: [],
    },
  },
  {
    name: 'get_game_state',
    description: 'Returns milestone tiers, locks, gem counts, and acquisition data for all active quests plus global milestones. Use this to show the user their full game board.',
    inputSchema: {
      type: 'object' as const,
      properties: {},
      required: [],
    },
  },
  {
    name: 'get_guru_context',
    description: 'Packages the user\'s positioning, path, identity, launch outputs, and pipeline position for Guru Stack skill handoff. Without this context, guru skills produce generic textbook advice. Call this BEFORE invoking any guru skill.',
    inputSchema: {
      type: 'object' as const,
      properties: {
        quest_id: { type: 'string', description: 'UUID of the quest. Defaults to first active quest.' },
      },
      required: [],
    },
  },
  {
    name: 'log_progress',
    description: 'Single write endpoint. Actions: log_move (monopoly move + auto reinforcement), update_tier (set tier track count), mark_sellout_step (sell out checklist), toggle_tool (toggle setup task), save_launch_phase (save business launch output), clear_lock (clear a belief lock). All return { success, updated }.',
    inputSchema: {
      type: 'object' as const,
      properties: {
        action: {
          type: 'string',
          enum: ['log_move', 'update_tier', 'mark_sellout_step', 'toggle_tool', 'save_launch_phase', 'clear_lock'],
          description: 'The action type.',
        },
        quest_id: { type: 'string', description: 'Quest UUID (required for log_move, save_launch_phase)' },
        description: { type: 'string', description: 'Move description (log_move)' },
        revenue_actual: { type: 'number', description: 'Revenue in dollars (log_move)' },
        people_actual: { type: 'number', description: 'Number of people (log_move)' },
        trunk_tags: { type: 'array', items: { type: 'string' }, description: 'Milestone tags (log_move)' },
        channel: { type: 'string', description: 'Acquisition channel (log_move)' },
        referrer_name: { type: 'string', description: 'Referrer name if channel=referral (log_move)' },
        notes: { type: 'string', description: 'Notes (log_move)' },
        task_id: { type: 'string', description: 'Task UUID (update_tier, toggle_tool)' },
        new_count: { type: 'number', description: 'New count value (update_tier)' },
        phase: { type: 'string', description: 'Sell out phase or launch phase (mark_sellout_step, save_launch_phase)' },
        step_id: { type: 'string', description: 'Step ID (mark_sellout_step)' },
        completed: { type: 'boolean', description: 'Completion state (mark_sellout_step)' },
        output: { type: 'object', description: 'Phase output data (save_launch_phase)' },
        lock_id: { type: 'string', description: 'Lock UUID (clear_lock)' },
        session_notes: { type: 'string', description: 'Notes from session (clear_lock)' },
      },
      required: ['action'],
    },
  },
]

// ── Tool Handlers ──

async function handleGetNextStep(args: any, auth: AuthResult): Promise<any> {
  const userId = auth.userId
  const sb = auth.supabase

  // 1. Resolve quest
  let quest: any
  if (args?.quest_id) {
    const { data, error } = await sb.from('quests')
      .select('id, label, big_ambition, career_id, earning_estimate_low, earning_estimate_high')
      .eq('id', args.quest_id).eq('user_id', userId).eq('status', 'active').single()
    if (error || !data) return errorResult('Quest not found or not active')
    quest = data
  } else {
    const { data, error } = await sb.from('quests')
      .select('id, label, big_ambition, career_id, earning_estimate_low, earning_estimate_high')
      .eq('user_id', userId).eq('status', 'active')
      .order('created_at', { ascending: false }).limit(1).single()
    if (error || !data) return errorResult('No active quests found')
    quest = data
  }

  // 2. Parallel reads
  const [milestonesRes, careerRes, remarkableRes, movesCountRes, lastMoveRes, selloutRes] = await Promise.all([
    sb.from('ambition_milestones').select('id, milestone_type')
      .eq('user_id', userId).eq('quest_id', quest.id),
    sb.from('user_career_progress').select('current_rung, ladder_type')
      .eq('user_id', userId).eq('quest_id', quest.id).maybeSingle(),
    sb.from('remarkable_angles').select('id')
      .eq('user_id', userId).limit(1),
    sb.from('monopoly_moves').select('id', { count: 'exact', head: true })
      .eq('user_id', userId).eq('quest_id', quest.id),
    sb.from('monopoly_moves').select('created_at')
      .eq('user_id', userId).eq('quest_id', quest.id)
      .order('created_at', { ascending: false }).limit(1).maybeSingle(),
    sb.from('ecosystem_system_progress').select('phase, system_id, completed')
      .eq('user_id', userId),
  ])

  const milestones = milestonesRes.data || []
  const getPaidMs = milestones.find((m: any) => m.milestone_type === 'get_paid')
  const masterItMs = milestones.find((m: any) => m.milestone_type === 'master_it')

  // 3. Fetch tasks + locks for get_paid milestone
  let tasksByCategory: Record<string, any[]> = { setup: [], build: [], test: [], system: [], measure: [] }
  let locks: any[] = []
  let getPaidTierTracks: any[] = []

  if (getPaidMs) {
    const [tasksRes, locksRes] = await Promise.all([
      sb.from('milestone_tasks')
        .select('id, label, completed_at, source, challenge_category, suggested_skills, courage_tags, task_type, trunk_type, current_count, current_tier, tier_thresholds, sort_order')
        .eq('milestone_id', getPaidMs.id)
        .order('sort_order', { ascending: true }),
      sb.from('milestone_locks')
        .select('id, belief_text, lock_type, cleared')
        .eq('milestone_id', getPaidMs.id),
    ])

    const allTasks = tasksRes.data || []

    // Separate tier tracks (core) from action tasks (tools/learning)
    getPaidTierTracks = allTasks.filter((t: any) => t.task_type === 'tier')
    const actionTasks = allTasks.filter((t: any) =>
      t.task_type !== 'tier' && (t.trunk_type === 'tools' || t.trunk_type === 'learning')
    )

    // Group by challenge_category
    for (const task of actionTasks) {
      const cat = task.challenge_category || '_uncategorized'
      if (!tasksByCategory[cat]) tasksByCategory[cat] = []
      tasksByCategory[cat].push({
        id: task.id,
        label: task.label,
        done: !!task.completed_at,
        source: task.source || null,
        suggested_skills: task.suggested_skills || [],
        courage_tags: task.courage_tags || null,
      })
    }

    locks = (locksRes.data || []).map((l: any) => ({
      id: l.id,
      belief_text: l.belief_text,
      lock_type: l.lock_type,
      cleared: l.cleared,
    }))
  }

  // 4. Build gap section
  let gap: any = null
  const monthlyIncomeTrack = getPaidTierTracks.find((t: any) => t.label === 'Monthly income')
  const getPaidCurrent = monthlyIncomeTrack?.current_count || 0
  const getPaidTarget = quest.earning_estimate_high
    || (monthlyIncomeTrack?.tier_thresholds?.[monthlyIncomeTrack.tier_thresholds.length - 1])
    || null

  if (getPaidTarget) {
    gap = {
      get_paid: {
        current: getPaidCurrent,
        target: getPaidTarget,
        unit: 'monthly_income',
        pct: Math.min(100, Math.round((getPaidCurrent / getPaidTarget) * 100)),
        tracks: getPaidTierTracks.map(buildTrackShape),
      },
    }
  }

  // Master It gap
  if (masterItMs) {
    const { data: masterTasks } = await sb.from('milestone_tasks')
      .select('label, current_count, current_tier, tier_thresholds, task_type')
      .eq('milestone_id', masterItMs.id).eq('task_type', 'tier')

    const sessionsTrack = (masterTasks || []).find((t: any) => t.label === 'Sessions delivered')
    if (sessionsTrack) {
      const masterTarget = sessionsTrack.tier_thresholds?.[sessionsTrack.tier_thresholds.length - 1] || 100
      if (!gap) gap = {}
      gap.master_it = {
        current: sessionsTrack.current_count || 0,
        target: masterTarget,
        unit: 'sessions_delivered',
        pct: Math.min(100, Math.round(((sessionsTrack.current_count || 0) / masterTarget) * 100)),
      }
    }
  }

  // 5. Nudge
  const movesCount = movesCountRes.count || 0
  let nudge: any = null
  if (lastMoveRes.data?.created_at) {
    const daysSince = Math.floor((Date.now() - new Date(lastMoveRes.data.created_at).getTime()) / 86400000)
    if (daysSince >= 7) {
      nudge = { days_since_last_move: daysSince, message: `You haven't logged a move in ${daysSince} days.` }
    }
  }

  // 6. Pipeline summary
  const selloutRows = selloutRes.data || []
  const hasRemarkable = (remarkableRes.data || []).length > 0

  return textResult({
    quest: {
      id: quest.id,
      label: quest.label,
      big_ambition: quest.big_ambition,
      career_id: quest.career_id,
      current_rung: careerRes.data?.current_rung || null,
      ladder_type: careerRes.data?.ladder_type || null,
    },
    gap,
    tasks_by_category: tasksByCategory,
    locks,
    remarkable: hasRemarkable,
    moves_count: movesCount,
    nudge,
    pipeline_summary: {
      remarkable: hasRemarkable,
      moves_count: movesCount,
      sellout_progress: buildSelloutProgress(selloutRows),
    },
  })
}

async function handleGetGameState(auth: AuthResult): Promise<any> {
  const userId = auth.userId
  const sb = auth.supabase

  // Batch 1: quests, milestones, acquisition, moves
  const monthStart = `${new Date().getFullYear()}-${String(new Date().getMonth() + 1).padStart(2, '0')}-01`

  const [questsRes, milestonesRes, acquisitionRes, movesRes, movesMonthRes] = await Promise.all([
    sb.from('quests').select('id, label, big_ambition, status')
      .eq('user_id', userId).eq('status', 'active')
      .order('created_at', { ascending: false }),
    sb.from('ambition_milestones').select('id, milestone_type, quest_id')
      .eq('user_id', userId),
    sb.from('acquisition_events')
      .select('channel, created_at, revenue_cents, referrer_name')
      .eq('user_id', userId).eq('event_type', 'client_acquired')
      .order('created_at', { ascending: false }),
    sb.from('monopoly_moves').select('id', { count: 'exact', head: true })
      .eq('user_id', userId),
    sb.from('monopoly_moves').select('id', { count: 'exact', head: true })
      .eq('user_id', userId).gte('created_at', monthStart),
  ])

  const activeQuests = questsRes.data || []
  const allMilestones = milestonesRes.data || []
  const milestoneIds = allMilestones.map((m: any) => m.id)

  // Batch 2: tasks + locks for all milestones
  let allTasks: any[] = []
  let allLocks: any[] = []
  if (milestoneIds.length > 0) {
    const [tasksRes, locksRes] = await Promise.all([
      sb.from('milestone_tasks')
        .select('id, milestone_id, label, task_type, completed_at, current_count, current_tier, tier_thresholds, trunk_type')
        .in('milestone_id', milestoneIds),
      sb.from('milestone_locks')
        .select('id, milestone_id, cleared')
        .in('milestone_id', milestoneIds),
    ])
    allTasks = tasksRes.data || []
    allLocks = locksRes.data || []
  }

  // Index tasks and locks by milestone_id
  const tasksByMs: Record<string, any[]> = {}
  for (const t of allTasks) {
    if (!tasksByMs[t.milestone_id]) tasksByMs[t.milestone_id] = []
    tasksByMs[t.milestone_id].push(t)
  }
  const locksByMs: Record<string, any[]> = {}
  for (const l of allLocks) {
    if (!locksByMs[l.milestone_id]) locksByMs[l.milestone_id] = []
    locksByMs[l.milestone_id].push(l)
  }

  function buildMilestoneShape(milestoneId: string): any {
    const tasks = tasksByMs[milestoneId] || []
    const locks = locksByMs[milestoneId] || []
    const tierTasks = tasks.filter((t: any) => t.task_type === 'tier')
    const setupTasks = tasks.filter((t: any) => t.task_type === 'setup' || (t.trunk_type === 'tools' || t.trunk_type === 'learning'))
    return {
      progress_pct: computeProgressPct(tasks),
      tracks: tierTasks.map(buildTrackShape),
      locks: { total: locks.length, cleared: locks.filter((l: any) => l.cleared).length },
      tools: { total: setupTasks.length, done: setupTasks.filter((t: any) => !!t.completed_at).length },
    }
  }

  // Build per-quest milestones
  const questResults = activeQuests.map((q: any) => {
    const questMilestones: Record<string, any> = {}
    for (const ms of allMilestones.filter((m: any) => m.quest_id === q.id)) {
      questMilestones[ms.milestone_type] = buildMilestoneShape(ms.id)
    }
    return {
      id: q.id,
      label: q.label,
      big_ambition: q.big_ambition,
      milestones: questMilestones,
    }
  })

  // Build global milestones
  const globals: Record<string, any> = {}
  for (const ms of allMilestones.filter((m: any) => m.quest_id === null)) {
    globals[ms.milestone_type] = buildMilestoneShape(ms.id)
  }

  // Build acquisition section
  const events = acquisitionRes.data || []
  const totalClients = events.length
  const referralCount = events.filter((e: any) => e.channel === 'referral').length
  const referralRate = totalClients > 0 ? Math.round((referralCount / totalClients) * 100) : 0

  const channelMix: Record<string, number> = {}
  for (const e of events) {
    channelMix[e.channel] = (channelMix[e.channel] || 0) + 1
  }

  const revenueThisMonth = events
    .filter((e: any) => e.created_at?.startsWith(monthStart.slice(0, 7)))
    .reduce((sum: number, e: any) => sum + (e.revenue_cents || 0), 0)

  // Super-referrers (count >= 3)
  const refCounts: Record<string, number> = {}
  for (const e of events.filter((e: any) => e.channel === 'referral' && e.referrer_name)) {
    refCounts[e.referrer_name] = (refCounts[e.referrer_name] || 0) + 1
  }
  const superReferrers = Object.entries(refCounts)
    .filter(([_, count]) => count >= 3)
    .sort((a, b) => b[1] - a[1])
    .map(([name, count]) => ({ name, count }))

  // Monthly trend (last 6 months)
  const monthlyTrend: any[] = []
  for (let i = 5; i >= 0; i--) {
    const d = new Date()
    d.setMonth(d.getMonth() - i)
    const monthKey = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`
    const monthEvents = events.filter((e: any) => e.created_at?.startsWith(monthKey))
    monthlyTrend.push({ month: monthKey, total: monthEvents.length })
  }

  return textResult({
    quests: questResults,
    globals,
    total_moves: movesRes.count || 0,
    moves_this_month: movesMonthRes.count || 0,
    acquisition: {
      total_clients: totalClients,
      referral_rate: `${referralRate}%`,
      channel_mix: channelMix,
      revenue_this_month_cents: revenueThisMonth,
      super_referrers: superReferrers,
      monthly_trend: monthlyTrend,
    },
  })
}

async function handleGetGuruContext(args: any, auth: AuthResult): Promise<any> {
  const userId = auth.userId
  const sb = auth.supabase

  // 1. Resolve quest
  let quest: any
  if (args?.quest_id) {
    const { data } = await sb.from('quests')
      .select('id, label, business_model, earning_estimate_low, earning_estimate_high, dome_node_ids, super_profile, category_name, career_id')
      .eq('id', args.quest_id).eq('user_id', userId).eq('status', 'active').single()
    quest = data
  } else {
    const { data } = await sb.from('quests')
      .select('id, label, business_model, earning_estimate_low, earning_estimate_high, dome_node_ids, super_profile, category_name, career_id')
      .eq('user_id', userId).eq('status', 'active')
      .order('created_at', { ascending: false }).limit(1).maybeSingle()
    quest = data
  }
  if (!quest) return errorResult('No active quest found')

  // 2. Parallel reads
  const [remarkableRes, profileRes, selloutRes, movesCountRes] = await Promise.all([
    sb.from('remarkable_angles').select('*')
      .eq('user_id', userId)
      .order('created_at', { ascending: false }).limit(1).maybeSingle(),
    sb.from('lead_flow_profiles').select('essence_archetype, custom_essence_name')
      .eq('user_id', userId)
      .order('created_at', { ascending: false }).limit(1).maybeSingle(),
    sb.from('ecosystem_system_progress').select('phase, system_id, completed')
      .eq('user_id', userId),
    sb.from('monopoly_moves').select('id', { count: 'exact', head: true })
      .eq('user_id', userId),
  ])

  // 3. Business launch outputs (table may not exist)
  let launchOutputs: any = null
  try {
    const { data, error } = await sb.from('business_launch_outputs')
      .select('phase, output, status')
      .eq('user_id', userId).eq('quest_id', quest.id)
    if (!error && data) {
      launchOutputs = {}
      for (const phase of ['position', 'offer', 'revenue', 'lead_gen', 'copy']) {
        const row = data.find((r: any) => r.phase === phase)
        launchOutputs[phase] = row ? { status: row.status, output: row.output } : null
      }
    }
  } catch { /* table may not exist */ }

  // 4. Build positioning (column mapping: wound_problem, assumption, different, experience,
  //    score_unique/share/simple = USS, vehicle_score_results/medium/action, aliveness_score)
  const ra = remarkableRes.data
  const positioning = ra ? {
    problem: ra.wound_problem || null,
    assumption: ra.assumption || null,
    different: ra.different || null,
    simple_language: ra.experience || null,
    remarkability_score: {
      unique: ra.score_unique ?? 0,
      share: ra.score_share ?? 0,
      simple: ra.score_simple ?? 0,
    },
    vehicle_scores: {
      results: ra.vehicle_score_results ?? 0,
      medium: ra.vehicle_score_medium ?? 0,
      action: ra.vehicle_score_action ?? 0,
    },
    aliveness: ra.aliveness_score ?? 0,
  } : null

  // 5. Build earning band
  const lo = quest.earning_estimate_low
  const hi = quest.earning_estimate_high
  const earningBand = lo && hi ? `$${Math.round(lo / 1000)}K-$${Math.round(hi / 1000)}K` : null

  // 6. Pipeline position
  const selloutRows = selloutRes.data || []
  const currentStep = findCurrentSelloutStep(selloutRows)

  // 7. Build game state summary from milestones
  let gameStateSummary = ''
  const { data: questMs } = await sb.from('ambition_milestones')
    .select('id, milestone_type').eq('user_id', userId).eq('quest_id', quest.id)
  if (questMs && questMs.length > 0) {
    const qMsIds = questMs.map((m: any) => m.id)
    const { data: tierTasks } = await sb.from('milestone_tasks')
      .select('milestone_id, current_tier')
      .in('milestone_id', qMsIds)
      .eq('task_type', 'tier')

    for (const ms of questMs) {
      const msTierTasks = (tierTasks || []).filter((t: any) => t.milestone_id === ms.id)
      const maxTier = msTierTasks.reduce((max: number, t: any) => Math.max(max, t.current_tier || 0), 0)
      if (gameStateSummary) gameStateSummary += ', '
      gameStateSummary += `${ms.milestone_type.replace('_', ' ')} tier ${maxTier}`
    }
  }

  // 8. Diagnostic context (fetch agent-context JSON if applicable, with 3s timeout)
  let diagnosticContext: any = null
  if (currentStep) {
    const flowName = STEP_TO_FLOW[currentStep.step]
    if (flowName) {
      const ctrl = new AbortController()
      const timer = setTimeout(() => ctrl.abort(), 3000)
      try {
        const resp = await fetch(`${SITE_URL}/agent-context/flows/${flowName}.json`, { signal: ctrl.signal })
        if (resp.ok) diagnosticContext = await resp.json()
      } catch { /* timeout or fetch failed */ } finally {
        clearTimeout(timer)
      }
    }
  }

  return textResult({
    positioning,
    path: {
      label: quest.label,
      business_model: quest.business_model,
      earning_band: earningBand,
      super_profile: quest.super_profile,
      category_name: quest.category_name,
      career_id: quest.career_id,
      dome_experiences: quest.dome_node_ids || [],
    },
    identity: {
      essence_archetype: profileRes.data?.essence_archetype || null,
      custom_essence_name: profileRes.data?.custom_essence_name || null,
    },
    launch_outputs: launchOutputs,
    pipeline_position: {
      remarkable: !!positioning,
      moves: movesCountRes.count || 0,
      sellout_phase: currentStep?.phase || null,
      sellout_step: currentStep?.step || null,
      game_state_summary: gameStateSummary || null,
    },
    diagnostic_context: diagnosticContext,
  })
}

// ── log_progress sub-handlers ──

async function logMove(args: any, auth: AuthResult): Promise<any> {
  const { quest_id, description, revenue_actual, people_actual, trunk_tags, channel, referrer_name, notes } = args
  if (!quest_id) return errorResult('quest_id is required for log_move')

  const sb = auth.supabase
  const userId = auth.userId

  // Verify quest exists
  const { data: quest } = await sb.from('quests').select('id')
    .eq('id', quest_id).eq('user_id', userId).eq('status', 'active').single()
  if (!quest) return errorResult('Quest not found or not active')

  // Insert move
  const { data: move, error } = await sb.from('monopoly_moves').insert({
    user_id: userId,
    quest_id,
    description: description || null,
    revenue_actual: revenue_actual || 0,
    people_actual: people_actual || 0,
    trunk_tags: trunk_tags || [],
    rationale: notes || null,
    source: 'mcp',
  }).select('id, quest_id, revenue_actual, people_actual, trunk_tags').single()

  if (error) return errorResult(`Failed to log move: ${error.message}`)

  // Auto-create acquisition event when revenue > 0
  let acquisitionEventId: string | null = null
  if (revenue_actual && revenue_actual > 0) {
    const { data: acqRow } = await sb.from('acquisition_events').insert({
      user_id: userId,
      event_type: 'client_acquired',
      channel: channel || 'event',
      referrer_name: channel === 'referral' ? referrer_name : null,
      quest_id,
      revenue_cents: Math.round(revenue_actual * 100),
      source_detail: description || null,
    }).select('id').single()
    acquisitionEventId = acqRow?.id || null
  }

  // Run reinforcement engine
  const reinforcedIds = await reinforceFromMove(sb, move, userId)

  return textResult({
    success: true,
    updated: {
      move_id: move.id,
      reinforced_task_ids: reinforcedIds,
      acquisition_event_id: acquisitionEventId,
    },
  })
}

async function updateTier(args: any, auth: AuthResult): Promise<any> {
  const { task_id, new_count } = args
  if (!task_id) return errorResult('task_id is required for update_tier')
  if (new_count === undefined || new_count === null) return errorResult('new_count is required for update_tier')

  const sb = auth.supabase
  // Verify task belongs to this user via milestone ownership
  const { data: task } = await sb.from('milestone_tasks')
    .select('id, tier_thresholds, milestone_id')
    .eq('id', task_id).single()

  if (!task) return errorResult('Task not found')

  const { data: ms } = await sb.from('ambition_milestones')
    .select('id').eq('id', task.milestone_id).eq('user_id', auth.userId).single()
  if (!ms) return errorResult('Task does not belong to you')

  const newTier = computeTier(new_count, task.tier_thresholds || [])

  const { data: updated, error } = await sb.from('milestone_tasks').update({
    current_count: new_count,
    current_tier: newTier,
    updated_at: new Date().toISOString(),
  }).eq('id', task_id).select().single()

  if (error) return errorResult(`Failed to update tier: ${error.message}`)
  return textResult({ success: true, updated })
}

async function markSelloutStep(args: any, auth: AuthResult): Promise<any> {
  const { phase, step_id, completed } = args
  if (!phase || !step_id) return errorResult('phase and step_id are required for mark_sellout_step')

  // Validate against SELLOUT_PHASES
  const validPhase = SELLOUT_PHASES.find(p => p.id === phase)
  if (!validPhase) return errorResult(`Invalid phase: "${phase}". Must be one of: ${SELLOUT_PHASES.map(p => p.id).join(', ')}`)
  const validStep = validPhase.steps.find(s => s.id === step_id)
  if (!validStep) return errorResult(`Invalid step_id "${step_id}" for phase "${phase}"`)


  const sb = auth.supabase
  const userId = auth.userId
  const isCompleted = completed !== false

  // Check if exists
  const { data: existing } = await sb.from('ecosystem_system_progress')
    .select('id')
    .eq('user_id', userId).eq('phase', phase).eq('system_id', step_id)
    .maybeSingle()

  let updated: any
  if (existing) {
    const { data, error } = await sb.from('ecosystem_system_progress').update({
      completed: isCompleted,
      completed_at: isCompleted ? new Date().toISOString() : null,
      updated_at: new Date().toISOString(),
    }).eq('id', existing.id).select().single()
    if (error) return errorResult(`Failed to update sell out step: ${error.message}`)
    updated = data
  } else {
    const { data, error } = await sb.from('ecosystem_system_progress').insert({
      user_id: userId,
      phase,
      system_id: step_id,
      completed: isCompleted,
      completed_at: isCompleted ? new Date().toISOString() : null,
    }).select().single()
    if (error) return errorResult(`Failed to mark sell out step: ${error.message}`)
    updated = data
  }

  return textResult({ success: true, updated })
}

async function toggleTool(args: any, auth: AuthResult): Promise<any> {
  const { task_id } = args
  if (!task_id) return errorResult('task_id is required for toggle_tool')

  const sb = auth.supabase

  const { data: task } = await sb.from('milestone_tasks')
    .select('id, completed_at, milestone_id')
    .eq('id', task_id).single()

  if (!task) return errorResult('Task not found')

  // Verify ownership via milestone
  const { data: ms } = await sb.from('ambition_milestones')
    .select('id').eq('id', task.milestone_id).eq('user_id', auth.userId).single()
  if (!ms) return errorResult('Task does not belong to you')

  const newVal = task.completed_at ? null : new Date().toISOString()
  const { data: updated, error } = await sb.from('milestone_tasks').update({
    completed_at: newVal,
    updated_at: new Date().toISOString(),
  }).eq('id', task_id).select().single()

  if (error) return errorResult(`Failed to toggle tool: ${error.message}`)
  return textResult({ success: true, updated })
}

async function saveLaunchPhase(args: any, auth: AuthResult): Promise<any> {
  const { quest_id, phase, output } = args
  if (!quest_id) return errorResult('quest_id is required for save_launch_phase')
  if (!phase) return errorResult('phase is required for save_launch_phase')
  if (!output) return errorResult('output is required for save_launch_phase')

  const sb = auth.supabase
  const userId = auth.userId

  try {
    // Check if exists
    const { data: existing } = await sb.from('business_launch_outputs')
      .select('id')
      .eq('user_id', userId).eq('quest_id', quest_id).eq('phase', phase)
      .maybeSingle()

    let updated: any
    if (existing) {
      const { data, error } = await sb.from('business_launch_outputs').update({
        output,
        status: 'designed',
        updated_at: new Date().toISOString(),
      }).eq('id', existing.id).select().single()
      if (error) return errorResult(`Failed to update launch phase: ${error.message}`)
      updated = data
    } else {
      const { data, error } = await sb.from('business_launch_outputs').insert({
        user_id: userId,
        quest_id,
        phase,
        output,
        status: 'designed',
      }).select().single()
      if (error) return errorResult(`Failed to save launch phase: ${error.message}`)
      updated = data
    }

    return textResult({ success: true, updated })
  } catch {
    return textResult({ success: false, error: 'table not found' })
  }
}

async function clearLock(args: any, auth: AuthResult): Promise<any> {
  const { lock_id, session_notes } = args
  if (!lock_id) return errorResult('lock_id is required for clear_lock')

  const sb = auth.supabase

  // Verify ownership via lock → milestone → user
  const { data: lock } = await sb.from('milestone_locks')
    .select('id, milestone_id').eq('id', lock_id).single()
  if (!lock) return errorResult('Lock not found')

  const { data: ms } = await sb.from('ambition_milestones')
    .select('id').eq('id', lock.milestone_id).eq('user_id', auth.userId).single()
  if (!ms) return errorResult('Lock does not belong to you')

  const updateData: any = {
    cleared: true,
    cleared_at: new Date().toISOString(),
  }
  if (session_notes) updateData.session_notes = session_notes

  const { data: updated, error } = await sb.from('milestone_locks')
    .update(updateData)
    .eq('id', lock_id)
    .select()
    .single()

  if (error) return errorResult(`Failed to clear lock: ${error.message}`)
  return textResult({ success: true, updated })
}

async function handleLogProgress(args: any, auth: AuthResult): Promise<any> {
  const action = args?.action
  if (!action) return errorResult('action is required')

  switch (action) {
    case 'log_move':
      return logMove(args, auth)
    case 'update_tier':
      return updateTier(args, auth)
    case 'mark_sellout_step':
      return markSelloutStep(args, auth)
    case 'toggle_tool':
      return toggleTool(args, auth)
    case 'save_launch_phase':
      return saveLaunchPhase(args, auth)
    case 'clear_lock':
      return clearLock(args, auth)
    default:
      return errorResult(`Unknown action: ${action}. Valid: log_move, update_tier, mark_sellout_step, toggle_tool, save_launch_phase, clear_lock`)
  }
}

// --- MCP protocol router ---

async function handleMcpRequest(body: any, auth: AuthResult): Promise<Response> {
  const { jsonrpc, id, method, params } = body

  if (jsonrpc !== '2.0') {
    return jsonRpcError(id ?? null, INVALID_REQUEST, 'Expected jsonrpc: "2.0"')
  }

  switch (method) {
    case 'initialize':
      return jsonRpcResponse(id, {
        protocolVersion: MCP_PROTOCOL_VERSION,
        capabilities: { tools: {} },
        serverInfo: SERVER_INFO,
      })

    case 'notifications/initialized':
      return new Response(null, { status: 202, headers: corsHeaders })

    case 'ping':
      return jsonRpcResponse(id, {})

    case 'tools/list':
      return jsonRpcResponse(id, { tools: TOOL_DEFINITIONS })

    case 'tools/call': {
      const toolName = params?.name
      const toolArgs = params?.arguments || {}

      let result: any
      switch (toolName) {
        case 'get_next_step':
          result = await handleGetNextStep(toolArgs, auth)
          break
        case 'get_game_state':
          result = await handleGetGameState(auth)
          break
        case 'get_guru_context':
          result = await handleGetGuruContext(toolArgs, auth)
          break
        case 'log_progress':
          result = await handleLogProgress(toolArgs, auth)
          break
        default:
          return jsonRpcError(id, INVALID_PARAMS, `Unknown tool: ${toolName}`)
      }

      return jsonRpcResponse(id, result)
    }

    default:
      return jsonRpcError(id, METHOD_NOT_FOUND, `Unknown method: ${method}`)
  }
}

// --- Main handler ---

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders })
  }

  if (req.method !== 'POST') {
    return new Response(
      JSON.stringify({ error: 'Method not allowed. MCP uses POST.' }),
      { status: 405, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    )
  }

  const authResult = await authenticateRequest(req)
  if (authResult instanceof Response) return authResult

  let body: any
  try {
    body = await req.json()
  } catch {
    return jsonRpcError(null, PARSE_ERROR, 'Invalid JSON')
  }

  try {
    return await handleMcpRequest(body, authResult)
  } catch (err) {
    console.error('MCP handler error:', err)
    return jsonRpcError(body?.id ?? null, INTERNAL_ERROR, 'Internal server error')
  }
})

# Scale MCP — Research Summary (2026-12-11)

## What It Is
A second MCP connection for the Scale/Creator portal. Identity + Experiences management via Claude/ChatGPT.

## Scope (Agreed)
- **Identity tab** → `creator_brain` table (90 fields, 6 domains, JSONB facts + markdown)
- **Experiences tab** → experiences + checklist + attendees + costs + checkins
- **Instagram** — deferred from v1

## Existing Infrastructure
- **Auth:** OAuth flow working in `mcp-worker/` (Cloudflare Worker + Supabase OTP)
- **MCP server:** Supabase edge function at `supabase/functions/mcp-server/index.ts` (1,814 lines, 8+ tools)
- **Proxy pattern:** mcp-worker proxies tool calls to Supabase MCP, passing user's access token

## Key Tables (all RLS-verified, user-scoped)

### Identity (creator_brain)
- Single row per user, JSONB `facts` sidecar + 6 markdown columns
- 90 canonical fields across: Identity, Offer, Audience, Voice, Inner Game, Performance
- Read: `getCreatorBrain(userId)` in `src/lib/brain/brainService.js`
- Write: `updateBrainFields()` with merge logic + conflict detection

### Experiences
| Table | Key Fields | RLS |
|-------|-----------|-----|
| experiences | name, date, status, ticket_price, capacity, total_revenue | Full CRUD per user |
| experience_checklist_items | phase (pre/post), section, completed | Full CRUD per user |
| experience_attendees | experience_id → crm_contacts, source, attended | SELECT/INSERT/DELETE |
| experience_costs | category (venue/marketing/staff/other), amount | Full CRUD per user |
| experience_checkins | predicted_outcome, actual_outcome, calibration_hit | SELECT/INSERT/UPDATE |

### Join Paths
- experiences ↔ experience_attendees ↔ crm_contacts (attendance + repeat rate)
- experiences ↔ experience_costs (profit calculation)
- experiences ↔ experience_checkins (nervous system state shifts)

## Confidence: 92%
Main unknown: creator_brain JSONB queries through the proxy pattern.

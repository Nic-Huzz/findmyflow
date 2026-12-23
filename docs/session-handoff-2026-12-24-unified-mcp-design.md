# Session Handoff: Unified MCP Design (2026-12-17 to 2026-12-24)

## What was done

**Spec docs written:**
- `docs/superpowers/specs/2026-12-21-unified-mcp-design.md` — Full design spec for the Unified MCP (5 tools, clean slate rewrite). The primary deliverable.
- `docs/superpowers/specs/2026-12-21-go-to-market-offer-structure.md` — GTM offer structure: WYMB model, 3 avatars, Second Call as upsell.
- `docs/superpowers/specs/2026-12-24-dashboard-artifact-design.md` — Claude Doc dashboard artifact: 4-level data hierarchy, CTA rules, persistent doc per user.

**Backup created:**
- `supabase/functions/mcp-server/index.v1-backup.ts` — full copy of the existing 1,996-line, 12-tool MCP before clean-slate rewrite.

**No code was written.** This was a design session. All deliverables are spec docs.

## Decisions made

1. **Clean slate MCP rewrite.** All 12 existing tools removed. The old MCP reads from the old data model (quest_completions, user_skill_progress, nikigai_clusters). The new MCP reads from the Ambition Game model (ambition_milestones, milestone_tasks, milestone_locks, monopoly_moves). Zero code reuse. Only `_shared/auth.ts` survives.

2. **5 tools, not 12.** `get_next_step` (router), `get_path_economics` (numbers), `get_game_state` (progress + acquisition inline), `get_guru_context` (bridge payload + diagnostic context), `log_progress` (write — moves, tiers, sell out steps, locks, acquisition auto-create).

3. **Pipeline: Remarkable → Moves → Sell Out → Guru Stack.** `get_next_step` routes through this in order. Career playbook is the PRIMARY routing source (43/44 careers covered). Sell Out checklist is fallback.

4. **Option C (Hybrid) for diagnostics.** Use diagnostic QUESTIONS from `public/agent-context/flows/*.json` but let Claude + guru modules REASON about the recommendation. Don't use the JSON scoring weights. Tested against 3 user profiles — Option C matches or beats the scoring engine.

5. **All 6 attraction offer types ARE real Hormozi** from $100M Money Models. Confirmed from Notion source notes at `Acquisition.com + Hormozi Notes / $100m Money Models / Attraction Offers`: Win Your Money Back (P7), Free Giveaway + Partial Scholarship Save (P8), Decoy / Free-to-Premium (P9), Buy X Get Y Free, Pay Less Now or Pay More Later, Free with Consumption to Upsell.

6. **Guru module classification: 7 execution / 7 standalone / 7 needs diagnostic.** The 7 that need diagnostic (Hormozi Offers/Leads/Models, Schwartz, Mina Elias, CP Full/Standard) get their diagnostic questions from agent-context JSONs bundled in `get_guru_context`.

7. **Three products, three avatars.** Guru Stack = non-experience businesses (ecomm, app). Sell Out (Unified MCP) = experience creators who want to scale. FindMyFlow = full self-knowledge journey. The Second Call is an UPSELL, not the entry point.

8. **Dashboard is a persistent Claude Doc** updated each session. 4-level hierarchy: Next Action card → Scoreboard → Deep Dive → Full Picture. Every section has ONE CTA.

9. **Benchmarks stored as markdown in Supabase.** `benchmarks` table (~80 rows, product_type × channel → markdown section). Claude interprets the full context (grades, caveats, sources) rather than pre-parsed JSON.

10. **Career playbooks are the primary routing source** for `get_next_step`. 33 unique JSON playbook files covering 43/44 careers (~1,200 actions with courage dimensions, pricing benchmarks, guru skill triggers).

11. **`business_launch_outputs` table needed.** `/business-launch` skill produces structured output per phase but doesn't persist to Supabase. New table: `business_launch_outputs(user_id, quest_id, phase, output JSONB, status)`.

12. **Flywheel ops tasks need game integration.** `/flywheel-ops` weekly/monthly rhythm tasks should write to `milestone_tasks` so they appear in the unified task list alongside playbook + business-launch tasks.

13. **Super profile from Voice Stems.** `quests.super_profile` is populated at `src/flows/VoiceStemFlow.jsx:1984` from AI analysis of category stems (stages 1-3). `/business-launch` reads it as "WHO the offer serves."

## In progress / next steps

**Blocking the dashboard (must do first):**

1. **Create `business_launch_outputs` table.** Migration SQL:
   ```sql
   CREATE TABLE business_launch_outputs (
     id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
     user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
     quest_id UUID NOT NULL REFERENCES quests(id),
     phase TEXT NOT NULL CHECK (phase IN ('position', 'offer', 'revenue', 'lead_gen', 'copy')),
     output JSONB NOT NULL,
     status TEXT DEFAULT 'designed' CHECK (status IN ('designed', 'tested', 'confirmed', 'live')),
     created_at TIMESTAMPTZ DEFAULT NOW(),
     updated_at TIMESTAMPTZ DEFAULT NOW(),
     UNIQUE(user_id, quest_id, phase)
   );
   ALTER TABLE business_launch_outputs ENABLE ROW LEVEL SECURITY;
   CREATE POLICY "Users see own data" ON business_launch_outputs FOR ALL USING (auth.uid() = user_id);
   ```

2. **Update `/business-launch` skill** to call `log_progress` with `save_launch_phase` action after each phase gate. Add this action type to the `log_progress` tool in the MCP spec.

3. **Update `/flywheel-ops` skill** to write weekly/monthly rhythm tasks as `milestone_tasks` rows (trunk_type = 'tools', source = 'flywheel', challenge_category = 'system'/'measure').

4. **Enrich `agent-context/flows/*.json` outcomes** with missing Hormozi details per section 3.6 of the spec (giveaway missing scholarship save mechanic, decoy missing 70-80% premium stat, free-with-consumption missing 5-day structure).

**Building the MCP (after blocking items):**

5. **Rewrite `supabase/functions/mcp-server/index.ts`** from scratch. 5 tools, ~400-600 lines. V1 backup at `index.v1-backup.ts`.

6. **Create + seed `benchmarks` table.** ~80 rows from `docs/research/customer-acquisition-benchmarks.md`. Script to parse markdown sections per product_type × channel.

7. **Build the dashboard artifact.** Claude Doc template per `docs/superpowers/specs/2026-12-24-dashboard-artifact-design.md`. MCP server instructions tell Claude to create/update the doc after tool calls.

**Improvements folded into V1 (do during MCP build):**

8. Acquisition data inline in `get_game_state` (channel mix, referral rate, revenue, super-referrers)
9. Quest auto-detection (default to quest furthest along pipeline)
10. Step details bundled in `get_next_step` response (description, guru_skill, method, app_link)
11. Auto-create `acquisition_events` from `log_move` when `revenue_actual > 0`
12. Proactive nudges in `get_next_step` (`days_since_last_move`, `days_since_last_sellout_step`)

## Gotchas discovered

1. **The Hormozi brain has only 18 chunks for $100M Models book.** Semantic search misses attraction offer types when queries are abstract. HyDE reformulation would help but is a Guru Stack roadmap item, not this spec.

2. **`franchise-operator` playbook was added but `franchiseComparison.js` was for the user's sister's research, not the product.** Don't include franchise comparison data in the MCP or dashboard.

3. **Be It and Live There were moved to global milestones** (quest_id = NULL) during this session's parallel work. The MCP must handle the partial unique index for global milestones (PostgreSQL NULLs are distinct in UNIQUE constraints — cannot use onConflict, must check existence first).

4. **The old MCP's `_shared/scoring.ts` and `_shared/flowConfig.ts` are dead code** after the rewrite. Delete them when the new MCP deploys. Keep `_shared/auth.ts` and `_shared/taxonomy.ts`.

5. **The user wants the full pipeline up to "ONGOING: User executes playbook actions" to happen during the onboarding call with Huzz.** This means `/business-launch` + `/strike-flywheel` + `/flywheel-ops` all run during or immediately after the 1:1 call, not days later. The MCP dashboard should be populated by end of that call.

## Recommendations

1. **Start with the `business_launch_outputs` table** (item 1 above). It unblocks everything — the MCP can't show business pipeline data without it.

2. **Build the MCP edge function next** (item 5). The 5 tools are well-specified. The career playbook data + game tables already exist. The hardest part is the `get_next_step` routing logic.

3. **Feed playbook pricing benchmarks into `/business-launch`** Phase 2 as context. Instead of Claude asking "what would you charge?" cold, it says "yoga coaching packages typically sell for $500-2,000. Where do you want to price yours?"

4. **Consider HyDE for the Hormozi brain** as a separate Guru Stack improvement. Would fix the abstract query misses that caused the initial "5/6 invented" false alarm.

5. **The dashboard artifact should be prototyped as a Claude Doc** before building the MCP. Seeing the visual output will validate whether the data hierarchy is right.

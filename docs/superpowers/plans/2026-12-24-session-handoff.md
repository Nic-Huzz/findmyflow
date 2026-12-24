# Session Handoff: Onboarding Data Backfill + Game UI (Dec 23-24, 2026)

## What was done

### Data backfill (Supabase SQL, all for user ebe69854 / huzz@nichuzz.com)
- **Career IDs set** on 3 active quests: Vibe Rise Events → retreat-facilitator, AI Coding → automation-consultant, Buy Headsets → ecommerce-maker
- **Speaking Your Truth merged** into Vibe Rise Events (4 challenges + 4 tasks moved, quest archived)
- **Economics data set**: path_type, business_model, credential_status, delivery_frequency, earning estimates on all 3 quests
- **Category name + super profile** set on all 3 quests
- **user_career_progress** seeded (3 rows: current rung + ladder type per quest)
- **Voice stems** copied from nic@nichuzz.com to huzz@nichuzz.com in public_leads
- **income_self_reports** seeded: AI Coding $6K/mo + Headsets $4K/mo = $10K total for Dec 2026
- **business_launch_outputs** seeded from Monument Rave worked example (4 phases: position, offer, revenue, lead_gen — all at 'designed' status)
- **Stale generic tasks deleted** (40 rows: Set up CRM, Build landing page, etc. from old get_paid milestone starters)
- **CORE tier tracks fixed**: Single sale = 1613 (tier 3), Monthly income = 20037 (tier 4), Business model tiers set per quest

### Code changes (uncommitted on feat/ambition-game)

**Pipeline UI card** (`GameHome.jsx`, `GameHome.css`, `useAmbitionMilestones.js`):
- BusinessPipeline component showing 5 phases (Position → Offer → Revenue → Leads → Copy)
- Status dots: dim (not started), accent outline (designed), gold check (tested+)
- Summary line from most advanced phase data
- `business_launch_outputs` table created via Supabase migration + RLS
- Hook fetches launchOutputs for all user quests

**Career-specific ladders** (`EconomicsScreen.jsx`, `careerLadders.js`, `earningBandEngine.js`, `QuestBoardCard.jsx`):
- 6th ladder type added: ecommerce (7 rungs: marketplace_seller → brand_owner)
- ecommerce-maker remapped from service → ecommerce ladder
- EconomicsScreen accepts `careerId` prop, shows career-specific rungs in Q3
- Q3 shows ladder label + tagline + breakpoint indicator
- Q4 frequency options added for all 22 missing rung IDs
- 22 earning formulas added to `computePersonalisedEstimate`
- `LADDER_RUNGS` imported as fallback for rung position lookup
- Breakpoint CSS added to EconomicsScreen.css

**Playbook re-seed logic** (`useAmbitionMilestones.js`):
- Detects quests with career_id but no playbook tasks (career_id set after milestones existed)
- Auto-seeds playbook tasks on next /game load
- Fixed loop score race condition (seedingRef reset on cleanup)
- Added `tasks` to dependency array to prevent stale closure

**Quest page reorder** (`GameQuests.jsx`):
- Order: Regulate → Get Paid → Master It → Be It → Live There → Live Well
- All cards in single card-list wrapper (no duplicate rendering)
- Removed "Global" section label

**Bottom spacing fix** (`GameQuests.css`):
- Level 2 bottom spacer: 40px → calc(80px + env(safe-area-inset-bottom))

**Playbook enrichment** (33 rung playbook JSON files):
- All actions tagged with `courage` dimensions and `challenge_category`
- Enables categorised display (SETUP/BUILD/TEST/SYSTEM/MEASURE) in game UI

### Prompts written (not executed)

| Prompt | File | What it does |
|---|---|---|
| Economics Screen Current Income | `docs/superpowers/plans/2026-12-24-economics-screen-current-income.md` | Adds Q5 "What are you earning now?" with rung-based quick picks, saves to income_self_reports |
| Courage Tags + Micro-Rating | `docs/superpowers/plans/2026-12-24-courage-tags-and-micro-rating.md` | 4 changes: auto-tag from dome comparison, pre-completion rating, sentence tiers, CORE track wiring |

## What to do next

### Immediate: Commit + push current work
47 files changed, ~10K lines. Should commit on `feat/ambition-game` and push.

### Priority 1: Execute courage-tags-and-micro-rating prompt
This has the most user-facing impact:
- Business model labels fed from career ladder (not generic)
- Auto-sync Business model tier from quest data
- Rename "Revenue split" → "Income without you"
- Courage tags only show for dimensions outside comfort zone
- Pre-completion micro-rating with sentence tiers

### Priority 2: Execute economics-screen-current-income prompt
Adds real income collection to the Economics Screen flow. Currently income only collected at stage 8+ (effectively dead for most users).

### Priority 3: Ecommerce playbook rewrite
`rungPlaybooks/ecommerce-maker.json` still has service ladder rung transitions. Needs rewriting to use ecommerce ladder rungs (marketplace_seller → own_store → wholesale → production_systemised → multi_channel → content → brand_owner).

### Priority 4: Display actual count vs threshold
CORE tier values show the threshold reached (e.g. "1000") not the actual count (e.g. "$1,613"). User may want actual values displayed. Quick change in `gameQuestUtils.js:getTierValueLabel()`.

## Known issues

1. **EconomicsScreen render side-effect** (pre-existing): `onComplete` called during render when estimate is null at step 5. Should move to useEffect. Not introduced this session.
2. **Earning estimate formula edge case**: `$M` suffix frequency options would silently parse wrong. No current options use this.
3. **Ecommerce playbook mismatch**: Playbook JSON has service ladder rung IDs but career is now on ecommerce ladder. Milestone seeding uses playbook transitions — rung IDs won't match. Separate rewrite needed.

## Key file index

| File | What |
|---|---|
| `src/hooks/useAmbitionMilestones.js` | Main game hook — fetches milestones, tasks, locks, quests, launchOutputs, loop scores |
| `src/components/game/GameQuests.jsx` | Quest tab — card list + drill-down |
| `src/components/game/GameHome.jsx` | Home tab — BusinessPipeline card |
| `src/components/game/gameQuestUtils.js` | Tier display helpers, manual track labels |
| `src/components/EconomicsScreen.jsx` | 4-question economics flow (Q1-Q4 + result) |
| `src/data/careerLadders.js` | 6 ladder types, 22 rungs, career→ladder mapping |
| `src/lib/earningBandEngine.js` | Earning estimate formulas for all rung IDs |
| `src/lib/ambitionService.js` | Milestone seeding, playbook task generation, reinforcement engine |
| `src/lib/challengeGenerator.js` | Merges playbook + business-launch challenges with courage tags |
| `src/data/rungPlaybooks/*.json` | Per-career progression playbooks (33 files, all enriched with courage tags) |

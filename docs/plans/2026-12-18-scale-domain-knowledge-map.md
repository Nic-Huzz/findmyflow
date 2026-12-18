# Scale MCP — Domain Knowledge Map

**Date:** 2026-12-18
**Status:** IMPLEMENTED
**Purpose:** Decide what domain knowledge Scale needs, what's unnecessary, and where each piece lives.

---

## Delivery mechanisms

| Where | When it loads | Token cost | Best for |
|-------|--------------|------------|----------|
| **Prompt S1.3** | Every conversation | Always (~tokens per line) | Core concepts Claude needs in EVERY response |
| **Tool response** | When tool is called | On demand | Flow-specific or metric-specific intelligence loaded only when relevant |
| **Edge function logic** | Server-side | Zero tokens | Computed insights injected into data responses (Claude sees the conclusion, not the rule) |

**Principle (D2):** Only put in the prompt what the model genuinely can't figure out from the data. If the data says repeat_rate = 19% and last_month = 33%, Claude will say "that dropped." You don't need a prompt rule for that. But Claude won't connect a repeat rate drop after a format change to "category confusion" without being told.

---

## Knowledge map

### MUST HAVE — goes in prompt S1.3

These are concepts Claude needs in every conversation because they shape how it interprets data and talks to creators.

| Knowledge | Why it can't be elsewhere | Suggested text (~tokens) |
|---|---|---|
| **3% improvement chain** | Claude sees the latest note but doesn't know it's part of a chain or why it matters. Without this, it treats the note as a random quote. | "Each experience should produce one 3% improvement — a small thing to do better next time. The chain builds compound growth. When reviewing events, always ask 'what's your 3% from this one?'" (~40 tokens) |
| **Product suite layers** | Claude needs to know attraction/core/continuity to help with pricing and offer structure. This is the economic engine. | "Creators build 3 products: Attraction (free or cheap, brings people in), Core (main paid offering), Continuity (recurring/retention). Each has a status: have, inconsistent, or missing. A missing attraction product means no pipeline." (~45 tokens) |
| **Superconsumers = repeat attendees** | Category Pirates Rule 3 talks about Supers abstractly. Claude needs to connect this to the actual data: repeat_rate and top fans. | "Repeat attendees are your Superconsumers (Category Pirates Rule 3). A repeat rate above 25% means your thing is working. Below 15% means people come once and don't return — fix the experience before scaling." (~40 tokens) |
| **Experience types and what they mean** | Claude needs to know that a 'circle' is different from a 'retreat' to give relevant advice. | "Experience types: workshop (skill-building, 2-4 hours), retreat (immersive, 1-3 days), circle (community, recurring), cohort (structured program, weeks), performance (audience watches), popup (one-off experiment)." (~40 tokens) |
| **Readiness gate consequences** | The prompt says "Gate: Return >= 4 AND Tribal >= 3" but not what happens if you fail. | "If the Readiness gate fails: Return < 4 means the experience doesn't connect to something humans have always done — it's a fad, not a foundation. Tribal < 3 means people don't identify with it — they won't tell friends. Don't scale something that fails either test." (~45 tokens) |

**Estimated cost: ~210 tokens added to S1.3**

### SHOULD HAVE — goes in tool responses (loaded on demand)

These are contextual and only matter when the creator is looking at specific data.

| Knowledge | Where it lives | How it gets to Claude |
|---|---|---|
| **Low attendance reframe** | `get_session_context` or `get_experience_detail` response | Edge function checks attendee count vs capacity. If <50%, add `insight: "Low attendance isn't failure. Wim Hof's first ice bath had 3 people. Focus on depth, not reach."` to the response. |
| **Days since last event nudge** | `get_session_context` response | Edge function checks days since last completed event. If >14 and no upcoming, add `nudge: "It's been X days since your last experience. Your repeat attendees are waiting."` |
| **Fill rate urgency** | `get_experience_detail` response | Edge function checks tickets/capacity. If <50% and <7 days away, add `alert: "X spots to fill in Y days. Focus marketing effort here."` |
| **Growth barrier explanations** | `get_flow_guide` response (growth stage) | Already in the flow guide questions. Could add `barrier_context` explaining what each score means in practice. |
| **Pipeline unlock guidance** | `get_pipeline_status` response | Edge function already shows locked/unlocked. Could add `next_action: "Complete Reach before Growth. Reach gives you the language to describe your thing — without it, Growth barriers are just theory."` |
| **Category confusion detection** | `get_session_context` response | Edge function checks: repeat_rate dropped AND experience format changed recently. Add `insight: "Repeat rate dropped after your format change. Your Supers signed up for the old thing."` |

**Token cost: Zero in the prompt. Each adds ~20-50 tokens to specific tool responses, only when triggered.**

### NICE TO HAVE — could add later

| Knowledge | Current value | Priority |
|---|---|---|
| **Scope Map position meaning** (Stream/Lake/Waterfall/River) | Only matters during positioning discussions. Claude can ask. | Low |
| **Creator archetype implications** | Different archetypes have different scaling paths. Useful but not critical for MVP. | Low |
| **Pay rent model context** | Understanding how they currently make money informs pricing advice. | Medium |
| **Launch pad progression** | "Do essence mirror before creators before remarkable" — this is enforced by the app UI, not needed in chat. | Low |
| **Instagram metrics context** | Not in MCP tools yet. | Deferred |

### NOT NEEDED — Claude figures it out from data

| Knowledge | Why it's unnecessary |
|---|---|
| "Repeat rate dropped" | Claude sees the numbers and will say this |
| "Brain coverage is low" | Claude sees 24% and knows that's low |
| "No upcoming events" | Claude sees `upcoming: null` |
| "Revenue is growing" | Claude can compare if given historical data |
| Generic encouragement | Claude is already warm (voice rules in S1.2) |
| "Events run is high/low" | Relative to what? Without a benchmark, any rule would be arbitrary |

---

## Recommendation

**1. Add ~210 tokens to S1.3** for the 5 must-have concepts. This takes the prompt from ~2200 to ~2400 tokens. Within budget.

**2. Add computed insights to tool responses** in the edge function. This is the highest-leverage change — the intelligence lives in the server, not the prompt. Claude sees "your repeat rate dropped after a format change, that's category confusion" as data, not as a rule it has to remember and apply.

**3. Skip the nice-to-haves** until creators ask for them.

The edge function approach (option 2) is the best long-term pattern because:
- Zero prompt tokens — scales to unlimited domain rules
- Context-sensitive — only fires when the data matches
- Testable — you can unit test the insight logic
- Updatable — change server code, no prompt rewrite needed
- Consistent — every AI client (Claude, ChatGPT) gets the same insights

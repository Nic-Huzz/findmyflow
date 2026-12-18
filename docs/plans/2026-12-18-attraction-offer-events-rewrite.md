# Attraction Offer Flow — Rewrite for In-Person Events

**Date:** 2026-12-18
**Status:** Specced, not started
**Goal:** Replace generic business attraction offer flow with one tailored for in-person experience creators (facilitators, workshop hosts, silent disco operators).

---

## Why

The current flow asks about SaaS, digital products, gross margins, and back-end monetization. Scale's users are facilitators who run workshops, retreats, circles, and silent discos. The questions don't match their world.

## Current State

**Questions file:** `public/attraction-offer-questions.json` (10 questions)
**Offers file:** `public/agent-context/flows/attraction-offer.json` (6 offer types + scoring)
**Flow component:** `src/flows/AttractionOfferFlow.jsx` (thin wrapper around MoneyModelFlowBase)
**Config:** `src/flows/moneyModelConfigs.js` → `attractionOffer` entry

### Current 6 offer types (generic business)
1. Win Your Money Back — money-back guarantee coaching
2. Giveaway — high-volume free value
3. Decoy Offer — tiered pricing anchoring
4. Buy X Get Y Free — product bundling
5. Pay Less Now, Pay More Later — payment plans
6. Free With Consumption to Upsell — freemium/subscription

**None of these map to in-person events.**

## Proposed Replacement

### New 6 attraction strategies (for event creators)

| Strategy | What it is | Best for |
|---|---|---|
| Free Taster Event | "Come try it free. 30 mins. No commitment." | New creators building initial audience. Low risk, high volume. |
| Bring-a-Friend | Existing attendees invite +1 free. Viral loop. | Creators with loyal attendees but limited reach. |
| Venue Partnership | Partner with gym/studio/coworking to run a session for their community. | Creators who need a venue + built-in audience. |
| Content-to-Event | Post content showing what happens at events, link to next one. | Creators comfortable creating content. Instagram/TikTok native. |
| DM Warm Outreach | Personally invite people who've shown interest. 1-on-1. | Small network, high-touch. Best for premium/retreat. |
| Community Exchange | Run a free session for another creator's audience, they run one for yours. | Creators in a scene with peers. Cross-pollination. |

### New 10 questions

1. What type of experience do you run? (Workshop / Retreat / Circle / Performance / Popup / Online)
2. How many people typically come to your events? (Under 10 / 10-30 / 30-100 / 100+)
3. What do you charge per ticket? (Free / Under $20 / $20-100 / $100-500 / $500+)
4. How do people currently find out about your events? (Word of mouth / Social media / Flyers / Partnerships / Paid ads)
5. What's your biggest challenge getting people to show up? (Not enough reach / People interested but don't commit / Competing events / Don't know how to market / Location is hard to find)
6. How often do you run events? (Weekly / Monthly / Quarterly / One-offs)
7. Do you have a mailing list or contact database? (Yes 500+ / Yes under 500 / Just phone contacts / Nothing)
8. How comfortable are you creating social content? (Already posting regularly / Can do it but inconsistent / Struggle with it / Don't do it)
9. What's your primary goal for attraction? (Fill this event fast / Build a regular audience / Get first-timers to try / Attract higher-paying clients / Partner with venues)
10. What budget can you put toward marketing this event? (Nothing, organic only / Under $50 / $50-200 / $200+)

### Scoring logic (needs design)

Each question maps to weights for the 6 strategies. Example:
- Q1 "Retreat" + Q3 "$500+" + Q5 "Not enough reach" → DM Warm Outreach (high-touch, premium)
- Q1 "Workshop" + Q6 "Weekly" + Q8 "Already posting" → Content-to-Event
- Q2 "Under 10" + Q7 "Nothing" + Q10 "Nothing" → Free Taster Event (lowest barrier)
- Q4 "Word of mouth" + Q9 "Build regular audience" → Bring-a-Friend

**The scoring matrix needs to be designed and tested.** This is the main work item.

## Files to change

| File | Change |
|------|--------|
| `public/attraction-offer-questions.json` | Replace all 10 questions |
| `public/agent-context/flows/attraction-offer.json` | Replace outcomes (6 strategies), question context, scoring weights |
| `src/flows/moneyModelConfigs.js` → `attractionOffer` | Update `calculatingSteps` text, `timeCheckMessage` |
| `src/flows/AttractionOfferFlow.jsx` | Update `welcomeContent` text |

The `MoneyModelFlowBase` component and scoring engine stay the same — it's generic enough to handle any set of questions + weighted outcomes.

## Also consider

- The Leads Strategy flow (Hormozi Core Four) is also generic-business. Same rewrite needed but lower priority since the Core Four (Warm Outreach, Cold Outreach, Content, Paid Ads) map better to events than the attraction offers do.
- The MCP prompt should reference these event-specific strategies when Claude is helping with the Attract node.

## Estimated effort

| Task | Hours |
|------|-------|
| Design scoring matrix (6 strategies × 10 questions) | 1-2 |
| Write questions JSON | 0.5 |
| Write offers JSON (descriptions, best_for, examples) | 1 |
| Update config + welcome text | 0.5 |
| Test with 3-4 creator profiles | 0.5 |
| **Total** | **3.5-4.5** |

# Customer Acquisition Economics — Research Spec

**Date:** 2026-12-16
**Status:** Research complete. Phase 1 design approved. Building next session.
**Depends on:** Economic Guidance System data layer (built Dec 14)
**Purpose:** Answer the question the Earning Potential Band doesn't: "How much does it cost to GET customers, and what's the expected return?"

---

## Why This Exists

The Earning Potential Band tells the user "you could earn $52K/yr running 2 group sessions a week." But it doesn't tell them how to fill those sessions. The gap between "I could earn X" and "I am earning X" is customer acquisition. This spec fills that gap by providing benchmark data for how much it costs to acquire customers through each channel, for each product type.

**The user should see:** "To fill your 2x/week group sessions (10 people each), you need ~20 new clients/month. Via Meta ads that costs ~$400/mo at $20 CPA. Via content, you need ~5K views/week converting at 0.4%. Via referrals (the cheapest), you need 2 happy clients referring 1 each per month."

---

## Data Quality Grading Standards

All data in the Economic Guidance System is graded on a scale of A to F. These standards apply to this spec and all future data additions.

| Grade | Standard | Example |
|-------|----------|---------|
| **A** | Government/institutional data from tax returns, census, or official surveys. Large sample (n>10,000). Methodology published. Not self-reported. | IRS SOI, ATO Taxation Statistics, BLS OEWS, World Bank PPP |
| **B** | Large industry surveys (n>1,000) from reputable orgs. May be self-reported but large sample and published methodology. | ICF/PwC Coaching Study (n=10K), BarBend Fitness Survey (n=8.8K), Meta/Google published advertiser benchmarks |
| **C** | Aggregated platform data or mid-size surveys (n=100-1,000). Reputable source but limited sample or possible bias. | WordStream ad benchmarks, HubSpot State of Marketing, Jungle Scout Amazon data |
| **D** | Small surveys (n<100), blog posts citing unnamed sources, or single-company data extrapolated broadly. | Individual agency case studies, "we surveyed 50 coaches" blog posts |
| **E** | Anecdotal, estimated from adjacent data, or outdated (3+ years old). | "Based on what we've seen..." type claims, pre-2024 data in fast-changing markets |
| **F** | Unverifiable, made up, or from a source with obvious conflict of interest (e.g. ad platform claiming amazing ROAS). | Platform marketing materials, guru income claims |

**Rules:**
- Always cite the source, sample size, year, and methodology where known
- Always grade honestly. A "C" with caveats noted is more useful than an "A" that's overstated
- When combining sources, the grade is the LOWEST of the sources used, not the average
- When data doesn't exist, say "No data found" instead of estimating. Mark estimates as Grade E explicitly

---

## Product Types (from productTypeMapping.json)

18 product types exist in the app, grouped into 4 tiers:

**Service tier (time-bound):**
1. 1:1 Service (coaching, consulting, therapy)
2. 1:Many Service (classes, workshops, talks)
3. Custom Service (freelance projects, design, dev)
4. Packaged Service (fixed-scope deliverable)
5. Hybrid Service (mix of 1:1 + group)

**Productized tier (semi-scalable):**
6. Group Program (cohort-based, 4-8 weeks)
7. Self-Paced Course (automated delivery)
8. Live Cohort (scheduled group learning)
9. Done-For-You (managed service)
10. Membership (recurring community)

**Product tier (scalable):**
11. Digital Product (ebook, template, toolkit)
12. Tech/Digital Tool (app, plugin, calculator)
13. Software/SaaS (recurring subscription)
14. Physical Product (ecommerce)
15. Podcast (ad/sponsor revenue)
16. Newsletter (ad/sponsor revenue)
17. YouTube Channel (ad/sponsor revenue)
18. Mixed Products

---

## Acquisition Channels

### Tier 1: Paid Advertising

**Meta Ads (Facebook + Instagram)**
Per product type, we need:
- Average CPC by product category and objective (traffic, leads, conversions)
- Average CPM by product category
- Average CTR by ad format (image, video, carousel, story)
- Average landing page conversion rate (click to lead)
- Average lead to buyer conversion rate
- Average CPA (cost per acquisition/sale)
- Average ROAS at different spend levels ($500/mo, $2K/mo, $10K/mo)
- Number of competing advertisers (Meta Ads Library count for similar terms)
- Minimum viable test budget (how much before statistical significance)
- Expected sources: Meta published benchmarks (Grade B), WordStream (Grade C), Databox (Grade C), Revealbot (Grade C)

**Google Ads (Search + Display + YouTube)**
Per product type:
- Average CPC by keyword category (search intent keywords)
- Average conversion rate (click to lead/sale)
- Average CPA
- Search volume for key terms (demand signal)
- Competition level (low/medium/high)
- Expected sources: Google Keyword Planner (Grade B), WordStream (Grade C), SEMrush/Ahrefs (Grade C)

**Amazon Ads (ecommerce/physical products only)**
Per product category:
- Average CPC on Sponsored Products
- Average ACoS (Advertising Cost of Sale)
- Average conversion rate (click to purchase)
- Average TACoS (Total Advertising Cost of Sale including organic)
- Number of existing listings (market saturation)
- BSR distribution and what it means for expected sales volume
- Expected sources: Jungle Scout (Grade C), Helium 10 (Grade C), Amazon aggregated reports (Grade C)

**Local SEO / Google Business Profile (in-person services)**
Per business type:
- % of searches with local intent for this category (e.g. "yoga near me", "breathwork [city]")
- Google Business Profile view-to-action rate (calls, directions, website click) by category
- Average review count needed to rank in local pack (top 3)
- Review count to ranking correlation
- Click-through rate from local pack by position (1st, 2nd, 3rd)
- Conversion rate from GBP contact to booking by service type
- Cost: free (organic) but time investment to collect reviews + optimise
- Expected sources: BrightLocal Local Consumer Review Survey (Grade B, n=1,000+), Whitespark Local Search Ranking Factors (Grade C), Moz Local (Grade C), Google published search data (Grade B)
- **Note:** This is likely the highest-ROI channel for in-person service businesses (yoga, breathwork, massage, coaching). Most experience creators undervalue it and over-invest in Instagram. 46% of all Google searches have local intent.

### Tier 2: Content / Organic

**Content Marketing (Instagram, TikTok, YouTube, LinkedIn, SEO)**
Per platform, per product type:
- Average views per post by follower count tier (0-1K, 1-10K, 10-100K, 100K+)
- Average engagement rate by content type (static, carousel, reel, long-form)
- Views-to-profile-visit conversion rate
- Profile-visit-to-lead conversion rate (link click, DM, email signup)
- Lead-to-buyer conversion rate by product type and price point
- Full funnel: views needed per sale (the big number)
- Content volume needed to sustain growth (posts/week by platform)
- Time to first meaningful audience (months to 1K, 10K followers)
- Organic reach trends (is it getting harder? how fast?)
- Expected sources: HubSpot State of Marketing (Grade C), Sprout Social (Grade C), Later (Grade C), Hootsuite (Grade C), individual platform published reports (Grade B)

**SEO / Blog**
- Average time to rank for commercial keywords by competition level
- Average click-through rate by search position (position 1-10)
- Average conversion rate from organic search visitors by intent type
- Expected sources: Ahrefs/SEMrush studies (Grade C), FirstPageSage (Grade C)

**Podcast guesting / PR**
- Average downloads per episode (by show size tier)
- Average conversion rate from podcast mention to website visit
- Average website visit to lead conversion
- Expected sources: limited, mostly Grade D-E

### Tier 3: Direct Outreach

**Cold Email**
Per industry and product type:
- Average open rate
- Average reply rate
- Average positive reply rate
- Reply-to-call booking rate
- Call-to-close rate by deal size
- Emails needed per sale (full funnel math)
- Tools cost (email platform, verification, warming)
- Expected sources: Lemlist (Grade C), Reply.io (Grade C), Woodpecker (Grade C), Hunter.io (Grade C)

**Cold DM (Instagram, LinkedIn)**
Per platform, per product type:
- Average response rate
- Response-to-call rate
- Messages needed per sale
- Account warm-up requirements (how many connections/followers before DMs work)
- Expected sources: limited, mostly Grade D

**LinkedIn Outreach (B2B specifically)**
- Average connection acceptance rate
- Average InMail response rate
- Average sequence (connect + message + follow-up) conversion rate
- Sales Navigator cost and ROI
- Expected sources: LinkedIn published data (Grade B), Dux-Soup/Expandi reports (Grade D)

### Tier 4: Organic / Relationship

**Referrals / Word of Mouth**
Per product type:
- Average referral rate (% of customers who refer at least one person)
- Average referrals per referring customer
- Referral-to-sale conversion rate (much higher than cold, usually 50-70%)
- Time to build referral flywheel (months)
- NPS benchmarks by industry (indicator of referral potential)
- Expected sources: NPS benchmarks (Grade C), limited referral-specific data (Grade D-E)
- **Note:** For service businesses (yoga, coaching, therapy), referrals are typically 60-80% of new clients. This is the most important channel but the hardest to benchmark because it's organic.

**Marketplace Platforms**
- ClassPass/Mindbody: take rates, average bookings, conversion to direct clients
- Upwork/Fiverr: take rates, competition, average project sizes
- Airbnb Experiences: take rates, search ranking factors, average bookings
- Expected sources: platform published data (Grade B-C), seller communities (Grade D)

**Event-Based Acquisition (free workshop → paid offer)**
- Attendance rate (% of signups who show up): user inputs their own
- Stay rate (% who stay to the end): user inputs
- Conversion rate (attendees who buy): **default benchmark 20% (1 in 5)** as a starting target
- Average event size by venue type (studio 10-20, co-working 15-30, retreat venue 20-50)
- Cost per event (venue hire, refreshments, marketing to fill the room)
- CAC = total event cost / number of buyers
- Expected sources: Grade D-E (no rigorous published benchmarks). The 20% default is a conservative practitioner benchmark, not a surveyed number. User should track their own conversion and the system learns from their actual data over time.
- **UX:** Let the user input their event numbers after each event. Show running conversion rate. "You've run 3 events, 47 attendees, 11 buyers = 23.4% conversion. Your CAC is $18/buyer."

**Partnerships / Collaborations**
- Cross-promotion conversion rates
- Joint venture typical structures and revenue splits
- Expected sources: mostly Grade D-E (anecdotal)

---

## What to Compute Per Product Type

For each of the 18 product types, across each applicable channel:

1. **Cost Per Lead (CPL)** — how much to get one interested person
2. **Cost Per Acquisition (CPA)** — how much to get one paying customer
3. **Customer Lifetime Value (CLV)** — what that customer is worth over time
   - For one-off (retreat, course): CLV = deal size
   - For recurring (membership, SaaS): CLV = monthly price x avg months retained
   - For service (coaching, 1:1): CLV = sessions x rate x avg client duration
4. **CLV:CPA Ratio** — the health metric. >3:1 is healthy, <1:1 means losing money
5. **Break-even timeline** — months of ad spend before profit
6. **Channel recommendation by business stage:**
   - Hobby/first revenue: referrals + community + content (free channels)
   - Repeatable: add Meta ads + SEO (paid channels at small scale)
   - Full-time: scale what works, test new channels
   - Team/scale: full multi-channel with attribution

---

## Missing Data We Know We Need

| Data | Why | Likely Grade |
|------|-----|-------------|
| **Churn rate by product type** | Critical for membership/SaaS CLV calculation | C (SaaS benchmarks exist, wellness membership data is sparse) |
| **Seasonality by industry** | Some businesses are seasonal (retreats, fitness, events) | C-D |
| **Market saturation indicators** | When a niche is too crowded for ads to work | D (no universal metric exists) |
| **Referral rate by product type** | The highest-ROI channel but least measurable | D-E |
| **Time to first sale by channel** | Content takes months, ads take days | C |
| **Platform algorithm changes impact** | Organic reach decays over time | E (changes constantly) |
| **B2B vs B2C conversion differences** | Same product type, very different funnels | C |

---

## Output

**Primary:** `customerAcquisitionBenchmarks.json` keyed by product type, with per-channel metrics, graded.

**Connects to:** Economics Screen Q3 (business model selection) + Q4 (frequency). After computing "you could earn $52K," the acquisition data shows "and here's what it costs to get there."

**Integration point:** Quest card earning band, below the earning estimate:
```
YOUR EARNING ESTIMATE: $52K/yr (2x group sessions, 10 people, $50)
  
HOW TO FILL THOSE SESSIONS:
  Referrals (free): 2 happy clients referring 1 each/month = 24 new/yr
  Content (free): ~5K views/week at 0.4% conversion = 20 leads/month  
  Meta ads ($400/mo): $20 CPA x 20 clients = breakeven in month 2
  Your best bet at Hobby stage: referrals + content first, ads later
```

---

## Acquisition Diagnostic Nudge Engine

The benchmarks tell you "where you are." The nudges tell you "what to fix." Two layers:

1. **Benchmark-driven insights** (where Grade B-C data exists): compare user's numbers to industry averages, diagnose which funnel stage underperforms
2. **Self-reported diagnostics** (where benchmarks are weak): when users log their own data, the system asks the RIGHT diagnostic question at the point of failure

### How it works

Each acquisition channel has a **funnel** with measurable stages. When the user logs data, the system identifies WHERE the funnel breaks and serves a targeted nudge. The nudge is NOT generic advice — it's a specific diagnostic question that helps the user figure out what's wrong.

### Channel 1: Paid Ads (Meta / Google)

**Data source:** Self-reported or API-connected (Meta Ads API, Google Ads API)

**Funnel stages:**
```
Impressions → Clicks (CTR) → Leads (CVR) → Sales (Close Rate)
```

**Diagnostic logic:**

| Symptom | Diagnosis | Nudge |
|---------|-----------|-------|
| CTR below benchmark (<1.5% Meta, <5% Google) | Creative problem | "Your ads are being shown but people aren't clicking. Test a new hook — the first 3 seconds of video or the headline are what stop the scroll. Try 3 different hooks this week." |
| CTR good, CVR below benchmark (<3% landing page) | Landing page problem | "People click your ad but leave the page. Check: does the page deliver what the ad promised? Is the CTA clear and above the fold? Is there social proof (testimonials, numbers)?" |
| CVR good, close rate below benchmark (<20% calls) | Sales/offer problem | "Leads are coming in but not buying. This is an offer or sales process issue, not a marketing issue. Review: is the price matched to the value? Are you handling objections? Is the gap between free content and paid offer too big?" |
| CPA above benchmark but ROAS healthy | Not broken, just expensive market | "Your cost per customer is high, but you're profitable. This market is competitive — consider whether referrals or content could supplement paid and bring your blended CPA down." |
| Spending but zero conversions after 50+ clicks | Tracking or targeting problem | "50 clicks and no conversions usually means: (1) wrong audience — are you targeting people who actually buy this? (2) broken tracking — is your pixel/conversion event firing? (3) page doesn't load properly on mobile. Check all three before spending more." |

**Benchmark comparison (when API connected):**
```
YOUR META ADS vs INDUSTRY AVERAGE:
  CTR: 2.1% vs 1.93% avg ✅ Your creative is working
  CPC: $0.85 vs $0.60 avg ⚠️ Slightly high — test more placements
  CVR: 2.8% vs 8.54% avg ❌ Landing page is the bottleneck
  CPA: $30 vs $27.39 avg — Close, but fix CVR and it drops to ~$10
```

### Channel 2: Content / Instagram Organic

**Data source:** Self-reported (weekly check-in: posts this week, views, DMs, leads, bookings)

**Funnel stages:**
```
Posts → Views (reach) → Profile Visits → DMs/Link Clicks (leads) → Bookings/Sales
```

**Diagnostic logic:**

| Symptom | Diagnosis | Nudge |
|---------|-----------|-------|
| Posting but low views (<500 on Reels with <5K followers) | Distribution problem | "Your content isn't being pushed by the algorithm. The first 1-3 seconds determine reach. Try: stronger opening hook, trending audio, or carousel format (highest reach in 2025). Are you posting at peak hours for your audience?" |
| Good views, low profile visits (<2% of views) | Content isn't making them curious about YOU | "People watch but don't visit your profile. Your content entertains but doesn't position you. Add a personal take, share a result you got, or end with something that makes them think 'who IS this person?'" |
| Profile visits but no DMs or link clicks | Profile/CTA problem | "They're checking you out but not taking action. Review your bio: is it clear what you do, who you help, and what to do next? Is your link-in-bio obvious? Try ending posts with a specific CTA: 'DM me [word] for [specific thing].'" |
| DMs/leads but no bookings | Offer or follow-up problem | "Leads are coming in but not converting. This means interest exists but something blocks the yes. Is your offer clear? Is the price-to-value obvious? Are you following up within 24 hours? A lead that goes cold after 48 hours rarely comes back." |
| Zero leads after 4+ weeks of consistent posting | Fundamental positioning problem | "4 weeks of posting and no one's reaching out. This isn't a content problem — it's a positioning problem. Ask yourself: does my content make it clear what I DO and that I'm AVAILABLE to help? Content that only educates or inspires doesn't generate leads. You need content that demonstrates expertise AND invites action." |

### Channel 3: In-Person Events / Workshops

**Data source:** Self-reported (after each event: attendees, stay-to-end, conversions, revenue)

**Funnel stages:**
```
Signups → Show-ups → Stay to end → Convert to paid
```

**Diagnostic logic:**

| Symptom | Diagnosis | Nudge |
|---------|-----------|-------|
| Low show-up rate (<50% of signups) | Commitment gap | "Half your signups didn't show. Try: confirmation email with 'what to expect', a reminder 24hrs + 2hrs before, ask them to 'save the date' in their calendar. For in-person: collect a small deposit ($5-$10 refundable on arrival) — show rates jump to 80%+." |
| Good show-up, leave early (stay rate <60%) | Experience quality problem | "People came but left before the end. The workshop didn't hold them. Was there a clear arc? Did it build toward something? Were people engaged or passive? A workshop that's just information delivery loses people — they need to FEEL something shift." |
| Stay to end but don't buy (<10% conversion) | The shift didn't land OR the next step wasn't clear | "They stayed but didn't buy. Two possible reasons: (1) **The workshop didn't create a genuine shift** — if people leave feeling the same as when they arrived, they have no evidence your paid offer will be different. Build in a moment where they experience the transformation, not just hear about it. (2) **The next step wasn't clear or felt like a leap** — the gap between free workshop and paid offer should feel like an obvious next step, not a sales pitch. What's the smallest, most natural 'yes' you could ask for?" |
| Good conversion (>20%) but small events (<10 people) | Distribution problem, not conversion | "Your workshop converts well — now fill bigger rooms. This is a marketing problem, not a product problem. Try: partner with a local venue/studio that already has your audience, cross-promote with another facilitator, or run a Meta ads campaign ($100-$200) targeting your city + interest." |

**Running metrics (shown after 3+ events):**
```
YOUR EVENT PERFORMANCE (3 events):
  Average show-up rate: 72% (benchmark: 48%)  ✅
  Average stay-to-end: 85%                     ✅
  Average conversion: 8% (benchmark: 20%)      ❌ ← Focus here
  
  Your workshops are engaging but not converting.
  Review: did attendees experience a real shift?
  Was the next step clear and easy to say yes to?
```

### Channel 4: Referrals / Word of Mouth

**Data source:** Self-reported (at each new client: "How did you find me?")

**Funnel stages:**
```
Deliver great work → Client has a moment worth talking about → They actually tell someone → That person reaches out
```

**Diagnostic logic:**

| Symptom | Diagnosis | Nudge |
|---------|-----------|-------|
| <20% of clients from referrals (after 6+ months) | Experience isn't remarkable enough | "Less than 1 in 5 clients came from word of mouth. The uncomfortable truth: if people aren't talking about you, the experience isn't remarkable enough to talk about. What moment in your service makes someone think 'I HAVE to tell [friend] about this'? If you can't name it, that's the problem. Design one moment so good it's the first thing they mention when someone asks 'done anything interesting lately?'" |
| Clients say nice things but don't refer | No trigger / no ask | "Your clients love you but aren't referring. This usually means: (1) there's no natural moment where referring feels easy, or (2) they don't know you want referrals. Try: 'Who else in your life would benefit from this?' — ask it at the peak moment of their experience, not at the end. Or: 'I have space for 2 more people this month — do you know anyone who'd be a good fit?'" |
| Some referrals but inconsistent | No system | "Referrals happen but randomly. Build a simple system: (1) identify your 'peak moment' — the session/event where clients feel the biggest shift, (2) ask for referrals AT that moment, not after, (3) make it easy — give them something to forward (a link, a message, a free pass for a friend). Structured referral programs get 3x more referrals than hoping." |
| Referrals come but don't convert | Expectation mismatch | "People are being referred but not buying. The referrer is setting expectations your offer doesn't match. Ask your last 3 referrals: 'What did [referrer] tell you about me?' The gap between what they heard and what they found is your conversion leak." |

### Channel 5: Content ROI (Working Backwards from Earning Target)

**Data source:** Computed from earning estimate + self-reported content metrics

**This isn't a funnel — it's a calculator that gets smarter with the user's own data.**

**Phase 1 (no personal data yet):**
```
YOUR EARNING TARGET: $52K/yr from 2x/week group sessions (10 people, $50)
YOU NEED: ~20 new clients/month

CHANNEL ESTIMATES (industry benchmarks):
  Referrals: If 50% of clients refer 1 person → 10 new/month (free)
  Content: At 0.1% view-to-client, you need ~10,000 views/month
  Events: At 20% conversion, 2 events/month with 10 people = 4 new clients
  COMBINED: Referrals (10) + Events (4) + Content gap (6) = 20 ✅
  
  Start with referrals + events. Add content to fill the gap.
```

**Phase 2 (after 4+ weeks of self-reported data):**
```
YOUR ACTUAL NUMBERS (last 4 weeks):
  Content: 8,400 views → 3 DMs → 1 booking = 0.012% conversion
  Events: 1 event, 12 attendees, 2 paid = 16.7% conversion
  Referrals: 3 new clients from word of mouth
  
  TOTAL: 6 new clients/month (need 20)
  
  GAP: 14 clients/month
  
  BIGGEST LEVER: Your events convert well (16.7%).
  Run 2 more events/month → 4 more clients → gap drops to 10.
  
  CONTENT DIAGNOSTIC: 8,400 views but only 3 DMs (0.036% profile-to-DM).
  Your content gets views but isn't generating leads.
  → Review your CTA. Are you asking people to take action?
  → Review your bio. Is it clear what you do?
```

**Phase 3 (after 3+ months):**
```
YOUR TREND (12 weeks):
  Referral rate: 42% of clients (up from 25%) ✅
  Event conversion: 19% average (3 events)   ✅
  Content conversion: 0.018% (improving)      ⚠️ Still below 0.05% target
  
  MONTHLY RUN RATE: 11 clients/month (target: 20)
  AT THIS GROWTH RATE: You'll hit 20/month in ~4 months
  
  YOUR BEST CHANNEL: Referrals (free, 42% of clients)
  YOUR BOTTLENECK: Content views → leads conversion
  RECOMMENDED FOCUS: Fix content CTAs this month (see diagnostic above)
```

### Dome of Safety Integration (Acquisition as Courage)

Every acquisition action pushes dome dimensions. The system detects when the recommended action hits a tight dimension and responds accordingly.

**Dimension mapping:**

| Acquisition Action | Primary Dimensions | Secondary Dimensions |
|---|---|---|
| Ask for referrals | People, Vulnerability | — |
| Post content (face on camera) | Identity, Vulnerability | Context (platform = new context) |
| Spend on ads before earning | Money, Stakes | — |
| Host a free workshop | People, Stakes, Context | Business Commitment |
| Cold DM/email strangers | People, Vulnerability, Identity | Stakes |
| Raise your price | Money, Stakes | Identity |
| Pitch at end of event | Vulnerability, Stakes | People |
| Go live on Instagram | Identity, Vulnerability, Context | People |
| Ask for testimonials | Vulnerability | People |
| Launch a paid product | Money, Stakes, Identity | Business Commitment |

**How it works:**

1. When a nudge fires (e.g., "your referral rate is low, ask for referrals"), the system checks the user's dome dimensions from `useSafetyDome.js`
2. If the recommended action pushes a dimension where the user's dome is TIGHT (below their average), the nudge adapts:

**Standard nudge** (dome is comfortable in those dimensions):
> "Your referral rate is low. After your next session, ask: 'Who else in your life would benefit from this?'"

**Courage-aware nudge** (People dimension is tight):
> "Your referral rate is low. I know asking people directly pushes your comfort zone — your People dimension is still growing. Here's a lower-courage version: instead of asking face-to-face, send a follow-up message after the session with a 'bring a friend' offer. Want to make this a courage challenge?"

**Courage challenge offer** (any tight dimension):
When the acquisition nudge touches a tight dimension, offer to convert it into a formal courage challenge:
> "Hosting a free workshop would be your fastest path to 5 new clients. It pushes your People + Stakes dimensions — both areas where your dome is expanding. Want to add 'Host a free workshop' as your next courage challenge? I'll set up the prediction and tracking."

This creates the loop: **business need → courage challenge → dome expansion → capability growth → business growth.**

**Implementation:**
- `src/data/acquisitionDomeMapping.js` — maps each acquisition action to dome dimensions + difficulty level
- `useSafetyDome.js` already computes the user's dome edge — check whether target dimensions are inside or outside the edge
- Nudge component checks dome state before rendering copy, picks standard vs courage-aware variant
- If user accepts the courage challenge, creates a `groan_challenges` entry tagged with the acquisition action type and relevant dimensions

**The unique value:** No business tool in the world says "I know this marketing tactic scares you, here's why, and here's how to grow into it." Every other tool assumes the user is a rational actor who just needs information. FMF knows they're a human with a nervous system, and that the courage to do the marketing IS the growth.

---

### Hero Stage-Gated Channel Sequencing

The nudge engine adapts which channels it recommends based on the user's hero stage. Early stages get simple, free, low-courage channels. Later stages unlock paid and scalable channels.

**Stage → Channel unlock progression:**

| Hero Stage | Phase | Unlocked Channels | Locked (greyed, with "why") | Philosophy |
|---|---|---|---|---|
| 7 (pre-income) | Survive | Warm referrals, word of mouth | Everything else | "Your first clients come from people who already trust you" |
| 8 (direction found) | Be findable | + Content (organic), Local SEO/GBP | Paid ads, cold outreach | "Start being findable. Don't sell yet — share what you do" |
| 9 (first income) | Build the engine | + Email list, event-based, marketplace platforms | Paid ads (unless small test), cold outreach | "You've proven people will pay. Now build systems to find more of them" |
| 10 (3+ months income) | Scale what works | + Paid ads (Meta/Google, small budget), partnerships | Cold outreach at scale | "You know what converts. Spend money to get more of it" |
| 11+ (income >= expenses) | Optimize | All channels unlocked, multi-channel attribution | Nothing locked | "Diversify channels, optimize unit economics, build the flywheel" |

**How locked channels appear:**

Locked channels are visible but greyed out with a one-line explanation:
> "🔒 Paid Ads — unlocks at Stage 10. Right now, focus on referrals and content. Spending money on ads before you know what converts is the most common mistake."

**Why lock instead of hide?**
- Users can see what's coming → motivation to progress
- Prevents the #1 mistake: spending on ads at Stage 7 before they have product-market fit
- Aligns with Hormozi's Core Four sequencing: warm outreach first, cold later, paid last
- Creates natural curiosity ("what happens when I unlock paid ads?")

**Override:** If a user has prior experience (e.g., they ran a business before and already know Meta ads), they can manually unlock channels early. The system asks: "You have experience with paid ads? Great — I'll unlock this for you. Just know that if your offer hasn't been validated with organic clients first, ads will amplify a broken funnel."

**Implementation:**
- `heroStageChecker.js` already computes the user's current stage
- Add `channelUnlockMap` to `src/data/acquisitionConfig.js` — maps hero stage → unlocked channels
- Quest card's "How to fill those sessions" section only shows unlocked channels
- Locked channels render as collapsed rows with the lock message
- Override stored in user preferences (Supabase `user_stage_progress.channel_overrides` jsonb)

---

### Product-Type-Specific Nudge Copy

Nudges adapt their language and examples based on the user's product type (derived from their quest's business model selection in Economics Screen Q3).

**Example: "Workshop didn't convert" nudge across product types:**

| Product Type | Nudge Variant |
|---|---|
| 1:1 Service (breathwork facilitator) | "12 people stayed to the end but nobody booked a session. Did they FEEL something shift during the workshop? If not, add a guided breathwork exercise where they experience the state change — then the 1:1 offer is 'want to go deeper?'" |
| 1:Many Service (yoga teacher) | "Great attendance but no one signed up for the 6-week series. Was the class a complete experience or a teaser? If it felt complete, they don't need more. Give them 80% of the value in the free class and make the series about the 20% they can't get in a drop-in." |
| Group Program (leadership coach) | "15 executives attended your workshop but none enrolled in the cohort. At this price point ($2,500+), they need to trust you AND see ROI. Did you show a framework they could apply immediately? The workshop should give them a quick win they can take back to work Monday — then the cohort is 'want 12 weeks of these wins?'" |
| Membership (community builder) | "Good turnout but no one joined the community. The gap between 'free event' and 'monthly subscription' feels big. Try: offer a 7-day free trial of the community instead of going straight to paid. Or offer event attendees a discounted first month." |

**Implementation:**
- Nudge templates have `{product_type}` slots that resolve to variant copy
- Product type comes from the user's quest data (Economics Screen Q3 business model selection)
- If no product type selected yet, fall back to generic copy
- Store variants in `src/data/acquisitionNudgeVariants.js` keyed by `[channel][symptom][productType]`

---

### Nudge Delivery Rules

1. **One nudge at a time.** Never show 3 diagnostics at once. Surface the single biggest bottleneck.
2. **Evidence-based, not nagging.** Only show a nudge when the user has logged enough data to identify the pattern (minimum 2 data points per funnel stage).
3. **Never blame.** Frame as diagnostic, not criticism. "Your funnel breaks here" not "You're doing this wrong."
4. **Celebrate before diagnosing.** Always lead with what's working before pointing to what's not. "Your show-up rate is 72% (above average!) — now let's fix the 8% conversion."
5. **Graduate nudges.** Once a metric improves past the threshold, retire that nudge and surface the next bottleneck.
6. **Dome-check before delivery.** If the nudge's recommended action pushes a tight dome dimension, serve the courage-aware variant instead of the standard variant.
7. **Stage-gate before delivery.** Never nudge about a channel the user hasn't unlocked yet. If the data suggests they need paid ads but they're Stage 8, nudge toward content/events instead.
8. **Zarlo integration.** When a nudge fires, Zarlo (AI guide) can reference it in conversation: "I noticed your last 3 workshops had great attendance but low conversion. Want to talk about what might be happening at the end of your sessions?"

---

## Research Approach

For each channel section:
1. Search for the most authoritative benchmark report (aim for Grade B-C minimum)
2. Cross-reference at least 2 sources before accepting a number
3. Note the sample size, year, geography, and methodology
4. Flag when numbers are US-centric (most ad benchmarks are)
5. Note when the data is from the platform itself (potential conflict of interest, cap at Grade C)
6. If no credible data exists, say so explicitly rather than guessing

**Priority order:**
1. Meta Ads benchmarks (most of our users will try this first)
2. Content conversion funnels (Instagram specifically, our users' main platform)
3. Local SEO / Google Business Profile (highest ROI for in-person services)
4. Amazon/ecommerce (for physical product paths)
5. Referral benchmarks (most important for service businesses)
6. Cold outreach (B2B paths like consulting, coaching corporate)
7. Google Ads (for search-intent product types)

---

## The Data Flywheel (long-term)

The benchmark data in this spec is scaffolding. The real dataset comes from users tracking their own economics inside the app.

| Phase | Source | Grade | Coverage |
|-------|--------|-------|----------|
| **Day 1** | Government data + industry benchmarks | A-C | Broad but generic |
| **Month 3** | User self-reported (event conversions, ad spend, revenue via MCP/API integrations) | D (small n) | Specific but unverified |
| **Month 12** | Aggregated anonymous user data across hundreds of paths | B (growing n) | Specific AND statistical |
| **Year 2+** | FMF's own proprietary dataset | A | Nobody else has this |

**How it works:**
- Users connect their Meta Ads, Stripe, Shopify, Amazon Seller, Google Analytics via MCP/API
- App captures: ad spend, impressions, clicks, leads, sales, revenue per channel per product type
- Anonymised + aggregated across all users in the same product type and industry
- Benchmarks update from "industry average says X" to "327 breathwork facilitators on the app average X"
- Individual users see: "Your CPA is $23. The average for breathwork facilitators is $19. Your content converts at 0.6% vs avg 0.4%."

**The moat:** The IRS data is public. The BLS data is public. But "what does it actually cost a breathwork facilitator in Bali to acquire a client via Instagram, based on 200 real practitioners tracking their spend" does not exist anywhere. FMF builds this dataset by default as users run their businesses through the app.

**API/MCP integrations to build toward:**
- Meta Ads API (ad spend, CPC, CPM, conversions)
- Google Ads API (search ad performance)
- Stripe (revenue, subscription metrics, churn)
- Shopify / Amazon Seller (ecommerce revenue, ad spend)
- Google Analytics (traffic sources, conversion rates)
- Instagram / TikTok Insights (reach, engagement, profile visits)
- Mailchimp / ConvertKit (email list size, open rates, click rates)
- Calendly / Acuity (bookings, no-shows, conversion from page view to booking)

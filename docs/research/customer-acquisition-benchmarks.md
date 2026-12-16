# Customer Acquisition Economics — Research Benchmarks

**Date:** 2026-12-16 | **Market:** US (Round 1) | **Data window:** 2024-2026
**Status:** Round 1 complete (8 priority product types, US market)
**Spec:** `docs/superpowers/specs/2026-12-16-customer-acquisition-economics-spec.md`
**Next:** Round 2 (remaining 10 product types + international data)

---

## Data Quality Grades

| Grade | Standard |
|-------|----------|
| **A** | Government/institutional, n>10,000, methodology published |
| **B** | Large industry surveys n>1,000, platform-published benchmarks |
| **C** | Aggregated platform data, mid-size surveys n=100-1,000 |
| **D** | Small surveys n<100, blog posts, single-company data |
| **E** | Anecdotal, estimated, outdated 3+ years |
| **F** | Unverifiable or conflict of interest |

**Rule:** When combining sources, grade = lowest source used.

---

## Round 1 Product Types

1. 1:1 Service (coaching, consulting, therapy)
2. 1:Many Service (classes, workshops, group sessions)
3. Group Program (cohort-based, 4-8 weeks)
4. Membership (recurring community)
5. Self-Paced Course (automated delivery)
6. Digital Product (ebook, template, toolkit)
7. Physical Product (ecommerce)
8. Content/Media (podcast, newsletter, YouTube)

---

# SECTION 1: PAID ADVERTISING

## 1.1 Meta Ads (Facebook + Instagram)

### Cross-Industry Baselines

| Metric | Value | Source | Grade |
|--------|-------|--------|-------|
| Median CTR (traffic) | 1.93% | WordStream/LocaliQ, n=13,474, Apr 2025-Mar 2026 | B |
| Median CPC (traffic) | $0.60 | WordStream/LocaliQ | B |
| Median CTR (leads) | 2.70% | WordStream/LocaliQ, n=452 | B |
| Median CPC (leads) | $1.80 | WordStream/LocaliQ | B |
| Median CVR (lead forms) | 8.54% | WordStream/LocaliQ | B |
| Median CPL | $27.39 | WordStream/LocaliQ | B |

> **Note:** CPL is directly measured from campaign data; CPC and CVR are separately aggregated medians. Do not derive CPL from CPC/CVR — the math won't match because these are independent medians across different campaign subsets.
| Median CPA (all industries) | $40.10 | Varos/Triple Whale, n=36,532 brands | B |
| Median CPM | $14.19 (up 20% YoY) | Revealbot/aggregated | C |
| Ecommerce CPM | $15.72 | Triple Whale, n=41,000+ | B |

### Ad Format Performance

| Format | CTR | CPM Note | Grade |
|--------|-----|----------|-------|
| Video (IG feed) | 0.88% | 15-25% lower CPM than image | C |
| Carousel | 0.82% | — | C |
| Static image | 0.61% | Baseline | C |
| Reels | 2-3x better than static | 30-40% lower CPM | C |

### Landing Page Conversion

| Type | CVR | Grade |
|------|-----|-------|
| Meta native lead forms | 6-12% (up to 15.87% for education) | C |
| External landing pages | 1.5-4% | C |

### ROAS by Spend Level

| Spend | ROAS | Grade |
|-------|------|-------|
| Under $3K/mo | 2-5x | C |
| $3-10K/mo | ~3-4x (interpolated, no direct benchmark) | C |
| Over $10K/mo | 3.97-4.88x | C |
| YoY trend | 5.48x (2025) → 4.57x (2026) | C |

### Minimum Viable Test Budget

- Algorithm needs ~50 conversions/week to exit learning phase
- Formula: Target CPA x 50 / 7 = minimum daily budget per ad set
- Practical minimum: $15-$50/day per ad set
- First month test: $300-$500
- Serious testing: $1,500/month minimum
- Grade: C-D

### Per Product Type

**1:1 Service (coaching, consulting, therapy)**
| Metric | Value | Grade |
|--------|-------|-------|
| CPL (lead magnet) | $15-$40 | D |
| CPL (application/discovery call) | $25-$50 | D |
| Webinar registration | $8-$15/registrant | D |
| Education CPL (proxy) | $26.31 | B |
| Health & Fitness CPL (proxy) | $27.11 | B |
| Lead-to-buyer (call to client) | 15-25% | D |
| Full funnel (click to buyer) | 0.5-2% | D |
| CPA (paying client) | $200-$1,000+ (estimated) | E |

**1:Many Service (classes, workshops)**
| Metric | Value | Grade |
|--------|-------|-------|
| Cost per registration | $4-$15 | D |
| Case study: nonprofit gala | $1.33/registration | D |
| Case study: B2C workshop | $4.17/acquisition | D |
| Max CPR rule | 15-25% of ticket face value | D |
| Show-up rate adjustment | At 48% show rate, $20 reg = $42/live attendee | D |

**Group Program (cohort, 4-8 weeks)**
| Metric | Value | Grade |
|--------|-------|-------|
| CPC | $0.60-$1.80 | B (cross-industry) |
| CPL (online course) | $8-$25 | D |
| CPA (e-learning) | $26-$28 median | C |
| CPA (courses $200-$500) | $60-$140 | D |
| Sales page CVR | 1-3% visitors | D |
| Application path CVR | 30-55% | D |

**Membership (recurring community)**
| Metric | Value | Grade |
|--------|-------|-------|
| CPA (consumer/SMB SaaS proxy) | $40-$80 | D |
| B2B SaaS CPA (different category) | $471.71 median | C |
| No community-specific benchmark exists | — | F |

**Self-Paced Course**
| Metric | Value | Grade |
|--------|-------|-------|
| Meta Education CVR | 15.87% (highest of all industries) | B |
| Education CPL (proxy, same as 1:1 Service) | $26.31 | B |
| CPA (e-learning) | $26.80-$28.40 median | C |
| CPA (courses $200-$500) | $60-$140 | D |

**Digital Product (ebook, template)**
| Metric | Value | Grade |
|--------|-------|-------|
| Template CVR | Single 8-12%, bundles 5-9%, large 3-6% | D |
| Break-even CPC | $0.76 for $19 ebook at 4% CVR ($0.53 at 70% margin after fees) | D |
| Median purchase CPA | $38.99 | D |
| Median ROAS | 1.88x | D |
| Median AOV | $73.36 | D |

**Physical Product (ecommerce)**
| Metric | Value | Grade |
|--------|-------|-------|
| CPM | $15.72 median | B |
| CPC | $0.57 | C |
| CPA | $38.19 median | B |
| ROAS (under $50 products) | 3.0-5.0x | C |
| ROAS ($50-$150) | 2.5-4.0x | C |
| ROAS (over $150) | 2.0-3.5x | C |
| Overall ecommerce ROAS | 1.86x median (Triple Whale n=35K, all ecommerce) | B |

> **Note:** ROAS by price bracket (C grade, practitioner benchmarks) are higher than the Triple Whale overall median (B grade, n=35K). The bracket data likely reflects optimized campaigns; the 1.86x median includes underperformers. Use the 1.86x for conservative planning.

**Content/Media (newsletter)**
| Metric | Value | Grade |
|--------|-------|-------|
| Newsletter subscriber cost | $3-$5 (Meta Lead Ads) | D |
| Broader range | $4-$12 depending on vertical | D |
| Facebook 30-50% cheaper than Instagram for newsletters | — | D |

---

## 1.2 Google Ads

### Cross-Industry Baselines

| Metric | Value | Source | Grade |
|--------|-------|--------|-------|
| Average CTR (search) | 6.64% | WordStream/LocaliQ, n=13,474, Apr 2025-Mar 2026 | B |
| Average CPC (search) | $5.42 (doubled since 2016) | WordStream/LocaliQ | B |
| Average CVR (search) | 8.18% | WordStream/LocaliQ | B |
| Average CPL (search) | $66.69 (down 4.88% YoY) | WordStream/LocaliQ | B |
| Ecommerce CPC (search) | $1.92 | Triple Whale, n=21,000+ | B |
| Ecommerce CPC (shopping) | $0.66 | Triple Whale | B |
| Ecommerce ROAS (search) | 5.96x | Triple Whale | B |
| Ecommerce ROAS (shopping) | 5.1x | Triple Whale | B |

### Per Product Type

**1:1 Service (coaching, consulting, therapy)**
| Metric | Value | Grade |
|--------|-------|-------|
| Life coaching CPC | $3-$6 | C |
| Business coaching CPC | $5-$10 | C |
| Executive coaching CPC | $8-$15 (up to $35) | C |
| Therapy CPC | $2.50-$8 (median $4.22) | B |
| Life coaching CPL | $60-$150 | D |
| Executive coaching CPL | $284 (at 3.2% CVR) | D |
| Therapy CPL | $29-$141 | C |
| Discovery call from cold Google | $150-$400 | D |
| Competition | HIGH coaching, MODERATE therapy | — |

**Group Program / Self-Paced Course**
| Metric | Value | Grade |
|--------|-------|-------|
| Google Education CPC | $4.81 | B |
| Google Education CVR | 13.14% | B |
| Estimated CPL | $22-$37 (derived) | D |
| CPA | $60+ per enrolled student | D |
| Competition | MODERATE niche, HIGH broad | — |

**Digital Product**
- Google Ads generally unviable for low-price digital products
- At $5.42 avg CPC and 2.8% CVR, implied CPA = $194 — not viable for $10-$50 products
- Grade: E (proxy math, poor channel fit)

**Physical Product (ecommerce)**
| Metric | Value | Grade |
|--------|-------|-------|
| Shopping CPC | $0.66 median | B |
| Shopping CVR | 1.91% median, 2.86% average | B |
| Shopping ROAS | 3.49x median, 5.1x average | B |
| PMax ROAS | 15-20% higher than Standard Shopping | C |
| CPA (search) | $22.92 | B |
| By category: Pets CVR | 2.5-4.5% | C |
| By category: Fashion CVR | 2-4% | C |
| By category: Jewelry ROAS | 7-12x | C |

**Content/Media**
| Metric | Value | Grade |
|--------|-------|-------|
| YouTube subscriber cost | $0.75-$2.00 (well-optimized) | D |
| YouTube cost per view | $0.10-$0.30 | D |

---

## 1.3 Amazon Ads (Physical Products Only)

### CPC by Category

| Category | CPC | Grade |
|----------|-----|-------|
| Health & Household | $1.42 | C |
| Home & Kitchen | $1.45 | C |
| Beauty & Personal Care | $1.18 | C |
| Supplements | $2.50-$7.00+ | C |
| Sports & Outdoors | $0.98 | C |
| Food & Grocery | $0.56 | C |
| Books | $0.40 | C |
| **Platform average** | **$1.10-$1.22** | C |

### ACoS by Category

| Category | Actual ACoS | Target ACoS | Grade |
|----------|------------|-------------|-------|
| Food & Grocery | 21% | 10-15% | C |
| Toys & Games | 26-28% | 12-22% | C |
| Electronics | 25-30% | 15-25% | C |
| Fashion/Clothing | 30-42% | 15-25% | C |
| **All categories** | **30.4%** | **15-25%** | C |

### Conversion Rate by Category

| Category | CVR | Grade |
|----------|-----|-------|
| Food & Grocery | 13.7% | C |
| Pet Supplies | 13.6% | C |
| Beauty & Personal Care | 13.4% | C |
| Electronics | 9.4% | C |
| Clothing & Apparel | 7.3% | C |
| **Platform average** | **~10-11%** | C |

### TACoS & Competition

- Established products: 5-12% TACoS
- Active launches: 15-25% TACoS
- Organic/paid split: 57% organic / 43% paid (median)
- ~600M total listings, ~350M active ASINs, ~1.65M active sellers
- Sources: Jungle Scout n=~1,500 (B), SellerForge (C), SalesDuo (C) | Combined Grade: C

---

# SECTION 2: CONTENT / ORGANIC

## 2.1 Instagram

### Views Per Post by Account Size (2025)

| Followers | Reels | Carousels | Images | Grade |
|-----------|-------|-----------|--------|-------|
| 1K-5K | 580 | 993 | 417 | C |
| 5K-10K | 1,000 | 2,117 | 1,068 | C |
| 10K-50K | 2,460 | 4,275 | 2,340 | C |
| 50K-100K | 6,095 | 11,597 | 7,405 | C |
| 100K-1M | 16,035 | 35,370 | 22,900 | C |

Source: Social Insider 2025

### Organic Reach Rate

| Followers | Reach Rate | Grade |
|-----------|-----------|-------|
| 1K-5K | 6.65% | C |
| 5K-10K | 5.75% | C |
| 10K-50K | 5.50% | C |
| 50K-100K | 4.50% | C |
| 100K-1M | 3.50% | C |

Average across all: **3.2% and falling 12-14%/year**

### Engagement Rate by Format (2025)

| Format | Engagement Rate | YoY Change | Grade |
|--------|----------------|------------|-------|
| Carousels | 0.55% | Steady | C |
| Reels | 0.52% | +4% (only format growing) | C |
| Static images | 0.37% | -18% | C |
| **Average** | **0.48%** | Down from 0.50% | C |

### Conversion Funnel

| Stage | Rate | Grade |
|-------|------|-------|
| Views → Profile visit | 1.7-10% (median ~3%) | D |
| Profile visit → Link click | 1-3% (10-30 clicks per 1,000 visits) | D |
| Link click → Sale | 1-3% | D |
| **Full funnel: View → Sale** | **0.05-0.5%** | D |
| **Views needed per sale** | **2,000-20,000** | D |

### Growth Timeline

| Metric | Value | Grade |
|--------|-------|-------|
| Monthly growth rate (1K-5K followers) | 1.7% (2025) | C |
| Monthly growth rate (10K-50K) | 1.3% (2025) | C |
| Growth rates halved between 2024 and 2025 | — | C |
| Time to 1K followers from zero | 90 days at 11 new/day | D |
| Recommended posting frequency | 3-5 Reels + 2-3 carousels/week | D |

---

## 2.2 TikTok

### Views by Account Size (2025)

| Followers | Average Views | Grade |
|-----------|--------------|-------|
| 1K-5K | 350 | C |
| 5K-10K | ~700 | C |
| 10K-50K | ~3,500 | C |
| 50K-100K | ~12,000 | C |
| 100K-1M | 34,900 (+39% YoY) | C |

**Critical trend:** Small accounts (under 50K) **lost 40-59% of views** between 2024-2025. Reach consolidating toward larger creators.

### Engagement Rate

| Tier | Engagement by Views | Grade |
|------|-------------------|-------|
| 1K-5K | 4.40% | C |
| Under 100K | 7.50% | C |
| 100K-1M | 3.95% | C |
| Over 10M | 2.88% | C |
| **Platform average** | **4.20%** (+9% YoY) | C |

### TikTok Shop Conversion

| Metric | Value | Grade |
|--------|-------|-------|
| In-app conversion | 3.2-4.7% | C |
| External landing page | 1.92% | C |
| In-app checkout | 5-8% | C |
| Live shopping | 8-12% | C |
| Beauty (products $15-$35) | Up to 8.2% | C |
| vs other social platforms | 1.9% average | C |

**Key insight:** Keeping transactions in-app converts 2-4x better than external links.

---

## 2.3 YouTube

### Views Per Video by Subscriber Count

| Subscribers | Median Views (long video) | Reach Ratio | Grade |
|-------------|--------------------------|-------------|-------|
| Under 1K | 155 | 47% | C |
| 1K-5K | 625 | 28% | C |
| 10K+ | Varies | 0.5-2 views/subscriber | C |
| 1M+ | — | 2.5% | C |
| Top 50 channels median | — | 16.3% | C |

Average views per video jumped **76%** between 2024-2025 (389.9 → 687.2).

### CTR Benchmarks

| Level | CTR | Grade |
|-------|-----|-------|
| Platform average | 2-10% | C |
| Growth target | 4-6% | C |
| Strong | 6-10% | C |

### Monetization Timeline

- Lower tier (500 subs + 3K hours): Super Chat, memberships, merch shelf
- Full tier (1K subs + 4K hours): Ad revenue sharing
- Median time to 1K subscribers: **~16 months**
- YouTube description link CTR: **No reliable benchmark found** (Grade F)

### Revenue by Niche

| Niche | AdSense CPM | RPM (creator keeps) | Grade |
|-------|------------|---------------------|-------|
| Finance | $15-$45 | $10-$25 | C |
| Business | — | $8-$19 | C |
| Tech | $8-$25 | — | C |
| Entertainment | $4-$10 | $3-$8 | C |
| **Average** | **$6.15** | — | C |

---

## 2.4 LinkedIn

### Reach & Engagement (2025)

| Metric | Value | Grade |
|--------|-------|-------|
| Avg engagement rate by impressions | 5.20% | C |
| Median reach fell 47% (Jun 2024-May 2025) | 1,211 → 636 people/post | C |
| Multi-image posts (5K-50K page followers) | Up to 1,850 impressions | C |
| Polls (50K+ followers) | Up to 9,797 impressions | C |

### Engagement by Content Format

| Format | Engagement Rate | Grade |
|--------|----------------|-------|
| Native document | 7.00% | C |
| Multi-image | 6.45% | C |
| Video | 6.00% | C |
| Image | 5.30% | C |
| Text | 4.50% | C |
| Poll | 4.20% | C |
| Link | 3.25% | C |

### B2B Lead Conversion

| Metric | Value | Grade |
|--------|-------|-------|
| Visitor-to-lead CVR | 2.74% (3x Facebook/Twitter) | C |
| LinkedIn Lead Gen Forms CVR | 13% (5x industry avg) | C |
| Lead-to-opportunity (inbound) | 14.6% | C |
| Lead-to-opportunity (outbound) | 1.7% | C |
| B2B SaaS/tech ads CVR | 6.5% | C |
| Legal/professional services ads CVR | 7.1% | C |

**LinkedIn newsletters** reach 100% of subscribers vs ~3-5% for regular posts.

---

## 2.5 SEO / Blog

### CTR by Search Position

| Position | CTR (FirstPageSage, clean SERP) | CTR (FirstPageSage, blended w/ AI Overviews) | Grade |
|----------|--------------------------------|----------------------------------------------|-------|
| 1 | 39.8% | **7.1%** (22.6% no AI, 3.6% with AI) | C |
| 2 | 18.7% | — | C |
| 3 | 10.2% | — | C |
| 4 | 7.4% | — | C |

> **Multiple methodologies produce very different numbers.** FirstPageSage (clean SERP) = 39.8%. GrowthSRC (blended methodology) = 28% in 2024, dropping to 19% in 2025. FirstPageSage (blended with AI Overviews) = 7.1%. The practical number for planning depends on whether AI Overviews appear for your keywords. Use 7.1% as the conservative assumption for 2026+.

### Time to Rank & Content Volume

| Metric | Value | Grade |
|--------|-------|-------|
| Pages reaching top 10 within 1 year | Only 1.74% | C |
| Low competition keywords | 4-8 months | C |
| Medium competition | 6-12 months | C |
| High competition | 12-24+ months | C |
| Organic visitor-to-lead CVR (all industries) | 3.3% | C |
| Blog posts for meaningful traffic | 50-100+ indexed pages | D |

---

## 2.6 Email Marketing

### Open & Click Rates by Industry (2025)

| Industry | Open Rate | Click Rate | Grade |
|----------|----------|------------|-------|
| Consulting | 45.96% | 2.41% | B |
| Health & Fitness | 47.81% | 1.45% | B |
| Business & Finance | 43.34% | 2.37% | B |
| E-commerce | 32.67% | 1.07% | B |
| Education | 34.76% | 2.59% | B |
| **All industries** | **43.46%** | **2.09%** | B |

Sources: MailerLite, Mailchimp (large platform datasets)

### Conversion & Revenue

| Metric | Value | Grade |
|--------|-------|-------|
| Average email-to-sale CVR | 0.08% (broadcast) | B |
| Abandoned cart email CVR | 12% | B |
| Automated emails | 16-22x more revenue per email than broadcasts (16x Campaign Monitor, 22x MailerLite) | B |
| Email marketing ROI | $36-$42 per $1 spent | B |

**Note:** Open rates inflated by Apple Mail Privacy Protection. Actual human open rates are lower.

---

# SECTION 3: LOCAL SEO / GOOGLE BUSINESS PROFILE

### Local Search Intent

| Metric | Value | Grade |
|--------|-------|-------|
| % of Google searches with local intent | 46% | B |
| "Near me" searches monthly | 1.5 billion | B |
| People visiting business within 24hrs of near-me search | 76% | B |

### Local Search Volume (US Monthly)

| Category | Volume | Grade |
|----------|--------|-------|
| "Yoga near me" | 450K-823K | B |
| "Therapist near me" | 368K-550K | B |
| "Life coach near me" | 14,800 | B |
| "Health coach near me" | ~1,600 | B |

### GBP Action Rates

| Industry | Action Rate | Grade |
|----------|-----------|-------|
| Service businesses | 8-15% | D |
| Retail/hospitality | 12-20% | D |
| Optimized profiles overall | ~20% (1 in 5 views) | D |

### Reviews for Local 3-Pack

| Metric | Value | Grade |
|--------|-------|-------|
| Average business in 3-Pack | 47 reviews | B |
| Positions 1-3 average | 200+ reviews | B |
| Positions 4-10 average | 39 reviews | B |
| Professional services | 20-30 reviews | C |
| Review ranking as % of factors | 16% | C |

### Local Pack CTR

| Position | CTR | Grade |
|----------|-----|-------|
| 1st | 17.6-42% (methodology varies) | C |
| 2nd | 15.4-18% | C |
| 3rd | 8-15.1% | C |

### GBP-to-Booking Conversion

| Service Type | CVR | Grade |
|-------------|-----|-------|
| Healthcare & Medical | 5.1% | C |
| All industries average | 3.3% | C |
| Coaching/facilitation | **No data** | F |

---

# SECTION 4: DIRECT OUTREACH

## 4.1 Cold Email

### Response Rates

| Metric | Value | Source | Grade |
|--------|-------|--------|-------|
| Platform-wide reply rate | 3.1% | Lemlist, 50M+ emails | C |
| Platform-wide reply rate | 4.5% | Hunter 2025 | C |
| US email-only average | 2.72% | Lemlist | C |
| Positive reply rate | ~40-60% of all replies | Derived | D |
| Reply-to-call booking | 30-45% | Aggregated | C |

### Close Rate by Deal Size

| Deal Size | Close Rate | Grade |
|-----------|-----------|-------|
| Under $10K | 25.73% | B |
| $10K-$50K | 21.81% | B |
| $50K-$100K | 20.24% | B |
| $100K-$500K | 16.89% | B |
| $500K-$1M | 14.92% | B |

Source: Focus Digital, large dataset

### Full Funnel Math

1,000 emails → 45 replies (4.5%) → 18 positive (40%) → 7 meetings (40%) → 1-2 deals (20%)

**Emails per closed deal:** 333-464 average, 100-200 well-targeted, 1,000+ spray-and-pray

### Deliverability

| Metric | Value | Grade |
|--------|-------|-------|
| Global inbox placement | 83.5-87.2% | B |
| Cold email inbox rate | 68.8-72.9% | C |
| Gmail inbox | 87-90% | B |
| Outlook inbox | 75-78% | B |

### Monthly Tools Cost

Realistic stack (platform + 3-5 sending domains + verification): **$100-$250/mo**

### Viability Threshold

Cold email becomes economically viable only above **~$3K-$5K deal size**. Below that, infrastructure costs eat margin.

---

## 4.2 Cold DM

### Instagram

| Metric | Value | Grade |
|--------|-------|-------|
| Cold DM response rate | 5-12% | D |
| Personalized DM response | 15-25% (aspirational) | D |
| DMs under 50 words response | 30-40% | D |
| Cold DM to booked call | 1-3% average, 8-12% top 10% | D |
| DM-to-sale (all sizes) | 7-20% | D |
| Micro-influencer DM-to-sale | 15-20% | D |
| Safe daily volume (mature account) | ~20/day | D |

**Data warning:** Instagram DM benchmarks are the weakest data in this report. All sources are DM tool vendors with conflict of interest.

### LinkedIn

| Metric | Value | Grade |
|--------|-------|-------|
| Post-connection DM reply rate | 15-25% (within 48hrs) | C |
| First-touch message response | 8-12% avg, 18-25% good, 30%+ elite | C |

---

## 4.3 LinkedIn B2B Outreach

### Connection & InMail

| Metric | Value | Grade |
|--------|-------|-------|
| Connection acceptance (generic) | ~15% | C |
| Connection acceptance (average) | 21-32% | B (HeyReach, 96K campaigns) |
| Connection acceptance (personalized) | 30-45% | C |
| InMail response (average) | 6.4-13% | C (Expandi, 20M+ attempts) |
| InMail (legal/professional) | 10.4% | C |
| InMail (software/SaaS) | 4.8% | C |

### Sequence Performance

- 3 messages = sweet spot (9.8% reply rate)
- Pairing email + LinkedIn: 45.76% reply vs 19.73% email-only
- Meeting conversion of all prospects: 2-4% average, 6-10% good, 12%+ elite
- Sales Navigator cost: $79-$149/mo
- Forrester 2025: Enterprise teams $12.40 pipeline per $1 spent (312% ROI over 3 years)

---

# SECTION 5: ORGANIC / RELATIONSHIP

## 5.1 Referrals / Word of Mouth

### Trust Data

| Metric | Value | Grade |
|--------|-------|-------|
| Trust recommendations from friends/family over ads | 92% | A (Nielsen, 56 countries, 40K respondents) |
| Willing to refer after positive experience | 83% | B |
| Actually refer without structured program | 29% | C |

### Referral Conversion

| Context | CVR | Grade |
|---------|-----|-------|
| Average referral conversion | 3.74-8.2% (2-4x cold) | C |
| B2B referred leads | 11% (highest of any source) | C |
| B2B SaaS (visitor to trial) | 10-20% | C |
| E-commerce | 3-5% (vs 1.8-2.5% standard) | C |

### NPS Benchmarks (Referral Potential)

| Industry | Median NPS | Grade |
|----------|-----------|-------|
| Retail/E-commerce | 55 | B |
| Education/EdTech | 43 | B |
| SaaS | 29-33 | B |
| All industries | 42 | B |
| Coaching/facilitation | **No data** | F |

### Structured vs Unstructured Programs

| Metric | Unstructured | Structured | Grade |
|--------|-------------|-----------|-------|
| Referral rate | Baseline | 3x higher | C |
| Customer participation | <5% | Up to 45% | C |
| Dual-sided rewards impact | — | +29% participation | C |

### Referral Flywheel Timeline

- Foundation: Months 1-3
- Traction: Months 4-6
- Optimization: Months 7-12
- Referrals as primary channel: **2-3 years**

---

## 5.2 Events / Workshops / Webinars

### Webinar Benchmarks

| Metric | Value | Source | Grade |
|--------|-------|--------|-------|
| Landing page → registration | 35-45% | GoToWebinar | B |
| Registration → live attendance | 40-48% | Livestorm n=33,786 | B |
| Registration → all attendance | 57-60% | ON24 2025 | B |
| Average attendees | 216-239 | ON24 2025 | B |
| Average live watch time | 49-57 minutes | ON24 2025 | B |
| Stay-to-end rate (60 min) | 40% avg, 70%+ best | GoToWebinar | B |

### Webinar Conversion by Price Point

| Offer Price | Attendee-to-Sale | Grade |
|------------|-----------------|-------|
| Low ticket (<$500) | 5-15% | C |
| Mid ticket ($500-$2K) | 5-10% | C |
| High ticket ($2K-$5K+) | 1-4% | C |
| ON24 overall (2025) | **0.7%** (67% decline over 3 years) | B |

**Warning:** ON24 data shows webinar conversion rates fell from 2.1% to 0.7% over three years. Market saturation.

### In-Person Workshop

| Metric | Value | Grade |
|--------|-------|-------|
| In-person workshop conversion (pre-qualified, ~15 people) | 15-25% | D |
| In-person is 47.8% more expensive than virtual | — | C |
| But conversion is 7-10x higher for high-ticket | — | D |
| Default benchmark for free event → paid | **20% (1 in 5)** | D |

**Data warning:** Almost no institutional benchmarks for "free workshop to paid offer" in the coaching/facilitator market.

---

## 5.3 Podcast / PR

### Downloads by Show Size

| Percentile | Downloads (first 7 days) | Grade |
|------------|------------------------|-------|
| Top 1% | — | C |
| Top 25% | 104-115 | C |
| Median | 28 (7-day), 469 (30-day) | C |

### Conversion Funnel

| Stage | Rate | Grade |
|-------|------|-------|
| Mention → website visit | 1.3-2.3% of listeners | C |
| Website visit → lead | 9.74% | D |
| Website visit → purchase | 6.2% | D |
| Promo code redemption | 2.5-5% | C |
| B2B guest → client | ~10% (Fame 2025, 100+ campaigns) | C |

---

# SECTION 6: MARKETPLACE PLATFORMS

## ClassPass / Mindbody

| Metric | Value | Grade |
|--------|-------|-------|
| ClassPass host fee | 20% (dynamic: studios get 40-90% of retail) | B |
| Real payout on $25-$30 class | $8-$12 | C |
| Incremental revenue | ~28% of direct visit revenue | B |
| Annual retention (partners >$50/mo) | 96% | B |
| Platform-to-direct conversion | Extremely low (~2 per 100 direct clients) | B |
| 94% of ClassPass users | Brand new to venues | B |

## Upwork / Fiverr

| Metric | Value | Grade |
|--------|-------|-------|
| Upwork freelancer fee | 0-15% (avg ~10%) | B |
| Fiverr seller fee | 20% flat | B |
| Upwork avg client project | $5,000 | A (public filings) |
| Time to first client | 2-3 weeks | C |
| Entry-level projects | <9% of total (down from 15%) | C |

## Airbnb Experiences

| Metric | Value | Grade |
|--------|-------|-------|
| Host fee | 20% | A (public filings) |
| Average host revenue | ~$10,000/year | C |
| Almost half bookings standalone (Q3 2025) | — | A |

## Etsy

| Metric | Value | Grade |
|--------|-------|-------|
| Seller fees per sale | ~9.5-13% (listing $0.20 + 6.5% transaction + 3%+$0.25 processing) | B |
| Platform revenue as % of total GMS (includes ads revenue, NOT per-seller fee) | 24.2% (2025) | B |
| Average shop revenue | $2,965/mo mean, $574/mo median | C |
| Active sellers | 5.6M (down 20% from 7.0M) | B |
| Onsite Ads CPC | $0.20-$0.50 | C |
| Onsite Ads CVR | 4-5% | C |

## Course Platforms (Gumroad / Teachable / Kajabi)

| Platform | Commission | Monthly Fee | Grade |
|----------|-----------|-------------|-------|
| Gumroad | 10% + $0.50/sale | $0 | B |
| Teachable Basic | 7.5%/sale | $39 | B |
| Kajabi Basic | 0% | $149 | B |
| Gumroad median creator earnings | $72/month | — | C |
| Kajabi average creator revenue | $37,000/year | — | B |

## Substack

| Metric | Value | Grade |
|--------|-------|-------|
| Take rate | 10% of paid revenue | B |
| Paid conversion rate | 3% average (1-2% broad, 4-10% niche) | C |
| Median writer annual earnings | ~$850/year | C |

---

# SECTION 7: CLV, CHURN & RETENTION BY PRODUCT TYPE

## 7.1 1:1 Service (Coaching, Consulting, Therapy)

| Metric | Value | Grade |
|--------|-------|-------|
| Median session rate | $234/hour | A (ICF 2025, n=12,000+) |
| Range (10th-90th) | $75-$500/hour | A |
| Monthly churn (retainer) | 8-10% | C |
| Avg engagement: life coaching | 3-6 months | C |
| Avg engagement: executive | 6-12 months | C |
| Upsell (session → package) | 10-18% avg, 22-35% high | D |
| **CLV (single program)** | **$2,000-$4,000** | D |
| **CLV (long-term retainer)** | **$8,000-$15,000+** | D |
| CAC benchmark | $200-$500 (paid), $50-$150 (referral) | D |
| **Payback period** | **1-3 months** | D |

## 7.2 1:Many Service (Classes, Workshops)

| Metric | Value | Grade |
|--------|-------|-------|
| Drop-in class | $15-$35 | C |
| Unlimited membership | $99-$199/month | C |
| Corporate training | $1,254/participant | A (ATD 2025) |
| Fitness studio annual churn | 35-50% | D |
| Class pack repurchase | 40-60% | D |
| **CLV (membership)** | **$1,200-$3,600** | D |
| **CLV (drop-in)** | **$200-$600** | D |
| CAC for fitness | $50-$150 via digital ads | D |
| **Payback period** | **3-6 months** | D |

## 7.3 Group Program (Cohort, 4-8 Weeks)

| Metric | Value | Grade |
|--------|-------|-------|
| Median price | $1,898 | B (Ruzuku 2026, n=32,000) |
| Range (10th-90th) | $399-$4,999 | B |
| Completion rate | 53-77% | B |
| Interactive cohort completion | 68.4% | B |
| Refund rate | 4.8% | C |
| **CLV (single cohort)** | **$1,200-$2,500** | D |
| **CLV (with upsell path)** | **$3,000-$8,000** | D |
| Ad budget to first profitable cohort | $5,000-$15,000 | D |

## 7.4 Membership (Recurring Community)

| Metric | Value | Grade |
|--------|-------|-------|
| Median monthly fee | $35/month | B (Heartbeat 2026, n=37,000+) |
| Monthly churn (creator communities) | 5-10% | C |
| Involuntary churn (failed payments) | 20-40% of total | B (Zuora) |
| 3-month retention | ~70-75% | C |
| 6-month retention | ~50-55% | C |
| 12-month retention | ~30-40% | C |
| Avg member lifespan | 10-20 months | C |
| **CLV at $35/mo, 14-mo lifespan** | **$490** | C |
| **CLV at $99/mo, 10-mo lifespan** | **$990** | C |
| CAC | $30-$100 (content), $50-$200 (paid) | D |
| **Break-even at $35/mo, $100 CAC** | **~3 months** | D |

## 7.5 Self-Paced Course

| Metric | Value | Grade |
|--------|-------|-------|
| Median price | $148 | C |
| Completion rate (self-paced) | 10-20% broadly, 41.9% high-touch | B |
| MOOC median completion | 12.6% | B |
| Refund rate | 4.8% | C |
| Repeat purchase rate | 8-15% (estimated) | E |
| Multi-product sellers earn 5.7x more | — | C (Gumroad) |
| **CLV (single course)** | **$148-$300** | D |
| **CLV (with upsell ladder)** | **$500-$2,000** | D |
| Course funnels need $10K-$20K ad budget to break even | — | D |
| **Payback period (paid traffic)** | **4-8 months** | D |

## 7.6 Digital Product (Ebook, Template)

| Metric | Value | Grade |
|--------|-------|-------|
| Average sale (Gumroad) | $50.91 | C |
| Ebook sweet spot | $12-$25 | D |
| Template sweet spot | $15-$29 | D |
| Toolkit/bundle sweet spot | $29-$99 | D |
| Median Gumroad creator earnings | $72/month | C |
| **CLV (single product)** | **$30-$80** | D |
| **CLV (with product ladder)** | **$100-$300** | D |
| Best used as lead magnets, not standalone paid traffic products | — | — |

## 7.7 Physical Product (Ecommerce)

| Metric | Value | Grade |
|--------|-------|-------|
| Overall ecommerce AOV | ~$150 | A (Shopify) |
| DTC median AOV | $64 | B |
| First-time buyer AOV | $58.90 | B |
| Repeat buyer AOV | $98.40 (+67% higher) | B |
| Repeat purchase rate (Shopify median) | 18% over 12 months | A |
| Top quartile repeat rate | 28%+ | A |
| Consumables repeat rate | 35-50% | B |
| Time to second purchase | 45 days avg, 30 good, 21 excellent | B |
| DTC average CAC | $226.38 (up 7% YoY) | A (Shopify 2024) |
| **CLV (average Shopify)** | **$150 avg, $300 good, $500+ excellent** | B |
| **CAC payback (DTC median)** | **3.4 months** | B |

## 7.8 Content/Media (Podcast, Newsletter, YouTube)

| Metric | Value | Grade |
|--------|-------|-------|
| Substack paid conversion | 3% average | C |
| Substack paid subscriber monthly churn | 4.5% | C |
| Substack paid subscriber CLV ($10/mo, 22-mo lifespan) | $220 | C |
| Patreon avg support | $6.10/month | C |
| YouTube AdSense avg CPM | $6.15 | C |
| Podcast sponsorship CPM | $18-$25 (pre/mid-roll) | C |
| Time to monetization: Newsletter | 6-12 months | D |
| Time to monetization: YouTube | 12-24 months | D |
| Time to monetization: Podcast | 6-18 months (need 5K+ downloads/ep) | D |

---

# SECTION 8: HORMOZI PRACTITIONER BENCHMARKS

**Data grade: D-E (single-source practitioner data). Exception: rows citing Profitwell/Paddle (n=11,000+) or ICF data are B-grade at their source — noted inline.**
**Value: Hormozi's portfolio spans 4,000+ gym clients, School.com with hundreds of thousands of memberships, and dozens of portfolio companies. This is practitioner data at unusual scale.**

## Unit Economics Rules

| Rule | Value | Source |
|------|-------|--------|
| LTGP:CAC minimum ratio | **3:1** (aim for 10:1+) | $100M Leads + multiple podcasts |
| 30-day cash ≥ 2x (CAC + fulfillment) | Client Financed Acquisition | Ep 436 + Lost Chapters |
| Close rate target (sales calls) | **35%** minimum | Multiple sources |
| If close rate >35% | Raise price | Decision trigger |
| Meta leads to in-person close | **10% of leads** close | "My Standards" (MoreMozi, Mar 2026) |
| 1% pricing increase | **4x more profit impact** than 1% CAC decrease | Cited: Profitwell, 11K companies |

## Funnel Benchmarks

| Metric | Value | Source |
|--------|-------|--------|
| Generic lead magnet opt-in | ~0.5% of viewers | Podcast example |
| Tailored per-video lead magnet | 10-15% | Podcast example |
| Generic web page conversion | 1-2% | Portfolio observation |
| School.com sales page | ~4% | Real data |
| Amazon book page | ~25% | Real data (platform trust) |
| Webinar opt-in to sale (broad) | 2-3% | Rule of thumb |
| Webinar opt-in to sale (niched) | Up to 5% | Rule of thumb |
| Webinar show rate (cold) | 25-30% | Portfolio observation |
| Upsell take rate | 20-30% | Rule of thumb |
| Gym Launch upsell ($16K → $42K/yr) | 35% | Personal experience |

## Cold Outreach

| Metric | Value | Source |
|--------|-------|--------|
| Cold calls: 20% pickup → 25% accept lead magnet → 4 engaged per 100 | — | $100M Leads |
| Cold email: 30% open → 10% reply → 3 engaged per 100 | — | $100M Leads |
| Minimum volume: calls | 100/day | Rule of 100 |
| Minimum volume: emails | 200-500/day | Ep 249 |
| Cold email responses from 500/day | 5-10 meaningful (1-2%) | Ep 249 |

## Churn (Real Data)

| Metric | Value | Source |
|--------|-------|--------|
| School community avg monthly churn | **18%** | Ep 849 (real School data) |
| "Good" community churn | 10% | Ep 849 |
| "Great" community churn | 5% (= 20-mo LTV) | Ep 849 |
| Month 1 churn | 20%+ | Ep 973 (School data) |
| Month 3 churn | ~10% | Ep 973 |
| Month 6+ churn | ~2%/month | Ep 973 |
| Churn by billing: monthly | ~10.7% | Cited: Profitwell |
| Churn by billing: quarterly | ~5% | Cited: Profitwell |
| Churn by billing: annual | ~2% | Cited: Profitwell |
| 10% → 3% churn = 3.3x LTV | — | $100M Money Models |

## Referrals

| Metric | Value | Source |
|--------|-------|--------|
| Target: % from referrals | 25-30% = "solid business" | Ep 546 |
| Referral pattern | 1 in 10 refers 10 (micro-influencers) | Ep 803 |
| LTV:CAC with referrals | Base 4:1 becomes 12:1 if each customer brings 2 | $100M Leads |
| Negative WOM multiplier | 10x more than positive | Podcast |

## Content Strategy

| Metric | Value | Source |
|--------|-------|--------|
| Content role for small biz | Lead NURTURE, not generation | Ep 805 + multiple |
| Minimum viable content | 3 posts/week | Rule of thumb |
| Content timeframe | "Think in years — this is a decade" | Leads Course Module 5 |
| Ad creative: top 0.1% | Split test 11x more creative | $100M Leads (citing Facebook data) |
| Ad creative volume at scale | 150-750 variations/week | Scaling Course |
| Great creative vs page optimization | Creative can get 2-3x CTR + 1/6 CPMs = 18x improvement | Real School data |

## Events

| Metric | Value | Source |
|--------|-------|--------|
| Free 3-day summit → paid | 10% of final-day attendees | $100M Lost Chapters |
| In-person close rate | 35% (1 in 3) | "My Standards" |
| Sales calendar utilization | 70% sweet spot (not 100%) | Newsletter |

---

# SECTION 9: CLV:CPA RATIO SUMMARY

| Product Type | Typical CLV:CPA | Payback | Best Channel |
|-------------|----------------|---------|-------------|
| 1:1 Service (high-ticket) | 5-8x | 1-3 months | Referrals + Events |
| 1:Many Service | 3-5x | 3-6 months | Local SEO + Referrals |
| Group Program | 3-5x | 3-9 months (1-2 cohorts) | Events + Content |
| Membership | 2-4x | 3-6 months | Content + Referrals |
| Self-Paced Course | 1.5-3x (standalone) | 4-8 months | Content + Email |
| Digital Product | 0.5-2x (standalone) | Unprofitable solo via paid | Lead magnet → upsell |
| Physical Product (DTC) | 3:1 target | 2-6 months | Meta + Google Shopping |
| Content/Media | N/A direct | 6-24 months | Investment model |

**Key insight (Hormozi-confirmed):** The CLV:CPA ratio improves dramatically with product ladders. A $15 ebook (negative CLV:CPA via paid ads) becomes profitable when 10% convert to a $1,500 coaching package. The ladder, not the individual product, is the unit economics unit.

---

# SECTION 10: CHANNEL x PRODUCT TYPE APPLICABILITY

| Channel | 1:1 Service | 1:Many | Group | Membership | Course | Digital | Physical | Content |
|---------|------------|--------|-------|-----------|--------|---------|----------|---------|
| Meta Ads | Good | Good | Good | Weak | Good | Marginal | **Best** | Newsletter only |
| Google Ads | Good (therapy) | Weak | Moderate | Weak | Moderate | Not viable | **Best** (Shopping) | YouTube only |
| Amazon Ads | — | — | — | — | — | — | **Best** | — |
| Instagram Organic | Good | Good | Good | Good | Good | Good | Good | Good |
| TikTok | Moderate | Good | Moderate | Moderate | Good | Good | **Best** (Shop) | Good |
| YouTube | Good | Moderate | Good | Good | **Best** | Good | Moderate | **Best** |
| LinkedIn | **Best** (B2B) | Weak | Moderate (B2B) | Weak | Moderate | Weak | — | Moderate |
| SEO/Blog | Good | Good | Good | Good | Good | Good | Good | Good |
| Email | Good | Good | **Best** | **Best** | **Best** | Good | Good | Good |
| Local SEO | **Best** (in-person) | **Best** (in-person) | Moderate | Weak | — | — | — | — |
| Cold Email | Good (>$3K deals) | Not viable | Moderate (>$3K) | Not viable | Not viable | Not viable | — | — |
| Cold DM (IG) | Good | Good | Good | Good | Good | Moderate | Good | Moderate |
| LinkedIn Outreach | **Best** (B2B) | Weak | Moderate | Weak | Moderate | — | — | — |
| Referrals | **Best** | **Best** | **Best** | **Best** | Good | Good* | Good | **Best** |
| Events/Workshops | **Best** | **Best** | **Best** | Good | Good | Moderate | — | — |
| Podcast | Good | Moderate | Good | Good | Good | Good | Moderate | **Best** |
| ClassPass | — | Good | — | — | — | — | — | — |
| Upwork/Fiverr | Good | — | — | — | — | Moderate | — | — |
| Etsy | — | — | — | — | — | Good | Good | — |
| Substack | — | — | — | Moderate | — | — | — | **Best** |

> *Good\* for Digital Products via Referrals: referrals are free (infinite CLV:CPA), but digital products at $15-$29 are best used as lead magnets feeding upsells, not as standalone revenue. Rating assumes upsell ladder exists.

---

# SECTION 11: KNOWN DATA GAPS

## Grade F — No Data Exists

1. **Coaching/facilitator-specific CPA** (Meta or Google) — no large survey
2. **Coaching/facilitation NPS** — not in any benchmark report
3. **GBP-to-booking conversion for coaches** — category too fragmented
4. **Instagram DM conversion** (institutional) — only vendor data with conflict of interest
5. **In-person workshop → paid conversion** (rigorous) — only practitioner anecdotes
6. **Referral rate for service businesses <$10K** — most research is ecommerce/SaaS
7. **YouTube description link CTR** — no published benchmark

## Grade D-E — Weak Data, Needs Improvement

8. Creator-specific CLV data (coaching, wellness, facilitation)
9. Repeat purchase rates for digital products and workshops
10. First-month vs mature churn for coaching retainers
11. Content-to-customer conversion timelines by product type
12. Multi-touch attribution across channels for creators
13. Podcast guesting ROI for non-B2B creators
14. Break-even timelines for experience creators specifically

## Why The Gaps Exist

The experience creator economy (coaches, facilitators, course creators) is fragmented. Unlike ecommerce (Shopify) or SaaS (ChartMogul), there is no dominant platform tracking acquisition performance for coaching programs, workshops, or digital products at scale. WordStream data skews local services. Triple Whale skews ecommerce. Neither captures the coaching/creator economy.

**This is exactly the gap the FMF data flywheel is designed to fill.**

---

# SECTION 12: ALL SOURCES

## Grade A Sources
- ICF 2025 Global Coaching Study (n=12,000+)
- Shopify 2024-2025 ecommerce data (millions of stores)
- Recurly State of Subscriptions (n=14,500+)
- ATD State of the Industry 2025
- Nielsen Global Trust in Advertising (56 countries, 40K respondents)
- Upwork/Airbnb/Etsy SEC filings (audited public financials)
- Validity 2025 Email Deliverability Benchmark

## Grade B Sources
- WordStream/LocaliQ 2026 Ads Benchmarks (n=13,474)
- Triple Whale Facebook/Google Ads Benchmarks (n=21,000-41,000)
- Varos Ad Benchmarks (n=36,532)
- ON24 2025 Digital Engagement Benchmarks
- Livestorm 2026 Webinar Report (n=33,786)
- Goldcast 2025 Webinar Report (n=26,190)
- HeyReach LinkedIn Outreach (n=96,051 campaigns)
- BrightLocal Local Consumer Review Survey (n>1,000)
- Heartbeat Creator Economy Report 2026 (n=37,000+)
- Ruzuku Course Data (n=32,000+)
- ChartMogul SaaS Benchmarks (n=~2,700)
- MailerLite/Mailchimp Email Benchmarks (large platform datasets)
- Focus Digital Close Rate by Deal Size (large dataset)
- Bluecore Repeat Purchase Benchmarks
- Forrester 2025 Sales Navigator ROI Study

## Grade C Sources
- Social Insider Instagram/TikTok/LinkedIn Benchmarks 2025-2026
- Revealbot Meta Ads Benchmarks
- Whitespark Local Search Ranking Factors 2026
- Lemlist Cold Email Benchmarks (50M+ emails)
- Expandi LinkedIn Data (20M+ outreach attempts)
- Belkins B2B Reply Rate Study (7.5M emails)
- Smartlead Cold Email (3.2M emails)
- Jungle Scout State of the Amazon Seller (n=~1,500)
- SellerForge/SalesDuo Amazon PPC Benchmarks
- Gumroad/InsightRaider product data (146K products)
- Substack platform statistics
- Ahrefs/SEMrush SEO studies
- Referral Rock/Extole/Friendbuy referral benchmarks
- ClassPass Partner data

## Grade D Sources
- Ziva Marketing (coaches), Website Therapy (n=72 clinics)
- Roaspy (digital products), Newsletrix (newsletter subscriber costs)
- Napolify (Instagram DM/carousel), DollarPocket (coaching benchmarks)
- HighTicketHQ (workshop conversion), various practitioner blogs
- Hormozi: $100M Offers, $100M Leads, $100M Money Models, podcasts, newsletters

---

# SECTION 13: ROUND 2 DATA UPGRADES (Coaching/Wellness-Specific)

These sources upgrade our weakest data points from Grade D to Grade A-B for the coaching, wellness, and experience creator ICP.

## 13.1 Coaching Revenue & Pricing (ICF 2025, Grade A, n=10,035)

### Revenue by Coaching Niche

| Specialty | Annual Revenue | Hourly Fee | Active Clients | Hours/Week | Grade |
|---|---|---|---|---|---|
| Executive | $76,539 | $338 | 13.4 | 12.9 | A |
| Team Coaching | $54,601 | $228 | 10.8 | 13.0 | A |
| Leadership | $51,736 | $245 | 13.2 | 11.6 | A |
| Business/Orgs | $39,898 | $201 | 11.7 | 12.2 | A |
| Small Business | $36,801 | $176 | 12.4 | 12.2 | A |
| Career | $28,191 | $165 | 12.3 | 10.0 | A |
| **Health & Wellness** | **$27,369** | **$160** | **12.8** | **10.8** | **A** |
| Relationships | $25,862 | $129 | 11.3 | 11.5 | A |
| Life Vision | $20,879 | $148 | 9.2 | 9.4 | A |
| **Global Average** | **$49,283** | **$234** | **12.4** | **11.6** | **A** |

### Revenue by Experience Level

| Experience | Annual Revenue | Hourly Fee | Active Clients | Grade |
|---|---|---|---|---|
| <1 year | $14,484 | $172 | 6.1 | A |
| 1-2 years | $19,032 | $178 | 7.2 | A |
| 3-4 years | $28,493 | $186 | 9.3 | A |
| 5-10 years | $43,259 | $219 | 12.9 | A |
| 10+ years | $69,721 | $282 | 15.0 | A |

### Revenue by Region

| Region | Avg Revenue | Hourly Fee | Grade |
|---|---|---|---|
| North America | $71,719 | $297 | A |
| Oceania | $54,994 | $249 | A |
| Western Europe | $44,712 | $227 | A |
| Middle East & Africa | $34,119 | $175 | A |
| Asia | $28,745 | $204 | A |
| Latin America | $27,996 | $129 | A |
| Eastern Europe | $21,132 | $139 | A |

### Critical Insight: Non-Billable Time

**Coaches only recover 35% of their stated hourly fee as actual hourly revenue.** A coach charging $200/hr earns $70/hr when all hours (marketing, admin, prep) are counted. North America: 37% recovery. Western Europe: 32%.

This must factor into the earning estimate. The EPB should show BOTH the gross rate and the effective rate after non-billable time.

### Business Challenges

| Challenge | % of Coaches | Grade |
|---|---|---|
| New client acquisition & retention | **64%** | A |
| Adapting to technology | 37% | A |
| Balancing workload / burnout | 32% | A |
| Reduced income | 31% | A |

---

## 13.2 Health & Wellness Coaching (NBHWC 2025, Grade A, n=2,328)

### Compensation

| Metric | Value | Grade |
|---|---|---|
| Private practice median rate | $100/hr | A |
| Private practice mean rate | $117.82/hr | A |
| Cluster range (most coaches) | $75-$150/hr | A |
| Full range | $20-$600/hr | A |

### Income Distribution

| Band | All Coaches | Full-Time | Grade |
|---|---|---|---|
| <$10,000 | 36% | 4% | A |
| $50,000-$74,999 | — | 47% | A |
| $75,000-$99,999 | — | 22% | A |
| $100,000+ | 7% | 11% | A |

### Business Model

| Metric | Value | Grade |
|---|---|---|
| Self-employed | 58% | A |
| Private practice | 41% | A |
| Healthcare setting | 22% | A |
| Full-time (30+ hrs/week) | 28% | A |
| Part-time | 44% | A |
| Video-based delivery | 87% | A |
| AI adoption | 38% | A |

### Satisfaction

| Dimension | Rate | Grade |
|---|---|---|
| Autonomy satisfaction | 79% | A |
| Pay dissatisfaction | 45% | A |
| Job security dissatisfaction | 37% | A |

---

## 13.3 Wellness Business Acquisition Channels (Mindbody 2025, Grade B, n=1,421)

### Channel Effectiveness Rankings

| Channel | % Citing as Most Effective | Grade |
|---|---|---|
| **Instagram** | **63%** | B |
| **Word of mouth** | **46%** | B |
| Facebook | 42% | B |
| Google Search / SEO | 42% | B |
| Email | 21% | B |
| Local marketing | 9% | B |
| **Paid ads** | **8%** | B |
| TikTok | 7% | B |
| Influencer partnerships | 2% | B |

**Key insight:** Only 8% of wellness businesses cite paid ads as their most effective channel. Instagram + WOM + Facebook + Google/SEO account for the vast majority. This confirms the stage-gated channel sequencing: organic first, paid later.

### Retention Strategies

| Strategy | % Using | Grade |
|---|---|---|
| Personalized outreach | 56% | B |
| Discounted packages | 40% | B |
| Engagement events | 31% | B |
| Loyalty programs | 21% | B |

### Revenue Diversification (Planned)

| Revenue Stream | % Planning to Add | Grade |
|---|---|---|
| Retail | 33% | B |
| Events / retreats | 29% | B |
| Digital content / programs | 18% | B |
| Corporate wellness | 17% | B |
| Nutrition / coaching | 13% | B |

### AI Adoption

- 44% use AI for marketing content
- AI adopters 1.5x more likely to expand marketing, hire staff, add services
- Only 4% reduced staff due to AI (lowest of any industry)

---

## 13.4 Wellness Instagram Benchmarks (Dash Social, Grade B, n=2,978-3,313)

### Core Metrics

| Metric | Wellness | All-Industry Avg | Grade |
|---|---|---|---|
| Effectiveness rate | **12.4%** | 11.6% | B |
| Engagement rate (by followers) | 0.2% | 0.3% | B |
| Engagement rate (by views) | 2.3% | — | B |
| Monthly follower growth | **0.8%** | 0.6% | B |
| Reach per post | **41.7K** (LAST) | 172.9K | B |
| Video views per Reel | 35.3K | 108.8K | B |
| Shares per post | 269 | 552 | B |
| Weekly posting (Reels) | 2 | 4 | B |
| Weekly posting (Carousel+Image) | 3 | 5 | B |

**The paradox:** Wellness content is MORE effective per impression (12.4% vs 11.6%) but has the LOWEST reach of any industry (41.7K vs 172.9K). The problem is distribution, not quality. This feeds the content nudge: "Your content resonates when people see it — the problem is reach."

### By Account Size (All-Industry)

| Size | Reels/week | Effectiveness | Growth | Grade |
|---|---|---|---|---|
| Growing (0-190K) | 2 | 14.7% | 0.8%/mo | B |
| Established (190K-1.1M) | 3 | 13.6% | 0.6%/mo | B |
| Large (1.1M+) | 7 | 9.1% | 0.5%/mo | B |

**Key for FMF users (sub-190K):** 4 posts/week is the benchmark. Smaller brands have HIGHER effectiveness (14.7% vs 9.1%). More posting is NOT required.

### Trend Data (Wellness-Specific)

| Metric | Change | Period | Grade |
|---|---|---|---|
| Instagram Reels views | **+16%** | H1 2025 vs H2 2024 | B |
| TikTok views | **-20%** | Same period | B |
| YouTube views | **+35%** | Same period | B |
| Instagram shares | +36% | Same period | B |

Instagram Reels are ascending. TikTok declining. YouTube surging. For wellness, Instagram is the right bet.

---

## 13.5 Event Show-Up Rates (Eventtia, Grade A-, n=11,709 events)

### Show-Up Rates by Type

| Type | Show-Up Rate | Events | Grade |
|---|---|---|---|
| Paid registrants | **78%** | 244 events, 71K registrations | A- |
| Free registrants | **63%** | 11,244 events, 2.4M registrations | A- |
| Small events (20-49 people) | **76%** | 4,660 events | A- |
| Host-approved registration | **70%** | 465 events | A- |
| Open registration | **62%** | 11,244 events | A- |
| Overall typical event (median) | **72%** | 11,709 events | A- |

### Planning Table (Ready to Use in App)

| Scenario | Expect | Example |
|---|---|---|
| Paid workshop | 78% show up | 40 registered → ~31 attend |
| Free workshop | 63% show up | 40 registered → ~25 attend |
| Small paid event (<50) | 76% show up | 30 registered → ~23 attend |
| Large free event (500+) | 60% show up | 500 registered → ~300 attend |

### YoY Trend

Typical event show-up improved from **59% (2022) to 76% (2026)**. Post-COVID attendance is recovering.

### Consumer Pricing Sensitivity (Eventbrite Social Study, n=4,051 aged 18-35)

- 68% won't spend more than $30 on budget events
- 55% say affordability is "very important"
- 44% more likely to spend for unique venues
- 69% prefer finding events through personal networks
- 52% want events that feel "under-the-radar"

---

## 13.6 Meta Ads — Wellness/Coaching Specific (New Sources)

### Coaching-Specific Benchmarks

| Metric | Value | Source | Grade |
|---|---|---|---|
| Wellness coaching ROAS | 2.8x | Benchmarketing.org | C |
| Wellness coaching CPA | $38 | Benchmarketing.org | C |
| Fitness clubs CTR | 3.24% | Benchmarketing.org | C |
| Fitness clubs CPL | $22.40 | Benchmarketing.org | C |
| Fitness clubs ROAS | 3.4x | Benchmarketing.org | C |
| Online fitness coaching CPA | $44 | Benchmarketing.org | C |
| Personal coaching CPC | $0.62 (P25-P75: $0.36-$0.75) | Madgicx Oct 2026 | C |
| Personal coaching CPM | $15.64 (P25-P75: $4.27-$26.60) | Madgicx Oct 2026 | C |
| Personal coaching CTR | 2.97% (P25-P75: 1.22%-5.00%) | Madgicx Oct 2026 | C |
| Health & Wellness CPC | $0.66 | Databox | C |
| Health & Wellness CPM spike | +38% YoY (steepest of all industries) | Databox 2026 | C |

### Creative Format Performance (Motion, Grade B, 578K creatives, $1.29B spend)

| Format | Hit Rate | Grade |
|---|---|---|
| **Text-only ads** | **11.6%** (highest) | B |
| Product image + text | 8.75% | B |
| UGC | 7.56% | B |
| High-production | 6.97% | B |
| Carousel | 4.45% (lowest) | B |

Format diversity drives **32% CPA improvement.**

### Placement Performance

| Placement | CPC (Metricool/aggregated) | CPC (Benly isolated) | CPM | CTR | Grade |
|---|---|---|---|---|---|
| Reels | $0.34 | $0.54 | $4-8.20 | 1.8-2.1% | C |
| Stories | $0.65 | $0.94 | $7.80-9.80 | 1.2-1.7% | C |
| Feed | $1.04 | $0.80-0.90 | $8-13.20 | 0.9-1.3% | C |

> **Note:** CPC varies by source. Metricool (628K campaigns, mixed Advantage+ placements) reports lower Reels CPC ($0.34) than Benly.ai (isolated placement data, $0.54). Use $0.34-$0.54 as the range. Reels consistently 40-65% cheaper than Feed across both sources.

### Creative Lifespan

- Median creative lifespan: **3 days**
- 75% pulled within **8 days**
- Refresh creative weekly, not monthly
- Source: Webtonic education/coaching ad analysis | Grade: D

### Seasonality

| Period | CPM Change vs Baseline | Grade |
|---|---|---|
| Q1 (January) | -10-25% (cheapest) | C |
| Q2 | Stable | C |
| Q3 | +10-20% | C |
| Q4 (November peak) | +15-40% | C |
| Black Friday week | +59% | C (Lebesgue) |
| Black Friday day | +84% | C |
| January trough → November peak | **60% swing** | C |

### Meta AI & Advantage+

- Advantage+ campaigns: $4.52 revenue per $1 spent (22% above manual)
- AI ranking improvements: +8.3% ad clicks, +15.7% conversions
- Creator partnership ads: 35% higher ROI, 2.7x above benchmarks
- ~10 million advertisers now use Meta AI tools
- Source: business.meta.com | Grade: B (platform-published, conflict of interest caveat)

---

## 13.7 Referral Science (Academic + Industry, Mixed Grades)

### The Ask Gap (The Single Biggest Lever)

| Finding | Value | Source | Grade |
|---|---|---|---|
| Professional services clients never asked for a referral | **72%** | Hinge Research Institute 2015, n=523 firms | B |
| Clients willing to refer | 69% | Hinge 2015 | B |
| Referrals from NON-clients (reputation/expertise) | **82%** | Hinge 2015 | B |
| Only 6% were traditional client referrals | — | Hinge 2015 | B |

**Key insight:** Most referrals come from people who AREN'T clients but know your expertise. Visibility matters as much as client satisfaction.

### Referred Clients Are More Valuable (Peer-Reviewed)

| Finding | Value | Source | Grade |
|---|---|---|---|
| Referred customers: 16-25% higher LTV | — | Schmitt, Skiera, Van den Bulte (2011), Journal of Marketing, n=10,000 | **A** |
| Referred customers: 18% less likely to churn (year 1) | — | Same study | **A** |
| LTV advantage: at least 40 euros higher per customer | — | Same study | **A** |
| Retention advantage persists over time (more durable than margin advantage) | — | Same study | **A** |

### Referrals Compound (Landmark Finding)

| Finding | Value | Source | Grade |
|---|---|---|---|
| Referred customers make 31-57% MORE referrals | — | Gershon & Jiang (2024), Journal of Marketing Research, **n=41.2 million** | **A** |
| Replicated on My Yoga Teacher (wellness marketplace) | — | Same study | **A** |
| "You were referred" reminder increases referral output by 21% | — | Same study (field experiment, 10M+ users) | **A** |
| Mechanism: referred customers see referring as socially appropriate | — | Same study (3 preregistered experiments) | **A** |

**This is the most important finding in the entire research.** Referrals create a compounding loop: referred customer → more likely to refer → their referrals also refer more. A simple "you were referred" reminder increases output by 21%.

### Referral Timing

| Finding | Value | Source | Grade |
|---|---|---|---|
| Ask within 24-48 hours of peak moment: 15-25% conversion | — | Practitioner data (aggregated) | D |
| Ask after 7+ days: 3-7% conversion | — | Same | D |
| NPS promoters engage in WOM within avg 9 days | — | Raassens & Haans (2017), Journal of Service Research | A |
| Longer delay weakens score-to-action link | — | Same study | A |

### Coaching-Specific Referral Data

| Finding | Value | Source | Grade |
|---|---|---|---|
| Coaching clients from referrals | 41% | ICF 2023 (secondary citation) | C |
| Established coaches (5+ years) from referrals | 55-70% | Kaido 2026 citing ICF | D |
| Wellness businesses citing WOM as effective | 46% | Mindbody 2025, n=1,421 | B |
| Professional services leads from referrals | 39.5% | Hinge 2015, n=523 | B |
| Qualified referral leads close rate (coaching) | ~90% | Appendment 2024 | D |
| Cold discovery call close rate (coaching) | <10% | Appendment 2024 | D |

### Detractors Are Louder Than Promoters

| Finding | Value | Source | Grade |
|---|---|---|---|
| Detractors produce 5.51 messages vs promoters 2.86 | ~2x volume | Raassens & Haans (2017), Journal of Service Research | A |
| 86% of detractors spread negative WOM | — | Same study | A |
| Detractors responsible for 70% of negative messages | — | Same study | A |

**Damage prevention may matter more than promotion.** One bad experience generates nearly 2x the word-of-mouth volume of a good one.

### Structured vs Unstructured Programs

| Finding | Value | Source | Grade |
|---|---|---|---|
| Structured programs: 2-3x more referral volume | — | Multiple platform sources | C |
| Home services with programs: 31% revenue from referrals vs 8% without | — | Shno.co 2026 | C |
| 20% of advocates drive 80% of referrals | — | Extole 2026 | C |
| 83% of advocates refer only once; 1.1% making 11+ produce 30.2% of results | — | ReferralCandy 2026, 500 stores | C |

---

## 13.8 Grade Upgrade Summary

| Data Point | Before | After | Key Source |
|---|---|---|---|
| Coaching revenue by niche | D | **A** | ICF 2025 (n=10,035) |
| Coaching revenue by experience | D | **A** | ICF 2025 |
| Health coaching pricing | D | **A** | NBHWC 2025 (n=2,328) |
| Wellness acquisition channels | D | **B** | Mindbody 2025 (n=1,421) |
| Wellness Instagram benchmarks | C (generic) | **B** (wellness-specific) | Dash Social (n=2,978) |
| Event show-up rates | D | **A-** | Eventtia (n=11,709 events) |
| Coaching Meta Ads CPC/CPM/CTR | E | **C** | Benchmarketing.org + Madgicx |
| Creative format performance | D | **B** | Motion (578K creatives, $1.29B) |
| Ad seasonality | F | **C** | Lebesgue + multiple |
| Referred client LTV | D | **A** | Schmitt/Wharton (n=10K, peer-reviewed) |
| Referral compounding | D | **A** | Gershon/Jiang (n=41.2M, peer-reviewed) |
| Referral ask gap | D | **B** | Hinge (n=523) |
| Non-billable time ratio | F | **A** | ICF 2025 (35% recovery rate) |

---

## 13.9 New Sources Added (Round 2)

### Grade A
- ICF 2025 Global Coaching Study (PwC, n=10,035, 127 countries)
- NBHWC 2025 Annual Survey Report (n=2,328)
- Schmitt, Skiera, Van den Bulte (2011), Journal of Marketing (n=10,000, peer-reviewed)
- Gershon & Jiang (2024), Journal of Marketing Research (n=41.2M, peer-reviewed)
- Raassens & Haans (2017), Journal of Service Research (n=189, peer-reviewed)
- Eventtia Event Attendance Benchmarks (n=11,709 events, QR check-in data)

### Grade B
- Mindbody 2025 State of the Industry (n=1,421)
- Dash Social Wellness Industry Benchmarks (n=2,978-3,313)
- Motion Creative Benchmarks 2026 (578K creatives, $1.29B spend)
- Hinge Research Institute Referral Study 2015 (n=523 firms)
- Eventbrite Social Study 2026 (n=4,051)
- Meta business.meta.com published data (conflict of interest caveat)

### Grade C
- Benchmarketing.org wellness/coaching/fitness benchmarks
- Madgicx Personal Coaching & Development category (monthly)
- Databox Health & Wellness benchmarks
- Lebesgue seasonality + CPM by country data
- Metricool Social Ads Report 2026 (628K campaigns, $471M spend)

---

# SECTION 14: META ADS DEEP DIVE (Round 3)

## 14.1 Full Funnel Conversion — Coaching/Wellness

### Coaching Full Funnel (1,000 Cold Clicks)

| Stage | Volume | Rate | Grade |
|---|---|---|---|
| Clicks | 1,000 | — | — |
| Opt-ins | 350-500 | 35-50% | D (AdCow, $190K spend) |
| Retargeting engaged | ~70% of opt-ins | — | D |
| Booked calls | 32-75 | 8-15% of leads | D |
| Show-ups | 19-64 | 60-85% show rate | D |
| Clients | 6-8 (median scenario; full range 3-16) | 15-25% close (low-ticket) | D |
| **Full click-to-client** | — | **0.6-0.8% (median); range 0.3-1.6%** | D |

### Cost Per Booked Call (Coaching)

| Funnel Type | Cost/Call | Grade |
|---|---|---|
| Warm retargeting | ~$50 | D |
| Group coaching (webinar-to-app) | $40-$90 | D |
| General coaching range | $100-$300 | C |
| Webinar funnel | ~$144 | D |
| Cold direct-to-application | ~$225 | D |

### Lead-to-Sale by Price Point

| Price Point | Lead-to-Booking | Show Rate | Close Rate | Lead-to-Sale | Cost/Client | Grade |
|---|---|---|---|---|---|---|
| Low ($500-$2K) | 8-15% | 60-75% | 15-25% | 1.2-2.8% | $80-$250 | D |
| Mid ($2K-$5K) | 5-10% | 65-80% | 10-20% | 0.5-1.6% | $250-$700 | D |
| High ($5K-$15K) | 3-8% | 70-85% | 8-15% | 0.2-1.0% | $500-$2,000 | D |

---

## 14.2 Budget-Tier Performance

### Learning Phase Requirements

| Metric | Value | Grade |
|---|---|---|
| Events needed/week to exit learning | 50 conversions per ad set | A (Meta official) |
| Formula | Target CPA x 50 / 7 = min daily budget | A |
| At $30 CPA target | $214/day ($6,420/mo) per ad set | A |
| At $10 CPL target | $71/day ($2,143/mo) per ad set | A |
| Below $15/day | Fails to exit learning | C |

### Budget Tier Expectations

| Budget | Phase | Expected Results | Grade |
|---|---|---|---|
| **$300/mo** | Survival | 30-37 leads at $8-10 CPL; manual targeting only; viable for local coaches handling 5-10 clients/mo | D |
| **$500/mo** | Testing | 2 campaigns + retargeting; still below learning threshold for conversion; viable for lead gen | D |
| **$1K/mo** | Foundation | 3 ad sets + segmented retargeting; enough for lead optimization | D |
| **$1.5-3K/mo** | Learning | Minimum for real signal; 1 prospecting + 1 retargeting; algorithm starts optimizing | C |
| **$3-10K/mo** | Stabilize | ROAS 2-5x; multiple ad sets + structured creative testing | C |
| **$10-30K/mo** | Scale | ROAS 3-4x; full funnel; broad+lookalike+retargeting | C |
| **$50K+/mo** | Optimize | ROAS compression (4.0x → 2.2x at 3x spend). Optimal profit often below max spend | D |

**$300/mo viability for solo facilitator:** Yes, conditionally. Can't use Advantage+. Must run manual interest targeting. At 25% conversion (local, warm): 7-9 new clients/month. Enough for a solo facilitator.

### Budget Phase Allocation

| Phase | Period | Cold | Retargeting | Testing | Grade |
|---|---|---|---|---|---|
| Phase 1 | Months 1-2 | 80% | 10% | 10% | D |
| Phase 2 | Months 3-4 | 60% | 25% | 15% | D |
| Phase 3 | Month 5+ | 50% | 35% | 15% | D |

### Diminishing Returns

- First $100/day buys cheapest impressions; each additional dollar buys progressively less responsive ones
- Documented: $50K/mo at 4.0x ROAS → $150K/mo at 2.2x ROAS. Optimal profit at $100K/mo (2.9x)
- Scaling rule: increase daily budget max 20-30% every 2-3 days; larger jumps reset learning phase
- Grade: D (single case studies)

---

## 14.3 Retargeting Benchmarks

### Retargeting vs Cold Traffic

| Metric | Cold | Retargeting | Improvement | Grade |
|---|---|---|---|---|
| Conversion rate | 4.3% | 15.8% | 3.7x | C |
| CPC | $0.75-$3.00 | $0.25-$1.50 | 50-75% lower | C |
| ROAS | 1.9x | 5.8x | 3.1x higher | C |

### By Audience Type

| Audience | ROAS | CPA Comparison | Grade |
|---|---|---|---|
| Previous customers | 5.2x | Lowest CPA of all audiences | C (iCreatixPRO, 180+ accounts) |
| Email list uploads | 4.5x | — | C |
| Website visitors (30-90 day) | 3.2x | — | C |
| 1% Lookalike (purchaser seed) | — | 26% lower CPA than interest targeting | C |
| **Broad/Advantage+** | **3.8x** | Higher CPA than lookalike, but highest ROAS | C (Lebesgue/Fibbler) |
| Interest-based targeting | 2.9x | Lowest ROAS of prospecting audiences | C |

> **Note:** ROAS and CPA data come from different source studies (iCreatixPRO for audience types, Lebesgue/Fibbler for broad vs interest). Broad beats interest on ROAS (3.8x vs 2.9x) but may have higher absolute CPA. The winning strategy in 2026: **Broad targeting wins on total value when creative is strong.** With weak creative, broad targeting wastes budget on irrelevant impressions. 1% lookalikes remain the safest audience for testing.

### Optimal Audience Sizes

| Size | Performance | Grade |
|---|---|---|
| Below 100K | Too small | C |
| 100K-500K | Minimum viable | C |
| 500K-2M | Optimal range | C |
| 10M+ | Algorithm struggles | C |

---

## 14.4 Video Ad Benchmarks

### Hook Rate (3-Second Views / Impressions)

| Context | Benchmark | Grade |
|---|---|---|
| Median (all) | 20.9% | C (BiddyCo, $35M+ spend) |
| Feed cold | 23% median (18-28%) | C |
| Reels cold | 30% median (24-36%) | C |
| Retargeting (warm) | 36% median (30-45%) | C |
| Top 10% | 45%+ | C |
| **Kill floor** | **Below 15% = opener failure** | C |

### Hold Rate (15s Views / 3s Views)

| Context | Benchmark | Grade |
|---|---|---|
| Feed (15-30s video) | 20% median | C |
| Reels | 23% median | C |
| Longer (30-60s) | 12% median | C |
| **Kill floor** | **Below 10% = mid-roll problem** | C |

### ThruPlay by Video Length

| Length | ThruPlay Rate (Cold) | Grade |
|---|---|---|
| Sub-15s | 85% median | C |
| 15-30s | 20% median | C |
| 30-60s | 12% median | C |

**Critical finding (BiddyCo, $35M):** Cost per result is the same at every length — within 6%. Optimal length = whatever the message needs.

### UGC vs Polished

| Metric | UGC | Polished | Grade |
|---|---|---|---|
| CTR | 1.88% | 1.41% (+27% UGC) | C |
| Hook rate | 34% | 26% (+31% UGC) | C |
| CPA | — | — (UGC 40-50% better) | C |
| Brand recall | 44% | 62% (polished wins) | C |
| High-ticket ($200+) | Lower | Higher (polished wins) | D |

**Consensus:** 70% UGC / 30% polished. UGC wins cold prospecting. Polished wins brand + high-ticket retargeting.

### Video Format

| Format | Share of Ad Spend | CPC vs Square | Grade |
|---|---|---|---|
| 9:16 vertical | 56% | 26-38% lower | C-D |
| 4:5 vertical | 37% | — | C |
| 1:1 square | 6% | Baseline | C |
| 16:9 horizontal | <1% | — | C |

---

## 14.5 Instagram vs Facebook Placement Split

### CPC by Placement

| Placement | CPC | Grade |
|---|---|---|
| Instagram Reels | $0.54 (cheapest) | C |
| Facebook Feed | $0.80 | C |
| Instagram Feed | $0.90 | C |
| Instagram Stories | $0.94 | C |

### CVR by Placement (Lead Gen)

| Placement | Lead Gen CVR | Grade |
|---|---|---|
| Facebook Feed | 4.5% (highest) | C |
| Instagram Stories | 4.0% | C |
| Instagram Feed | 3.8% | C |
| Facebook Stories | 3.5% | C |
| Instagram Reels | 3.2% | C |
| Facebook Reels | 2.8% | C |

### CPM by Placement

| Placement | CPM | Grade |
|---|---|---|
| Facebook Reels | $6.50 (cheapest) | C |
| Instagram Reels | $8.20 | C |
| Facebook Stories | $8.40 | C |
| Instagram Stories | $9.80 | C |
| Facebook Feed | $11.50 | C |
| Instagram Feed | $13.20 (most expensive) | C |

### Best Placement by Objective

| Objective | Best Placement | Why | Grade |
|---|---|---|---|
| Cheapest CPC | IG Reels ($0.54) | — | C |
| Highest lead gen CVR | FB Feed (4.5%) | — | C |
| Best prospecting CPA | FB/IG Reels (index 85-88) | — | C |
| Best retargeting CPA | FB/IG Stories (index 78-82) | — | C |
| Cheapest reach | FB Reels ($6.50 CPM) | — | C |

---

## 14.6 Meta Lead Forms vs Landing Pages

| Metric | Lead Forms | Landing Pages | Grade |
|---|---|---|---|
| CVR | 6-12% (up to 15.87% edu) | 1.5-4% | C |
| CPL | 30-70% lower | Baseline | C |
| Lead quality (SQL rate) | 15-30% | 35-55% | C |
| Cost per QUALIFIED lead | $19.10 | $23.10 (only 21% gap) | C |
| Lead-to-sale | 20-30% worse | Baseline | C |
| Bot activity risk | Up to 57% | Much lower | D |

**Recommendation:** Forms for mid-funnel (lead magnets, challenges). Landing pages for bottom-funnel (discovery calls, applications). Reading level at 5th-7th grade converts at 11.1% vs 5.3% for professional level.

---

## 14.7 Frequency & Creative Fatigue

### Optimal Frequency Caps

| Campaign Type | Optimal | Fatigue Threshold | Grade |
|---|---|---|---|
| Cold prospecting | 1.0-1.8/week | 3.0/week | C |
| Consideration | 2-3/week | — | C |
| Retargeting | 2.5-4.0/week | 5-7/week | C |

**CPA inflates 47-98% above 3.4 weekly frequency.**

### Creative Refresh by Budget

| Monthly Spend | Refresh Every | Active Creatives | Grade |
|---|---|---|---|
| Under $5K | 14-21 days | 8-15 | C |
| $5K-$20K | 10-14 days | 15-25 | C |
| $20K-$50K | 7-10 days | 25-40 | C |
| Over $50K | 5-7 days | 40+ | C |

Median creative lifespan: 3 days. 75% dead by day 8.

### CPA Decomposition Formula (Diagnostic)

```
CPA = CPM / (CTR × CVR × 1000)
```

When CPA is high: CPM problem (audience too expensive), CTR problem (creative failing), or CVR problem (page not converting).

---

## 14.8 Attribution & iOS Impact

| Metric | Value | Grade |
|---|---|---|
| iOS users opted out of tracking | 75% | C |
| Pixel-only conversion capture | 60-70% | C |
| CAPI + pixel capture | 85-95% | C |
| CAPI recovers events lost to iOS 14.5+ | 15-30% | C |
| Modeled conversions as % of total | 30-50% (iOS-heavy) | C |
| EMQ (Event Match Quality) target | 8.0+ out of 10 | C |

---

## 14.9 Meta Ads KPI Reference Guides (Bookmarks)

Top 5 guides for experience creators learning Meta ads:

1. **WordStream/LocaliQ 2026** — Annual industry benchmarks (refresh annually)
2. **Sentrum Diagnostic Checklist** — 7-step "when things go wrong" protocol with thresholds
3. **Aknigam Founder's Playbook** — End-to-end setup guide with creative velocity + account structure
4. **ZIVA Marketing for Health Coaches** — Wellness-specific compliance, $500 budget test, "cost per booked call" reframe
5. **Succession Media Creative Fatigue** — Refresh cadence by spend level + frequency thresholds

**Note:** Meta does NOT publish their own KPI benchmark guide. All useful frameworks come from third parties.

---

# SECTION 15: GBP WELLNESS-SPECIFIC (Round 3)

### Review Benchmarks

| Metric | Value | Grade |
|---|---|---|
| Yoga studio median reviews | 58 reviews, 4.9 stars | C |
| 47% of consumers reject businesses with <20 reviews | — | B (BrightLocal n=1,002) |
| 31% require 4.5+ stars (up from 17%) | — | B |
| 74% only weigh reviews from last 3 months | — | B |
| Coaches with 20+ vs <8 reviews | 3x more discovery call bookings from Maps | D |
| Review velocity (fitness studios) | 2-5 new reviews/week | D |
| Reviews for 3-pack (low competition) | 10-15 | E |
| Reviews for 3-pack (competitive city) | 30+ | E |

### Local Search Discovery

| Metric | Value | Grade |
|---|---|---|
| Local search as % of healthcare leads | 29.4% (single largest channel) | D |
| Fitness & wellness GBP view growth | +22.5% views, +6.5% actions YoY | B (Yext) |
| Conversion rate from local search (wellness) | 3.2% average, 5.8% top 10% | D |
| Breathwork search volume (US) | 318K/mo, **+227% growth** | B (Glimpse) |
| Pilates search volume | All-time high, 2x yoga's US volume | B |
| 45% of consumers now use AI for local discovery | Up from 6% prior year | B (BrightLocal) |

---

# SECTION 16: EMAIL MARKETING — COACHING SPECIFIC (Round 3)

### Coaching Email Performance

| Metric | Value | Grade |
|---|---|---|
| Coaching open rate | 48.07% (above avg) | B (MailerLite) |
| Coaching click rate | 1.42% (below 2.09% all-industry avg) | B |
| Coaching click-to-open rate | 4.9% | B |
| Automated CVR vs broadcast | 8.2% vs 2.4% (3.4x higher) | C |
| Automated revenue per send | $2.87 vs $0.18 (16x more) | C |

### Funnel Benchmarks

| Metric | Value | Grade |
|---|---|---|
| Welcome sequence open rates | 50-80% | D |
| Welcome → discovery call (30 days) | 3-8% | D |
| Optimal welcome sequence | 5-7 emails over 10-14 days | D |
| Emails before first sale (cold) | 5-7 touchpoints | D |
| High-ticket: brand exposure before close | 7 hours, 11 touchpoints, 4 hours engagement | D |
| Course launch: % of list that buys | 1-5% typical, 2-3% median | D |
| 7-email launch sequence | 8.7% CVR (4x cold launch) | D |

### Revenue Per Subscriber

| Segment | Value | Grade |
|---|---|---|
| All-niche median | ~$0.75/subscriber/month | D |
| Coaching (healthy) | $5-15/subscriber/month | D |
| High-ticket coaching | $5-25/subscriber/month | D |
| Rough baseline goal | $1/subscriber/month | D |

### List Size & Growth

| Metric | Value | Grade |
|---|---|---|
| Coaching list growth rate | 3%/month avg, 5%+ good, 8%+ excellent | C |
| List to fill coaching roster | 200-500 engaged subscribers | D |
| List for $10K course launch ($500 price) | 1,000-2,000 subscribers | D |
| Hyper-engaged list generating revenue | 150-300 warm subscribers | E |

---

# SECTION 17: WEBINAR FUNNELS — COACHING/CREATOR (Round 3)

### Show-Up Rates

| Type | Show-Up | Grade |
|---|---|---|
| Live webinar median | 38.4% | B (Visionary, n=412) |
| Live webinar (Livestorm) | 47.7% | B (platform aggregate) |
| Live webinar (Contrast) | 44-50% | A (1M+ registrants) |
| Including replay | ~60% | B |
| Evergreen | 25-35% (standard), 60-70% (JIT) | D |
| Free webinar | 30-40% | D |
| **Paid workshop ($47-$197)** | **70-85%** | D |
| Hosts <$1M revenue | 22% | D |
| Hosts >$10M revenue | 46-48% | D |
| SMS reminders add | +8-12 percentage points | D |

> **Compare with in-person events (Section 13.5):** In-person free events = 63% show-up, paid = 78% (Eventtia, 11,709 events, Grade A-). Online free webinars = 30-40%, paid = 70-85%. In-person show-up is nearly 2x online for free events. Use the right benchmark for the right format.

### Pitch-to-Sale Conversion

| Context | CVR | Grade |
|---|---|---|
| Free webinar average | 3-8% of attendees | D |
| Paid workshop → sale | 10-25% | D |
| Well-optimized coaching webinar | 5-15% of live attendees | D |
| Porterfield benchmark | 10-15%, up to 20% | E |
| Brunson benchmark | 5% solid, 10% excellent, 15% exceptional | E |
| Evergreen → sale | 2-5% | D |
| **Live attendees convert 4x higher than replay** | — | D |

### By Price Point

| Price | CVR | Grade |
|---|---|---|
| $97-$297 (low ticket) | 5-10% | D |
| $297-$997 (mid ticket) | 3-7% | D |
| $2,000+ (high ticket) | 1-3% (or transitions to call) | D |

### Follow-Up Sequence

| Metric | Value | Grade |
|---|---|---|
| % of sales from follow-up (not live) | Up to 60% | D |
| Post-webinar emails: share of conversions | 20-40% | D |
| 4+ email follow-up vs single email | 17.4% vs 9.1% CVR | D |
| Optimal: 3 emails in 48-72 hours | Doubles/triples conversion | D |

### Optimal Length

| Context | Length | Grade |
|---|---|---|
| Highest CTA conversion rate | 60 minutes (26% CTA rate) | C (ClickMeeting) |
| Optimal for sales | 45-60 minutes | C |
| High-ticket coaching | 90 min + Q&A | D |
| On-demand views vs live | 2.3x more via replay | B |

---

# SECTION 18: EXPERIENCE-TO-INDUSTRY GAP ANALYSIS (Round 3)

## Structural Insight

**Earning data is organized by INDUSTRY** (NAICS per experience node). **Acquisition data is organized by PRODUCT TYPE** (generic across industries). A breathwork facilitator and a business coach currently get the same acquisition benchmarks. The gap is at the intersection: industry-specific acquisition benchmarks.

## Coverage Status by Industry

### Well-Covered (Earning + Acquisition data)

| Industry | Nodes | Earning Grade | Acquisition Grade |
|---|---|---|---|
| Coaching / Consulting | 5+ | A (ICF, NBHWC) | B-C |
| Fitness / Wellness Studios | 10+ | A (BLS, Mindbody) | B (channel effectiveness) |
| Online Courses / Digital Products | 5+ | B-C | B-C |
| Ecommerce / Physical Products | 5+ | A (Shopify) | A-B |
| Events / Entertainment | 5+ | A- (Eventtia) | A- (attendance), D (conversion) |
| Therapy / Mental Health | 4+ | B (BLS) | B (Google Ads) |

### Partially Covered (Earning exists, Acquisition weak)

| Industry | Nodes | Gap |
|---|---|---|
| **Wellness Practitioners (non-studio)** | 8-10 | Broad proxy: "Alternative medicine" CPC $3.45, CPA $58 (CUFinder, Grade C). Channels: 40-60% WOM, 20-40% professional referrals, 15-30% web search (Harmonika, Grade D). No modality-specific data. |
| **Retreat Industry** | 15+ at retreat tier | Operational: Retreat Guru 400K bookings/896 centers (Grade B-). Cost-per-seat: 19-29% of seat price (LeadsNow, Grade C). Commissions: BookRetreats 15%, RetreatGuru 14% (Grade B). No host CPC/CPA. |
| **Food Experience Creators** | 6 | Toast/Square POS reports exist but unsourced. No food experience-specific acquisition data. |
| **Outdoor / Adventure** | 9 | ATTA: marketing = 12-14% of revenue, WOM most effective (Grade B). OTA commissions: Viator 20-25%, GetYourGuide 20-30% (Grade A-). PADI survey n=817 (Grade B+). No sub-vertical CPC/CPA. |
| **Content Creator Verticals** | 6+ | Substantial data: CreatorIQ n=1,723 (fitness 6.3x ROI, Grade B+). IMF n=1,000 creators (Grade B+). HypeAuditor niche engagement. Wellness YouTube CPM $25-$45. Wellness newsletter CPM $25-$55. Data is sponsorship/income, not audience acquisition cost. |

### Not Covered (Not priority for FMF ICP)

Gaming/esports, dating/relationships, sleep/rest, fire/energy, pets, real estate/property, fashion/styling.

## Industry-Specific Proxy Benchmarks (Verified Round 3)

### Wellness Practitioners (Broad Proxy — Grade C)

| Metric | Value | Source | Grade |
|---|---|---|---|
| Google Ads CPC ("alternative medicine") | $3.45 | CUFinder 2026 (synthesized from WordStream/HubSpot) | C |
| Google Ads CVR | 4.8% | CUFinder | C |
| Google Ads CPA | $58 | CUFinder | C |
| Facebook CPC | $1.15 | CUFinder | C |
| Facebook CTR | 1.1% | CUFinder | C |
| Site CVR | 3.8% | CUFinder | C |
| Email open rate | 34.5% | CUFinder | C |
| Client retention rate | 38% | CUFinder | C |
| LTV (12 months) | $420 | CUFinder | C |
| Year 3 practice: WOM clients | 40-60% | Harmonika Institute | D |
| Year 3: Professional referral clients | 20-40% | Harmonika Institute | D |
| Year 3: Web search clients | 15-30% | Harmonika Institute | D |
| Facebook/Instagram ad CAC | ~$200 | Harmonika Institute | D |
| Local targeted ads healthy CAC | Below $80-$150 | Harmonika Institute | D |

> **Caveat:** "Alternative medicine" includes chiropractors, naturopaths, acupuncturists — not specific to breathwork/sound healing/Reiki. Use as directional proxy only.

### Retreat Industry (Operational + Cost Data — Grade B-C)

| Metric | Value | Source | Grade |
|---|---|---|---|
| Marketing cost as % of seat price | 19-29% | LeadsNow 2026 (agency data) | C |
| $1,500 weekend (12 seats): cost/seat | $440 | LeadsNow | C |
| $4,500 week (14 seats): cost/seat | $840 | LeadsNow | C |
| $9,000 premium (10 seats): cost/seat | $1,850 | LeadsNow | C |
| CPL from lead magnet ads | $3-$8 | LeadsNow | C |
| Cost per booked call | $30-$400 | LeadsNow | C |
| BookRetreats commission | 15% (effective ~18%) | Multiple verified sources | B |
| RetreatGuru commission | 14% | Multiple verified sources | B |
| 22% of bookings in final week | — | Retreat Guru, 400K bookings | B- |
| 40% of bookings in final 30 days | — | Retreat Guru | B- |
| Dominant format: 3-day/2-night | — | Retreat Guru | B- |
| Women 6:1 vs men | — | Retreat Guru | B- |
| Global wellness retreat occupancy | 78% (2023) | Gitnux | C+ |

### Outdoor/Adventure (Proxy + Platform Data — Grade B-C)

| Metric | Value | Source | Grade |
|---|---|---|---|
| Marketing budget as % of revenue | 12-14% | ATTA annual survey (19 years) | B |
| Most effective channel | Word of mouth (qualitative) | ATTA | B |
| Viator commission | 20-25% base (30-35% with Accelerate) | OTAlytics + SEC filings | A- |
| GetYourGuide commission | 20-30% | Multiple verified | A- |
| $100 tour nets via OTA | ~$75 | Derived | A- |
| $100 tour nets via direct | ~$95 | Derived | A- |
| New customer acquisition (tour operators) | $800-$2,500 | Rework/Automate.travel | C+ |
| Repeat customer reactivation | $100-$300 | Same | C+ |
| Ski resorts Google CPC | $3.84 | Benchmarketing.org | C+ |
| Ski resorts Google CVR | 5.0% | Benchmarketing.org | C+ |
| Ski resorts Google CPA | $68.00 | Benchmarketing.org | C+ |
| PADI instructor income (full-time) | $22,900/yr | Business of Diving Institute, n=817 | B+ |
| Tour operator net margin | 8-15% (small), 10-18% (mid) | Automate.travel | C+ |

### Content Creator Verticals (Niche-Specific — Grade B-C)

| Metric | Value | Source | Grade |
|---|---|---|---|
| Fitness partnerships ROI | 6.3x (highest vertical) | CreatorIQ 2025-26, n=1,723 | B+ |
| Fitness creator income shift | Sponsorship 60%→34%, digital products now 49% | CreatorIQ | B+ |
| Health/wellness YouTube CPM | $25-$45 | LaunchPointHQ | C+ |
| Wellness creators command | 10-20% premium over general lifestyle | LaunchPointHQ | C+ |
| Health/wellness newsletter CPM | $25-$55 (primary slot) | Stroby | C |
| Health/wellness podcast CPM (mid-roll) | $22-$60 | EarnifyHub | C |
| Fitness engagement rate | 4-6% | HypeAuditor, millions of profiles | B |
| Health/wellness engagement | 2.5-5% | HypeAuditor | B |
| Health converts at | 3.57% but lower pay than food/sports | HypeAuditor | B |
| Fitness nano ($50-$400/Reel) | — | InfluencerFee | C+ |
| Fitness micro ($300-$3K/Reel) | — | InfluencerFee | C+ |
| Fitness macro ($5K-$20K+/Reel) | — | InfluencerFee | C+ |
| Creators earning <$10K/yr | 48.7% | IMF 2026, n=1,000 | B+ |
| Health/wellness: $/1K views | $20-$50 | IMF 2026 | B+ |

## Revised Gap Assessment

| Industry | Original | Revised | What Still Needs Practitioner Interviews |
|---|---|---|---|
| Wellness Practitioners | "No data" | **Broad proxy exists (Grade C)** | Modality-specific CAC (breathwork vs sound vs Reiki) |
| Retreat Industry | "No data" | **Operational + cost data exists (Grade B-C)** | Host CPC/CPA, channel effectiveness study |
| Outdoor/Adventure | "No data" | **Platform + operator data exists (Grade A-C)** | Individual guide acquisition (vs tour company) |
| Content Creators | "No data" | **Substantial data exists (Grade B)** | Audience acquisition cost (vs sponsorship rates) |
| Food Experience | "No data" | **Remains thin** | Everything — most under-researched of the 5 |

**The real gap across all 5:** No study asks practitioners "What is your CPA for getting a new client?" The available data is market sizing, income, platform economics, and sponsorship rates — not acquisition cost benchmarks. This confirms the data flywheel thesis: FMF will be the first source of this data.

## Additional Gap: Independent Earnings

89 of 94 experience nodes have NO independent earnings tier data. Only 5 roles profiled (breathwork facilitator, fitness coach, podcast host, chef, life coach). The earning potential band falls back to NAICS averages for the other 89 — blending hobbyists with full-timers.

---

# SECTION 19: ROUND 3 SOURCES

### Grade A
- Meta official learning phase documentation (50 conversions/week)
- Contrast webinar data (1M+ registrants)
- OTA commission rates (Viator, GetYourGuide) — well-documented, verified across multiple sources

### Grade B
- iCreatixPRO Meta Ads Report 2026 (180+ accounts, $25M+ spend)
- BiddyCo Meta Ads Statistics 2026 ($35M+ managed spend)
- Metricool Social Ads Report 2026 (628K campaigns, $471M spend)
- Visionary Marketing webinar study (n=412 webinars)
- Livestorm webinar benchmarks (platform aggregate)
- BrightLocal Consumer Review Survey 2026 (n=1,002)
- Yext Industry Benchmarks 2026 (platform data)
- MailerLite coaching category benchmarks (platform aggregate)
- Glimpse Trends (breathwork +227%)
- CreatorIQ State of Creator Marketing 2025-26 (n=1,723)
- Influencer Marketing Factory Creator Economy Report 2026 (n=1,000)
- HypeAuditor State of Influencer Marketing 2025 (millions of profiles)
- ATTA Adventure Travel Trends (19th annual survey)
- PADI/Business of Diving Institute instructor survey (n=817)
- Retreat Guru/Retreat Center Collaboration (400K bookings, 896 centers)
- BookRetreats State of Retreats 2026 (n=1,040)

### Grade C
- Benly.ai Meta Placement Benchmarks (6-placement breakdown)
- AdSights.ai Video Creative Metrics (hook/hold/ThruPlay)
- AdCow Coaching Funnel Data ($190K spend)
- Setters & Closers Meta for Coaches (452 US campaigns cited)
- Foundry CRO Lead Form vs Landing Page
- iCreatixPRO retargeting/audience data
- Multiple frequency/fatigue sources (1ClickReport, MetricRig, AdSide, Skaler)
- Campaign Monitor automated vs broadcast comparison
- ClickMeeting webinar length data
- Locus Intelligence yoga studio GBP data
- CUFinder alternative medicine / outdoor / recreation benchmarks
- LeadsNow retreat marketing cost-per-seat
- Benchmarketing.org ski resorts
- LaunchPointHQ / InfluencerFee creator rate cards
- Stroby / EarnifyHub newsletter/podcast CPM by niche

### Grade D
- Carlos Vargas budget allocation, ZIVA Marketing health coaches
- DollarPocket webinar benchmarks, Scale for Impact, EchoPulse
- Multiple coaching email/launch sequence blogs
- Paige Brunton list size data, Email Story Selling revenue/subscriber
- Harmonika Institute channel attribution (anecdotal)

---

# SECTION 20: TARGETED INDUSTRY GAP FILLS (Round 4)

## 20.1 Food Experience Creators

### Discovery Channels (Toast Oct 2025 Survey, Grade B)
| Channel | % of Discovery | Grade |
|---|---|---|
| Facebook | 27% | B |
| Map apps | 18% | B |
| Search results | 16% | B |
| Instagram | 15% | B |
| TikTok | 14% | B |

Email drives 50-70% of ticket conversion once list reaches 1,500+ subs (Grade D). 86% of email-driven orders from past diners (Toast, Grade B). 93% say reviews affect buying decisions.

### Pricing
| Type | Price | Grade |
|---|---|---|
| Food tours (public) | $75-95/person | C |
| Cooking classes | $65-150/person | C |
| Corporate cooking | $500-3,000/booking | D |
| Supper club | $55-145/guest | D |
| EatWith events | Up to $700/event (host keeps 100%, guests pay 30% fee) | C |

### Income
| Metric | Value | Grade |
|---|---|---|
| Cooking class business annual | $50K-250K/yr | D |
| Airbnb cooking host | $500-3,000/month profit | D |
| Berkeley Supper Club (real data) | $13,421 net over 4 months, 36% returning members | C |
| Culinary tourism market | $16.11B (2025), 21.9% CAGR | B |

### Platform Economics
| Platform | Take Rate | Grade |
|---|---|---|
| EatWith | 0% from host (guests pay 30%) | C |
| Airbnb Experiences | 20% | B |
| Cozymeal | 12-30% | D |

---

## 20.2 Creative Freelance (Photography, Design, DJing)

### How Wedding Pros Find Clients (Zenfolio 7-Year Survey, Grade B)
| Channel | Rank | Grade |
|---|---|---|
| Referrals | #1 most reliable, 7 consecutive years | B |
| Google Search | #1 lead source (64% cite Google) | B |
| Instagram | #3 | B |
| Vendor referrals | #2 | B |
| Pinterest | 77% of couples use during planning | B |
| TikTok | Jumped from 15% to 25% as planning resource (2025→2026) | B |

### Pricing
| Service | Rate | Grade |
|---|---|---|
| Wedding photographer median | $2,800 (The Knot n=10,474) | **A** |
| Wedding photographer avg | $4,400 (Zola 2026) | B |
| Wedding DJ avg | $1,700-1,800 | B |
| Photographer hourly | $55-220/hr | C |
| Graphic designer annual | $62,960 | A (BLS) |

### CPC/Conversion (Photography)
| Metric | Value | Grade |
|---|---|---|
| Google CPC (wedding photographer) | $3-15 general, $15-20 major metros | C |
| Cost per lead | $50-150 | C |
| SEO conversion rate | 14.6% (vs 2% outbound) | C |
| Website CVR | 2.4-5% | C |
| Organic search traffic share | 53% | C |
| Venue-specific landing page | 3-5x CVR vs generic portfolio | D |

### DJ Economics

**Income:**
| Metric | Value | Source | Grade |
|---|---|---|---|
| Full-time mobile DJ avg (US) | $52,000/yr | Beat Tribe / DJ Drops | C |

**Industry sentiment (Pete Tong DJ Academy, n=15,000, Grade A):**
| Finding | % |
|---|---|
| Use Instagram as primary promotional platform | 90% |
| Say follower count matters more than musical skill | 61% |
| Describe industry as "closed club" rewarding connections over talent | 62% |
| Work a second job to support music career | 65% |
| Top 10% earn 80% of industry income | — (IMS report, Grade A) |

**Event promotion:**
| Metric | Value | Source | Grade |
|---|---|---|---|
| Event ticket CPA (Meta ads) | $5-15 | Venuera | C |
| Ticket sales driven by social media | 60% | Music Managers Forum 2023 | B |

### Silent Disco Economics
| Metric | Value | Grade |
|---|---|---|
| Rental revenue (50 headsets) | $500-1,250/event | D |
| Monthly revenue potential | $2,000-10,000 (4-8 events); realistic mid-case ~$5,250 (6 events x $875) | D |
| Gross margin | 85% | D |
| Global market | $120M projected by 2026, 20% CAGR | D |

---

## 20.3 Travel Experience Creators

### Income (BLS, Grade A)
| Role | Median Annual | Grade |
|---|---|---|
| Tour/travel guides | $38,120 ($18.33/hr) | A |
| Travel arrangement | $45,890 | A |
| Scenic transport | $42,170 | A |
| Top 10% | $60,930 | A |

### Platform Economics
| Platform | Commission | Bookings | Grade |
|---|---|---|---|
| Viator | 20-25% base, 30-35% with Accelerate + $29/listing fee | 22.9M in 2025 | A (SEC filings) |
| GetYourGuide | 20-30% | — | B |
| Withlocals | 32% | Median host EUR 530/mo | C |
| Airbnb Experiences | 20% | Avg host $10K/yr | C (not from SEC filings — third-party estimate) |

### Google Ads for Tours
| Metric | Value | Grade |
|---|---|---|
| CPC (tour keywords) | $1.50-7 | C |
| Conversion rate | 5-12% (high-intent), 1-4% (general) | C |
| Cost per booking | $15-60 (well-run) | C |
| Target | 10-20% of booking value | C |
| Year 2 CPA improvement | 30-50% lower than first 90 days | D |

---

## 20.4 Psychedelic / Plant Medicine

### Pricing
| Service | Price | Grade |
|---|---|---|
| Ketamine IV infusion | $400-800/session | C |
| Integration coaching | $60-200+/hr | D |
| Psilocybin retreat (1 day, Oregon) | $400-1,200 | C |
| Psilocybin retreat (5-8 days) | $1,600-7,500 | C |
| Premium retreats | $3,000-7,500+ | C |

### Client Acquisition
| Channel | Detail | Grade |
|---|---|---|
| Online search | 60% of ketamine clients find via search | C |
| Local SEO / GBP | Highest-return channel | C |
| Professional referrals | "Strongest and most defensible" | C |
| Social media limited | FB/IG restrict psychedelic advertising | C |
| Retreat platforms | Retreat.guru: 5,220+ plant medicine retreats listed | C |

### Market Size
| Metric | Value | Grade |
|---|---|---|
| US ketamine clinic market (2026) | $4.22-4.66B | B |
| Psychedelic retreat market (2025) | $6.8B global | B |
| MAPS training pipeline | 310 current, 24,000 target | C |

---

## 20.5 Community Building

### Discovery + Economics (Circle 2026, n=750+, Grade B)
| Metric | Value | Grade |
|---|---|---|
| 67% discover members via social | — | B |
| 88% monetize through memberships | Up from 54% in 2025 | B |
| Avg paid community | $48/month | B |
| Subscription creators avg income | $94,731/yr (vs $67K mixed revenue) | B |
| >$250K annual | 8% of creators | B |
| Pre-revenue or <$10K | 42% of creators | B |

### Churn
| Metric | Value | Grade |
|---|---|---|
| Typical paid community churn | 4-8% monthly (cf. Section 7.4: 5-10% from Recurly/Zuora — narrower range here from Retention Check, community-specific) | C |
| High-ticket ($200+/mo) | 2-3% monthly | D |
| No-community vs community churn | 10.46% vs 6.06% | C |
| Courses + community | 4.5x more revenue than courses alone | D |

### Platform Economics
| Platform | Model | Communities | Grade |
|---|---|---|---|
| Circle | Platform fee (no commission) | 18,000+ | B |
| Skool | $99/mo flat | 174,000+ | C |
| Skool median MRR | $1,217/month | — | C |
| Heartbeat | $49/mo + 5% transaction | 37,000+ | C |

---

## 20.6 Revised Coverage Assessment (Final)

| Path Type | Before Round 4 | After Round 4 | Best Source |
|---|---|---|---|
| Coaching | ✅ Grade A | ✅ Grade A | ICF n=10,035 |
| Fitness/wellness studio | ✅ Grade B | ✅ Grade B | Mindbody n=1,421 |
| Online courses | ✅ Grade B-C | ✅ Grade B-C | Teachable/Ruzuku |
| Therapy | ✅ Grade B | ✅ Grade B | BLS + Google Ads |
| Workshops/events | ✅ Grade A- | ✅ Grade A- | Eventtia n=11,709 |
| Ecommerce | ✅ Grade A-B | ✅ Grade A-B | Shopify/Triple Whale |
| Wellness practitioners | ⚠️ Grade C | ⚠️ Grade C | CUFinder proxy |
| Retreat leaders | ⚠️ Grade B-C | ⚠️ Grade B-C | Retreat Guru 400K bookings |
| Content creators | ⚠️ Grade B | ✅ **Grade B** | CreatorIQ + HypeAuditor |
| **Food experience** | ❌ Grade D-E | ⚠️ **Grade B-C** | Toast survey + EatWith |
| **Creative freelance** | ❌ Not assessed | ✅ **Grade A-B** | The Knot n=10,474 + BLS |
| **Travel/tours** | ❌ Not assessed | ✅ **Grade A-B** | BLS + Viator SEC filings |
| **DJing/music events** | ❌ Not assessed | ⚠️ **Grade A-B** | Pete Tong n=15,000 (Grade A) + IMS |
| **Psychedelic/ceremony** | ❌ Grade F | ⚠️ **Grade B-C** | Market research firms |
| **Community building** | ❌ Grade F | ⚠️ **Grade B** | Circle n=750+ |
| Sleep/rest | ❌ Grade F | ❌ Grade F | Micro-niche, not pursuing |
| Pets | ❌ Grade F | ❌ Grade F | Not priority ICP |
| Fashion/styling | ❌ Grade F | ❌ Grade F | Not priority ICP |

**Coverage went from ~35% well-covered to ~60% at Grade B or better, ~80% at Grade B-C or better.** Only 3 micro-niches remain uncovered (sleep, pets, fashion), none of which are primary FMF career paths.

---

# SECTION 21: ROUND 4 SOURCES

### Grade A
- BLS tour guide/photographer/designer wages (n=millions)
- The Knot Real Weddings Study (n=10,474)
- Viator/TripAdvisor SEC filings (22.9M bookings)
- IMS Electronic Music Business Report ($15.1B industry)
- Pete Tong DJ Academy survey (n=15,000)

### Grade B
- Toast restaurant digital marketing survey (Oct 2025)
- Circle 2026 Community Trends Report (n=750+)
- Zenfolio/Sara Does SEO 7-year wedding pro survey
- BookRetreats State of Retreats 2026 (n=1,040)
- Multiple psychedelic market research firms (Mordor, Grand View, Dataintelo)
- Square Future of Commerce 2025
- Zola Wedding Cost Index 2026

### Grade C
- Benchmarketing.org / CUFinder industry benchmarks
- Gondola Travel / StayStrategy tour operator guides
- Insurance Canopy DJ/musician trends
- Everything Coliving Q1 2026 statistics
- Heartbeat/Skool/Profitable.app community platform data
- Multiple ketamine clinic marketing sources
- Financial Models Lab silent disco projections

---

# SECTION 22: BRAND DEALS, YOUTUBE REVENUE & PODCAST SPONSORSHIPS (Round 5)

## 22.1 Brand Deal Rates by Audience Tier (Instagram, 2026)

| Tier | Followers | Per Post | Per Reel | CPM Range | Grade |
|---|---|---|---|---|---|
| Nano | 1K-10K | $25-200 | $50-500 | — | C (inBeat/Meltwater aggregated) |
| Micro | 10K-100K | $200-1,500 | $500-5,000 | — | C |
| Mid | 100K-500K | $1,000-10,000 | $2,500-15,000 | — | C |
| Macro | 500K-1M | $5,000-25,000 | $10,000-50,000 | — | C |
| Mega | 1M+ | $10,000-50,000+ | $25,000-100,000+ | — | C |

**Pricing baseline:** ~$100 per 10,000 followers ($0.01-$0.10 per follower). Reels cost 1.5-2x static posts.

**Negotiation reality (Cheerful 2026):** Typical creator asks: $450 (1-10K), $500 (10-50K), $1,500 (50-250K), $4,250 (250K+). 73% of deals close at the brand's best offer (below the ask). Grade: C

### By Niche (Instagram CPM)

| Niche | Paid Ad CPM | Creator CPM | Premium | Grade |
|---|---|---|---|---|
| Finance/Crypto | $40-80 | — | 100-200% above avg | C |
| Personal Finance/Fintech | $12-22 | $14-28 | High | C |
| Beauty/Skincare | $20-50 | — | Medium | C |
| Health/Supplements | $10-18 | $12-24 | Medium | C |
| Tech/Apps | $7-14 | $9-18 | 1.5x multiplier | C |
| Fitness/Wellness | $6-12 | $8-15 | 1.2x multiplier | C |
| Food/Beverage | $5-10 | $7-14 | Below avg | C |
| Entertainment/Gaming | Below baseline | — | 0.8x multiplier | C |

### Brand Deal Frequency & Annual Income (Realistic)

| Tier | Deals/Month | Annual Brand Deal Income | Grade |
|---|---|---|---|
| Nano (1-10K) | 1-2 | $3,000-12,000 | D |
| Micro (10-100K) | 2-4 | $12,000-60,000 | D |
| Mid (100-500K) | 3-6 | $60,000-300,000 | D |
| Macro (500K-1M) | 4-8 | $300,000-1M+ | D |

Sources: inBeat Agency Benchmark Report 2026, Meltwater, Aspire.io, Stan.store, Kolect.ai, Hubfluence.io, CreatorFlow | Grade: C (aggregated from multiple platforms)

### TikTok Brand Deal Rates

| Tier | Per Video | Grade |
|---|---|---|
| Nano (1-10K) | $50-250 (avg $138) | C |
| Micro (10-100K) | $200-2,500 | C |
| Mid (100-500K) | $1,000-12,000 | C |
| Macro (500K-1M) | $5,000-30,000 | C |
| Mega (1M+) | $10,000-75,000+ | C |

TikTok pays ~55% of equivalent Instagram rates at the same follower count.

---

## 22.2 YouTube Revenue by Views + Subscribers

### AdSense RPM by Niche (What Creators Keep)

| Niche | RPM ($/1K views) | CPM (Advertisers Pay) | Grade |
|---|---|---|---|
| Finance/Investing | $15-45 | $30-80 | C (1of10, Outlierkit) |
| Business/Entrepreneurship | $10-25 | $20-50 | C |
| Tech/Software | $8-20 | $15-40 | C |
| Education | $6-15 | $12-30 | C |
| Health/Wellness | $5-12 | $10-25 | C |
| Fitness | $4-10 | $8-20 | C |
| Food/Cooking | $3-8 | $6-15 | C |
| Entertainment | $2-6 | $4-12 | C |
| Gaming | $2-5 | $4-10 | C |
| **Platform Average** | **$6.15** | **$12-18** | C |

### Revenue at View Milestones

| Monthly Views | Monthly Revenue (Avg RPM $6.15) | Niche Range | Grade |
|---|---|---|---|
| 10K | $62 | $20-450 | C |
| 50K | $308 | $100-2,250 | C |
| 100K | $615 | $200-4,500 | C |
| 500K | $3,075 | $1,000-22,500 | C |
| 1M | $6,150 | $2,000-45,000 | C |

### Revenue by Subscriber Count (Rough Estimates)

| Subscribers | Typical Views/Video | Monthly Revenue (AdSense only) | Grade |
|---|---|---|---|
| 1K (just monetized) | 150-500 | $5-50 | D |
| 10K | 1,000-5,000 | $50-500 | D |
| 50K | 5,000-25,000 | $250-2,500 | D |
| 100K | 10,000-50,000 | $500-5,000 | D |
| 500K | 50,000-250,000 | $2,500-25,000 | D |
| 1M+ | 100,000-500,000+ | $5,000-50,000+ | D |

**Note:** Subs ≠ views. Typical reach ratio: 10-30% of subscribers see each video. Finance channels get higher RPM but lower view ratios. Gaming gets lower RPM but higher view counts.

### Time to Subscriber Milestones

| Milestone | Median Time | Videos Needed | Grade |
|---|---|---|---|
| 1K subscribers | 16 months | 50-100 videos | C |
| 10K | 2-3 years | 150-300 | D |
| 100K | 3-5 years | 300-500+ | D |
| First $1,000 AdSense | 12-18 months | — | D |

### YouTube Shorts vs Long-Form Revenue

| Format | RPM | Comparison | Grade |
|---|---|---|---|
| Long-form | $6.15 avg | Baseline | C |
| Shorts | $0.04-0.10 | **60-100x less than long-form** | C (AIR Media-Tech) |
| Shorts (US-only) | Up to $0.20 | Still 30x less | C |

Shorts revenue share: 45% of ad revenue allocated to Shorts pool. Need 500K-1M Shorts views to match one viral long-form video's revenue. Shorts is for audience growth, not revenue.

### YouTube Sponsorship Rates (Separate from AdSense)

| Subscribers | Dedicated Video | Integration/Mention | Grade |
|---|---|---|---|
| 10K-50K | $500-2,500 | $200-1,000 | C (Outlierkit, 296 campaigns) |
| 50K-100K | $2,500-7,500 | $1,000-3,000 | C |
| 100K-500K | $5,000-20,000 | $2,000-8,000 | C |
| 500K-1M | $15,000-50,000 | $5,000-20,000 | C |
| 1M+ | $30,000-100,000+ | $10,000-50,000 | C |

Sponsorship CPM by niche: Finance $30-60, Tech $20-50, Business $20-40, Wellness $15-30, Entertainment $10-20.

---

## 22.3 Podcast Sponsorship Rates

### CPM by Ad Placement

| Placement | Host-Read CPM | Programmatic CPM | Grade |
|---|---|---|---|
| Pre-roll (15-30s) | $15-25 | $10-15 | C (Podcast Consultant, Navid.me) |
| Mid-roll (30-60s) | $20-50 | $15-25 | C |
| Post-roll (15-30s) | $8-15 | $5-10 | C |

Host-read commands 2-3x premium over programmatic (listeners trust the host's voice).

### CPM by Niche

| Niche | CPM Range | Grade |
|---|---|---|
| Business/Finance | $30-60 | C |
| True Crime | $25-50 | C |
| Tech | $20-45 | C |
| Health/Wellness | $22-60 | C |
| Comedy | $15-30 | C |
| News/Politics | $15-25 | C |
| Entertainment | $10-20 | C |

### Revenue by Download Tier

| Downloads/Episode | Annual Revenue (2 ads/ep, weekly) | Grade |
|---|---|---|
| 1K | $1,500-5,000 | D |
| 5K | $7,500-25,000 | D |
| 10K | $15,000-50,000 | D |
| 50K | $75,000-250,000 | D |
| 100K | $150,000-500,000 | D |

**Minimum to attract sponsors:** 5,000+ downloads/episode (some niche sponsors accept 1K+).

### Newsletter Sponsorship Rates

| Subscriber Count | Per Send | CPM | Grade |
|---|---|---|---|
| 1K-5K | $50-200 | $30-50 | C (SponsorHawk) |
| 5K-25K | $200-1,000 | $25-50 | C |
| 25K-100K | $1,000-5,000 | $25-50 | C |
| 100K+ | $5,000-25,000+ | $20-50 | C |

Health/wellness newsletter CPM: $25-55 (primary placement). SparkLoop subscriber acquisition cost: $4-7.

---

## Round 5 Sources

### Grade C
- inBeat Agency Influencer Marketing Benchmark Report 2026
- Meltwater Influencer Marketing Costs 2026
- Aspire.io Instagram Influencer Rate Guide 2026
- Stan.store Influencer Rates 2026
- Kolect.ai Creator Rates 2026
- Outlierkit YouTube Sponsorship Rates 2026 (296 campaigns analyzed)
- 1of10 YouTube CPM/RPM by Niche 2026
- AIR Media-Tech Shorts RPM 2026
- Podcast Consultant / Navid.me Sponsorship Calculator
- SponsorHawk Newsletter Sponsorship Statistics 2026
- Hubfluence.io Instagram CPM Rates 2026
- CreatorFlow Highest Paying Influencer Niches 2026
- Cheerful 2026 negotiation data

### Grade D
- Brand deal frequency estimates (industry conventional wisdom)
- Subscriber-to-revenue estimates (highly variable)

---

**Next steps:**
1. ~~Convert to `customerAcquisitionBenchmarks.json`~~ ✅ Done (Phase 1 built)
2. ~~Build "How others fill sessions" for Quest card~~ ✅ Done (Phase 1 built)
3. Build referral compounding system (Phase 4)
4. Build acquisition tracking in Supabase, exposed via MCP
5. Recruit 5-10 beta users for first-party benchmark data

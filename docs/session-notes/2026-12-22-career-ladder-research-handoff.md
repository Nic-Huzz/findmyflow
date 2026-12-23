# Session Handoff: Career Ladder Research — Dec 22, 2026

## What Was Built

### Data Layer (complete)
- **740 real people** mapped across 17 careers, 4 ladder types, 7 rungs each
- **17 Obsidian files** in `Business/Career Ladder Research - *.md` (Wave 1 + Wave 2 merged)
- **`speed_to_rung_2`** field added to all 44 careers in `src/data/career_paths.json` (7 fast, 18 medium, 19 slow)
- **Experience context** note in `_meta` explaining 2-3x multiplier for true beginners
- **Four Career Ladders** framework in `Obsidian: Frameworks/Four Career Ladders.md` (Experience, Service, Creator, Event)

### Insights (Obsidian)
- `Insights/Fast Means Invisible Years of Preparation.md` — Speed is an illusion. Prior career relevance is the #1 predictor. 2-3x multiplier for beginners.
- `Insights/Rung 3 Fork - Deeper vs Wider.md` — At Rung 3, two paths: specialist practitioner ($100-300K) or teach+content ($300K-10M). Survivorship bias in our data over-indexes on "wider."

### Memory
- `project_north_star_dream_place.md` — North star metric: people earning enough for dream place doing what they love. Speed = key multiplier. Ladders = constraint map.

### Spec
- `docs/features/rung-knowledge-extraction-spec.md` — Scrape what Rung 4-6 people teach, distill into actionable playbooks per rung transition per career

## What Needs Building Next

### 1. `careerLadders.js` — Career → Ladder Type + Rung Definitions

**What:** A data file mapping each of the 44 careers to its ladder type and rung definitions.

**Why:** The app needs to know which ladder a career is on so it can show the right progression. Currently `career_paths.json` has `business_type` ("service", "hybrid") but not the ladder type or rung structure.

**Shape:**
```javascript
export const CAREER_LADDERS = {
  // Ladder type definitions with rung names, revenue ranges, and descriptions
  service: {
    label: 'Service Ladder',
    rungs: [
      { id: 0, name: 'Employed', revenue: '$20-50/hr', description: 'Working for someone else' },
      { id: 1, name: 'Freelance Project', revenue: '$500-5K', description: 'Per-project client work' },
      { id: 2, name: 'Retainer', revenue: '$1-5K/mo', description: 'Recurring client relationships' },
      { id: 3, name: 'Productized', revenue: '$97-497/mo fixed', description: 'Fixed scope, fixed price' },
      { id: 4, name: 'Content', revenue: '$0 (builds reach)', description: 'Newsletter, YouTube, podcast' },
      { id: 5, name: 'Digital Product', revenue: '$27-197', description: 'Courses, templates, tools' },
      { id: 6, name: 'Agency', revenue: '$5-20K/mo', description: 'Team delivers, you manage' },
    ],
    breakpoint: { from: 2, to: 3, insight: 'Stop selling hours, start selling outcomes' },
  },
  experience: {
    label: 'Experience Ladder',
    rungs: [
      { id: 0, name: 'Employed', revenue: '$20-50/hr', description: 'Teaching at a studio/gym' },
      { id: 1, name: 'Per Session', revenue: '$20-50/person', description: 'Your own classes or privates' },
      { id: 2, name: 'Coaching Package', revenue: '$500-3K', description: 'Premium 1:1 or small group' },
      { id: 3, name: 'Group Program', revenue: '$97-497/head', description: 'Cohorts, challenges, workshops' },
      { id: 4, name: 'Content', revenue: '$0 (builds reach)', description: 'YouTube, social, podcast' },
      { id: 5, name: 'Membership', revenue: '$27-97/mo', description: 'App, platform, community' },
      { id: 6, name: 'Certification', revenue: '$2-5K/trainee', description: 'Train others in your method' },
    ],
    breakpoint: { from: 1, to: 4, insight: 'Build audience that unlocks membership + certification' },
  },
  creator: {
    label: 'Creator Ladder',
    rungs: [
      { id: 4, name: 'Content', revenue: '$0 (builds reach)', description: 'Start here — audience is the product' },
      { id: 5, name: 'Digital Product', revenue: '$27-197', description: 'Package knowledge for the audience' },
      { id: 2, name: 'Coaching Package', revenue: '$500-3K', description: 'Sell time to the audience' },
      { id: 5.5, name: 'Membership', revenue: '$27-97/mo', description: 'Recurring access to you' },
      { id: 6, name: 'Certification', revenue: '$2-5K/trainee', description: 'Train others in your niche' },
    ],
    breakpoint: { from: 4, to: 5, insight: 'Stop giving everything free, start packaging' },
  },
  event: {
    label: 'Event Ladder',
    rungs: [
      { id: 0, name: 'Employed', revenue: '$20-50/hr', description: 'Working someone else\'s events' },
      { id: 1, name: 'Ticketed Event', revenue: '$30-80/head', description: 'Your own events' },
      { id: 2, name: 'Venue Residency', revenue: '$1-5K/event', description: 'Becoming THE venue/brand' },
      { id: 3, name: 'Content', revenue: '$0 (builds reach)', description: 'Document and amplify' },
      { id: 4, name: 'Membership', revenue: '$27-97/mo', description: 'Community around the events' },
      { id: 5, name: 'Certification', revenue: '$2-5K/trainee', description: 'Export your method' },
    ],
    breakpoint: { from: 1, to: 2, insight: 'Stop renting, start owning the brand/space' },
  },
};

// Map each career to its ladder type
export const CAREER_LADDER_MAP = {
  'freelance-web-developer': 'service',
  'freelance-copywriter': 'service',
  'social-media-manager': 'service',
  'graphic-designer': 'service',
  'ux-ui-designer': 'service',
  'data-analyst': 'service',
  'video-editor': 'service',
  'virtual-bookkeeper': 'service',
  'online-tutor': 'service',
  'content-strategist': 'service',
  'automation-consultant': 'service',
  'market-research-analyst': 'service',
  'financial-analyst': 'service',
  'interior-designer': 'service',
  'photographer': 'service',
  'self-published-author': 'service',
  'game-designer': 'service',
  'music-producer': 'service', // hybrid but primarily service ladder
  'yoga-instructor': 'experience',
  'personal-trainer': 'experience',
  'dance-instructor': 'experience',
  'massage-therapist': 'experience',
  'retreat-facilitator': 'experience',
  'sports-coach': 'experience',
  'event-producer': 'event',
  'dj': 'event',
  'travel-guide': 'event',
  'chef-caterer': 'event',
  'talk-therapist': 'service',
  'clinical-psychologist': 'service',
  'carpenter-builder': 'service',
  'childcare-provider': 'service',
  'animal-trainer': 'experience',
  // All content creators → creator ladder
  'general-content-creator': 'creator',
  'sleep-content-creator': 'creator',
  'film-movie-content-creator': 'creator',
  'food-nutrition-content-creator': 'creator',
  'dating-advice-content-creator': 'creator',
  'book-literary-content-creator': 'creator',
  'sports-commentary-creator': 'creator',
  'nature-wellness-content-creator': 'creator',
  'travel-nomad-content-creator': 'creator',
  'family-parenting-content-creator': 'creator',
  'social-skills-content-creator': 'creator',
};
```

**Data already exists for this:** `Four Career Ladders.md` in Obsidian has the full framework. `career_paths.json` has the career IDs. This is just wiring them together.

**Effort:** ~1 hour. Data file + imports.

### 2. Rung Knowledge Extraction — Guru Stack Integration

**What:** Run the extraction spec at `docs/features/rung-knowledge-extraction-spec.md`. Scrape what top educators teach per career per rung, distill into actionable playbooks.

**Why:** This is how the app tells users "here's what to DO at Rung 1 to get to Rung 2." Without it, the ladder is informational but not actionable.

**Guru Stack connection:** Yes, this feeds the Guru Stack directly:

```
Career Ladder Playbook → Guru Module (WHAT to do at each rung)
                       → Guru Skill (tool loaded when user is at a specific rung)
                       → Agent prompt (Zarlo can say "you're on Rung 1, here's your next move")
```

The architecture is:
1. **Extract** knowledge from Rung 4-6 educators (Firecrawl scrape of course pages + free content)
2. **Distill** into LEAN guru modules (~500 tokens each, 5-7 rules per rung transition)
3. **Package** as career-specific skills in `~/.claude/guru-library/` (e.g., `copywriter-rung-playbook.md`)
4. **Load** into Zarlo/agent prompts when the user's quest matches a career + they're at a specific rung

**Output per career:** A `rung_playbook.json` with actions, time estimates, common mistakes, and acquisition strategy per rung transition.

**Effort:** ~3-4 hours. Firecrawl agents for the 10 gold "fast" careers first (Phase 1), then expand.

**Phase 1 targets (7 fast careers):**
| Career | Top Educator to Scrape | What They Teach |
|---|---|---|
| Web Dev | Ran Segall (Flux Academy) | The $10K Website Process |
| Copywriter | Neville Medhora (Kopywriting Kourse) | Copy from $0 to $100K |
| Graphic Designer | Chris Do (The Futur) | Value-based pricing for creatives |
| Video Editor | Parker Walbeck (Full-Time Filmmaker) | Filmmaking business at $799 |
| Bookkeeper | Ben Robinson (Bookkeeper Launch) | Bookkeeping biz from scratch |
| SMM | Vanessa Lau (BOSSGRAM Academy) | Social media biz at $997 |
| Automation | No dominant educator yet | Market gap — potential content opportunity |

### 3. Acquisition Strategy Per Rung Per Career

**What:** For each career × each rung, document HOW people acquire clients/customers at that stage.

**Why:** The #1 question at every rung is "where do I find the next client?" The ladder tells you what to sell. The acquisition strategy tells you who to sell it to and where to find them.

**Shape per career:**
```json
{
  "career_id": "freelance-copywriter",
  "acquisition_per_rung": {
    "0_to_1": {
      "primary": "Upwork/Fiverr (platform discovery)",
      "secondary": "Cold email with spec samples",
      "guru_skill": null
    },
    "1_to_2": {
      "primary": "Referrals from existing clients",
      "secondary": "LinkedIn content + niche positioning",
      "guru_skill": "/hormozi-leads (lead gen system)"
    },
    "2_to_3": {
      "primary": "Inbound from content + reputation",
      "secondary": "Productize most-requested service",
      "guru_skill": "/hormozi-offers (package design)"
    },
    "3_to_4": {
      "primary": "Newsletter/YouTube (build audience)",
      "secondary": "Guest appearances on niche podcasts",
      "guru_skill": "/content-strategy + /writing-online"
    }
  }
}
```

**Guru Stack connection:** TBD. The rung playbook extraction (task #2) will reveal which Guru Stack skills actually apply at each rung per career. Do NOT pre-map Guru skills to rungs — let the extracted data show the real patterns. A yoga instructor at Rung 2→3 needs different skills than a copywriter at Rung 2→3.

**Effort:** ~2 hours. Mostly mapping existing Guru Stack skills to rung transitions, with career-specific customisation.

## Existing Data That Feeds This

| File | What it has | How it connects |
|---|---|---|
| `src/data/career_paths.json` | 44 careers with speed_to_rung_2, revenue_models, barriers | Career selection + speed estimation |
| `src/data/livingCosts.js` | 20+ locations × 3 tiers (budget/comfortable/premium) | Dream place cost → "which rung do you need?" |
| `src/data/pppConversionFactors.json` | 23 countries, PPP conversion | Localize income estimates |
| `Obsidian: Business/Career Ladder Research - *.md` | 740 people × 17 careers × 7 rungs | Aspiration examples, path validation |
| `Obsidian: Frameworks/Four Career Ladders.md` | 4 ladder types with rung definitions | The framework itself |
| `src/data/experiencePricing.js` | 94 dome experiences with deal sizes | Bridges dome → career earnings |
| `src/data/experienceRevenueModels.js` | 94 experiences with revenue model tags | Maps experiences → which ladder |
| `~/.claude/guru-library/` | Guru modules (Hopkins, Hormozi, etc.) | Skills loaded per rung transition |

## The Dream Place Equation

```
User picks: career + dream place + lifestyle tier
App computes: 
  - Rung needed = first rung where revenue_range >= livingCosts[place].tiers[tier].total
  - Speed = speed_to_rung_2 × experience_multiplier
  - Path = rung_playbook[career][current_rung → target_rung]
  - Acquisition = acquisition_strategy[career][target_rung]
  - Guru skills = guru_skill_map[career][target_rung]
App shows: "You're 2 rungs from Bali. Here's what 7 people did. Here's your first move."
```

## Key Decisions Made This Session

1. **Gold ≠ Fast.** Separated accessibility (quadrant) from speed (new field). Content creators are gold but slow.
2. **Speed needs experience context.** 2-3x multiplier for true beginners vs career switchers. Prior career relevance is the #1 predictor.
3. **"Teach what you do" is survivorship bias.** Rung 3 Fork: Deeper (silent practitioners, $100-300K) vs Wider (educators, $300K-10M). Both valid.
4. **Ladders hold across all 17 careers.** No career broke the pattern. 740 people validated it.
5. **The breakpoint is always "stop selling hours."** Different rung per ladder, same mechanism.

## Branch Status

On `feat/ambition-game`. Changes: `src/data/career_paths.json` updated with speed_to_rung_2 field on all 44 careers + meta documentation. Not committed yet.

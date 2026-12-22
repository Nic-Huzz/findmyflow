# Premature Reconciliation Changes (Dec 21, 2026)

**Context:** These changes were made prematurely before the user's reconciliation doc was provided. All reverted.

## What was changed (and reverted)

### 1. `src/data/experience_career_bridge.json`
**14 nodes REMOVED:**
- `exp-family-time`, `sub-bodywork-1960`, `sub-breathwork-2015`, `sub-psychedelic-2018`
- `sub-somatic-2010`, `exp-gym`, `sub-martial-1900`, `sub-taichi-2000`
- `exp-walking`, `sub-sleep-2017`, `exp-quilting`, `exp-sewing`
- `exp-attending-workshop`, `exp-learning-tech`

**20 nodes ADDED (with these career mappings):**

| Node | Primary Career | Secondary Careers |
|------|---------------|-------------------|
| `sub-dance-1975` | dance-instructor | event-producer, nature-wellness-content-creator |
| `sub-safety-1400b` | sports-coach | general-content-creator |
| `sub-safety-1993` | sports-coach | general-content-creator |
| `sub-regen-1971` | chef-caterer | food-nutrition-content-creator |
| `sub-regen-1994` | chef-caterer | event-producer, food-nutrition-content-creator |
| `exp-style-turning-heads` | general-content-creator | social-media-manager |
| `exp-style-scary` | general-content-creator | — |
| `exp-style-becoming` | general-content-creator | — |
| `exp-style-comfort` | general-content-creator | — |
| `exp-dance-expression` | dance-instructor | event-producer, general-content-creator |
| `sub-combustion-2019` | event-producer | general-content-creator |
| `sub-light-2020` | general-content-creator | retreat-facilitator |
| `sub-ritual-fire-2015b` | retreat-facilitator | event-producer, general-content-creator |
| `sub-traditional-2023` | retreat-facilitator | nature-wellness-content-creator |
| `sub-psychedelic-2016` | retreat-facilitator | nature-wellness-content-creator |
| `sub-somatic-1400` | retreat-facilitator | yoga-instructor, massage-therapist, nature-wellness-content-creator |
| `sub-meditation-1950` | retreat-facilitator | yoga-instructor, nature-wellness-content-creator |
| `sub-mindbody-1979` | retreat-facilitator | nature-wellness-content-creator |
| `sub-nap-2019` | sleep-content-creator | general-content-creator |
| `sub-rest-1999` | sleep-content-creator | general-content-creator |

**Meta updated:** coverage count changed to 105

### 2. `src/data/economicCrosswalk.json`
- Same 14 nodes removed from `nodes` array
- 20 new nodes added with minimal crosswalk entries (dome_id, dome_label, dome_branch, soc_codes, primary_naics, business_type — other fields null)
- Version bumped from 1.4 → 1.5
- Updated description added

### 3. `src/data/dome_ai_remote_scores.json`
- Same 14 nodes removed
- 20 new nodes added with estimated AI exposure scores and remote_deliverable flags
- AI exposure estimates ranged from 0.02 (fire dancing) to 0.15 (style nodes)

## Notes
- `massage-therapist` career was orphan-rescued by adding to `sub-somatic-1400`
- All changes were best-guess mappings, not from the user's reconciliation doc

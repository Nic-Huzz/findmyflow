# Agent Prompt: Itemise Acquisition Prose into Structured Actions

**Purpose:** Add an `acquisition_actions` array to every rung transition in all 34 career playbook JSON files. The existing `acquisition` field is a prose paragraph describing where clients come from. This task extracts it into structured, actionable items the co-pilot can assign as tasks.

**Scope:** 34 playbook files, 198 rung transitions total. Each transition gets a new `acquisition_actions` array alongside the existing `acquisition` string (which stays unchanged).

---

## Rules

1. **Extract from the prose only.** Every `acquisition_actions` item must trace back to something explicitly stated in the `acquisition` string. Do NOT invent channels, tactics, or actions not mentioned in the prose. If the prose says "post on Instagram," the action is "Post on Instagram." If the prose does NOT mention LinkedIn, do not add a LinkedIn action.

2. **Each action has a frequency.** Classify as one of: `setup` (do once), `weekly`, `monthly`, `per_event` (do each time you run a session/event/retreat).

3. **Each action has a type.** Classify as one of:
   - `channel_setup` — create an account, list on a marketplace, build a profile
   - `outreach` — contact specific people, send emails, DM, personally invite
   - `content` — post, publish, share, create marketing material
   - `relationship` — referral asks, partnerships, collaborations
   - `capture` — collect emails, testimonials, photos, reviews

4. **Keep actions specific and short.** Max 100 characters. "Post 2-3 Instagram Reels per week showing retreat moments" not "Use social media to market your retreats." The action should be completable in one sitting.

5. **Preserve the `acquisition` string untouched.** The prose stays as-is for context. The new `acquisition_actions` array sits alongside it.

6. **Do not modify any other field.** Only add `acquisition_actions` to each `rung_transitions[x]` object. Do not touch `actions`, `tools`, `education`, `pricing`, `unit_economics`, or any other field.

---

## Output Shape

For each rung transition, add:

```json
"acquisition_actions": [
  {
    "text": "List your retreat on Retreat Guru (free, 14% commission)",
    "frequency": "setup",
    "type": "channel_setup"
  },
  {
    "text": "Personally invite 10 most engaged clients from your existing community",
    "frequency": "per_event",
    "type": "outreach"
  },
  {
    "text": "Post retreat prep content on Instagram (behind-the-scenes, venue shots)",
    "frequency": "weekly",
    "type": "content"
  },
  {
    "text": "Collect testimonials and photos from attendees after each event",
    "frequency": "per_event",
    "type": "capture"
  }
]
```

---

## Worked Example

**Input** (`retreat-facilitator.json`, rung 0_to_1):

```
"acquisition": "Your existing community is your first audience. Yoga students, coaching clients, workshop attendees, and social media followers who already trust you are 10x more likely to attend your first retreat than strangers. Email your list, post on social media, and personally invite your most engaged clients. For discovery beyond your network, list on Retreat Guru (free listing, 14% commission on bookings) and BookRetreats.com to reach people actively searching for retreat experiences. Local Facebook groups and Meetup communities in your modality (breathwork, yoga, meditation) convert well for day retreats and workshops. After your first event, attendee testimonials and photos become your primary marketing asset."
```

**Output** (add this alongside the existing `acquisition` field):

```json
"acquisition_actions": [
  { "text": "Email your existing list about the retreat", "frequency": "per_event", "type": "outreach" },
  { "text": "Personally invite your 10 most engaged clients", "frequency": "per_event", "type": "outreach" },
  { "text": "List on Retreat Guru (free, 14% commission)", "frequency": "setup", "type": "channel_setup" },
  { "text": "List on BookRetreats.com", "frequency": "setup", "type": "channel_setup" },
  { "text": "Post in 3 local Facebook groups in your modality", "frequency": "per_event", "type": "content" },
  { "text": "Post on Instagram about retreat preparation and behind-the-scenes", "frequency": "weekly", "type": "content" },
  { "text": "Collect attendee testimonials and photos after each event", "frequency": "per_event", "type": "capture" }
]
```

---

## File List (34 files)

All files are at: `src/data/rungPlaybooks/`

```
animal-trainer.json          (6 transitions)
automation-consultant.json   (6 transitions)
carpenter-builder.json       (6 transitions)
chef-caterer.json            (5 transitions)
clinical-psychologist.json   (6 transitions)
content-strategist.json      (6 transitions)
dance-instructor.json        (6 transitions)
data-analyst.json            (6 transitions)
dj.json                      (5 transitions)
ecommerce-maker.json         (6 transitions)
event-producer.json          (5 transitions)
financial-analyst.json       (6 transitions)
franchise-operator.json      (6 transitions)
freelance-copywriter.json    (6 transitions)
freelance-web-developer.json (6 transitions)
game-designer.json           (6 transitions)
general-content-creator.json (4 transitions)
graphic-designer.json        (6 transitions)
interior-designer.json       (6 transitions)
market-research-analyst.json (6 transitions)
massage-therapist.json       (6 transitions)
online-tutor.json            (6 transitions)
permaculture-farmer.json     (6 transitions)
personal-trainer.json        (6 transitions)
photographer.json            (6 transitions)
retreat-facilitator.json     (6 transitions)
social-media-manager.json    (6 transitions)
sports-coach.json            (6 transitions)
talk-therapist.json          (6 transitions)
travel-guide.json            (5 transitions)
ux-ui-designer.json          (6 transitions)
video-editor.json            (6 transitions)
virtual-bookkeeper.json      (6 transitions)
yoga-instructor.json         (6 transitions)
```

Do NOT modify `content-landscape.json` or `platform-playbook.json` (reference docs, not career playbooks).

---

## Process

1. Read each JSON file
2. For each `rung_transitions[key]`, read the `acquisition` string
3. Extract actionable items into `acquisition_actions` array following the rules above
4. Write the modified JSON back (preserve all existing fields, formatting, and order)
5. Validate: every `acquisition_actions` item must have `text`, `frequency`, and `type`
6. Update `src/lib/challengeGenerator.js` Step 3 (line 193-224) to read from `acquisition_actions` instead of trying to parse the `acquisition` string. The current code at line 194-196 checks `Array.isArray(trans.acquisition)` but `acquisition` is always a string, so Step 3 currently produces ZERO tasks. The fix:

```javascript
// ── Step 3: Seed playbook acquisition as SYSTEM challenges ──
if (trans?.acquisition_actions && Array.isArray(trans.acquisition_actions)) {
  for (const item of trans.acquisition_actions) {
    const text = item.text || ''
    if (!text) continue

    // SparkToro validation (same logic as before)
    if (sparktoroChannels && sparktoroChannels.length > 0) {
      const channelLower = text.toLowerCase()
      const isChannelClaim = ['instagram', 'reddit', 'facebook', 'linkedin', 'tiktok', 'youtube', 'twitter', 'pinterest']
        .some(ch => channelLower.includes(ch))
      if (isChannelClaim) {
        const validated = sparktoroChannels.some(sch => channelLower.includes(sch.toLowerCase()))
        if (!validated) continue
      }
    }

    result.system.push({
      text: truncateText(text),
      fullText: text,
      source: 'playbook',
      category: 'system',
      courage: null,
      suggestedSkills: getSkillsForAction(text).map(s => s.skill),
      sortOrder: result.system.length,
      frequency: item.frequency || null,
      acquisitionType: item.type || null,
    })
  }
}
```

**Parallelisation:** Files are independent. Can be processed in parallel by multiple agents (e.g., split into 4 batches of ~8-9 files each).

---

## Validation

After enrichment, run this check:

```javascript
import fs from 'fs';
const files = fs.readdirSync('src/data/rungPlaybooks')
  .filter(f => f.endsWith('.json') && !['content-landscape.json','platform-playbook.json'].includes(f));

const VALID_FREQ = ['setup', 'weekly', 'monthly', 'per_event'];
const VALID_TYPE = ['channel_setup', 'outreach', 'content', 'relationship', 'capture'];
let errors = 0;

for (const f of files) {
  const pb = JSON.parse(fs.readFileSync(`src/data/rungPlaybooks/${f}`, 'utf8'));
  for (const [key, tr] of Object.entries(pb.rung_transitions || {})) {
    if (!tr.acquisition_actions) {
      console.error(`MISSING: ${f} ${key} has no acquisition_actions`);
      errors++;
      continue;
    }
    if (!Array.isArray(tr.acquisition_actions) || tr.acquisition_actions.length === 0) {
      console.error(`EMPTY: ${f} ${key} acquisition_actions is empty`);
      errors++;
      continue;
    }
    for (const aa of tr.acquisition_actions) {
      if (!aa.text || aa.text.length > 100) {
        console.error(`TEXT: ${f} ${key} action too long or missing: "${aa.text?.substring(0,50)}..."`);
        errors++;
      }
      if (!VALID_FREQ.includes(aa.frequency)) {
        console.error(`FREQ: ${f} ${key} invalid frequency "${aa.frequency}" on "${aa.text?.substring(0,30)}"`);
        errors++;
      }
      if (!VALID_TYPE.includes(aa.type)) {
        console.error(`TYPE: ${f} ${key} invalid type "${aa.type}" on "${aa.text?.substring(0,30)}"`);
        errors++;
      }
    }
  }
}
console.log(`\nChecked ${files.length} files. Errors: ${errors}`);
```

Run the build after enrichment: `npm run build` — must pass with no errors.

---

## What NOT to Do

- Do NOT rewrite the `acquisition` prose string
- Do NOT add actions not mentioned in the prose (no inventing channels)
- Do NOT modify `actions`, `tools`, `education`, `pricing`, `unit_economics`, or any other field
- Do NOT add flywheel type labels or marketing framework references
- Do NOT change the JSON structure beyond adding the `acquisition_actions` array
- Do NOT modify `index.js` or any non-JSON file

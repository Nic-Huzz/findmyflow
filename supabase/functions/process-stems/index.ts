/**
 * Edge Function: process-stems
 * Processes voice stem transcripts through Claude to extract structured data.
 * Stage 1: essence themes, skills, heroes
 * Stage 2: prediction, source event, protective pattern, full thread
 * Stage 3: 5-dimension aliveness scores
 */
import { serve } from 'https://deno.land/std@0.168.0/http/server.ts'
import Anthropic from 'npm:@anthropic-ai/sdk@0.39.0'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

const client = new Anthropic()

function buildStage1Prompt(transcripts: any[]): string {
  const stemLines = transcripts.map(t =>
    `"${t.stemText}"\nResponse: ${t.transcript || '(no response)'}`
  ).join('\n\n')

  return `You are analyzing rapid spoken sentence completions from a self-discovery exercise about childhood.

Each stem was completed vocally 6-8 times in 30 seconds. The responses are raw, unfiltered, and may be fragmented.

${stemLines}

Your job is to produce a FELT recognition of who this person was as a kid. Not a clinical assessment. A mirror that makes them think "yes, that was me."

Return ONLY valid JSON (no markdown, no explanation):

{
  "energy": "One or two words describing their overall childhood energy (e.g. 'electric', 'quietly intense', 'wildly curious', 'gentle but fierce')",
  "essenceSummary": "One sentence broadening what the energy label means. Not about specific memories, but the general quality. E.g. if energy is 'roaming and restless', the summary might be 'You needed to explore, move, and discover what was around every corner.' Written in second person. Max 20 words.",
  "patterns": [
    {
      "label": "Short pattern label, 3-5 words, starts with 'You' + past tense verb (e.g. 'You built entire worlds', 'You performed for everyone', 'You moved constantly')",
      "evidence": "Key phrases from their actual words that show this pattern"
    }
  ],
  "mirror": "3-4 sentences written in second person, each separated by \\n\\n so they display as separate paragraphs. First sentence starts with 'The kid in you was [energy].' Middle sentences describe what they did using their own words. Last sentence is what they couldn't NOT do. Written to land emotionally, not clinically."
}

Rules:
- Extract exactly 3 patterns. Not 2, not 4. Three.
- Pattern labels must be vivid and specific, not generic. Not 'creativity' but 'You built entire worlds'.
- The mirror paragraph should feel like someone who KNOWS them is describing them, using their actual words.
- The energy should be 1-2 words maximum that capture the kid's vibe.
- The essenceSummary should BROADEN the energy label beyond specific memories. It is the general quality, not the specific story.
- Use their actual spoken words as evidence wherever possible.
- NEVER use em dashes (—). Use periods, commas, or restructure the sentence instead.`
}

function buildStage2Prompt(transcripts: any[], selectedExpression: string, confirmedPrediction: string): string {
  const layer2 = transcripts.filter(t => t.stemId.startsWith('s2a_'))
  const layer3 = transcripts.filter(t => t.stemId.startsWith('s2b_'))

  const layer2Lines = layer2.map(t =>
    `"${t.stemText}"\nResponse: ${t.transcript || '(no response)'}`
  ).join('\n\n')

  const layer3Lines = layer3.map(t =>
    `"${t.stemText}"\nResponse: ${t.transcript || '(no response)'}`
  ).join('\n\n')

  return `You are analyzing rapid spoken sentence completions about suppressed expression.

The participant identified "${selectedExpression}" as their most charged essence from childhood.
They confirmed "${confirmedPrediction}" as their dominant fear/prediction.

LAYER 2 — Struggles + Prediction:
${layer2Lines}

LAYER 3 — Source:
${layer3Lines}

Extract the suppression story AND map it to the wound framework below.

WOUND STAGES (pick the one that best matches WHERE the suppression was installed):

| Stage | Period | Sympathetic (fight) | Ventral (safe) | Dorsal (freeze) |
| You Arrive | Infancy | Overwhelmed Child (chaotic but present caregiver) | Secure Base (attuned + safe) | Invisible Child (safe but unseen) |
| You Learn What Works | Childhood | Rejected Self (expression costs connection) | Unconditional Belonging (authentic = loved) | Adapted Self (love only for edited version) |
| School Installs the OS | Adolescence | The Rebel (fights back, labelled difficult) | Grounded Student (navigates without disappearing) | Good Student (conforms, gets praised, loses self) |
| Your Friend Group Decides | Teens | The Chameleon (popular but lost) | Found Their Tribe (accepted as they are) | The Withdrawn (authentic but isolated) |

NERVOUS SYSTEM ARCHETYPES:
- Sympathetic (fight/flight): responses about fighting back, being reactive, hypervigilance
- Dorsal (freeze/withdraw): responses about shutting down, hiding, going quiet, conforming, people-pleasing
- Ventral (safe/connected): responses about staying grounded, navigating safely (rare in suppression context)

PROTECTIVE VOICES. Pick the ONE dominant voice based on all 13 responses.
The voice is identified by HOW they cope, not just what they fear.
Focus on s2a_5 (what the voice says), s2b_4 (what they decided), s2b_5 (coping mechanism), s2b_6 (the rule).

| Voice | ID | Polyvagal | Safety Contract (lie) | Coping signal |
| Controller | controller | Fight (sympathetic + toward) | "I want to know how this ends before I do it." | Over-planning, controlling outcomes, managing image, rest = laziness |
| Ghost | ghost | Flight (sympathetic + away) | "I want to disappear. Hide. Go quiet." | Withdrawing, hiding work, avoiding visibility, leaving before intensity |
| Perfectionist | perfectionist | Freeze (dorsal + toward) | "It's not good enough yet. I need more time." | Endless preparation, moving goalposts, can't launch, one more revision |
| Auto-Pilot | auto_pilot | Collapse (dorsal + away) | "I'm going through the motions. I've checked out." | Numbing, scrolling, "I'm fine", no strong feelings, going through motions |
| People Pleaser | people_pleaser | Fawn (behavioural) | "I'd rather say yes than deal with their reaction." | Chronic agreement, can't say no, fear of disappointing, changing to fit in |
| Chameleon | chameleon | Fawn (identity) | "I need to be what they need me to be." | Different personality per group, not knowing own preferences, mirroring |

Return ONLY valid JSON:

{
  "prediction": "The dominant prediction in one sentence",
  "sourceEvent": {
    "who": "The person involved",
    "what": "What happened",
    "approximateAge": "Best guess at age"
  },
  "rule": "The rule they made (e.g. 'To stay safe, I stopped being loud')",
  "protectivePattern": "The voice display name (e.g. Ghost, Controller, People Pleaser, Chameleon)",
  "protectiveVoice": {
    "id": "EXACTLY one of: controller, ghost, perfectionist, auto_pilot, people_pleaser, chameleon",
    "confidence": "high or medium (high = clear match across multiple stems, medium = mixed signals)",
    "personalLie": "The voice's lie rephrased in the user's own words from their transcripts"
  },
  "woundStage": "One of: You Arrive, You Learn What Works, School Installs the OS, Your Friend Group Decides",
  "woundScene": "The specific scene name (e.g. The Good Student, The Chameleon, The Adapted Self)",
  "nsArchetype": "One of: sympathetic, dorsal, ventral",
  "nsLabel": "One of: Fight / Flight, Freeze / Withdraw, Safe & Connected",
  "thread": "Full connection in second person. Format: 'You loved [X]. You learned that [Y] was dangerous when [source]. Your suppression was installed at [wound stage]. You became [wound scene]. Your nervous system learned to [ns response]. The rule you made: [their exact words].'",
  "predictions": ["prediction option 1", "prediction option 2", "prediction option 3"]
}

Rules:
- The thread should feel like an insight, not a diagnosis
- Use their actual words wherever possible
- The wound stage should match WHERE the event happened (home = first two stages, school = third, friends = fourth)
- The NS archetype should match HOW they responded (fought back = sympathetic, shut down/conformed = dorsal)
- predictions array is for the selection bridge before layer 3
- NEVER use em dashes (—). Use periods, commas, or restructure the sentence instead.`
}

function buildStage3Prompt(transcripts: any[]): string {
  const stemLines = transcripts.map(t =>
    `[${t.dimension?.toUpperCase() || 'UNKNOWN'}] "${t.stemText}"\nResponse: ${t.transcript || '(no response)'}`
  ).join('\n\n')

  return `You are analyzing rapid spoken sentence completions about someone's current life state.

Each dimension has two stems. Score each dimension 1-5 based on what the participant actually said.

${stemLines}

Return ONLY valid JSON:

{
  "dimensions": {
    "choice": { "score": 1-5, "insight": "One sentence about your choice/freedom state, written in second person (you/your)" },
    "connection": { "score": 1-5, "insight": "One sentence about your connection state, written in second person" },
    "growth": { "score": 1-5, "insight": "One sentence about your growth/engagement state, written in second person" },
    "meaning": { "score": 1-5, "insight": "One sentence about your meaning/alignment state, written in second person" },
    "safety": { "score": 1-5, "insight": "One sentence about your safety/visibility state, written in second person" }
  },
  "lowestDimension": "the dimension with the lowest score",
  "overallInsight": "One sentence connecting the lowest dimension to suppression"
}

Scoring guide:
- Choice: 1 = trapped/obligated, 5 = free/self-directed
- Connection: 1 = invisible/alone, 5 = seen/held by others
- Growth: 1 = stagnant/draining, 5 = energised/stretching
- Meaning: 1 = pointless/performing someone else's life, 5 = aligned/rippling outward
- Safety: 1 = hiding/masking core self, 5 = free to be fully seen

Use the participant's actual words as evidence. Write ALL insights in second person (you/your), never third person (they/their). The insight should mirror, not diagnose.
NEVER use em dashes (—). Use periods, commas, or restructure the sentence instead.`
}

function buildStage4Prompt(transcripts, context) {
  const stemLines = transcripts.map(t =>
    `"${t.stemText}"\nResponse: ${t.transcript || '(no response)'}`
  ).join('\n\n')
  const priorContext = `
PRIOR STAGES CONTEXT:
- Stage 1 (childhood essence): ${context.stage1Mirror || 'not available'}
- Stage 2 (suppression): Selected expression: "${context.selectedExpression || ''}". Prediction: "${context.confirmedPrediction || ''}". Wound scene: ${context.woundScene || 'unknown'}. NS archetype: ${context.nsLabel || 'unknown'}.
- Stage 3 (consequences): Lowest dimension: ${context.lowestDimension || 'unknown'}.`
  const archetypeList = `
AVAILABLE ARCHETYPES (pick the best match):
1. Radiant Rebel - Disruptive truth-teller with heart
2. Playful Creator - Joy, innovation, curiosity-led action
3. Sacred Jester - Disruption through play, heart-led absurdity
4. Mystic Messenger - Deep intuition, spiritual transmission
5. Truth-Teller - Raw honesty, cuts through pretence
6. Heart Alchemist - Transforms pain into gold, emotional depth
7. Grounded Guardian - Steady presence, protective strength
8. Heart Holder - Deep empathy, holds space for others
9. Rhythm Architect - Builds systems, creates flow and order
10. Wise Sage - Pattern recognition, teaches through experience
11. Cosmic Connector - Links people, ideas, worlds
12. Compassionate Leader - Leads through care, quiet authority`
  return `You are analyzing rapid spoken sentence completions about someone's true identity beneath their protective patterns.

${stemLines}

${priorContext}

${archetypeList}

Based on their spoken responses AND all prior stage context, identify their essence archetype. The archetype should feel like a RECOGNITION, not a label. When they read it, they should think "that IS me."

Return ONLY valid JSON:

{
  "primaryArchetype": {
    "id": "the archetype id in snake_case (e.g. radiant_rebel)",
    "name": "The archetype name (e.g. Radiant Rebel)",
    "essence": "The archetype one-line essence description"
  },
  "secondaryArchetype": {
    "id": "second strongest match id",
    "name": "Second strongest match name",
    "essence": "One-line description of how this secondary energy shows up in THIS person"
  },
  "essenceBlend": "Exactly 2 short sentences. First: what makes this person's archetype unique to THEM (use their words). Second: how primary + secondary work together. Punchy, not poetic. Max 40 words total.",
  "mirrorReveal": "Exactly 3 short sentences, each separated by \\n\\n. First: what was lost. Second: what survived. Third: who they actually are, ending with a gut-punch line. Max 50 words total. Use their actual words."
}

Rules:
- KEEP IT SHORT. The reveal should hit like a text message, not an essay. Every word must earn its place.
- The mirrorReveal is the emotional climax. Less is more. The gut-punch line is everything.
- Reference their specific words from ALL stages, not just Stage 4.
- The archetype match should be based on energy and patterns, not surface-level keyword matching.
- primaryArchetype.id must be one of: radiant_rebel, playful_creator, sacred_jester, mystic_messenger, truth_teller, heart_alchemist, grounded_guardian, heart_holder, rhythm_architect, wise_sage, cosmic_connector, compassionate_leader
- secondaryArchetype.id must ALSO be from that list, but MUST be different from the primary. Never pick two archetypes from the same group (e.g. not both "heart" archetypes).
- NEVER use em dashes (—). Use periods, commas, or restructure the sentence instead.`
}

function buildStage5Prompt(transcripts: any[], activities: any[]): string {
  const activityList = activities.map((a: any, i: number) =>
    `${i + 1}. [${a.id}] ${a.label}`
  ).join('\n')

  const responseText = transcripts.map((t, i) => {
    const batchStart = i * 10 + 1
    const batchEnd = Math.min((i + 1) * 10, activities.length)
    return `--- Round ${i + 1} (activities ${batchStart}-${batchEnd}) ---\n${t.transcript || '(no response)'}`
  }).join('\n\n')

  return `You are mapping rapid spoken "fun" or "not fun" responses to a list of activities.

The participant was shown these activities in batches of 10 and said "fun" or "not fun" for each. The transcript is split by round, matching the batch boundaries.

ACTIVITIES (in order shown, with IDs in brackets):
${activityList}

TRANSCRIPT OF THEIR RESPONSES (split by recording round):
${responseText}

Map each response to the corresponding activity. The participant may say variations: "fun", "yes", "love it", "definitely" = FUN. "not fun", "no", "nah", "skip", "meh" = NOT FUN. If unclear or skipped, mark as UNCERTAIN.

Return ONLY valid JSON. Use the EXACT id from the brackets above for each activity:
{
  "fun": [{ "id": "exp-surfing", "label": "Surfing" }, ...],
  "notFun": [{ "id": "exp-gardening", "label": "Gardening / growing food" }, ...],
  "uncertain": [{ "id": "exp-coding", "label": "Coding / building software" }, ...]
}

Rules:
- Map by ORDER, not by keyword matching. Activity 1's response is the first thing they said, etc.
- Use the EXACT id string from the brackets (e.g. "exp-surfing"), do not invent IDs.
- If the transcript has fewer responses than activities, mark remaining as uncertain.
- NEVER use em dashes.
- Write all text in second person (you/your).`
}

function buildStage7Prompt(transcripts: any[], context: any): string {
  const stemLines = transcripts.map(t =>
    `"${t.stemText}"\nResponse: ${t.transcript || '(no response)'}`
  ).join('\n\n')

  // Check if category stems are mostly empty
  const hasContent = transcripts.some(t => (t.transcript || '').trim().length > 5)

  if (!hasContent) {
    // Fallback: generate nudges from essence data only, skip category
    return `You are generating 3 weekly dares for someone based on their self-discovery results.

They discovered:
- Childhood essence: ${context.stage1Energy || 'unknown'} - ${context.stage1Summary || ''}
- Their archetype: ${context.primaryArchetype || 'unknown'}
- Their essence blend: ${context.essenceBlend || ''}
- Their wound prediction: "${context.confirmedPrediction || ''}"
- Their protective rule: "${context.rule || ''}"

They could not articulate a problem they want to solve yet. That is okay. Focus on reconnecting them with their essence through action.

Return ONLY valid JSON:

{
  "categoryName": null,
  "categoryStatement": null,
  "connectionThread": null,
  "nudgeSuggestions": [
    "A specific action they could take this week to reconnect with their childhood essence. Concrete, doable, slightly scary. Max 20 words.",
    "A second nudge that tests their prediction/rule. Max 20 words.",
    "A third nudge from a different angle. Max 20 words."
  ]
}

Rules:
- The nudges should feel like dares, not homework. Slightly scary, deeply meaningful.
- Reference their specific essence energy and archetype.
- NEVER use em dashes. Use periods, commas, or restructure.`
  }

  const questLabel = context.questLabel || ''
  const questContext = questLabel ? `\n- Their life path: "${questLabel}"` : ''

  return `You are synthesizing a Category Statement for someone who just completed a deep self-discovery exercise.

They discovered:
- Childhood essence: ${context.stage1Energy || 'unknown'} - ${context.stage1Summary || ''}
- What shut it down: "${context.confirmedPrediction || ''}", installed at ${context.woundStage || 'unknown'} (${context.woundScene || ''})
- The rule they made: "${context.rule || ''}"
- Their protective pattern: ${context.protectivePattern || 'unknown'}
- Their nervous system response: ${context.nsLabel || 'unknown'}
- Their archetype: ${context.primaryArchetype || 'unknown'} + ${context.secondaryArchetype || 'unknown'}
- Their essence blend: ${context.essenceBlend || ''}
- Their lowest dimension: ${context.lowestDimension || 'unknown'}${questContext}

They then answered 5 category stems (spoken, raw, unfiltered):

${stemLines}

Synthesize a Category Statement that connects their essence to their category. This should feel like a revelation, not a business plan.

Also infer which industry their unique angle operates in, based on their path name and stem responses.

Return ONLY valid JSON:

{
  "categoryName": "2-4 words. The name of their category. Not a job title. A movement. E.g. 'Courage as Medicine', 'Play as Therapy', 'Movement as Freedom'. Something they would put on a flag.",
  "categoryStatement": "3-4 sentences in second person. First: connect their wound to the problem they see. Second: name the wrong assumption and why they see through it. Third: how their archetype essence solves it differently. Fourth: one sentence that makes them feel like they were MADE for this. Max 80 words total.",
  "connectionThread": "One sentence connecting their childhood essence to their category. E.g. 'The kid who could not stop moving became the person who teaches others that the body knows before the mind does.' Max 30 words.",
  "superProfile": "1-2 sentences describing who already spends time and money on this, based on the 5th stem response. Describe a vivid person, not a market segment. Use the user's own words. If they did not answer the 5th stem or gave no useful response, return null.",
  "suggestedNaics": ["Pick 1-2 NAICS sector codes that best match the INDUSTRY this person's unique angle operates in. Choose from: 11 (Agriculture), 23 (Construction), 51 (Information/Media), 52 (Finance), 53 (Real Estate), 54 (Professional Services), 56 (Admin/Support), 61 (Education), 62 (Health Care), 71 (Arts/Entertainment/Recreation), 72 (Accommodation/Food), 81 (Other Services). First code is the best match. E.g. if their path is about breathwork for corporate burnout, pick 62 (Health Care) not 71 (Arts). If their path is about teaching coding, pick 61 (Education) not 54 (Professional Services). Return the codes as strings."],
  "nudgeSuggestions": [
    "A specific action they could take this week based on their category and essence. Concrete, doable, slightly scary. Max 20 words.",
    "A second nudge from a different angle. Max 20 words.",
    "A third nudge from a different angle. Max 20 words."
  ]
}

Rules:
- The categoryName should feel like something they would put on a flag, not a LinkedIn headline.
- The categoryStatement should make them emotional. This is the moment it all clicks together.
- Use their actual words from ALL stages wherever possible.
- The nudgeSuggestions should feel like dares, not homework. Slightly scary, deeply meaningful.
- The connectionThread should read like a movie tagline about their life.
- The superProfile should describe a vivid person, not a market segment. Use the user's own words from stem 5. If they said nothing useful for stem 5, return null.
- For suggestedNaics, think about WHO PAYS for the problem this person is solving, not what the activity looks like. A yoga teacher solving back pain for office workers is Health Care (62), not Arts (71). A content creator making finance education is Education (61), not Information (51).
- NEVER use em dashes. Use periods, commas, or restructure the sentence instead.`
}

function buildStage6Prompt(transcripts: any[], funActivities: any[]): string {
  const activityList = funActivities.map((a: any, i: number) =>
    `${i + 1}. [${a.id}] ${a.label}`
  ).join('\n')

  const responseText = transcripts.map((t, i) => {
    const batchStart = i * 10 + 1
    const batchEnd = Math.min((i + 1) * 10, funActivities.length)
    return `--- Round ${i + 1} (activities ${batchStart}-${batchEnd}) ---\n${t.transcript || '(no response)'}`
  }).join('\n\n')

  return `The participant was shown their "fun" activities and said "yes" (could get paid) or "no" (just passion) for each. The transcript is split by recording round.

FUN ACTIVITIES (in order shown, with IDs in brackets):
${activityList}

TRANSCRIPT:
${responseText}

Map each response. "Yes", "yeah", "definitely", "maybe" = PATH (could get paid). "No", "nah", "just for fun" = PASSION (not paid).

Return ONLY valid JSON. Use the EXACT id from the brackets above:
{
  "path": [{ "id": "exp-teaching", "label": "Teaching / facilitating a workshop" }, ...],
  "passion": [{ "id": "exp-surfing", "label": "Surfing" }, ...]
}`
}

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders })
  }

  try {
    const body = await req.json()
    const { stage, transcripts } = body

    // Input validation
    if (!Array.isArray(transcripts) || transcripts.length > 50) {
      return new Response(
        JSON.stringify({ error: 'Invalid transcripts: must be an array of max 50 items' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }
    if (![1, 2, 3, 4, 5, 6, 7].includes(stage)) {
      return new Response(
        JSON.stringify({ error: 'Invalid stage: must be 1, 2, 3, 4, 5, 6, or 7' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }
    // Sanitize string inputs (prevent prompt injection of objects/arrays)
    const selectedExpression = typeof body.selectedExpression === 'string' ? body.selectedExpression.slice(0, 200) : ''
    const confirmedPrediction = typeof body.confirmedPrediction === 'string' ? body.confirmedPrediction.slice(0, 200) : ''

    let prompt: string
    switch (stage) {
      case 1:
        prompt = buildStage1Prompt(transcripts)
        break
      case 2:
        prompt = buildStage2Prompt(transcripts, selectedExpression || '', confirmedPrediction || '')
        break
      case 3:
        prompt = buildStage3Prompt(transcripts)
        break
      case 4: {
        const s1m = typeof body.stage1Mirror === 'string' ? body.stage1Mirror.slice(0, 500) : ''
        const ws = typeof body.woundScene === 'string' ? body.woundScene.slice(0, 100) : ''
        const nl = typeof body.nsLabel === 'string' ? body.nsLabel.slice(0, 50) : ''
        const ld = typeof body.lowestDimension === 'string' ? body.lowestDimension.slice(0, 50) : ''
        prompt = buildStage4Prompt(transcripts, {
          selectedExpression: selectedExpression || '',
          confirmedPrediction: confirmedPrediction || '',
          stage1Mirror: s1m,
          woundScene: ws,
          nsLabel: nl,
          lowestDimension: ld,
        })
        break
      }
      case 5: {
        const activities = Array.isArray(body.activities) ? body.activities : []
        prompt = buildStage5Prompt(transcripts, activities)
        break
      }
      case 6: {
        const funActivities = Array.isArray(body.funActivities) ? body.funActivities : []
        prompt = buildStage6Prompt(transcripts, funActivities)
        break
      }
      case 7: {
        prompt = buildStage7Prompt(transcripts, body)
        break
      }
      default:
        return new Response(
          JSON.stringify({ error: `Invalid stage: ${stage}` }),
          { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        )
    }

    const message = await client.messages.create({
      model: 'claude-haiku-4-5-20251001', // Sonnet 4 unavailable, using Haiku for all stages
      max_tokens: (stage === 4 || stage === 7) ? 1500 : 1024,
      messages: [{ role: 'user', content: prompt }],
    })

    const text = message.content[0]?.type === 'text' ? message.content[0].text : '{}'
    // Extract JSON — handle potential markdown code block wrapping
    const jsonMatch = text.match(/\{[\s\S]*\}/)
    if (!jsonMatch) {
      console.error('No JSON found in response:', text)
      return new Response(
        JSON.stringify({ error: 'AI did not return valid JSON', raw: text }),
        { status: 502, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    const result = JSON.parse(jsonMatch[0])
    return new Response(
      JSON.stringify(result),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    )
  } catch (err) {
    console.error('Process-stems error:', err)
    return new Response(
      JSON.stringify({ error: 'Processing failed', detail: String(err) }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    )
  }
})

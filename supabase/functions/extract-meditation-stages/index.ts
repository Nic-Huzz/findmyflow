/**
 * Edge Function: extract-meditation-stages
 * Extracts structured game data from meditation transcript stages.
 * Called 3 times in parallel with call='A', 'B', or 'C'.
 *
 * Call A: Stages 10-12 (ambition, identity, beliefs)
 * Call B: Stages 13-15 (daily routine, people, loss)
 * Call C: Stages 16-18 (healing gap, projection, education)
 */
import { serve } from 'https://deno.land/std@0.168.0/http/server.ts'
import Anthropic from 'npm:@anthropic-ai/sdk@0.39.0'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

const client = new Anthropic()

function buildCallAPrompt(stages: any, context: any): string {
  const s10 = stages['10'] || '(no transcript for this stage)'
  const s11 = stages['11'] || '(no transcript for this stage)'
  const s12 = stages['12'] || '(no transcript for this stage)'

  return `You are extracting structured data from a guided meditation transcript. The participant was future-pacing their ideal life on a specific path.

CONTEXT:
- Their life path: "${context.questLabel || 'unknown'}"
- Their archetype: ${context.primaryArchetype || 'unknown'}
- Their protective voice: ${context.protectiveVoice || 'unknown'}

STAGE 10 — SET THE AMBITION:
${s10}

STAGE 11 — IDENTITY FUTURE PACING + "I AM" DECLARATION:
${s11}

STAGE 12 — BELIEFS:
${s12}

Extract the following. Use the participant's own words wherever possible.

Return ONLY valid JSON:

{
  "bigAmbition": "One sentence capturing the biggest version of this path, in their own words. Max 30 words.",
  "identityItems": [
    "Specific items they described: clothing, jewellery, style, physical presentation. Each as a short phrase."
  ],
  "iAmDeclaration": "Their 'I am...' statement, verbatim or as close as possible. Must start with 'I am'.",
  "futureBeliefs": [
    {
      "belief": "A specific belief about themselves or the world in this future state",
      "domain": "self | world | journey"
    }
  ]
}

Rules:
- bigAmbition should be vivid and specific, not generic. Use their actual spoken words.
- identityItems should be concrete, tangible things (not abstract qualities).
- If they said multiple "I am" statements, pick the most powerful one.
- Extract 2-5 future beliefs. These will be compared against current beliefs in Call C.
- NEVER use em dashes. Use periods, commas, or restructure.`
}

function buildCallBPrompt(stages: any, context: any): string {
  const s13 = stages['13'] || '(no transcript for this stage)'
  const s14 = stages['14'] || '(no transcript for this stage)'
  const s15 = stages['15'] || '(no transcript for this stage)'

  return `You are extracting structured data from a guided meditation transcript. The participant described their ordinary day, social map, and losses on their path.

CONTEXT:
- Their life path: "${context.questLabel || 'unknown'}"
- Their archetype: ${context.primaryArchetype || 'unknown'}

STAGE 13 — AN ORDINARY DAY:
${s13}

STAGE 14 — OTHER PEOPLE:
${s14}

STAGE 15 — THE LOSS:
${s15}

Extract the following. Use the participant's own words wherever possible.

Return ONLY valid JSON:

{
  "dailyActivities": [
    "Specific activities they described doing in an ordinary day on this path. Each as a short phrase."
  ],
  "dailyBoundaries": [
    "Things they said no to or stopped doing. Each as a short phrase."
  ],
  "supportList": [
    {
      "person": "Name or role (e.g. 'my partner', 'Sarah')",
      "relationship": "How they see the participant (e.g. 'already believes in me')"
    }
  ],
  "threatList": [
    {
      "person": "Name or role",
      "reaction": "What this person would say or do (e.g. 'would tell me to get a real job')"
    }
  ],
  "lossItems": [
    "Things they would stop doing or no longer be known for. Each as a short phrase."
  ],
  "identityReleases": [
    "Identities or labels they would let go of. Each as a short phrase."
  ],
  "ghostGemSeeds": [
    {
      "label": "A specific experience described in their ordinary day that could become a delivered experience (gem). Max 10 words.",
      "trunkTags": ["master_it"]
    }
  ]
}

Rules:
- dailyActivities should be specific and actionable, not vague.
- threatList people become outside locks on milestones.
- lossItems and identityReleases become inside lock grief items.
- ghostGemSeeds are real experiences from their described day that map to monopoly moves.
- Extract 2-5 ghost gem seeds from the daily routine.
- NEVER use em dashes. Use periods, commas, or restructure.`
}

function buildCallCPrompt(stages: any, context: any): string {
  const s16 = stages['16'] || '(no transcript for this stage)'
  const s17 = stages['17'] || '(no transcript for this stage)'
  const s18 = stages['18'] || '(no transcript for this stage)'

  const futureBeliefs = context.futureBeliefs || []
  const beliefContext = futureBeliefs.length > 0
    ? `\nFUTURE BELIEFS (from Stage 12, Call A):\n${futureBeliefs.map((b: any, i: number) => `${i + 1}. "${b.belief}" (${b.domain})`).join('\n')}`
    : ''

  return `You are extracting structured data from a guided meditation transcript. The participant explored their healing gaps, projected reactions, and education needs.
${beliefContext}

CONTEXT:
- Their life path: "${context.questLabel || 'unknown'}"
- Their protective voice: ${context.protectiveVoice || 'unknown'}
- Their wound prediction: "${context.confirmedPrediction || ''}"

STAGE 16 — HEALING GAP + ORIGIN TRACING:
${s16}

STAGE 17 — PROJECTION:
${s17}

STAGE 18 — EDUCATION + MAKING:
${s18}

Extract the following. Use the participant's own words wherever possible.

Return ONLY valid JSON:

{
  "currentBeliefs": [
    {
      "belief": "What they believe NOW (contrasted with future belief)",
      "futureBelief": "The corresponding future belief",
      "gap": "high | medium | low"
    }
  ],
  "originEvents": [
    {
      "who": "Person involved in the origin event",
      "what": "What happened",
      "when": "Approximate age or life period",
      "protectiveRule": "The rule they made (e.g. 'To stay safe, I stopped...')",
      "rewireStatement": "What is true now that was not true then"
    }
  ],
  "projectedReactions": [
    {
      "person": "Name or role",
      "reaction": "What they would say",
      "tone": "supportive | surprised | resistant | hostile"
    }
  ],
  "educationGaps": [
    "Things they would know in that future that they do not know now. Each as a short phrase."
  ],
  "toolsGaps": [
    "Tools or skills they would have in that future that they do not have now. Each as a short phrase."
  ],
  "insideLocks": [
    {
      "beliefText": "The specific belief blocking progress, in their words",
      "protectiveVoice": "The protective voice identified in context above",
      "matrixCode": "visibility_risk | safety_sameness | emotions_unsafe | worth_productivity | success_status",
      "milestone": "be_it | live_there | master_it | get_paid"
    }
  ]
}

Rules:
- currentBeliefs should be directly contrasted with the future beliefs provided.
- originEvents come from the healing gap deep dig (stage 16). Extract up to 3.
- insideLocks map beliefs to specific milestones. Use the matrix code that best matches the belief content:
  - visibility_risk: beliefs about being seen/judged -> Be It
  - safety_sameness: beliefs about change being dangerous -> Live There
  - emotions_unsafe: beliefs about feeling being dangerous -> Master It
  - worth_productivity: beliefs about needing to be useful -> Get Paid
  - success_status: beliefs about success meaning validation -> overall
- educationGaps and toolsGaps feed Learning and Tools lists across all milestones.
- NEVER use em dashes. Use periods, commas, or restructure.`
}

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders })
  }

  try {
    const body = await req.json()
    const { call, stages, context } = body

    if (!['A', 'B', 'C'].includes(call)) {
      return new Response(
        JSON.stringify({ error: "call must be 'A', 'B', or 'C'" }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    if (!stages || typeof stages !== 'object') {
      return new Response(
        JSON.stringify({ error: 'stages object is required (map of stage number to text)' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    let prompt: string
    switch (call) {
      case 'A':
        prompt = buildCallAPrompt(stages, context || {})
        break
      case 'B':
        prompt = buildCallBPrompt(stages, context || {})
        break
      case 'C':
        prompt = buildCallCPrompt(stages, context || {})
        break
      default:
        throw new Error('Invalid call')
    }

    const message = await client.messages.create({
      model: 'claude-haiku-4-5-20251001',
      max_tokens: 2048,
      messages: [{ role: 'user', content: prompt }],
    })

    const text = message.content[0]?.type === 'text' ? message.content[0].text : '{}'
    const jsonMatch = text.match(/\{[\s\S]*\}/)
    if (!jsonMatch) {
      return new Response(
        JSON.stringify({ error: 'AI did not return valid JSON', raw: text }),
        { status: 502, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    const result = JSON.parse(jsonMatch[0])
    return new Response(
      JSON.stringify({ call, ...result }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    )
  } catch (err) {
    console.error('Extract meditation error:', err)
    return new Response(
      JSON.stringify({ error: 'Extraction failed', detail: String(err) }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    )
  }
})

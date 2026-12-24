/**
 * Edge Function: split-meditation-transcript
 * Takes a full meditation transcript and splits it into 9 stages (10-18)
 * using Claude to identify facilitator verbal transitions.
 *
 * Pipeline: regex pre-pass for high-confidence boundaries, then Claude for the rest.
 */
import { serve } from 'https://deno.land/std@0.168.0/http/server.ts'
import Anthropic from 'npm:@anthropic-ai/sdk@0.39.0'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

const client = new Anthropic()

const STAGE_DEFINITIONS = [
  { stage: 10, name: 'Set the Ambition', anchors: ['picture the biggest version', 'biggest version of this path', 'say it in one sentence', 'the life fully lived'] },
  { stage: 11, name: 'Identity Future Pacing', anchors: ['what are you wearing', 'jewellery', 'your style', 'how do you carry yourself', 'I am'] },
  { stage: 12, name: 'Beliefs', anchors: ['what do you believe about yourself', 'about the world', 'how you got here'] },
  { stage: 13, name: 'An Ordinary Day', anchors: ['walk through a day', 'wake up', 'what do you do first', 'what do you say no to'] },
  { stage: 14, name: 'Other People', anchors: ['who already sees you', 'who would be surprised', 'who would try to talk you out'] },
  { stage: 15, name: 'The Loss', anchors: ['what do you stop doing', 'no longer known for', 'identity do you let go'] },
  { stage: 16, name: 'Healing Gap', anchors: ['what do you believe about those things today', 'when did you first learn', 'wasn\'t safe'] },
  { stage: 17, name: 'Projection', anchors: ['if you achieved this tomorrow', 'what would your friends say', 'your family', 'your partner'] },
  { stage: 18, name: 'Education and Making', anchors: ['what do you know that you don\'t know now', 'what skills have you built', 'what tools'] },
]

/**
 * Regex pre-pass: find high-confidence stage boundaries from anchor phrases.
 * Returns a map of stage number to line number.
 */
function regexPrePass(lines: string[]): Map<number, number> {
  const boundaries = new Map<number, number>()

  for (let i = 0; i < lines.length; i++) {
    const lower = lines[i].toLowerCase()
    for (const def of STAGE_DEFINITIONS) {
      if (boundaries.has(def.stage)) continue // already found
      const matchCount = def.anchors.filter(a => lower.includes(a.toLowerCase())).length
      if (matchCount >= 1) {
        boundaries.set(def.stage, i)
        break
      }
    }
  }

  return boundaries
}

function buildSplitPrompt(transcript: string, regexHints: Map<number, number>): string {
  const stageList = STAGE_DEFINITIONS.map(d => {
    const hint = regexHints.has(d.stage) ? ` (regex hint: near line ${regexHints.get(d.stage)})` : ''
    return `  ${d.stage}. "${d.name}" - anchor phrases: ${d.anchors.map(a => `"${a}"`).join(', ')}${hint}`
  }).join('\n')

  return `You are splitting a meditation transcript into 9 stages. The transcript is from a guided meditation where a facilitator (speaker 0 or the voice introducing each section) transitions between stages using verbal cues.

STAGE DEFINITIONS (in order):
${stageList}

TRANSCRIPT (numbered lines):
${transcript}

Identify where each stage starts. The facilitator's verbal transition (anchor phrase or close variant) marks the beginning of each stage. Everything after that anchor until the next stage's anchor belongs to that stage.

Return ONLY valid JSON, no markdown:

{
  "stages": [
    {
      "stage": 10,
      "stageName": "Set the Ambition",
      "startLine": 1,
      "endLine": 15,
      "facilitatorCue": "QUOTE the exact line from the transcript where you see the transition",
      "text": "Full text of this stage's portion of the transcript"
    }
  ]
}

Rules:
- Quote verbatim text with line numbers when identifying boundaries. Do NOT invent anchor phrases.
- Stages must be in order (10 through 18). If a stage boundary is unclear, use your best judgment based on content.
- Every line of the transcript must belong to exactly one stage.
- If you cannot find a clear boundary between two stages, merge the ambiguous region into the earlier stage.
- The facilitatorCue must be an EXACT quote from the transcript, not a paraphrase.`
}

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders })
  }

  try {
    const body = await req.json()
    const { transcript } = body

    if (!transcript || typeof transcript !== 'string') {
      return new Response(
        JSON.stringify({ error: 'transcript (string) is required' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    // Number the lines for precise referencing
    const lines = transcript.split('\n')
    const numberedTranscript = lines.map((line, i) => `[${i + 1}] ${line}`).join('\n')

    // Regex pre-pass
    const regexHints = regexPrePass(lines)

    // If regex found all 9 boundaries, use them directly (skip LLM)
    if (regexHints.size === 9) {
      const sortedStages = [...regexHints.entries()].sort((a, b) => a[0] - b[0])
      const stages = sortedStages.map((entry, idx) => {
        const [stage, startLine] = entry
        const endLine = idx < sortedStages.length - 1
          ? sortedStages[idx + 1][1] - 1
          : lines.length - 1
        const def = STAGE_DEFINITIONS.find(d => d.stage === stage)!
        return {
          stage,
          stageName: def.name,
          startLine: startLine + 1,
          endLine: endLine + 1,
          facilitatorCue: lines[startLine],
          text: lines.slice(startLine, endLine + 1).join('\n'),
        }
      })

      return new Response(
        JSON.stringify({ stages, method: 'regex' }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    // Claude split — needs high max_tokens because response includes full stage text
    const prompt = buildSplitPrompt(numberedTranscript, regexHints)
    const message = await client.messages.create({
      model: 'claude-haiku-4-5-20251001',
      max_tokens: 16384,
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
      JSON.stringify({ ...result, method: 'claude' }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    )
  } catch (err) {
    console.error('Split transcript error:', err)
    return new Response(
      JSON.stringify({ error: 'Splitting failed', detail: String(err) }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    )
  }
})

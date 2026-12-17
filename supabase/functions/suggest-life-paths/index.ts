import { serve } from 'https://deno.land/std@0.168.0/http/server.ts'

const ANTHROPIC_API_KEY = Deno.env.get('ANTHROPIC_API_KEY')

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

function buildExperienceLines(domeProfile: any): string {
  const lines: string[] = []

  if (!domeProfile?.selected?.length) return ''

  const first = domeProfile.selected[0]
  if (typeof first === 'string') {
    lines.push(`SELECTED EXPERIENCES:\n${domeProfile.selected.map((s: string) => `- ${s}`).join('\n')}`)
  } else {
    const enrichedLines: string[] = []
    for (const item of domeProfile.selected) {
      let line = `- ${item.label}`
      if (item.formats?.length) {
        line += ` (specifically: ${item.formats.join(', ')})`
      }
      if (item.vectors?.length) {
        const vectorLabels: Record<string, string> = {
          do_it: 'wants to DO this personally (they are the performer, practitioner, or creator)',
          facilitate_it: 'wants to ORGANISE this (they put on the event, hire practitioners, manage it)',
          build_around: 'wants to BUILD around it (platform, brand, space, content)',
        }
        const nonHobby = item.vectors.filter((v: string) => v !== 'hobby')
        if (nonHobby.length) {
          line += ` → ${nonHobby.map((v: string) => vectorLabels[v] || v).join(' + ')}`
        }
      }
      enrichedLines.push(line)
    }
    lines.push(`SELECTED EXPERIENCES (what makes this person come alive, with their preferred career role):\n${enrichedLines.join('\n')}`)
  }

  if (domeProfile.essence) {
    lines.push(`Essence archetype: ${domeProfile.essence}`)
  }

  return lines.join('\n\n')
}

async function callAI(prompt: string): Promise<any> {
  const response = await fetch('https://api.anthropic.com/v1/messages', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-api-key': ANTHROPIC_API_KEY!,
      'anthropic-version': '2023-06-01',
    },
    body: JSON.stringify({
      model: 'claude-haiku-4-5-20251001',
      max_tokens: 2000,
      temperature: 0.3,
      messages: [{ role: 'user', content: prompt }],
    }),
  })

  if (!response.ok) {
    const errText = await response.text()
    throw new Error(`Anthropic error: ${response.status} ${errText}`)
  }

  const aiData = await response.json()
  const text = aiData.content?.[0]?.text || ''
  const jsonMatch = text.match(/\{[\s\S]*\}/)
  if (!jsonMatch) throw new Error('No JSON in AI response')
  return JSON.parse(jsonMatch[0])
}

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders })
  }

  try {
    const body = await req.json()
    const { domeProfile, mode, selectedProjects } = body

    // ── MODE: CLUSTER (4+ selected projects → 2-3 paths with projects) ──
    if (mode === 'cluster') {
      if (!selectedProjects?.length || selectedProjects.length < 2) {
        throw new Error('Cluster requires 2+ selected projects')
      }

      const experienceData = buildExperienceLines(domeProfile)

      const projectsList = selectedProjects.map((p: any, i: number) =>
        `${i + 1}. "${p.name}" — ${p.description} (draws from: ${p.draws_from})`
      ).join('\n')

      const clusterPrompt = `A person was shown project ideas based on their experience data. They selected ${selectedProjects.length} projects they want to pursue. Your job is to group these into 2-3 distinct life paths.

ORIGINAL EXPERIENCE DATA:
${experienceData}

SELECTED PROJECTS:
${projectsList}

INSTRUCTIONS:
Step 1: Identify the distinct DOMAINS in these projects. A domain is a world/industry/context (e.g., "dance events" is different from "teaching workshops" which is different from "healing retreats"). Two projects in the same domain at different scales (silent disco vs festival) belong together.

Step 2: Group projects by domain. Each domain becomes one life path. Projects within the same domain become projects under that path.

Step 3: Name each life path with a clear, simple label that describes the direction.

RULES:
- Output 1-3 life paths. Each path contains 1+ projects from the selected list. If all projects belong to the same domain, output 1 path.
- Every selected project must appear in exactly one path. Don't drop any.
- Path names should be broad enough to contain their projects but specific enough to be meaningful. "Dance Events" not "Experiences."
- Keep path descriptions to 1 sentence: the direction this path represents.
- Plain language a 12-year-old would understand.
- NEVER use em dashes.

Respond ONLY as JSON:
{"paths": [{"name": "...", "description": "one sentence direction", "projects": [{"name": "project name from the list", "description": "original description"}]}]}`

      const parsed = await callAI(clusterPrompt)

      return new Response(JSON.stringify(parsed), {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      })
    }

    // ── MODE: REFINE (chosen paths + format enrichment → sharper paths) ──
    if (mode === 'refine') {
      if (!selectedProjects?.length) {
        throw new Error('Refine requires selected projects')
      }

      const contextLine = domeProfile?.context
        ? `\nContext: ${domeProfile.context}\n`
        : ''

      // Build per-path data with format details
      const pathBlocks = selectedProjects.map((p: any, i: number) => {
        let block = `PATH ${i + 1}: "${p.name}"\nDescription: ${p.description}`
        if (p.perPathFormats?.length) {
          const fmtLines = p.perPathFormats.map((f: any) =>
            f.formats?.length
              ? `  - ${f.label} (specifically: ${f.formats.join(', ')})`
              : `  - ${f.label}`
          ).join('\n')
          block += `\nActivities and format preferences:\n${fmtLines}`
        } else {
          block += `\nActivities: ${p.draws_from || 'unknown'}`
        }
        return block
      }).join('\n\n')

      const refinePrompt = `A person picked life path ideas they want to pursue. For each path, they told us WHICH SPECIFIC FORMATS of each activity they prefer. Your job is to rewrite each path to be more specific and personal based on their format choices.
${contextLine}
${pathBlocks}

YOUR TASK: Rewrite each path. Make it more specific based on the format data shown under each path. If they said they love "sourdough" specifically (not just "cooking"), the path name and description should reference sourdough. If they picked "Latin night" dancing, say "Latin dance" not just "dance."

RULES:
1. Keep the same number of paths. One output path per input path.
2. Use the FORMAT PREFERENCES to sharpen names and descriptions. This is the whole point. Generic names when format data exists = failure.
3. If a path's activities have no format data, keep it as-is but tighten the description.
4. Keep descriptions to 1-2 sentences.
5. Plain language a 12-year-old would understand.
6. NEVER use em dashes. Use commas, full stops, or rephrase.
7. BANNED phrases: "nervous system journey", "curated experience", "transformational space", "holding space", "intentional community".
8. Write like a friend, not a wellness brochure.

Respond ONLY as JSON:
{"projects": [{"name": "...", "description": "...", "draws_from": "which experiences and formats this combines"}]}`

      const parsed = await callAI(refinePrompt)

      return new Response(JSON.stringify(parsed), {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      })
    }

    // ── MODE: MINI_ANALYSIS (Experience Game end screen — 2-4 path directions) ──
    if (mode === 'mini_analysis') {
      if (!domeProfile?.selected?.length) {
        throw new Error('Mini analysis requires selected experiences')
      }

      const experienceList = domeProfile.selected
        .map((s: any) => typeof s === 'string' ? s : s.label)
        .join(', ')

      const essenceLine = domeProfile.essence
        ? `\nTheir essence archetype is "${domeProfile.essence}" (this shapes their energy/style, not what they do).`
        : ''

      const contextLine = domeProfile.context
        ? `\nContext: ${domeProfile.context}`
        : ''

      const miniPrompt = `A person just finished mapping their life experiences. These are the ones that make them feel most alive:

${experienceList}${essenceLine}${contextLine}

YOUR TASK: Look at these experiences as a whole and identify 2-4 distinct LIFE PATH DIRECTIONS this person could explore. A life path is a broad direction, not a specific project. Think "Movement & Wellness" or "Creative Technology" or "Teaching & Facilitation", not "Run a yoga studio."

For each path, name it and write one sentence explaining what this direction looks like in practice. Then list which of their experiences feed into it.

End with one sentence about the PATTERN you see across all their experiences. What connects everything? This should feel like "oh wow, someone finally sees me."

RULES:
1. ONLY reference experiences from the list above. Never invent interests.
2. Some experiences may appear in multiple paths. That's fine.
3. Path names should be plain language a 12-year-old would understand.
4. Write like a friend, not a career counsellor.
5. The pattern sentence should be specific to THIS person, not generic motivation advice.
6. NEVER use em dashes. Use commas, full stops, or rephrase.
7. BANNED phrases: "nervous system journey", "curated experience", "transformational space", "holding space", "intentional community", "holistic approach".

Respond ONLY as JSON:
{"paths": [{"name": "...", "description": "one sentence", "experiences": ["experience name", ...]}], "pattern": "one sentence about what connects everything"}`

      const parsed = await callAI(miniPrompt)

      return new Response(JSON.stringify(parsed), {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      })
    }

    // ── MODE: SUGGEST (default — generate project ideas) ──
    if (!domeProfile?.selected?.length) {
      throw new Error('Need selected dome experiences to suggest projects')
    }

    const dataSection = buildExperienceLines(domeProfile)

    const suggestContextLine = domeProfile.context
      ? `\nContext: ${domeProfile.context}\n`
      : ''

    const prompt = `A person has completed an experience mapping exercise. They ticked real-world experiences they've done, rated each with their nervous system response, then selected the ones that make them come ALIVE. For each selected experience, they chose specific formats they love and whether they want to DO it, FACILITATE it, or BUILD around it.

This is the ONLY data you have. Do not invent experiences, modalities, or interests not listed below.

${dataSection}${suggestContextLine}

YOUR TASK: Suggest 5-7 exciting project ideas this person could start pursuing. Each project is a concrete thing they could do or build, like "Silent Disco Events" or "Breathwork Retreats" or "Dance Workshop Series." Think big but specific.

RULES:
1. ONLY use the selected experiences listed above. Never reference activities not in the data.
2. RESPECT THE CAREER VECTOR. This is non-negotiable:
   - DO = they ARE the practitioner, performer, or creator. They do the thing with their own hands/voice/body.
   - ORGANISE = they put on the event, manage logistics, hire practitioners. They don't perform, they produce.
   - BUILD = they create platforms, brands, spaces, or content around it.
   - NEVER cross vectors. A DO person doesn't want to organise. An ORGANISE person doesn't want to perform.
3. If specific formats are listed (e.g. "specifically: silent disco, morning dance"), reference those formats in the project name, not the generic experience.
4. Each project should combine 1-3 selected experiences. Some projects can draw from just one experience if that experience is specific enough.
5. The essence archetype shapes HOW they'd approach it (their energy/style), not WHAT they do.
6. Name projects in plain language a 12-year-old would understand. Say what the project IS.
   GOOD: "Silent Disco Events", "Breathwork Retreat Series", "Public Speaking Workshops"
   BAD: "The Possibility Lab", "Consciousness Architecture Studio"
7. Focus on DOING things, not owning things. "Run retreats" not "Own a retreat center."
8. Keep descriptions to 1-2 sentences: what this project looks like in practice.
9. Include a mix: some obvious, some stretchy, one wild card (label it). The wild card must still draw from selected experiences, just combined in an unexpected way.
10. Write like a friend explaining the project, not a wellness brochure.
11. NEVER use em dashes. Use commas, full stops, or rephrase.
12. BANNED phrases: "nervous system journey", "curated experience", "transformational space", "holding space", "intentional community".
13. The "experiences" array MUST contain the exact label strings from the SELECTED EXPERIENCES list above. Copy them character-for-character. This is used for machine matching.

Respond ONLY as JSON:
{"projects": [{"name": "...", "description": "...", "draws_from": "human-readable summary of which experiences this combines", "experiences": ["exact label 1 from the list above", "exact label 2"]}]}`

    const parsed = await callAI(prompt)

    return new Response(JSON.stringify(parsed), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    })
  } catch (err) {
    console.error('suggest-life-paths error:', err)
    return new Response(JSON.stringify({ error: err instanceof Error ? err.message : String(err), projects: [], paths: [] }), {
      status: 400,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    })
  }
})

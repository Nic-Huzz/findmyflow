#!/usr/bin/env node
/**
 * Phase 3 check: verify every EXPERIENCE node ID and sub-node ID used in
 * code or present in the DB columns listed in Section 5 of the agent brief
 * is either (a) in taxonomy.json or (b) accounted for in the change CSVs.
 *
 * Scope: user-facing experience nodes only. The Rule Break Tree innovation
 * nodes (pruned/infrastructure) are NOT part of the taxonomy — they live in
 * ruleBreakTreeData.js and are excluded from this check.
 *
 * Run: node scripts/check-taxonomy-coverage.cjs
 * Exit 0 = all accounted for.  Exit 1 = gaps found.
 */

const fs = require('fs')

// ── Load taxonomy.json ──
const tax = JSON.parse(fs.readFileSync('src/data/taxonomy.json', 'utf8'))
const taxNodeIds = new Set(tax.nodes.map(n => n.id))
const taxSubNodeIds = new Set(tax.sub_nodes.map(s => s.id))

// ── Load change CSVs ──
function parseCsv(filePath) {
  const lines = fs.readFileSync(filePath, 'utf8').split('\n').filter(l => l.trim())
  const headers = lines[0].split(',')
  return lines.slice(1).map(line => {
    const values = []
    let current = ''
    let inQuotes = false
    for (const ch of line) {
      if (ch === '"') { inQuotes = !inQuotes; continue }
      if (ch === ',' && !inQuotes) { values.push(current); current = ''; continue }
      current += ch
    }
    values.push(current)
    const obj = {}
    headers.forEach((h, i) => { obj[h.trim()] = (values[i] || '').trim() })
    return obj
  })
}

const nodeChanges = parseCsv('docs/taxonomy-handoff/node-changes.csv')
const subNodeChanges = parseCsv('docs/taxonomy-handoff/subnode-changes.csv')

const nodeChangeIds = new Set(nodeChanges.map(r => r.node_id).filter(Boolean))
const subNodeChangeIds = new Set(subNodeChanges.map(r => r.sub_node_id).filter(Boolean))

// Combined "known" = in taxonomy OR in change files
const knownNodeIds = new Set([...taxNodeIds, ...nodeChangeIds])
const knownSubNodeIds = new Set([...taxSubNodeIds, ...subNodeChangeIds])

// ── Collect user-facing experience IDs from code ──

const codeNodeIds = new Set()
const codeSubNodeIds = new Set()

// --- Source 1: experienceDomeConfig.js — CORE_NODE_IDS only ---
// These are the nodes users pick in onboarding. Extract carefully.
const configSrc = fs.readFileSync('src/lib/experienceDomeConfig.js', 'utf8')

// Extract CORE_NODE_IDS block
const coreBlock = configSrc.match(/const CORE_NODE_IDS = new Set\(\[([\s\S]*?)\]\)/)?.[1] || ''
for (const m of coreBlock.matchAll(/'([a-z][a-z0-9-]+)'/g)) {
  if (m[1].length > 4) codeNodeIds.add(m[1]) // skip stray short matches
}

// Extract VIRTUAL_EXPERIENCE_NODES IDs
const virtualBlock = configSrc.match(/VIRTUAL_EXPERIENCE_NODES = \[([\s\S]*?)\n\]/)?.[1] || ''
for (const m of virtualBlock.matchAll(/id:\s*'([^']+)'/g)) codeNodeIds.add(m[1])

// --- Source 2: voiceStems.js — EXPERIENCE_ACTIVITIES only ---
const stemsSrc = fs.readFileSync('src/data/voiceStems.js', 'utf8')
const actBlock = stemsSrc.match(/EXPERIENCE_ACTIVITIES\s*=\s*\[([\s\S]*?)\n\]/)?.[1] || ''
for (const m of actBlock.matchAll(/id:\s*'([^']+)'/g)) codeNodeIds.add(m[1])

// --- Source 3: experienceDomeSubNodes.js — parent keys + fmt-* IDs ---
const subNodesSrc = fs.readFileSync('src/data/experienceDomeSubNodes.js', 'utf8')
for (const m of subNodesSrc.matchAll(/^\s*'([^']+)':\s*\[/gm)) codeNodeIds.add(m[1])
for (const m of subNodesSrc.matchAll(/id:\s*'(fmt-[^']+)'/g)) codeSubNodeIds.add(m[1])

// --- Source 4: experience_career_bridge.json (optional — may not exist yet) ---
if (fs.existsSync('src/data/experience_career_bridge.json')) {
  const bridge = JSON.parse(fs.readFileSync('src/data/experience_career_bridge.json', 'utf8'))
  Object.keys(bridge).filter(k => !k.startsWith('_')).forEach(id => codeNodeIds.add(id))
} else {
  console.log('NOTE: src/data/experience_career_bridge.json not found, skipping')
}

// --- Source 5: economicCrosswalk.json (optional) ---
if (fs.existsSync('src/data/economicCrosswalk.json')) {
  const crosswalk = JSON.parse(fs.readFileSync('src/data/economicCrosswalk.json', 'utf8'))
  crosswalk.nodes.forEach(n => codeNodeIds.add(n.dome_id))
} else {
  console.log('NOTE: src/data/economicCrosswalk.json not found, skipping')
}

// --- Source 6: dome_ai_remote_scores.json (optional) ---
if (fs.existsSync('src/data/dome_ai_remote_scores.json')) {
  const aiScores = JSON.parse(fs.readFileSync('src/data/dome_ai_remote_scores.json', 'utf8'))
  aiScores.forEach(s => { if (s.dome_id) codeNodeIds.add(s.dome_id) })
} else {
  console.log('NOTE: src/data/dome_ai_remote_scores.json not found, skipping')
}

// --- Source 7: tier1Challenges.js ---
const tier1Src = fs.readFileSync('src/data/tier1Challenges.js', 'utf8')
for (const m of tier1Src.matchAll(/'(exp-[^']+)'/g)) codeNodeIds.add(m[1])

// ── Check coverage ──
const errors = []
const warnings = []

// Node IDs in code but not known
const unknownNodes = []
for (const id of codeNodeIds) {
  if (!knownNodeIds.has(id)) unknownNodes.push(id)
}

// Sub-node IDs in code but not known
const unknownSubNodes = []
for (const id of codeSubNodeIds) {
  if (!knownSubNodeIds.has(id)) unknownSubNodes.push(id)
}

// Taxonomy nodes not yet in code (new nodes to add in Phase 4)
const taxOnlyNodes = [...taxNodeIds].filter(id => !codeNodeIds.has(id)).sort()

// Taxonomy sub-nodes not yet in code (new sub-nodes to add in Phase 5)
const taxOnlySubNodes = [...taxSubNodeIds].filter(id => !codeSubNodeIds.has(id)).sort()

// Removed nodes that are still in code (need cleanup in later phases)
const removedStillInCode = []
nodeChanges.filter(r => r.action.startsWith('removed')).forEach(r => {
  if (codeNodeIds.has(r.node_id)) removedStillInCode.push({ id: r.node_id, action: r.action, target: r.target_ids })
})

// ── Report ──
console.log('=== Taxonomy Coverage Check ===\n')
console.log(`Code experience node IDs: ${codeNodeIds.size}`)
console.log(`Code sub-node IDs (fmt-*): ${codeSubNodeIds.size}`)
console.log(`Taxonomy nodes: ${taxNodeIds.size} | Taxonomy sub-nodes: ${taxSubNodeIds.size}`)
console.log(`Node change rows: ${nodeChangeIds.size} | Sub-node change rows: ${subNodeChangeIds.size}`)
console.log()

// --- Node coverage ---
if (unknownNodes.length) {
  console.log(`ERROR: ${unknownNodes.length} node ID(s) in code but NOT in taxonomy.json or node-changes.csv:`)
  unknownNodes.sort().forEach(id => console.log(`  ${id}`))
  errors.push(...unknownNodes.map(id => 'Unknown node: ' + id))
} else {
  console.log('OK: All experience node IDs in code are accounted for')
}
console.log()

// --- Sub-node coverage ---
if (unknownSubNodes.length) {
  console.log(`ERROR: ${unknownSubNodes.length} sub-node ID(s) in code but NOT in taxonomy.json or subnode-changes.csv:`)
  unknownSubNodes.sort().forEach(id => console.log(`  ${id}`))
  errors.push(...unknownSubNodes.map(id => 'Unknown sub-node: ' + id))
} else {
  console.log('OK: All sub-node IDs in code are accounted for')
}
console.log()

// --- Removed nodes still in code (expected until Phase 4+) ---
if (removedStillInCode.length) {
  console.log(`INFO: ${removedStillInCode.length} removed node(s) still referenced in code (cleanup in Phase 4):`)
  removedStillInCode.forEach(r => console.log(`  ${r.id} (${r.action}) → ${r.target || 'no target'}`))
}
console.log()

// --- New nodes not yet in code (expected until Phase 4) ---
if (taxOnlyNodes.length) {
  console.log(`INFO: ${taxOnlyNodes.length} taxonomy node(s) not yet in code (add in Phase 4):`)
  taxOnlyNodes.forEach(id => console.log(`  ${id}`))
}
console.log()

// --- New sub-nodes not yet in code (expected until Phase 5) ---
if (taxOnlySubNodes.length) {
  console.log(`INFO: ${taxOnlySubNodes.length} taxonomy sub-node(s) not yet in code (add in Phase 5):`)
  // Just show count, not all 393
  const addActions = subNodeChanges.filter(r => r.action === 'add')
  console.log(`  (${addActions.length} are new additions, rest are existing)`)
}
console.log()

// --- Action summaries ---
const nodeActionCounts = {}
nodeChanges.forEach(r => { nodeActionCounts[r.action] = (nodeActionCounts[r.action] || 0) + 1 })
console.log('Node change actions:', JSON.stringify(nodeActionCounts, null, 2))

const subActionCounts = {}
subNodeChanges.forEach(r => { subActionCounts[r.action] = (subActionCounts[r.action] || 0) + 1 })
console.log('Sub-node change actions:', JSON.stringify(subActionCounts, null, 2))

console.log()
if (errors.length) {
  console.log(`FAILED: ${errors.length} gap(s) found`)
  process.exit(1)
} else {
  console.log('PASSED: Every experience ID in code is accounted for')
  process.exit(0)
}

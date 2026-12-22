/**
 * Taxonomy Config — reads from taxonomy.json (the new single source of truth)
 *
 * Phase 4: replaces experienceDomeConfig.js for onboarding consumers.
 * Old config stays for non-onboarding consumers until Phase 8.
 */

import taxonomyData from '../data/taxonomy.json'

// ── Core data ──

const _nodeMap = new Map(taxonomyData.nodes.map(n => [n.id, n]))
const _subNodeMap = new Map(taxonomyData.sub_nodes.map(s => [s.id, s]))
const _nodeIds = new Set(taxonomyData.nodes.map(n => n.id))

/** All 118 taxonomy nodes */
export const TAXONOMY_NODES = taxonomyData.nodes

/** All 393 taxonomy sub-nodes */
export const TAXONOMY_SUB_NODES = taxonomyData.sub_nodes

/** The three tag tiers */
export const TIERS = taxonomyData.tiers

/** Trunk tag → game milestone word mapping */
export const TRUNK_TO_MILESTONE = taxonomyData.tiers.trunk_to_game_milestone

// ── Node lookups ──

/** Check if a node ID is in the taxonomy (active, should be offered) */
export function isTaxonomyNode(id) {
  return _nodeIds.has(id)
}

/** Get a node object by ID, or null */
export function getTaxonomyNode(id) {
  return _nodeMap.get(id) || null
}

/** Get label for a node. Falls back to id if not found. */
export function getNodeLabel(id) {
  const node = _nodeMap.get(id)
  return node ? node.label : id
}

// ── Sub-node lookups ──

/** Get sub-nodes for a node ID */
export function getSubNodesForNode(nodeId) {
  const node = _nodeMap.get(nodeId)
  if (!node || !node.sub_node_ids?.length) return []
  return node.sub_node_ids
    .map(sid => _subNodeMap.get(sid))
    .filter(Boolean)
}

/** Check if a node has sub-nodes */
export function nodeHasSubNodes(nodeId) {
  const node = _nodeMap.get(nodeId)
  return !!(node && node.sub_node_ids?.length)
}

/** Get a sub-node object by ID */
export function getSubNode(id) {
  return _subNodeMap.get(id) || null
}

// ── Grouping key ──

/**
 * Get the primary group for a node: first branch tag, or first trunk/bark tag.
 * Every node in the taxonomy has at least one tag across the three tiers.
 */
function getPrimaryGroup(node) {
  if (node.branches?.length) return node.branches[0]
  if (node.trunk?.length) return node.trunk[0]
  if (node.bark?.length) return node.bark[0]
  return null
}

// ── Flat activity list (replaces EXPERIENCE_ACTIVITIES from voiceStems.js) ──

/**
 * Flat array of { id, label, branch } for the experience game.
 * `branch` is the primary group tag, lowercased for compat.
 */
export const TAXONOMY_ACTIVITIES = taxonomyData.nodes.map(n => ({
  id: n.id,
  label: n.label,
  branch: (getPrimaryGroup(n) || '').toLowerCase().replace(/\s+/g, '_'),
}))

// ── Branch + trunk + bark grouping (for the experience game / onboarding) ──

// Display config for all group keys: branches, trunk tags, bark tags.
// Order: 5 branches first, then trunk, then bark.
const GROUP_CONFIG = {
  // Branches (needs)
  'Movement':       { order: 0, color: '#7c3aed' },
  'Bonds':          { order: 1, color: '#f472b6' },
  'Leisure':        { order: 2, color: '#10b981' },
  'Nourishment':    { order: 3, color: '#22c55e' },
  'Sleep':          { order: 4, color: '#6366f1' },
  // Trunk (milestones)
  'making':         { order: 5, color: '#0ea5e9', label: 'Making' },
  'money making':   { order: 6, color: '#f59e0b', label: 'Money Making' },
  'identity':       { order: 7, color: '#e879f9', label: 'Identity' },
  'place':          { order: 8, color: '#38bdf8', label: 'Place' },
  // Bark (cross-cutting)
  'healing':        { order: 9,  color: '#a78bfa', label: 'Healing' },
  'threat fixing':  { order: 10, color: '#ef4444', label: 'Protecting' },
  'education':      { order: 11, color: '#fb923c', label: 'Education' },
}

/**
 * Build groups for the experience game.
 * Groups taxonomy nodes by their primary tag (branch first, then trunk, then bark).
 * @param {Object} [descriptions] - optional { nodeId: descriptionText } map for subtext
 * Returns array of { id, label, color, nodes: [{ id, label, desc }] }
 */
export function buildTaxonomyBranches(descriptions) {
  const descs = descriptions || {}
  const groups = {}

  for (const node of taxonomyData.nodes) {
    const groupKey = getPrimaryGroup(node)
    if (!groupKey) continue

    if (!groups[groupKey]) {
      const cfg = GROUP_CONFIG[groupKey] || { order: 99, color: '#6b7280' }
      groups[groupKey] = {
        id: groupKey.toLowerCase().replace(/\s+/g, '_'),
        label: cfg.label || groupKey,
        color: cfg.color,
        order: cfg.order,
        nodes: [],
      }
    }

    groups[groupKey].nodes.push({
      id: node.id,
      label: node.label,
      desc: descs[node.id] || '',
    })
  }

  // Sort nodes within each group alphabetically
  Object.values(groups).forEach(g => {
    g.nodes.sort((a, b) => a.label.localeCompare(b.label))
  })

  // Sort groups by configured order
  return Object.values(groups).sort((a, b) => a.order - b.order)
}

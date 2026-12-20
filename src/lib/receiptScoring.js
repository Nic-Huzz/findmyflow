// src/lib/receiptScoring.js
// Receipt scoring utilities — ported verbatim from the standalone HTML tool.
// Source of truth: /Users/nichuzz/Downloads/New Folder With Items 3/Receipt Score.html

export const TIERS = ['native', 'adapted', 'foreign']

export const TESTS = {
  substance: 'new substance',
  form: 'structure broken',
  concentration: 'over-concentrated',
  none: ''
}

/**
 * Compute a spend-weighted receipt score from classified lines.
 * Score = 100 * (native + 0.5 * adapted) / classified_food_spend
 */
export function computeScore(lines) {
  const t = { native: 0, adapted: 0, foreign: 0, unknown: 0 }
  for (const l of lines) {
    if (!l.food) continue
    const p = Number(l.price)
    if (!(p > 0)) continue
    t[TIERS.includes(l.tier) ? l.tier : 'unknown'] += p
  }
  const classified = t.native + t.adapted + t.foreign
  const food = classified + t.unknown
  return {
    totals: t,
    classified,
    food,
    score: classified > 0 ? Math.round(100 * (t.native + 0.5 * t.adapted) / classified) : null,
    coverage: food > 0 ? Math.round(100 * classified / food) : null
  }
}

/**
 * Slice tall receipt photos into overlapping segments, resize, compress.
 * Detects aspect ratio > 1.7 and splits into up to maxCount slices with 10% overlap.
 */
export async function prepImages(file, maxCount) {
  let bmp
  try {
    bmp = await createImageBitmap(file, { imageOrientation: 'from-image' })
  } catch {
    return [file]
  }
  const W = bmp.width, H = bmp.height, ratio = H / W
  const n = ratio > 1.7 ? Math.max(1, Math.min(maxCount || 1, 4, Math.ceil(ratio / 1.4))) : 1
  const sliceH = n === 1 ? H : H / (n - (n - 1) * 0.1)
  const out = []
  for (let i = 0; i < n; i++) {
    const y = n === 1 ? 0 : Math.min(i * sliceH * 0.9, H - sliceH)
    const k = Math.min(1, 1600 / Math.max(W, sliceH))
    const c = document.createElement('canvas')
    c.width = Math.round(W * k)
    c.height = Math.round(sliceH * k)
    c.getContext('2d').drawImage(bmp, 0, y, W, sliceH, 0, 0, c.width, c.height)
    const blob = await new Promise(res => c.toBlob(res, 'image/jpeg', 0.88))
    if (!blob) { bmp.close?.(); return [file] }
    out.push(blob)
  }
  bmp.close?.()
  return out
}

/**
 * Sanitize a single line from Claude's response.
 */
export function cleanLine(x) {
  x = x && typeof x === 'object' ? x : {}
  const price = Number(x.price)
  return {
    raw: String(x.raw || '').slice(0, 120),
    product: String(x.product || x.raw || 'Unknown item').slice(0, 80),
    price: Number.isFinite(price) && price > 0 ? Math.round(price * 100) / 100 : 0,
    food: x.food !== false,
    tier: TIERS.includes(x.tier) ? x.tier : 'unknown',
    test: ['substance', 'form', 'concentration', 'none'].includes(x.test) ? x.test : 'none',
    why: String(x.why || '').slice(0, 140),
    conf: typeof x.conf === 'number' ? x.conf : 0,
    packaged: x.packaged === true,
    by: 'model'
  }
}

/**
 * Convert a Blob to a base64 string (without the data URI prefix).
 */
export function blobToBase64(blob) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onloadend = () => {
      const result = reader.result
      // Strip data:image/jpeg;base64, prefix
      const base64 = result.split(',')[1] || result
      resolve(base64)
    }
    reader.onerror = reject
    reader.readAsDataURL(blob)
  })
}

/**
 * Format a number as currency. Falls back to 2 decimal places.
 */
export function formatMoney(n, currency) {
  if (!currency) return Number(n).toFixed(2)
  try {
    return new Intl.NumberFormat(undefined, { style: 'currency', currency }).format(n)
  } catch {
    return Number(n).toFixed(2)
  }
}

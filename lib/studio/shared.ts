/** Types, constants and colour maths shared by the studio, its API and the admin. */

export interface StudioColor {
  id: string
  name: string
  hex: string
  c: number
  m: number
  y: number
  k: number
  yarn_code?: string | null
  sort_order?: number
  is_active?: boolean
}

export interface StudioTemplate {
  id: string
  name: string
  description: string | null
  svg_url: string
  region_count: number
  sort_order?: number
  is_active?: boolean
}

export const MATERIALS = {
  nz_wool: 'NZ Wool',
  tencel_silk: 'Tencel Silk',
  bamboo_silk: 'Bamboo Silk',
  wool_silk_blend: 'Wool & Silk Blend',
  not_sure: 'Not sure yet — advise me',
} as const
export type Material = keyof typeof MATERIALS

/** Materials no longer offered, kept so older enquiries still show a readable name. */
export const RETIRED_MATERIALS: Record<string, string> = { cotton: 'Cotton' }
export const materialLabel = (key: string) =>
  MATERIALS[key as Material] ?? RETIRED_MATERIALS[key] ?? key

export const SIZE_PRESETS = ['4 × 6 ft', '5 × 8 ft', '6 × 9 ft', '8 × 10 ft'] as const

export const SUBMISSION_STATUSES = {
  new: 'New',
  reviewing: 'Reviewing',
  feasible: 'Feasible',
  quoted: 'Quoted',
  not_feasible: 'Not feasible',
  commissioned: 'Commissioned',
  closed: 'Closed',
} as const
export type SubmissionStatus = keyof typeof SUBMISSION_STATUSES

export const DEFAULT_OUTLINE = '#1a1714'

/** Shapes a rug traced from a customer's photo can have. */
export type RugShape = 'rect' | 'round' | 'free'
export const RUG_SHAPES: readonly RugShape[] = ['rect', 'round', 'free']
export const RUG_SHAPE_NAMES: Record<RugShape, string> = { rect: 'Rectangle', round: 'Round or oval', free: 'Freeform' }
export const BLANK_FILL = '#fefae0'

/** Used when Supabase has no studio tables yet (or can't be reached). */
export const FALLBACK_COLORS: StudioColor[] = [
  ['Forest', '#01472e'], ['Moss', '#a3b18a'], ['Sage', '#ccd5ae'], ['Olive Mist', '#e9edc9'],
  ['Cream', '#fefae0'], ['Wool White', '#f7f3ec'], ['Muted Earth', '#7d5a3c'], ['Terracotta', '#b5653f'],
  ['Ochre', '#c99a3c'], ['Maroon', '#800000'], ['Indigo', '#2f3e5c'], ['Charcoal', '#3a3632'],
  ['Deep Obsidian', '#1a1714'],
].map(([name, hex], i) => ({ id: `fallback-${i}`, name, hex, ...hexToCmyk(hex), sort_order: i }))

export const FALLBACK_TEMPLATES: StudioTemplate[] = [
  { id: 'fallback-diamonds', name: 'Woven Diamonds', description: 'Interlocking diamonds inside a braided geometric border.', svg_url: '/studio/templates/woven-diamonds.svg', region_count: 503 },
  { id: 'fallback-oval', name: 'Ornate Oval', description: 'A bold arabesque medallion framed by scrolling vines.', svg_url: '/studio/templates/ornate-oval.svg', region_count: 22 },
  { id: 'fallback-desert', name: 'High Desert', description: 'Birds, mountains and stepped motifs in a tribal field.', svg_url: '/studio/templates/high-desert.svg', region_count: 252 },
  { id: 'fallback-vines', name: 'Garden of Vines', description: 'A detailed floral field with blossoms and climbing vines.', svg_url: '/studio/templates/garden-of-vines.svg', region_count: 588 },
]

export function isHex(value: string) {
  return /^#[0-9a-f]{6}$/i.test(value)
}

export function hexToRgb(hex: string): [number, number, number] {
  const n = parseInt(hex.slice(1), 16)
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255]
}

/** Naive (device-independent) RGB → CMYK, in whole percentages. */
export function hexToCmyk(hex: string) {
  const [r, g, b] = hexToRgb(hex).map(v => v / 255)
  const k = 1 - Math.max(r, g, b)
  if (k >= 1) return { c: 0, m: 0, y: 0, k: 100 }
  const f = (v: number) => Math.round(((1 - v - k) / (1 - k)) * 100)
  return { c: f(r), m: f(g), y: f(b), k: Math.round(k * 100) }
}

export function cmykToHex(c: number, m: number, y: number, k: number) {
  const ch = (v: number) => Math.round(255 * (1 - v / 100) * (1 - k / 100))
  return '#' + [ch(c), ch(m), ch(y)].map(v => v.toString(16).padStart(2, '0')).join('')
}

/** Relative luminance, for picking legible text on a swatch. */
export function isDark(hex: string) {
  const [r, g, b] = hexToRgb(hex)
  return 0.2126 * r + 0.7152 * g + 0.0722 * b < 140
}

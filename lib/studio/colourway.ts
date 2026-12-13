/**
 * Ready-made colourings, so a pattern can be shown as a finished rug. Our own
 * four patterns have six approved colourings each, set motif by motif; patterns
 * added in the admin get six automatic ones from the same yarns.
 *
 * The pictures in public/studio/rugs ({pattern}-{1..6}.webp) are rendered from
 * these with designMarkup(..., { rug: true }), with a 220px wide -small of each: change one and its picture must
 * be rendered again.
 */

import type { StudioTemplate } from './shared'
import type { ParsedTemplate } from './template'

const YARN: Record<string, string> = {
  F: '#01472e', // Forest
  M: '#a3b18a', // Moss
  S: '#ccd5ae', // Sage
  O: '#e9edc9', // Olive Mist
  C: '#fefae0', // Cream
  W: '#f7f3ec', // Wool White
  E: '#7d5a3c', // Muted Earth
  T: '#b5653f', // Terracotta
  H: '#c99a3c', // Ochre
  R: '#800000', // Maroon
  I: '#2f3e5c', // Indigo
  K: '#3a3632', // Charcoal
}

/** The six moods every pattern is coloured in, in order. */
export const COLOURING_NAMES = ['Pasture', 'Red Earth', 'Indigo', 'Undyed Wool', 'Moss & Sage', 'Night'] as const
export const COLOURINGS = COLOURING_NAMES.length

/** Which colouring a visit starts on. */
export const randomColouring = () => Math.floor(Math.random() * COLOURINGS)

interface PatternColours {
  /** Width over height of the rendered pictures. */
  ratio: number
  /** Motif name to the `data-shape` numbers that make it up. */
  parts: Record<string, number[]>
  /** Motif(s) for shapes not listed above; several are shared out in turn. */
  rest: string[]
  /** Six colourings: one yarn per motif, in the order of `parts`, then any new names in `rest`. */
  ways: string[]
}

const PATTERNS: Record<string, PatternColours> = {
  'woven-diamonds': {
    ratio: 996 / 1508,
    parts: {
      frame: [0], tabs: [10, 11], braidGround: [22, 15], braid: [24, 16, 26, 32, 33, 20, 44, 45, 40], gem: [31, 37],
      field: [1, 4], band: [2, 3, 5, 6, 12, 28], ring: [9, 13, 17, 21, 23], diamond: [7, 18], chain: [8, 35, 36],
      bracket: [30, 34], petal: [19], oval: [14, 25, 27, 29],
    },
    rest: ['braid'],
    ways: ['C F F H R R F S C S C F H', 'T R C T H C T H R H E O R', 'C I C I T I C H T C H S T', 'K E W E K W E K C K E O E', 'S F O F H M C F F O F S H', 'H K K H C H R C K C R C K'],
  },
  'ornate-oval': {
    ratio: 996 / 1495,
    parts: { outer: [2], scroll: [5], ground: [0], ring: [4], oval: [1], arabesque: [3], heart: [6], drop: [7], star: [8], leaf: [9], leafTip: [10], dot: [11] },
    rest: ['dot'],
    ways: ['F H C R S F C R H C H R', 'T C R H C T O R H H R C', 'C I S I I C T H C M T H', 'W E C K W E O K E O C K', 'M C F S O F M H C S H F', 'K H R H K H R C C R T C'],
  },
  'high-desert': {
    ratio: 996 / 1432,
    parts: {
      field: [0, 11, 32, 74], frame: [1], side: [2], end: [3, 4], motif: [14, 17], corner: [13],
      diamond1: [8], diamond2: [6], diamond3: [5], diamond4: [7], diamond5: [10],
      llama: [9, 64, 65], blanket: [30], chest: [15, 19], head: [16], wing: [22],
      featherA: [25, 46, 37, 23, 41, 47, 51, 52], featherB: [55, 58, 38, 53, 40, 45, 42, 20, 27], featherC: [49, 54, 33, 36, 48, 50, 44],
      wheel: [26], moon: [18], star: [31], zigzag: [28, 29, 34], cross: [21], mountain: [12], snow: [24, 35],
      leaf: [60, 43, 56, 61, 57, 59, 62, 63],
    },
    rest: ['centre'],
    ways: ['C T F F C R F H R C F F H R H F R H F H R F T F R W F R', 'T C R R H H C R C H R C R R H C R C H C C H R C R C R C', 'I C C C I T C T I C T C T T C S C T S H C H T S S C M C', 'W K E E W K K E W K C E O K E K E K O O E K E K E W E K', 'S F M M F F C F S F H F C H C F C M F C H F F C F C F C', 'R H K K H H H K H R C H K C H C H C T H H C C H H C M C'],
  },
  'garden-of-vines': {
    ratio: 922 / 1707,
    parts: {
      side: [0], centre: [1], border: [2, 3, 5, 6, 11, 18, 20, 24, 28, 31, 32, 33, 42, 43, 61], panel: [9, 25, 26, 27, 74],
      bars: [10, 8], rails: [22, 19, 36], medallion: [13], petal: [14, 15, 16], swirl: [12], fill: [29],
      lotus: [4, 17, 41], lotusTip: [57, 37, 30, 21], drop: [7], leaf: [35, 34, 40, 47, 59], flower: [86, 63, 50],
      stem: [38, 49, 23, 46, 45, 55, 52, 90, 95, 101, 103, 112, 87, 96, 123, 132, 136, 144, 160],
    },
    rest: ['accentA', 'accentB', 'accentC'],
    ways: ['F C R S H H R H C H R H R S T M H S T', 'T C H R C C C R C H T R R C R E R C T', 'I O C I T T C T S H I T I M T M H M I', 'E W O K K K K W W O E K K E W K W E K', 'M O F M C C H F F S F M F S C F H S C', 'K R H K C C R H H C H C K R C H C T R'],
  },
}

/** For any other pattern: the two largest shapes take the first two yarns, the rest share the others. */
const AUTOMATIC = ['F C R S H C M', 'C T R H E O R', 'I C T S H C M', 'W E K O C E K', 'M F C S O H F', 'R H K C T H C']

/** Our own pattern's name, or null for one added in the admin. */
function ownPattern(t: Pick<StudioTemplate, 'svg_url'>) {
  const name = t.svg_url.match(/^\/studio\/templates\/([a-z-]+)\.svg$/)?.[1]
  return name && name in PATTERNS ? name : null
}

/** Ready-made pictures of one of our own patterns, or null for one added in the admin. */
export function readyPictures(t: Pick<StudioTemplate, 'svg_url'>) {
  const name = ownPattern(t)
  if (!name) return null
  return { src: (way: number) => `/studio/rugs/${name}-${way + 1}.webp`, small: (way: number) => `/studio/rugs/${name}-${way + 1}-small.webp`, ratio: PATTERNS[name].ratio }
}

/** Area of the box around a path. Studio paths hold only absolute M/L points. */
function boxArea(d: string) {
  const n = d.match(/-?\d+(?:\.\d+)?/g)?.map(Number) ?? []
  let left = Infinity, top = Infinity, right = -Infinity, bottom = -Infinity
  for (let i = 0; i + 1 < n.length; i += 2) {
    left = Math.min(left, n[i])
    right = Math.max(right, n[i])
    top = Math.min(top, n[i + 1])
    bottom = Math.max(bottom, n[i + 1])
  }
  return right > left ? (right - left) * (bottom - top) : 0
}

/** Fills for every region of a pattern in one of its colourings (0 to COLOURINGS - 1). */
export function colouringFills(t: Pick<StudioTemplate, 'svg_url'>, tpl: ParsedTemplate, way: number): Record<string, string> {
  const name = ownPattern(t)
  const hex = new Map<string, string>()

  if (name) {
    const { parts, rest, ways } = PATTERNS[name]
    const names = [...Object.keys(parts), ...rest.filter(r => !(r in parts))]
    const yarn = new Map(ways[way].split(' ').map((letter, i) => [names[i], YARN[letter]]))
    for (const [part, shapes] of Object.entries(parts)) for (const s of shapes) hex.set(String(s), yarn.get(part)!)
    return Object.fromEntries(tpl.regions.map(r => [r.id, hex.get(r.shape) ?? yarn.get(rest[Number(r.shape) % rest.length])!]))
  }

  const yarns = AUTOMATIC[way].split(' ').map(letter => YARN[letter])
  const size = new Map<string, number>()
  for (const r of tpl.regions) size.set(r.shape, Math.max(size.get(r.shape) ?? 0, boxArea(r.d)))
  const ranked = [...size.keys()].sort((a, b) => size.get(b)! - size.get(a)!)
  ranked.forEach((shape, i) => hex.set(shape, yarns[i < 2 ? i : 2 + ((i - 2) % (yarns.length - 2))]))
  return Object.fromEntries(tpl.regions.map(r => [r.id, hex.get(r.shape)!]))
}

import { useId } from 'react'

/**
 * Woven patterns for the admin. Each motif is a 16 × 16 grid of knots, drawn the way a weaver
 * counts them: outward from the middle. Every section has its own rug, and every customer gets
 * a small one of their own (see Monogram).
 */

/** Which of the rug's three colours a knot takes; 0 leaves the ground showing. */
type Knot = 0 | 1 | 2 | 3
/** x and y count outward from the centre (0 to 7); col and row count from the top left (0 to 15). */
type Motif = (x: number, y: number, col: number, row: number) => Knot

const MOTIFS = {
  medallion: (x, y) => {
    const d = x + y
    return d <= 1 ? 3 : d <= 3 ? 1 : d === 4 ? 0 : d <= 6 ? 2 : d >= 12 ? 1 : 0
  },
  steps: (x, y) => ([3, 1, 0, 2, 0, 0, 1][(x >> 1) + (y >> 1)] ?? 0) as Knot,
  windows: (x, y) => ([3, 3, 0, 1, 0, 2, 2, 0][Math.max(x, y)]) as Knot,
  eye: (x, y) => {
    const d = x + 2 * y
    return d <= 2 ? 3 : d <= 5 ? 1 : d <= 7 ? 0 : d <= 9 ? 2 : d >= 18 ? 1 : 0
  },
  star: (x, y) => {
    const m = Math.max(x, y)
    const d = x + y
    if (m <= 1 || d <= 2) return 3
    if (m <= 4 || d <= 6) return m === 3 && d > 3 && x !== y ? 2 : 1
    return d >= 12 ? 2 : 0
  },
  cross: (x, y) => {
    if (x <= 1 && y <= 1) return 3
    if ((x <= 1 && y <= 5) || (y <= 1 && x <= 5)) return 1
    if ((y >= 4 && y <= 5 && x <= 3) || (x >= 4 && x <= 5 && y <= 3)) return 1
    return x + y >= 12 ? 2 : 0
  },
  hourglass: (x, y) => (x <= y - 3 ? 2 : x < y ? 1 : y <= x - 5 ? 3 : 0),
  seeds: (_x, _y, col, row) => {
    const d = Math.abs((col % 8) - 3.5) + Math.abs((row % 8) - 3.5)
    const turn = (col >> 3) + (row >> 3)
    return d <= 1 ? 3 : d <= 3 ? (turn % 2 ? 2 : 1) : 0
  },
  comb: (x, _y, _col, row) => {
    if (x === 0) return 1
    if (x === 7) return 3
    return row % 4 < 2 && x <= 4 ? (row % 8 < 4 ? 1 : 2) : 0
  },
  zigzag: (x, _y, _col, row) => ([1, 1, 0, 2, 2, 0, 3, 0][(x + row) % 8]) as Knot,
  gate: (x, _y, _col, row) => {
    if (row >= 14) return 2
    const roof = row - 2
    if (roof >= 0 && roof <= 4) return x <= roof + 1 ? (x === roof + 1 ? 2 : 1) : 0
    if (row > 6) return x <= 1 ? 3 : x <= 5 ? 1 : 0
    return 0
  },
  braid: (x, y, _col, row) => {
    const d = Math.abs(x - 3.5) + Math.abs(y - 3.5)
    return d <= 1 ? 3 : d <= 4 ? (row < 8 ? 1 : 2) : 0
  },
} satisfies Record<string, Motif>

export type MotifName = keyof typeof MOTIFS
export type Dyes = readonly [string, string, string]

/** The same yarns customers choose from in the Studio; clay is terracotta dyed deep enough to read cream on. */
export const DYE = {
  forest: '#01472e',
  moss: '#a3b18a',
  sage: '#ccd5ae',
  cream: '#fefae0',
  walnut: '#7d5a3c',
  terracotta: '#b5653f',
  clay: '#934a29',
  ochre: '#c99a3c',
  maroon: '#800000',
  indigo: '#2f3e5c',
  obsidian: '#1a1714',
} as const

/** Runs of same-coloured knots in a row, so a motif is a few dozen rects instead of 256. */
const runs = new Map<MotifName, { x: number; y: number; w: number; knot: number }[]>()
function motifRuns(name: MotifName) {
  const known = runs.get(name)
  if (known) return known
  const motif: Motif = MOTIFS[name]
  const out: { x: number; y: number; w: number; knot: number }[] = []
  const fromCentre = (i: number) => (i < 8 ? 7 - i : i - 8)
  for (let row = 0; row < 16; row++) {
    let col = 0
    while (col < 16) {
      const knot = motif(fromCentre(col), fromCentre(row), col, row)
      let end = col + 1
      while (end < 16 && motif(fromCentre(end), fromCentre(row), end, row) === knot) end++
      if (knot) out.push({ x: col, y: row, w: end - col, knot })
      col = end
    }
  }
  runs.set(name, out)
  return out
}

function Knots({ motif, dyes }: { motif: MotifName; dyes: Dyes }) {
  return motifRuns(motif).map((r) => (
    <rect key={`${r.x}-${r.y}`} x={r.x} y={r.y} width={r.w} height={1} fill={dyes[r.knot - 1]} />
  ))
}

/** A motif repeated over whatever space it is given. `knot` is the size of one knot in pixels. */
export function Cloth({ motif, dyes, knot = 5, className = '' }: { motif: MotifName; dyes: Dyes; knot?: number; className?: string }) {
  const id = useId()
  const tile = knot * 16
  return (
    <svg aria-hidden="true" className={`block h-full w-full ${className}`} shapeRendering="crispEdges">
      <defs>
        <pattern id={id} width={tile} height={tile} patternUnits="userSpaceOnUse">
          <g transform={`scale(${knot})`}>
            <Knots motif={motif} dyes={dyes} />
          </g>
        </pattern>
      </defs>
      <rect width="100%" height="100%" fill={`url(#${id})`} />
    </svg>
  )
}

const MONOGRAM_MOTIFS: MotifName[] = ['medallion', 'steps', 'windows', 'eye', 'star', 'cross', 'hourglass', 'braid', 'zigzag']
const MONOGRAM_COLOURS: { ground: string; dyes: Dyes }[] = [
  { ground: DYE.maroon, dyes: [DYE.cream, DYE.ochre, DYE.indigo] },
  { ground: DYE.indigo, dyes: [DYE.sage, DYE.terracotta, DYE.cream] },
  { ground: DYE.ochre, dyes: [DYE.maroon, DYE.cream, DYE.forest] },
  { ground: DYE.forest, dyes: [DYE.ochre, DYE.sage, DYE.cream] },
  { ground: DYE.clay, dyes: [DYE.cream, DYE.indigo, DYE.ochre] },
  { ground: DYE.sage, dyes: [DYE.forest, DYE.terracotta, DYE.maroon] },
]

/** A small rug drawn from someone's email or name. The same person always gets the same one. */
export function Monogram({ of, className = 'size-9' }: { of: string; className?: string }) {
  let hash = 7
  for (const ch of of.trim().toLowerCase()) hash = (Math.imul(hash, 31) + ch.charCodeAt(0)) >>> 0
  const { ground, dyes } = MONOGRAM_COLOURS[hash % MONOGRAM_COLOURS.length]
  const motif = MONOGRAM_MOTIFS[(hash >>> 5) % MONOGRAM_MOTIFS.length]
  return (
    <svg aria-hidden="true" viewBox="0 0 16 16" preserveAspectRatio="xMidYMid slice" className={`shrink-0 ${className}`} shapeRendering="crispEdges">
      <rect width="16" height="16" fill={ground} />
      <Knots motif={motif} dyes={dyes} />
    </svg>
  )
}

/** Each section's rug: its motif, ground and the three colours woven into it. */
export const RUGS = {
  dashboard: { motif: 'medallion', ground: DYE.maroon, dyes: [DYE.ochre, DYE.cream, DYE.indigo] },
  orders: { motif: 'steps', ground: DYE.indigo, dyes: [DYE.sage, DYE.terracotta, DYE.cream] },
  invoices: { motif: 'windows', ground: DYE.walnut, dyes: [DYE.cream, DYE.obsidian, DYE.ochre] },
  consultations: { motif: 'eye', ground: DYE.clay, dyes: [DYE.cream, DYE.indigo, DYE.ochre] },
  bids: { motif: 'star', ground: DYE.ochre, dyes: [DYE.maroon, DYE.cream, DYE.forest] },
  partners: { motif: 'cross', ground: DYE.moss, dyes: [DYE.forest, DYE.cream, DYE.maroon] },
  products: { motif: 'hourglass', ground: DYE.maroon, dyes: [DYE.cream, DYE.ochre, DYE.sage] },
  studio: { motif: 'seeds', ground: DYE.indigo, dyes: [DYE.ochre, DYE.terracotta, DYE.cream] },
  art: { motif: 'comb', ground: DYE.clay, dyes: [DYE.cream, DYE.ochre, DYE.maroon] },
  carousel: { motif: 'zigzag', ground: DYE.walnut, dyes: [DYE.cream, DYE.ochre, DYE.sage] },
  pages: { motif: 'gate', ground: DYE.ochre, dyes: [DYE.forest, DYE.maroon, DYE.cream] },
  weather: { motif: 'steps', ground: DYE.forest, dyes: [DYE.sage, DYE.cream, DYE.ochre] },
  snowfall: { motif: 'star', ground: DYE.indigo, dyes: [DYE.cream, DYE.sage, DYE.cream] },
  users: { motif: 'braid', ground: DYE.moss, dyes: [DYE.maroon, DYE.forest, DYE.cream] },
} as const satisfies Record<string, { motif: MotifName; ground: string; dyes: Dyes }>

export type Section = keyof typeof RUGS

/** Cream reads on the deep grounds; ochre and moss need the dark ink. */
export const rugInk = (section: Section) => {
  const { ground } = RUGS[section]
  return ground === DYE.ochre || ground === DYE.moss ? DYE.obsidian : DYE.cream
}

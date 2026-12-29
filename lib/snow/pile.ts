/** Snow lying along the top of one button, kept as a row of narrow columns. */

export const COLUMN = 3 // px

export interface Pile {
  width: number
  /** How far the button's top edge has curved down at each column */
  drop: number[]
  /** The most snow each column can hold */
  limit: number[]
  /** Snow that has landed, and how much of it shows so far: it grows in rather than popping up */
  target: number[]
  height: number[]
}

export interface Clump {
  /** The first column it covers */
  from: number
  height: number[]
  drop: number[]
}

type Rand = () => number

export function makePile(width: number, radius: number, depth: number, rand: Rand = Math.random): Pile {
  const columns = Math.max(1, Math.ceil(width / COLUMN))
  const phase = rand() * 6
  const drop: number[] = []
  const limit: number[] = []
  for (let i = 0; i < columns; i++) {
    const x = Math.min(width, (i + 0.5) * COLUMN)
    const edge = Math.min(x, width - x)
    const into = Math.max(0, radius - edge)
    drop.push(radius - Math.sqrt(Math.max(0, radius * radius - into * into)))
    // Snow slides off where the corner gets steep, and thins out towards square ends
    const steep = radius > 0 ? Math.max(0, 1 - drop[i] / (radius * 0.45)) : 1
    const end = Math.min(1, edge / 10)
    const uneven = 0.86 + 0.09 * Math.sin(x / 17 + phase) + 0.05 * Math.sin(x / 7 + phase * 2)
    limit.push(depth * Math.sqrt(steep * end) * uneven)
  }
  return { width, drop, limit, target: Array(columns).fill(0), height: Array(columns).fill(0) }
}

/** Snow on any outline, such as a letter: `drop` is how far down its top is at each column, Infinity where there is none. */
export function pileOnShape(drop: number[], depth: number, rand: Rand = Math.random): Pile {
  const phase = rand() * 6
  const highest = Math.min(...drop)
  const reach = depth * 4 // lower than this is a hollow in the shape, not its top
  const isTop = (i: number) => drop[i] - highest <= reach
  const joined = (a: number, b: number) => isTop(a) && isTop(b) && Math.abs(drop[a] - drop[b]) < COLUMN * 2.5
  // How many columns run unbroken to each side, so snow thins out towards every edge
  const run = (i: number, way: 1 | -1) => {
    let n = 0
    while (n < 4 && joined(i + way * n, i + way * (n + 1))) n++
    return n
  }
  const limit = drop.map((d, i) => {
    if (!isTop(i)) return 0
    const slope = Math.max(...[i - 1, i + 1].filter((n) => joined(i, n)).map((n) => Math.abs(drop[n] - d) / COLUMN), 0)
    const steep = Math.max(0, 1 - slope / 1.3)
    const end = Math.min(1, (Math.min(run(i, 1), run(i, -1)) + 0.5) / 3.5)
    const x = i * COLUMN
    return depth * Math.sqrt(steep * end) * (0.86 + 0.09 * Math.sin(x / 17 + phase) + 0.05 * Math.sin(x / 7 + phase * 2))
  })
  return { width: drop.length * COLUMN, drop, limit, target: drop.map(() => 0), height: drop.map(() => 0) }
}

/** Less snow than this does not show */
export const BARE = 0.15

const SPREAD = 6 // px either side of where a flake lands

/** A flake lands at x, adding `area` square pixels of snow around it. */
export function land(pile: Pile, x: number, area: number) {
  if (x < 0 || x > pile.width) return
  const peak = area / (SPREAD * 2.5)
  const reach = Math.ceil((SPREAD * 2.5) / COLUMN)
  const middle = Math.floor(x / COLUMN)
  for (let i = Math.max(0, middle - reach); i <= Math.min(pile.target.length - 1, middle + reach); i++) {
    const off = ((i + 0.5) * COLUMN - x) / SPREAD
    pile.target[i] = Math.min(pile.limit[i], pile.target[i] + peak * Math.exp(-off * off / 2))
  }
}

/** Let what has landed grow into view. */
export function settle(pile: Pile, dt: number) {
  const step = 1 - Math.exp(-dt * 2.5)
  for (let i = 0; i < pile.height.length; i++) pile.height[i] += (pile.target[i] - pile.height[i]) * step
}

export const deepest = (pile: Pile) => Math.max(...pile.height)

/** Everything on the button comes away in clumps of uneven size, leaving it bare. */
export function breakUp(pile: Pile, rand: Rand = Math.random): Clump[] {
  const clumps: Clump[] = []
  let i = 0
  while (i < pile.height.length) {
    if (pile.height[i] <= BARE) {
      i++
      continue
    }
    const most = 4 + Math.floor(rand() * 7)
    let size = 1
    while (size < most && pile.height[i + size] > BARE) size++ // never across a gap
    const height = pile.height.slice(i, i + size)
    if (Math.max(...height) > 0.3) clumps.push({ from: i, height, drop: pile.drop.slice(i, i + size) })
    i += size
  }
  pile.target.fill(0)
  pile.height.fill(0)
  return clumps
}

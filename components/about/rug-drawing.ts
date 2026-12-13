/**
 * One rug drawn from first sketch to finished cloth. `prepareRug` sets the canvas up and returns
 * a function that draws any moment of the making, from 0 (bare page) to 1 (fringed and done).
 */

// The drawing's own units: the rug, and the page left around it for measurements and fringe
const RUG_W = 300
const RUG_H = 400
const PAD_X = 34
const PAD_Y = 40
const PAGE_W = RUG_W + PAD_X * 2
const PAGE_H = RUG_H + PAD_Y * 2

export const RUG_ASPECT = `${PAGE_W} / ${PAGE_H}`
/** Where the thread reaches the rug and where it leaves, as fractions of the canvas. */
export const RUG_ENTRY = { x: (PAD_X - 3) / PAGE_W, y: PAD_Y / PAGE_H }
export const RUG_EXIT = { x: (PAD_X + RUG_W) / PAGE_W, y: (PAD_Y + RUG_H) / PAGE_H }
/** How far through the making each stage has properly begun: drawn, measured, woven. */
export const RUG_STAGES = [0.05, 0.3, 0.52]

const KNOT = 4
const COLS = RUG_W / KNOT
const ROWS = RUG_H / KNOT

const FOREST = '#01472e'
const MAROON = '#800000'
const CREAM = '#f7f3ec'
const SAGE = '#ccd5ae'
const TERRACOTTA = '#b5653f'
const OCHRE = '#c99a3c'
const SAND = '#cd9c65'
const EARTH = '#7d5a3c'
const YARNS = [FOREST, MAROON, CREAM, SAGE, TERRACOTTA, OCHRE, SAND]

const HORIZON = 168
const SUN = { x: 150, r: 84, inner: 54 }

// The roots under the sun, drawn for the right-hand side and mirrored to the left
const ROOTS = [
  { d: 'M150 194C176 208 204 206 226 226S258 244 264 268', w: 8, yarn: CREAM },
  { d: 'M152 200C180 226 206 250 216 284S242 326 252 350', w: 8, yarn: CREAM },
  { d: 'M154 208C174 246 184 290 184 320S198 352 202 364', w: 7, yarn: CREAM },
  { d: 'M204 210C222 214 240 202 264 206', w: 5, yarn: SAND },
  { d: 'M210 268C228 274 250 286 264 306', w: 5, yarn: SAND },
]
const TAPROOT = { d: 'M150 168C150 220 147 280 150 366', w: 12, yarn: CREAM }

type Point = [number, number]

const clamp = (v: number) => Math.min(1, Math.max(0, v))
const ease = (v: number) => 1 - (1 - v) ** 3

function trace(d: string, gap = 3): Point[] {
  const path = document.createElementNS('http://www.w3.org/2000/svg', 'path')
  path.setAttribute('d', d)
  const length = path.getTotalLength()
  const count = Math.max(2, Math.ceil(length / gap))
  return Array.from({ length: count + 1 }, (_, i) => {
    const p = path.getPointAtLength((length * i) / count)
    return [p.x, p.y]
  })
}

const mirror = (points: Point[]): Point[] => points.map(([x, y]) => [RUG_W - x, y])

/** The same line moved sideways, tapering to nothing at its far end: one side of a root. */
function beside(points: Point[], by: number): Point[] {
  return points.map(([x, y], i) => {
    const [ax, ay] = points[Math.max(0, i - 1)]
    const [bx, by2] = points[Math.min(points.length - 1, i + 1)]
    const length = Math.hypot(bx - ax, by2 - ay) || 1
    const off = by * (1 - (i / (points.length - 1)) * 0.75)
    return [x - ((by2 - ay) / length) * off, y + ((bx - ax) / length) * off]
  })
}

/** An unsteady hand: the line wanders a little, the same way every time. */
const byHand = (points: Point[], seed: number): Point[] =>
  points.map(([x, y], i) => [
    x + Math.sin(i * 0.16 + seed * 2.1) * 1.3 + Math.sin(i * 0.43 + seed) * 0.6,
    y + Math.sin(i * 0.19 + seed * 1.3) * 1.3 + Math.cos(i * 0.37 + seed * 3) * 0.6,
  ])

function outlines(): Point[][] {
  const box = (inset: number): Point[][] => {
    const [l, t, r, b] = [inset, inset, RUG_W - inset, RUG_H - inset]
    return [`M${l} ${t}H${r}`, `M${r} ${t}V${b}`, `M${r} ${b}H${l}`, `M${l} ${b}V${t}`].map((d) => trace(d))
  }
  const arc = (r: number) => trace(`M${SUN.x - r} ${HORIZON}A${r} ${r} 0 0 1 ${SUN.x + r} ${HORIZON}`)
  const root = ({ d, w }: { d: string; w: number }) => {
    const line = trace(d)
    return [beside(line, w / 2), beside(line, -w / 2)]
  }
  return [
    ...box(0),
    ...box(20),
    trace(`M20 ${HORIZON}H${RUG_W - 20}`),
    arc(SUN.r),
    arc(SUN.inner),
    ...root(TAPROOT),
    ...ROOTS.flatMap((r) => root(r).flatMap((side) => [side, mirror(side)])),
  ]
}

/** Which yarn each knot is tied in: whichever colour the artwork has at the middle of the knot. */
function knotChart(): string[] {
  const canvas = document.createElement('canvas')
  canvas.width = RUG_W
  canvas.height = RUG_H
  const c = canvas.getContext('2d', { willReadFrequently: true })
  if (!c) return []
  const block = (colour: string, inset: number, top = inset, bottom = RUG_H - inset) => {
    c.fillStyle = colour
    c.fillRect(inset, top, RUG_W - inset * 2, bottom - top)
  }
  block(MAROON, 0)
  block(CREAM, 12)
  block(SAGE, 16, 16, HORIZON)
  block(FOREST, 16, HORIZON, RUG_H - 16)
  for (const [r, colour] of [[SUN.r, TERRACOTTA], [SUN.inner, OCHRE]] as const) {
    c.fillStyle = colour
    c.beginPath()
    c.arc(SUN.x, HORIZON, r, Math.PI, 0)
    c.fill()
  }
  block(CREAM, 16, HORIZON - 4, HORIZON)
  c.lineCap = 'round'
  const root = (d: string, w: number, yarn: string, flip: boolean) => {
    c.save()
    if (flip) c.transform(-1, 0, 0, 1, RUG_W, 0)
    c.lineWidth = w
    c.strokeStyle = yarn
    c.stroke(new Path2D(d))
    c.restore()
  }
  for (const r of [...ROOTS].reverse()) {
    root(r.d, r.w, r.yarn, false)
    root(r.d, r.w, r.yarn, true)
  }
  root(TAPROOT.d, TAPROOT.w, TAPROOT.yarn, false)

  // Painting blends at the edges, but a knot is one yarn or another
  const yarns = YARNS.map((hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)))
  const { data } = c.getImageData(0, 0, RUG_W, RUG_H)
  return Array.from({ length: COLS * ROWS }, (_, i) => {
    const pixel = ((Math.floor(i / COLS) + 0.5) * KNOT * RUG_W + ((i % COLS) + 0.5) * KNOT) * 4
    const away = yarns.map((y) => y.reduce((sum, v, n) => sum + (v - data[pixel + n]) ** 2, 0))
    return YARNS[away.indexOf(Math.min(...away))]
  })
}

/** The finished pile, knot by knot, each a touch lighter or darker than its neighbours. */
function weave(scale: number) {
  const cloth = document.createElement('canvas')
  cloth.width = Math.round(RUG_W * scale)
  cloth.height = Math.round(RUG_H * scale)
  const c = cloth.getContext('2d')
  if (!c) return cloth
  c.scale(cloth.width / RUG_W, cloth.height / RUG_H)
  knotChart().forEach((yarn, i) => {
    const x = (i % COLS) * KNOT
    const y = Math.floor(i / COLS) * KNOT
    // Each knot differs a little, and each dye lot of rows a little more
    let mixed = Math.imul(i + 1, 0x9e3779b1)
    mixed = Math.imul(mixed ^ (mixed >>> 15), 0x85ebca6b)
    mixed ^= mixed >>> 13
    const row = Math.floor(i / COLS)
    const grain = ((mixed >>> 0) / 2 ** 32 - 0.5) * 1.2 + Math.sin(row * 0.31) * 0.22 + Math.sin(row * 0.83) * 0.14
    c.fillStyle = yarn
    c.fillRect(x, y, KNOT, KNOT)
    c.fillStyle = 'rgb(0 0 0 / 0.2)'
    c.fillRect(x, y + KNOT - 0.8, KNOT, 0.8)
    c.fillRect(x + KNOT - 0.6, y, 0.6, KNOT)
    c.fillStyle = grain > 0 ? `rgb(255 255 255 / ${grain * 0.14})` : `rgb(0 0 0 / ${-grain * 0.16})`
    c.fillRect(x, y, KNOT - 0.6, KNOT - 0.8)
  })
  return cloth
}

export function prepareRug(canvas: HTMLCanvasElement) {
  const c = canvas.getContext('2d')
  if (!c) return null
  const lines = outlines()
  const pencil = lines.flatMap((line, i) => [byHand(line, i), byHand(line, i + 40)])
  let cloth: HTMLCanvasElement | undefined
  let clothScale = 0

  const stroke = (points: Point[], share: number) => {
    const upTo = Math.floor(points.length * share)
    if (upTo < 2) return
    c.beginPath()
    points.slice(0, upTo).forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)))
    c.stroke()
  }
  const line = (x1: number, y1: number, x2: number, y2: number) => {
    c.beginPath()
    c.moveTo(x1, y1)
    c.lineTo(x2, y2)
    c.stroke()
  }

  return (moment: number) => {
    const ratio = Math.min(2.5, window.devicePixelRatio || 1)
    const width = Math.round(canvas.clientWidth * ratio)
    if (!width) return
    const height = Math.round((width * PAGE_H) / PAGE_W)
    if (canvas.width !== width || canvas.height !== height) {
      canvas.width = width
      canvas.height = height
    }
    const scale = width / PAGE_W
    const sketched = clamp(moment / 0.27)
    const measured = clamp((moment - 0.27) / 0.2)
    const woven = clamp((moment - 0.49) / 0.41)
    const finished = ease(clamp((moment - 0.9) / 0.1))

    c.setTransform(1, 0, 0, 1, 0, 0)
    c.clearRect(0, 0, width, height)
    c.setTransform(scale, 0, 0, scale, PAD_X * scale, PAD_Y * scale)
    c.lineCap = 'round'
    c.lineJoin = 'round'

    if (finished < 1) {
      // Pencil first, every line gone over twice
      c.strokeStyle = FOREST
      c.lineWidth = 0.9
      c.globalAlpha = (0.62 - measured * 0.47) * (1 - finished)
      pencil.forEach((points, i) => stroke(points, ease(clamp(sketched * 1.7 - (i / pencil.length) * 0.7))))

      if (measured > 0) {
        // Then the same drawing squared up on a grid
        for (let x = 0; x <= RUG_W; x += 10) {
          c.globalAlpha = (x % 50 ? 0.12 : 0.3) * (1 - finished)
          c.lineWidth = 0.6
          const grown = ease(clamp(measured * 2 - x / RUG_W))
          if (grown) line(x, 0, x, RUG_H * grown)
        }
        for (let y = 0; y <= RUG_H; y += 10) {
          c.globalAlpha = (y % 50 ? 0.12 : 0.3) * (1 - finished)
          const grown = ease(clamp(measured * 2 - y / RUG_H))
          if (grown) line(0, y, RUG_W * grown, y)
        }
        c.globalAlpha = 0.85 * (1 - finished)
        c.lineWidth = 1.1
        lines.forEach((points, i) => stroke(points, ease(clamp(measured * 1.6 - (i / lines.length) * 0.6))))
        // Dimension lines, across the top and down the side
        const across = RUG_W * ease(measured)
        const down = RUG_H * ease(measured)
        c.lineWidth = 0.9
        line(0, -18, across, -18)
        line(RUG_W + 18, 0, RUG_W + 18, down)
        for (const x of [0, RUG_W / 2, RUG_W]) if (x <= across) line(x - 4, -14, x + 4, -22)
        for (const y of [0, RUG_H / 2, RUG_H]) if (y <= down) line(RUG_W + 14, y + 4, RUG_W + 22, y - 4)
      }
    }

    if (woven > 0) {
      if (!cloth || clothScale !== scale) {
        cloth = weave(scale)
        clothScale = scale
      }
      const rows = woven * ROWS
      const edge = Math.floor(rows) * KNOT
      const lay = (from: number, rowCount: number) => {
        const source = cloth as HTMLCanvasElement
        const per = source.height / ROWS
        c.drawImage(source, 0, from * per, source.width, rowCount * per, 0, from * KNOT, RUG_W, rowCount * KNOT)
      }

      if (woven < 1) {
        // The warp is strung before the first row goes in
        c.globalAlpha = 0.55
        c.strokeStyle = SAND
        c.lineWidth = 0.7
        const strung = RUG_H * ease(clamp(woven / 0.12))
        for (let x = KNOT / 2; x < RUG_W; x += KNOT) line(x, 0, x, strung)
      }
      c.globalAlpha = 1
      if (edge > 0) lay(0, Math.floor(rows))

      if (woven < 1) {
        // Loose rows ahead of the packed cloth, and the shuttle running the maroon thread across
        for (let n = 1; n <= 9; n += 2) {
          const row = Math.floor(rows) + n
          if (row < ROWS) {
            c.globalAlpha = 0.9 - n * 0.07
            lay(row, 1)
          }
        }
        c.globalAlpha = 1
        const pass = (woven * 4.5) % 1
        const x = RUG_W * (pass < 0.5 ? pass * 2 : 2 - pass * 2)
        c.strokeStyle = MAROON
        c.lineWidth = 2
        c.beginPath()
        c.moveTo(-3, 0)
        c.lineTo(-3, edge - 3)
        c.quadraticCurveTo(-3, edge + 1, 2, edge + 1)
        c.lineTo(x, edge + 1)
        c.stroke()
        c.fillStyle = EARTH
        c.beginPath()
        c.moveTo(x - 27, edge + 1)
        c.quadraticCurveTo(x, edge - 8, x + 27, edge + 1)
        c.quadraticCurveTo(x, edge + 10, x - 27, edge + 1)
        c.fill()
        c.fillStyle = MAROON
        c.beginPath()
        c.roundRect(x - 11, edge - 1, 22, 4, 2)
        c.fill()
      }
    }

    if (finished > 0) {
      // Fringe, knotted at both ends
      c.globalAlpha = 1
      c.lineWidth = 1.5
      for (let i = 0; i < RUG_W / 5; i++) {
        const x = 2.5 + i * 5
        const length = (21 + Math.sin(i * 2.7) * 3) * finished
        const sway = Math.sin(i * 1.9) * 2.4
        c.strokeStyle = i % 2 ? '#cbb184' : '#b99b6b'
        for (const [from, way] of [[0, -1], [RUG_H, 1]]) {
          c.beginPath()
          c.moveTo(x, from)
          c.quadraticCurveTo(x, from + (way * length) / 2, x + sway, from + way * length)
          c.stroke()
        }
      }
    }
    c.globalAlpha = 1
  }
}

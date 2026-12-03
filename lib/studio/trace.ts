/**
 * Line-art → colourable SVG converter for The Grounded Studio.
 *
 * Takes a black-and-white drawing (as greyscale pixels) and returns an SVG in
 * which every enclosed white area is its own <path>. The drawing's lines are
 * not traced as strokes: they are the gaps between the coloured areas, with a
 * single "outline" silhouette painted underneath that shows through the gaps.
 *
 * Self-contained on purpose (no imports, erasable TypeScript only) so the same
 * code runs in the admin's browser and in Node (scripts/studio/convert.ts).
 */

export interface TraceOptions {
  /** Pixels darker than this (0–255) count as ink. */
  threshold?: number
  /** Thicken lines by this many pixels to close small gaps in hand-drawn art. */
  closeGaps?: number
  /** Areas smaller than this fraction of the drawing are merged into the lines. */
  minRegionFraction?: number
  /** Douglas–Peucker tolerance in pixels. Higher = smaller file, rougher edges. */
  simplify?: number
  /** Rounds corners into curves (Chaikin passes, 0–3), like Potrace's smoothing. */
  smooth?: number
}

export interface TraceResult {
  svg: string
  width: number
  height: number
  regionCount: number
}

type Point = [number, number]

// Directions: 0 = east, 1 = south, 2 = west, 3 = north
const DX = [1, 0, -1, 0]
const DY = [0, 1, 0, -1]

/** Connected components of `mask`. Returns labels (0 = not in mask) and count. */
function labelComponents(mask: Uint8Array, w: number, h: number, eight: boolean) {
  const labels = new Int32Array(w * h)
  const stack = new Int32Array(w * h)
  let count = 0
  for (let start = 0; start < w * h; start++) {
    if (!mask[start] || labels[start]) continue
    count++
    let top = 0
    stack[top++] = start
    labels[start] = count
    while (top > 0) {
      const p = stack[--top]
      const x = p % w
      const y = (p - x) / w
      for (let dy = -1; dy <= 1; dy++) {
        for (let dx = -1; dx <= 1; dx++) {
          if (dx === 0 && dy === 0) continue
          if (!eight && dx !== 0 && dy !== 0) continue
          const nx = x + dx
          const ny = y + dy
          if (nx < 0 || ny < 0 || nx >= w || ny >= h) continue
          const q = ny * w + nx
          if (mask[q] && !labels[q]) {
            labels[q] = count
            stack[top++] = q
          }
        }
      }
    }
  }
  return { labels, count }
}

/**
 * Follows the outer boundary of the component containing pixel (sx, sy) along
 * pixel edges. (sx, sy) must be the component's first pixel in raster order.
 * `eight` decides whether diagonal pixel junctions count as connected.
 */
function traceBoundary(
  inside: (x: number, y: number) => boolean,
  sx: number,
  sy: number,
  eight: boolean,
): Point[] {
  const pts: Point[] = [[sx, sy]]
  let x = sx
  let y = sy
  let d = 0
  let guard = 0
  do {
    x += DX[d]
    y += DY[d]
    let r: boolean
    let l: boolean
    if (d === 0) { r = inside(x, y); l = inside(x, y - 1) }
    else if (d === 1) { r = inside(x - 1, y); l = inside(x, y) }
    else if (d === 2) { r = inside(x - 1, y - 1); l = inside(x - 1, y) }
    else { r = inside(x, y - 1); l = inside(x - 1, y - 1) }
    let nd = d
    if (eight) {
      if (l) nd = (d + 3) % 4
      else if (!r) nd = (d + 1) % 4
    } else {
      if (!r) nd = (d + 1) % 4
      else if (l) nd = (d + 3) % 4
    }
    if (nd !== d) pts.push([x, y])
    d = nd
    if (++guard > 50_000_000) break
  } while (!(x === sx && y === sy && d === 0))
  if (pts.length > 1 && pts[pts.length - 1][0] === sx && pts[pts.length - 1][1] === sy) pts.pop()
  return pts
}

function perpendicularDistance(p: Point, a: Point, b: Point) {
  const dx = b[0] - a[0]
  const dy = b[1] - a[1]
  const len = Math.hypot(dx, dy)
  if (len === 0) return Math.hypot(p[0] - a[0], p[1] - a[1])
  return Math.abs(dy * p[0] - dx * p[1] + b[0] * a[1] - b[1] * a[0]) / len
}

function douglasPeucker(points: Point[], epsilon: number): Point[] {
  if (points.length < 3) return points
  const keep = new Uint8Array(points.length)
  keep[0] = 1
  keep[points.length - 1] = 1
  const stack: Array<[number, number]> = [[0, points.length - 1]]
  while (stack.length) {
    const [s, e] = stack.pop()!
    let maxD = 0
    let idx = -1
    for (let i = s + 1; i < e; i++) {
      const dist = perpendicularDistance(points[i], points[s], points[e])
      if (dist > maxD) { maxD = dist; idx = i }
    }
    if (idx !== -1 && maxD > epsilon) {
      keep[idx] = 1
      stack.push([s, idx], [idx, e])
    }
  }
  return points.filter((_, i) => keep[i])
}

/** Simplifies a closed ring by splitting it at its farthest point from the start. */
function simplifyRing(ring: Point[], epsilon: number): Point[] {
  if (ring.length < 8) return ring
  let far = 0
  let farD = -1
  for (let i = 1; i < ring.length; i++) {
    const dd = (ring[i][0] - ring[0][0]) ** 2 + (ring[i][1] - ring[0][1]) ** 2
    if (dd > farD) { farD = dd; far = i }
  }
  const a = douglasPeucker(ring.slice(0, far + 1), epsilon)
  const b = douglasPeucker([...ring.slice(far), ring[0]], epsilon)
  return [...a.slice(0, -1), ...b.slice(0, -1)]
}

/** Chaikin corner cutting on a closed ring: each pass turns corners into curves. */
function smoothRing(ring: Point[], passes: number) {
  let out = ring
  for (let p = 0; p < passes && out.length >= 3; p++) {
    const next: Point[] = []
    for (let i = 0; i < out.length; i++) {
      const [x0, y0] = out[i]
      const [x1, y1] = out[(i + 1) % out.length]
      next.push([x0 * 0.75 + x1 * 0.25, y0 * 0.75 + y1 * 0.25], [x0 * 0.25 + x1 * 0.75, y0 * 0.25 + y1 * 0.75])
    }
    out = next
  }
  return out
}

let smoothPasses = 0

function ringToPath(ring: Point[]) {
  if (ring.length < 3) return ''
  const pts = smoothPasses ? smoothRing(ring, smoothPasses) : ring
  const f = (v: number) => (smoothPasses ? Math.round(v * 10) / 10 : v)
  let d = `M${f(pts[0][0])} ${f(pts[0][1])}`
  for (let i = 1; i < pts.length; i++) d += `L${f(pts[i][0])} ${f(pts[i][1])}`
  return d + 'Z'
}

interface RegionInfo {
  label: number
  area: number
  minX: number
  minY: number
  maxX: number
  maxY: number
  sumX: number
  sumY: number
  firstPixel: number
  touchesEdge: boolean
}

function collectRegions(labels: Int32Array, count: number, w: number, h: number) {
  const info: RegionInfo[] = []
  for (let i = 1; i <= count; i++) {
    info.push({ label: i, area: 0, minX: w, minY: h, maxX: -1, maxY: -1, sumX: 0, sumY: 0, firstPixel: -1, touchesEdge: false })
  }
  for (let p = 0; p < w * h; p++) {
    const l = labels[p]
    if (!l) continue
    const r = info[l - 1]
    const x = p % w
    const y = (p - x) / w
    r.area++
    r.sumX += x
    r.sumY += y
    if (r.firstPixel < 0) r.firstPixel = p
    if (x < r.minX) r.minX = x
    if (x > r.maxX) r.maxX = x
    if (y < r.minY) r.minY = y
    if (y > r.maxY) r.maxY = y
    if (x === 0 || y === 0 || x === w - 1 || y === h - 1) r.touchesEdge = true
  }
  return info
}

/** Outer boundary plus hole boundaries of one region, as an even-odd path. */
function regionPath(labels: Int32Array, w: number, h: number, r: RegionInfo, epsilon: number) {
  const L = r.label
  const inRegion = (x: number, y: number) => x >= 0 && y >= 0 && x < w && y < h && labels[y * w + x] === L
  const sx = r.firstPixel % w
  const sy = (r.firstPixel - sx) / w
  let d = ringToPath(simplifyRing(traceBoundary(inRegion, sx, sy, false), epsilon))

  // Holes: 8-connected pieces of "not this region" inside the bounding box
  // that don't reach the box's padded border.
  const bx = r.minX - 1
  const by = r.minY - 1
  const bw = r.maxX - r.minX + 3
  const bh = r.maxY - r.minY + 3
  const local = new Uint8Array(bw * bh)
  for (let y = 0; y < bh; y++) {
    for (let x = 0; x < bw; x++) {
      local[y * bw + x] = inRegion(bx + x, by + y) ? 0 : 1
    }
  }
  const { labels: holeLabels, count: holeCount } = labelComponents(local, bw, bh, true)
  if (holeCount > 1) {
    const holes = collectRegions(holeLabels, holeCount, bw, bh)
    for (const hole of holes) {
      if (hole.touchesEdge || hole.area < 2) continue
      const H = hole.label
      const inHole = (x: number, y: number) => x >= 0 && y >= 0 && x < bw && y < bh && holeLabels[y * bw + x] === H
      const hx = hole.firstPixel % bw
      const hy = (hole.firstPixel - hx) / bw
      const ring = simplifyRing(traceBoundary(inHole, hx, hy, true), epsilon).map(
        ([x, y]) => [x + bx, y + by] as Point,
      )
      d += ringToPath(ring)
    }
  }
  return d
}

/** Union-find helper for grouping matching regions. */
function makeUnion(n: number) {
  const parent = Int32Array.from({ length: n }, (_, i) => i)
  const find = (i: number): number => {
    while (parent[i] !== i) { parent[i] = parent[parent[i]]; i = parent[i] }
    return i
  }
  const union = (a: number, b: number) => {
    const ra = find(a)
    const rb = find(b)
    if (ra !== rb) parent[Math.max(ra, rb)] = Math.min(ra, rb)
  }
  return { find, union }
}

/** Compacts union-find roots into 0..k-1 group numbers. */
function groupIds(n: number, find: (i: number) => number) {
  const map = new Map<number, number>()
  const out: number[] = []
  for (let i = 0; i < n; i++) {
    const root = find(i)
    if (!map.has(root)) map.set(root, map.size)
    out.push(map.get(root)!)
  }
  return out
}

export function traceLineArt(
  gray: ArrayLike<number>,
  width: number,
  height: number,
  options: TraceOptions = {},
): TraceResult {
  const threshold = options.threshold ?? 170
  const closeGaps = Math.max(0, Math.round(options.closeGaps ?? 1))
  const minFraction = options.minRegionFraction ?? 0.00004
  const epsilon = options.simplify ?? 1.1
  smoothPasses = Math.max(0, Math.min(3, Math.round(options.smooth ?? 0)))

  // 1. Ink mask, thickened to close hairline gaps
  let ink = new Uint8Array(width * height)
  for (let i = 0; i < width * height; i++) ink[i] = gray[i] < threshold ? 1 : 0
  for (let pass = 0; pass < closeGaps; pass++) {
    const next = new Uint8Array(ink)
    for (let y = 0; y < height; y++) {
      for (let x = 0; x < width; x++) {
        if (ink[y * width + x]) continue
        if ((x > 0 && ink[y * width + x - 1]) || (x < width - 1 && ink[y * width + x + 1]) ||
            (y > 0 && ink[(y - 1) * width + x]) || (y < height - 1 && ink[(y + 1) * width + x])) {
          next[y * width + x] = 1
        }
      }
    }
    ink = next
  }

  // 2. Crop to the drawing, leaving a white margin so the outside is connected
  let minX = width, minY = height, maxX = -1, maxY = -1
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      if (!ink[y * width + x]) continue
      if (x < minX) minX = x
      if (x > maxX) maxX = x
      if (y < minY) minY = y
      if (y > maxY) maxY = y
    }
  }
  if (maxX < 0) throw new Error('No lines were found in this image. Try a higher threshold.')
  const pad = 2
  const w = maxX - minX + 1 + pad * 2
  const h = maxY - minY + 1 + pad * 2
  const white = new Uint8Array(w * h).fill(1)
  for (let y = minY; y <= maxY; y++) {
    for (let x = minX; x <= maxX; x++) {
      if (ink[y * width + x]) white[(y - minY + pad) * w + (x - minX + pad)] = 0
    }
  }

  // 3. Every enclosed white area is a region; areas touching the edge are outside
  const { labels, count } = labelComponents(white, w, h, false)
  const all = collectRegions(labels, count, w, h)
  const minArea = Math.max(30, Math.round(w * h * minFraction))
  const outsideLabels = new Set(all.filter(r => r.touchesEdge).map(r => r.label))
  const regions = all.filter(r => !r.touchesEdge && r.area >= minArea)
  regions.sort((a, b) => b.area - a.area)

  // 4. Outline silhouette: everything that isn't outside
  const solid = new Uint8Array(w * h)
  for (let p = 0; p < w * h; p++) solid[p] = outsideLabels.has(labels[p]) ? 0 : 1
  const { labels: solidLabels, count: solidCount } = labelComponents(solid, w, h, false)
  const solidInfo = collectRegions(solidLabels, solidCount, w, h)
  let outline = ''
  for (const s of solidInfo) {
    if (s.area < 4) continue
    const S = s.label
    const inSolid = (x: number, y: number) => x >= 0 && y >= 0 && x < w && y < h && solidLabels[y * w + x] === S
    const sx = s.firstPixel % w
    const sy = (s.firstPixel - sx) / w
    outline += ringToPath(simplifyRing(traceBoundary(inSolid, sx, sy, false), epsilon))
  }

  // 5. Groups: mirror-symmetric partners, and same-shaped repeats
  const n = regions.length
  const sym = makeUnion(n)
  const tol = Math.max(3, Math.min(w, h) * 0.012)
  const cell = tol * 2
  const grid = new Map<string, number[]>()
  const cx = regions.map(r => r.sumX / r.area)
  const cy = regions.map(r => r.sumY / r.area)
  regions.forEach((_, i) => {
    const key = `${Math.floor(cx[i] / cell)},${Math.floor(cy[i] / cell)}`
    const bucket = grid.get(key)
    if (bucket) bucket.push(i)
    else grid.set(key, [i])
  })
  const near = (x: number, y: number, area: number) => {
    const found: number[] = []
    const gx = Math.floor(x / cell)
    const gy = Math.floor(y / cell)
    for (let a = gx - 1; a <= gx + 1; a++) {
      for (let b = gy - 1; b <= gy + 1; b++) {
        for (const j of grid.get(`${a},${b}`) ?? []) {
          if (Math.hypot(cx[j] - x, cy[j] - y) <= tol && Math.abs(regions[j].area - area) <= area * 0.2) found.push(j)
        }
      }
    }
    return found
  }
  for (let i = 0; i < n; i++) {
    const area = regions[i].area
    for (const [mx, my] of [[w - 1 - cx[i], cy[i]], [cx[i], h - 1 - cy[i]], [w - 1 - cx[i], h - 1 - cy[i]]]) {
      for (const j of near(mx, my, area)) sym.union(i, j)
    }
  }
  const shape = makeUnion(n)
  const dims = regions.map(r => [r.maxX - r.minX + 1, r.maxY - r.minY + 1])
  const byArea = regions.map((_, i) => i).sort((a, b) => regions[a].area - regions[b].area)
  for (let k = 0; k < byArea.length; k++) {
    const i = byArea[k]
    for (let m = k + 1; m < byArea.length; m++) {
      const j = byArea[m]
      if (regions[j].area > regions[i].area * 1.08) break
      const [wi, hi] = dims[i]
      const [wj, hj] = dims[j]
      const close = (a: number, b: number) => Math.abs(a - b) <= Math.max(2, Math.max(a, b) * 0.08)
      if ((close(wi, wj) && close(hi, hj)) || (close(wi, hj) && close(hi, wj))) shape.union(i, j)
    }
  }
  const symIds = groupIds(n, sym.find)
  const shapeIds = groupIds(n, shape.find)

  // 6. SVG
  const parts: string[] = []
  parts.push(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" data-studio-template="1">`)
  parts.push(`<path data-part="outline" fill="#1a1714" d="${outline}"/>`)
  parts.push('<g data-part="regions" fill-rule="evenodd">')
  regions.forEach((r, i) => {
    parts.push(`<path id="r${i}" data-sym="${symIds[i]}" data-shape="${shapeIds[i]}" fill="#fefae0" d="${regionPath(labels, w, h, r, epsilon)}"/>`)
  })
  parts.push('</g></svg>')

  return { svg: parts.join('\n'), width: w, height: h, regionCount: n }
}

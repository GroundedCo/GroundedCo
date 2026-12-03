/**
 * Customer rug photo → blank, colourable line drawing, entirely in the browser.
 * The same idea as Potrace: black-and-white threshold, specks removed, smooth curves.
 *
 * 1. The rug is flattened to a straight-on view from four corners the customer
 *    places on it (a perspective warp). Round rugs use the corners of the box
 *    around them; freeform rugs are outlined point by point. Anything outside
 *    the rug's shape is ignored, and its edge becomes the design's outer line.
 * 2. Exposure is evened out, wool texture softened, and every pixel becomes
 *    dark or light at the customer's Detail level (Otsu's level by default).
 * 3. Specks are removed, and every edge between dark and light becomes a line.
 * 4. The studio's line-art tracer turns those lines into smooth fillable areas,
 *    all starting blank for the customer to colour.
 */

import { DEFAULT_OUTLINE, type RugShape } from './shared'
import { parseTemplate, type ParsedTemplate } from './template'
import { traceLineArt } from './trace'

export interface Pt { x: number; y: number }
/** Top-left, top-right, bottom-right, bottom-left, in photo pixels. */
export type Corners = [Pt, Pt, Pt, Pt]

export type { RugShape }

/**
 * Where the rug is in the photo. Rectangles and rounds use four corners (round:
 * the corners of the box around it, so a tilted photo is straightened too).
 * Freeform uses the points the customer places around its edge.
 */
export interface RugOutline { shape: RugShape; corners: Corners; points: Pt[] }

export interface PhotoTraceResult {
  template: ParsedTemplate
  fills: Record<string, string>
  outline: string
  shape: RugShape
}

/** A flattened, greyscale view of the rug, ready to threshold. `inside` is null for a rectangle. */
export interface FlatRug { gray: Float32Array; w: number; h: number; inside: Uint8Array | null }

/** Reads a photo the right way up, scaled to at most `maxSide` pixels. */
export async function readPhoto(file: File, maxSide = 1600): Promise<HTMLCanvasElement> {
  let bitmap: ImageBitmap
  try {
    bitmap = await createImageBitmap(file, { imageOrientation: 'from-image' })
  } catch {
    throw new Error('Could not read that photo. Please try a JPG or PNG.')
  }
  const scale = Math.min(1, maxSide / Math.max(bitmap.width, bitmap.height))
  const canvas = document.createElement('canvas')
  canvas.width = Math.round(bitmap.width * scale)
  canvas.height = Math.round(bitmap.height * scale)
  const ctx = canvas.getContext('2d')
  if (!ctx) throw new Error('Canvas is not available.')
  ctx.imageSmoothingQuality = 'high'
  ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height)
  bitmap.close()
  return canvas
}

export function canvasToJpeg(canvas: HTMLCanvasElement, quality = 0.82): Promise<Blob> {
  return new Promise((resolve, reject) =>
    canvas.toBlob(b => (b ? resolve(b) : reject(new Error('Could not prepare your photo.'))), 'image/jpeg', quality),
  )
}

/** Starting corners: a little inside the photo's edges. */
export function defaultCorners(w: number, h: number): Corners {
  const mx = w * 0.08
  const my = h * 0.08
  return [{ x: mx, y: my }, { x: w - mx, y: my }, { x: w - mx, y: h - my }, { x: mx, y: h - my }]
}

/** Starting freeform outline: ten points on an oval a little inside the photo. */
export function defaultPoints(w: number, h: number): Pt[] {
  return Array.from({ length: 10 }, (_, i) => {
    const a = (i / 10) * Math.PI * 2 - Math.PI / 2
    return { x: w / 2 + Math.cos(a) * w * 0.38, y: h / 2 + Math.sin(a) * h * 0.38 }
  })
}

/**
 * A closed smooth curve through the customer's points (Catmull-Rom), so a
 * freeform edge follows the rug's curves instead of cutting straight across.
 */
export function smoothOutline(points: Pt[], perSegment = 12): Pt[] {
  const n = points.length
  if (n < 3) return points
  const out: Pt[] = []
  for (let i = 0; i < n; i++) {
    const p0 = points[(i - 1 + n) % n], p1 = points[i], p2 = points[(i + 1) % n], p3 = points[(i + 2) % n]
    for (let k = 0; k < perSegment; k++) {
      const t = k / perSegment, t2 = t * t, t3 = t2 * t
      const f = (a: number, b: number, c: number, d: number) =>
        0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t2 + (3 * b - a - 3 * c + d) * t3)
      out.push({ x: f(p0.x, p1.x, p2.x, p3.x), y: f(p0.y, p1.y, p2.y, p3.y) })
    }
  }
  return out
}

/** Middle of the curve between point i and the next: where a new point is added. */
export function curveMidpoint(points: Pt[], i: number): Pt {
  return smoothOutline([points[(i - 1 + points.length) % points.length], points[i], points[(i + 1) % points.length], points[(i + 2) % points.length]], 2)[3]
}

/** The box around a freeform outline, as corners. */
function boundsCorners(points: Pt[]): Corners {
  const xs = points.map(p => p.x)
  const ys = points.map(p => p.y)
  const [x0, x1, y0, y1] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)]
  return [{ x: x0, y: y0 }, { x: x1, y: y0 }, { x: x1, y: y1 }, { x: x0, y: y1 }]
}

/** The four corners the photo is flattened from. */
const frameOf = (o: RugOutline): Corners => (o.shape === 'free' ? boundsCorners(smoothOutline(o.points)) : o.corners)

/**
 * Which pixels of a flattened w×h view belong to the rug (1) or not (0).
 * Null for a rectangle, where every pixel does.
 */
function shapeMask(o: RugOutline, w: number, h: number): Uint8Array | null {
  if (o.shape === 'rect') return null
  const mask = new Uint8Array(w * h)
  if (o.shape === 'round') {
    const rx = w / 2, ry = h / 2
    for (let y = 0; y < h; y++) {
      const dy = (y + 0.5 - ry) / ry
      const half = dy * dy < 1 ? rx * Math.sqrt(1 - dy * dy) : -1
      for (let x = Math.max(0, Math.ceil(rx - half - 0.5)); x < Math.min(w, Math.floor(rx + half - 0.5) + 1); x++) mask[y * w + x] = 1
    }
    return mask
  }
  // Freeform: the outline in flattened coordinates, filled row by row (even-odd)
  const curve = smoothOutline(o.points)
  const [tl, , br] = boundsCorners(curve)
  const sx = w / Math.max(1, br.x - tl.x)
  const sy = h / Math.max(1, br.y - tl.y)
  const poly = curve.map(p => ({ x: (p.x - tl.x) * sx, y: (p.y - tl.y) * sy }))
  const xs: number[] = []
  for (let y = 0; y < h; y++) {
    const cy = y + 0.5
    xs.length = 0
    for (let i = 0; i < poly.length; i++) {
      const a = poly[i], b = poly[(i + 1) % poly.length]
      if ((a.y <= cy) !== (b.y <= cy)) xs.push(a.x + ((cy - a.y) / (b.y - a.y)) * (b.x - a.x))
    }
    xs.sort((m, n) => m - n)
    for (let k = 0; k + 1 < xs.length; k += 2) {
      for (let x = Math.max(0, Math.ceil(xs[k] - 0.5)); x < Math.min(w, Math.floor(xs[k + 1] - 0.5) + 1); x++) mask[y * w + x] = 1
    }
  }
  return mask
}

/** The outline drawn over the photo, in photo pixels (round: the oval, bent to the corners). */
export function outlinePolygon(o: RugOutline): Pt[] {
  if (o.shape === 'free') return smoothOutline(o.points)
  if (o.shape === 'rect') return o.corners
  const map = squareToQuad(o.corners)
  return Array.from({ length: 72 }, (_, i) => {
    const a = (i / 72) * Math.PI * 2
    const [x, y] = map(0.5 + Math.cos(a) / 2, 0.5 + Math.sin(a) / 2)
    return { x, y }
  })
}

const dist = (a: Pt, b: Pt) => Math.hypot(a.x - b.x, a.y - b.y)

/** Width ÷ height of the rug the corners outline. */
export function cornersAspect(c: Corners) {
  const w = (dist(c[0], c[1]) + dist(c[3], c[2])) / 2
  const h = (dist(c[0], c[3]) + dist(c[1], c[2])) / 2
  return h > 0 ? w / h : 1
}

/** Maps the unit square onto the quad (Heckbert's square-to-quad projection). */
function squareToQuad([p0, p1, p2, p3]: Corners) {
  const dx1 = p1.x - p2.x, dx2 = p3.x - p2.x, dx3 = p0.x - p1.x + p2.x - p3.x
  const dy1 = p1.y - p2.y, dy2 = p3.y - p2.y, dy3 = p0.y - p1.y + p2.y - p3.y
  let g = 0
  let h = 0
  if (Math.abs(dx3) > 1e-9 || Math.abs(dy3) > 1e-9) {
    const det = dx1 * dy2 - dx2 * dy1
    if (Math.abs(det) < 1e-9) throw new Error('Those corners overlap. Spread them out around the rug.')
    g = (dx3 * dy2 - dx2 * dy3) / det
    h = (dx1 * dy3 - dx3 * dy1) / det
  }
  const a = p1.x - p0.x + g * p1.x, b = p3.x - p0.x + h * p3.x, c = p0.x
  const d = p1.y - p0.y + g * p1.y, e = p3.y - p0.y + h * p3.y, f = p0.y
  return (u: number, v: number): [number, number] => {
    const w = g * u + h * v + 1
    return [(a * u + b * v + c) / w, (d * u + e * v + f) / w]
  }
}

/** Box blur on one channel, run twice (close to a Gaussian). */
function blur(px: Float32Array, w: number, h: number, r: number) {
  if (r < 1) return
  const tmp = new Float32Array(px.length)
  const pass = (from: Float32Array, to: Float32Array, horizontal: boolean) => {
    const len = horizontal ? w : h
    const lines = horizontal ? h : w
    for (let line = 0; line < lines; line++) {
      const at = (k: number) => (horizontal ? line * w + k : k * w + line)
      let sum = 0
      for (let k = -r; k <= r; k++) sum += from[at(Math.min(len - 1, Math.max(0, k)))]
      for (let k = 0; k < len; k++) {
        to[at(k)] = sum / (2 * r + 1)
        sum += from[at(Math.min(len - 1, k + r + 1))] - from[at(Math.max(0, k - r))]
      }
    }
  }
  for (let i = 0; i < 2; i++) {
    pass(px, tmp, true)
    pass(tmp, px, false)
  }
}

/**
 * The rug inside `corners`, flattened to at most `size` pixels on its long side,
 * as greyscale with exposure stretched (darkest and lightest 0.5% to 0 and 255).
 */
export function flattenRug(photo: HTMLCanvasElement, rugOutline: RugOutline, size: number): FlatRug {
  const ctx = photo.getContext('2d', { willReadFrequently: true })
  if (!ctx) throw new Error('Canvas is not available.')
  const { width: sw, height: sh, data } = ctx.getImageData(0, 0, photo.width, photo.height)
  const corners = frameOf(rugOutline)
  const aspect = cornersAspect(corners)
  const w = Math.round(aspect >= 1 ? size : size * aspect)
  const h = Math.round(aspect >= 1 ? size / aspect : size)
  if (w < 40 || h < 40) throw new Error('The rug outline is too narrow. Move the dots onto the rug’s edges.')
  const inside = shapeMask(rugOutline, w, h)

  const map = squareToQuad(corners)
  const gray = new Float32Array(w * h)
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      let [sx, sy] = map((x + 0.5) / w, (y + 0.5) / h)
      sx = Math.min(sw - 1.001, Math.max(0, sx - 0.5))
      sy = Math.min(sh - 1.001, Math.max(0, sy - 0.5))
      const x0 = Math.floor(sx), y0 = Math.floor(sy)
      const fx = sx - x0, fy = sy - y0
      const i00 = (y0 * sw + x0) * 4, i10 = i00 + 4, i01 = i00 + sw * 4, i11 = i01 + 4
      const lum = (i: number) => 0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2]
      gray[y * w + x] = (lum(i00) * (1 - fx) + lum(i10) * fx) * (1 - fy) + (lum(i01) * (1 - fx) + lum(i11) * fx) * fy
    }
  }

  // Even out exposure, judged on the rug alone (not the floor around a round rug)
  const hist = new Int32Array(256)
  let count = 0
  for (let i = 0; i < gray.length; i++) if (!inside || inside[i]) { hist[Math.max(0, Math.min(255, Math.round(gray[i])))]++; count++ }
  let lo = 0, hi = 255, acc = 0
  for (; lo < 255 && (acc += hist[lo]) < count * 0.005; lo++);
  acc = 0
  for (; hi > 0 && (acc += hist[hi]) < count * 0.005; hi--);
  if (hi - lo > 16) for (let i = 0; i < gray.length; i++) gray[i] = Math.max(0, Math.min(255, ((gray[i] - lo) * 255) / (hi - lo)))

  // Soften wool texture so it doesn't speckle the threshold
  blur(gray, w, h, Math.max(1, Math.round(size / 450)))
  return { gray, w, h, inside }
}

/** Otsu's method: the level that best splits the rug into dark and light. */
export function autoLevel(rug: FlatRug) {
  const hist = new Float64Array(256)
  let total = 0
  for (let i = 0; i < rug.gray.length; i++) {
    if (rug.inside && !rug.inside[i]) continue
    hist[Math.max(0, Math.min(255, Math.round(rug.gray[i])))]++
    total++
  }
  let sum = 0
  for (let i = 0; i < 256; i++) sum += i * hist[i]
  let sumB = 0, wB = 0, best = 0, level = 128
  for (let t = 0; t < 256; t++) {
    wB += hist[t]
    if (!wB) continue
    const wF = total - wB
    if (!wF) break
    sumB += t * hist[t]
    const between = wB * wF * (sumB / wB - (sum - sumB) / wF) ** 2
    if (between > best) { best = between; level = t }
  }
  return level
}

/** Dark (1) / light (0) mask with specks smaller than `minArea` absorbed. */
function bilevel(rug: FlatRug, level: number, minArea: number) {
  const { gray, w, h } = rug
  const mask = new Uint8Array(w * h)
  for (let i = 0; i < mask.length; i++) mask[i] = gray[i] < level && (!rug.inside || rug.inside[i]) ? 1 : 0
  // Like Potrace's "turd size": flip any patch too small to weave
  const seen = new Uint8Array(w * h)
  const stack = new Int32Array(w * h)
  const members: number[] = []
  for (let start = 0; start < mask.length; start++) {
    if (seen[start]) continue
    const v = mask[start]
    members.length = 0
    let top = 0
    stack[top++] = start
    seen[start] = 1
    while (top) {
      const p = stack[--top]
      members.push(p)
      const x = p % w
      if (x > 0 && !seen[p - 1] && mask[p - 1] === v) { seen[p - 1] = 1; stack[top++] = p - 1 }
      if (x < w - 1 && !seen[p + 1] && mask[p + 1] === v) { seen[p + 1] = 1; stack[top++] = p + 1 }
      if (p >= w && !seen[p - w] && mask[p - w] === v) { seen[p - w] = 1; stack[top++] = p - w }
      if (p < w * (h - 1) && !seen[p + w] && mask[p + w] === v) { seen[p + w] = 1; stack[top++] = p + w }
    }
    if (members.length < minArea) for (const p of members) mask[p] = 1 - v
  }
  return mask
}

/** Specks are dropped below this share of the rug's area. */
const SPECK = 0.00025

/** Paints the black-and-white view the trace will follow, for the live preview. */
export function drawPreview(rug: FlatRug, level: number, canvas: HTMLCanvasElement) {
  const mask = bilevel(rug, level, Math.round(rug.w * rug.h * SPECK))
  canvas.width = rug.w
  canvas.height = rug.h
  const ctx = canvas.getContext('2d')
  if (!ctx) return
  const img = ctx.createImageData(rug.w, rug.h)
  for (let i = 0; i < mask.length; i++) {
    if (rug.inside && !rug.inside[i]) continue // left clear, so the rug's own shape shows
    const [r, g, b] = mask[i] ? [26, 23, 20] : [254, 250, 224]
    img.data[i * 4] = r; img.data[i * 4 + 1] = g; img.data[i * 4 + 2] = b; img.data[i * 4 + 3] = 255
  }
  ctx.putImageData(img, 0, 0)
}

/** Traces the flattened rug at `level` into a blank, colourable template. */
export function traceRugPhoto(photo: HTMLCanvasElement, rugOutline: RugOutline, level: number): PhotoTraceResult {
  const rug = flattenRug(photo, rugOutline, 720)
  const { w, h } = rug
  const mask = bilevel(rug, level, Math.round(w * h * SPECK))

  // Twice the size, smoothed by majority so edges curve instead of stepping
  const W = w * 2
  const H = h * 2
  const big = new Uint8Array(W * H)
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) big[y * W + x] = mask[(y >> 1) * w + (x >> 1)]
  const smooth = new Uint8Array(W * H)
  const R = 2
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      let dark = 0, all = 0
      for (let dy = -R; dy <= R; dy++) {
        const yy = Math.min(H - 1, Math.max(0, y + dy))
        for (let dx = -R; dx <= R; dx++) { dark += big[yy * W + Math.min(W - 1, Math.max(0, x + dx))]; all++ }
      }
      smooth[y * W + x] = dark * 2 > all ? 1 : 0
    }
  }

  // A line wherever dark meets light inside the rug, plus a band along the rug's
  // bound edge (the frame of a rectangle, the rim of a round or freeform rug)
  const inside = shapeMask(rugOutline, W, H)
  const isIn = (x: number, y: number) => x >= 0 && y >= 0 && x < W && y < H && (!inside || inside[y * W + x] === 1)
  const BAND = 3
  const RIM: [number, number][] = [[BAND, 0], [-BAND, 0], [0, BAND], [0, -BAND], [2, 2], [-2, 2], [2, -2], [-2, -2]]
  const gray = new Uint8Array(W * H).fill(255)
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      if (!isIn(x, y)) continue
      const p = y * W + x
      const rim = RIM.some(([dx, dy]) => !isIn(x + dx, y + dy))
      if (rim || (isIn(x + 1, y) && smooth[p] !== smooth[p + 1]) || (isIn(x, y + 1) && smooth[p] !== smooth[p + W])) gray[p] = 0
    }
  }
  const traced = traceLineArt(gray, W, H, { threshold: 128, closeGaps: 1, minRegionFraction: 0.00004, simplify: 1.2, smooth: 2 })
  const template = parseTemplate(traced.svg)
  if (!template.regions.length) throw new Error('No shapes were found. Try moving the Detail slider, or check the outline.')

  // Every area starts blank: the customer chooses the colours
  return { template, fills: {}, outline: DEFAULT_OUTLINE, shape: rugOutline.shape }
}

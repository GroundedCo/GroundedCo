/**
 * Customer rug photo → blank, colourable line drawing, entirely in the browser.
 * The same idea as Potrace: black-and-white threshold, specks removed, smooth curves.
 *
 * 1. The rug is flattened to a straight-on view from four corners the customer
 *    places on it (a perspective warp).
 * 2. Exposure is evened out, wool texture softened, and every pixel becomes
 *    dark or light at the customer's Detail level (Otsu's level by default).
 * 3. Specks are removed, and every edge between dark and light becomes a line.
 * 4. The studio's line-art tracer turns those lines into smooth fillable areas,
 *    all starting blank for the customer to colour.
 */

import { DEFAULT_OUTLINE } from './shared'
import { parseTemplate, type ParsedTemplate } from './template'
import { traceLineArt } from './trace'

export interface Pt { x: number; y: number }
/** Top-left, top-right, bottom-right, bottom-left, in photo pixels. */
export type Corners = [Pt, Pt, Pt, Pt]

export interface PhotoTraceResult {
  template: ParsedTemplate
  fills: Record<string, string>
  outline: string
}

/** A flattened, greyscale view of the rug, ready to threshold. */
export interface FlatRug { gray: Float32Array; w: number; h: number }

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
export function flattenRug(photo: HTMLCanvasElement, corners: Corners, size: number): FlatRug {
  const ctx = photo.getContext('2d', { willReadFrequently: true })
  if (!ctx) throw new Error('Canvas is not available.')
  const { width: sw, height: sh, data } = ctx.getImageData(0, 0, photo.width, photo.height)
  const aspect = cornersAspect(corners)
  const w = Math.round(aspect >= 1 ? size : size * aspect)
  const h = Math.round(aspect >= 1 ? size / aspect : size)
  if (w < 40 || h < 40) throw new Error('The rug outline is too narrow. Move the corners onto the rug’s edges.')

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

  // Even out exposure
  const hist = new Int32Array(256)
  for (const v of gray) hist[Math.max(0, Math.min(255, Math.round(v)))]++
  let lo = 0, hi = 255, acc = 0
  for (; lo < 255 && (acc += hist[lo]) < gray.length * 0.005; lo++);
  acc = 0
  for (; hi > 0 && (acc += hist[hi]) < gray.length * 0.005; hi--);
  if (hi - lo > 16) for (let i = 0; i < gray.length; i++) gray[i] = Math.max(0, Math.min(255, ((gray[i] - lo) * 255) / (hi - lo)))

  // Soften wool texture so it doesn't speckle the threshold
  blur(gray, w, h, Math.max(1, Math.round(size / 450)))
  return { gray, w, h }
}

/** Otsu's method: the level that best splits the rug into dark and light. */
export function autoLevel(rug: FlatRug) {
  const hist = new Float64Array(256)
  for (const v of rug.gray) hist[Math.max(0, Math.min(255, Math.round(v)))]++
  const total = rug.gray.length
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
  for (let i = 0; i < mask.length; i++) mask[i] = gray[i] < level ? 1 : 0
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
    const [r, g, b] = mask[i] ? [26, 23, 20] : [254, 250, 224]
    img.data[i * 4] = r; img.data[i * 4 + 1] = g; img.data[i * 4 + 2] = b; img.data[i * 4 + 3] = 255
  }
  ctx.putImageData(img, 0, 0)
}

/** Traces the flattened rug at `level` into a blank, colourable template. */
export function traceRugPhoto(photo: HTMLCanvasElement, corners: Corners, level: number): PhotoTraceResult {
  const rug = flattenRug(photo, corners, 720)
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

  // A line wherever dark meets light, plus a frame for the rug's bound edge
  const gray = new Uint8Array(W * H).fill(255)
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      const p = y * W + x
      const edge = x < 3 || y < 3 || x >= W - 3 || y >= H - 3
      if (edge || (x < W - 1 && smooth[p] !== smooth[p + 1]) || (y < H - 1 && smooth[p] !== smooth[p + W])) gray[p] = 0
    }
  }
  const traced = traceLineArt(gray, W, H, { threshold: 128, closeGaps: 1, minRegionFraction: 0.00004, simplify: 1.2, smooth: 2 })
  const template = parseTemplate(traced.svg)
  if (!template.regions.length) throw new Error('No shapes were found. Try moving the Detail slider, or check the corners.')

  // Every area starts blank: the customer chooses the colours
  return { template, fills: {}, outline: DEFAULT_OUTLINE }
}

/** A partner's logo for the spine of their book: trimmed to its edges, with the colours it sits in. */
export interface PartnerLogo { src: string; width: number; height: number; ground: string; ink: string }

type Rgb = [number, number, number]
const CREAM: Rgb = [254, 250, 224]
const FOREST: Rgb = [1, 71, 46]
const READABLE = 4.5
const DIFFERENT = 44 // further from the background than a photo's grain or a faint ghost

const hex = (c: Rgb) => '#' + c.map((v) => Math.round(v).toString(16).padStart(2, '0')).join('')
const far = (a: Rgb, b: Rgb) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2])
const light = (c: Rgb) => {
  const [r, g, b] = c.map((v) => (v / 255 <= 0.04045 ? v / 255 / 12.92 : ((v / 255 + 0.055) / 1.055) ** 2.4))
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}
export const contrast = (a: Rgb, b: Rgb) => (Math.max(light(a), light(b)) + 0.05) / (Math.min(light(a), light(b)) + 0.05)

/** The colour most of these share, averaged within its own shade so grain does not matter. */
function commonest(colours: Rgb[]): Rgb {
  const shades = new Map<number, [number, number, number, number]>()
  for (const [r, g, b] of colours) {
    const key = ((r >> 4) << 8) | ((g >> 4) << 4) | (b >> 4)
    const sum = shades.get(key) ?? [0, 0, 0, 0]
    shades.set(key, [sum[0] + r, sum[1] + g, sum[2] + b, sum[3] + 1])
  }
  const [r, g, b, n] = [...shades.values()].reduce((best, s) => (s[3] > best[3] ? s : best), [0, 0, 0, 0])
  return n ? [r / n, g / n, b / n] : FOREST
}

/** Finds the logo in a picture's pixels (RGBA): where it is, the colour behind it, and a colour for words beside it. */
export function readLogo(data: ArrayLike<number>, width: number, height: number) {
  const at = (x: number, y: number): Rgb => { const i = (y * width + x) * 4; return [data[i], data[i + 1], data[i + 2]] }
  const solid = (x: number, y: number) => data[(y * width + x) * 4 + 3] > 127

  const edge: [number, number][] = []
  for (let x = 0; x < width; x++) edge.push([x, 0], [x, height - 1])
  for (let y = 0; y < height; y++) edge.push([0, y], [width - 1, y])
  const cutOut = edge.filter(([x, y]) => !solid(x, y)).length > edge.length / 2
  const behind = commonest(edge.filter(([x, y]) => solid(x, y)).map(([x, y]) => at(x, y)))
  const marked = (x: number, y: number) => solid(x, y) && (cutOut || far(at(x, y), behind) > DIFFERENT)

  const rows = new Uint32Array(height)
  const columns = new Uint32Array(width)
  const marks: Rgb[] = []
  for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) if (marked(x, y)) { rows[y]++; columns[x]++; marks.push(at(x, y)) }
  const first = (counts: Uint32Array) => counts.findIndex((n) => n > 1) // a lone speck is not the logo
  const last = (counts: Uint32Array) => counts.findLastIndex((n) => n > 1)
  const found = first(rows) >= 0 && first(columns) >= 0
  const box = found
    ? { x: first(columns), y: first(rows), width: last(columns) - first(columns) + 1, height: last(rows) - first(rows) + 1 }
    : { x: 0, y: 0, width, height }

  // A cut-out logo has no colour behind it, so it gets whichever of ours shows it best
  const mark = commonest(marks)
  const ground = cutOut ? (contrast(mark, CREAM) >= contrast(mark, FOREST) ? CREAM : FOREST) : behind
  const towards = light(ground) > 0.18 ? 0 : 255
  let ink = mark
  for (let i = 0; i < 40 && contrast(ink, ground) < READABLE; i++) ink = ink.map((v) => v + (towards - v) * 0.08) as Rgb
  return { box, ground: hex(ground), ink: hex(ink) }
}

const LONGEST = 118 // px down the spine
const ACROSS = 45 // px, on a 52 px spine

/** How a logo sits on a spine: wide ones run down it, the rest stand upright. Sizes are before turning. */
export function onSpine({ width, height }: Pick<PartnerLogo, 'width' | 'height'>) {
  const ratio = width / height
  const turned = ratio > 1.3
  const w = turned ? Math.min(LONGEST * (ratio > 4 ? 1.35 : 1), ACROSS * ratio) : Math.min(ACROSS, LONGEST * ratio)
  return { turned, width: Math.round(w), height: Math.round(w / ratio) }
}

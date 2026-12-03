/** Browser helpers: read a studio SVG, recolour it, and render it to PNG. */

import { BLANK_FILL } from './shared'
import { traceLineArt, type TraceOptions, type TraceResult } from './trace'

export interface Region {
  id: string
  d: string
  sym: string
  shape: string
}

export interface ParsedTemplate {
  width: number
  height: number
  outline: string
  regions: Region[]
}

const cache = new Map<string, Promise<ParsedTemplate>>()

export function parseTemplate(svgText: string): ParsedTemplate {
  const doc = new DOMParser().parseFromString(svgText, 'image/svg+xml')
  const svg = doc.querySelector('svg')
  if (!svg || doc.querySelector('parsererror')) throw new Error('This file is not a valid SVG.')
  if (!svg.hasAttribute('data-studio-template')) throw new Error('This SVG was not made by the Studio converter.')
  const box = (svg.getAttribute('viewBox') ?? '').split(/[\s,]+/).map(Number)
  const width = box[2] || Number(svg.getAttribute('width')) || 1000
  const height = box[3] || Number(svg.getAttribute('height')) || 1000
  const outline = [...svg.querySelectorAll('path[data-part="outline"]')].map(p => p.getAttribute('d') ?? '').join('')
  const regions = [...svg.querySelectorAll('g[data-part="regions"] > path')]
    .map(p => ({
      id: p.getAttribute('id') ?? '',
      d: p.getAttribute('d') ?? '',
      sym: p.getAttribute('data-sym') ?? '',
      shape: p.getAttribute('data-shape') ?? '',
    }))
    // Only keep plain path data: no attributes, markup or scripts survive parsing
    .filter(r => /^r\d+$/.test(r.id) && /^[MLZ0-9.\s-]+$/i.test(r.d))
  if (!/^[MLZ0-9.\s-]*$/i.test(outline)) throw new Error('This SVG contains unsupported shapes.')
  return { width, height, outline, regions }
}

/** Clean studio SVG rebuilt from parsed data (drops anything else the file held). */
export function serializeTemplate(tpl: ParsedTemplate) {
  const clean = (s: string) => s.replace(/[^0-9a-z-]/gi, '')
  return [
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${tpl.width} ${tpl.height}" width="${tpl.width}" height="${tpl.height}" data-studio-template="1">`,
    `<path data-part="outline" fill="#1a1714" d="${tpl.outline}"/>`,
    '<g data-part="regions" fill-rule="evenodd">',
    ...tpl.regions.map(r => `<path id="${r.id}" data-sym="${clean(r.sym)}" data-shape="${clean(r.shape)}" fill="${BLANK_FILL}" d="${r.d}"/>`),
    '</g></svg>',
  ].join('\n')
}

export function loadTemplate(url: string) {
  let pending = cache.get(url)
  if (!pending) {
    pending = fetch(url)
      .then(res => {
        if (!res.ok) throw new Error(`Could not load pattern (${res.status})`)
        return res.text()
      })
      .then(parseTemplate)
    pending.catch(() => cache.delete(url))
    cache.set(url, pending)
  }
  return pending
}

const esc = (s: string) => s.replace(/[^#0-9a-fA-F]/g, '')

/**
 * Tufted wool, lit from the top left, without redrawing the design:
 * - colour edges are nudged by fine noise so they look like yarn, not vector lines
 * - a height map (cut-pile bumps on a rounded, bound edge) is lit and multiplied on
 * - broad soft patches vary the shade, as pile does when it lies different ways
 * - a faint highlight catches the raised rim
 * Sizes scale with the template width. Edge and pile weights sum to 1: filter
 * values clip at 1, which would flatten the surface.
 */
function woolFilter(width: number) {
  const s = (k: number, digits = 2) => (width * k).toFixed(digits)
  const f = (k: number) => (k / width).toFixed(5)
  return `<filter id="wool" x="0" y="0" width="100%" height="100%" color-interpolation-filters="sRGB">
<feTurbulence type="fractalNoise" baseFrequency="${f(716)}" numOctaves="2" seed="7" result="noise"/>
<feDisplacementMap in="SourceGraphic" in2="noise" scale="${s(0.0021)}" xChannelSelector="R" yChannelSelector="G" result="fuzzy"/>
<feColorMatrix in="noise" type="matrix" values="0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 1 0 0 0 0" result="pileRaw"/>
<feGaussianBlur in="pileRaw" stdDeviation="${s(0.0003)}" result="pileHeight"/>
<feGaussianBlur in="SourceAlpha" stdDeviation="${s(0.0034)}" result="edgeHeight"/>
<feComposite in="edgeHeight" in2="pileHeight" operator="arithmetic" k1="0" k2="0.84" k3="0.16" k4="0" result="height"/>
<feDiffuseLighting in="height" surfaceScale="${s(0.0059)}" diffuseConstant="1.2" lighting-color="#ffffff" result="light">
<feDistantLight azimuth="225" elevation="56"/>
</feDiffuseLighting>
<feTurbulence type="fractalNoise" baseFrequency="${f(4.8)}" numOctaves="2" seed="11" result="patches"/>
<feColorMatrix in="patches" type="saturate" values="0" result="shade"/>
<feComposite in="light" in2="shade" operator="arithmetic" k1="0.16" k2="0.92" k3="0" k4="0" result="shadedLight"/>
<feComposite in="fuzzy" in2="shadedLight" operator="arithmetic" k1="1" k2="0" k3="0" k4="0" result="lit"/>
<feSpecularLighting in="edgeHeight" surfaceScale="${s(0.005)}" specularConstant="0.6" specularExponent="30" lighting-color="#fff6e8" result="rim">
<feDistantLight azimuth="225" elevation="40"/>
</feSpecularLighting>
<feComposite in="lit" in2="rim" operator="arithmetic" k1="0" k2="1" k3="0.5" k4="0" result="finished"/>
<feComposite in="finished" in2="SourceAlpha" operator="in"/>
</filter>`
}

/**
 * Full SVG markup of a coloured design. With `rug`, adds a wool texture so it
 * reads as a finished tufted rug (no fringe: tufted rugs have bound edges).
 */
export function designMarkup(
  tpl: ParsedTemplate,
  fills: Record<string, string>,
  outline: string,
  opts: { rug?: boolean } = {},
) {
  const w = tpl.width
  const h = tpl.height
  const out: string[] = [
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}">`,
  ]
  if (opts.rug) out.push(`<defs>${woolFilter(w)}</defs>`)
  out.push(`<g${opts.rug ? ' filter="url(#wool)"' : ''}>`)
  out.push(`<path d="${tpl.outline}" fill="${esc(outline)}"/>`)
  out.push('<g fill-rule="evenodd">')
  for (const r of tpl.regions) out.push(`<path d="${r.d}" fill="${esc(fills[r.id] ?? BLANK_FILL)}"/>`)
  out.push('</g></g></svg>')
  return out.join('')
}

export async function markupToPng(markup: string, width: number): Promise<Blob> {
  const url = URL.createObjectURL(new Blob([markup], { type: 'image/svg+xml' }))
  try {
    const img = new Image()
    img.decoding = 'async'
    await new Promise<void>((resolve, reject) => {
      img.onload = () => resolve()
      img.onerror = () => reject(new Error('Could not render the design.'))
      img.src = url
    })
    const scale = width / img.naturalWidth
    const canvas = document.createElement('canvas')
    canvas.width = Math.round(img.naturalWidth * scale)
    canvas.height = Math.round(img.naturalHeight * scale)
    const ctx = canvas.getContext('2d')
    if (!ctx) throw new Error('Canvas is not available.')
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height)
    return await new Promise<Blob>((resolve, reject) =>
      canvas.toBlob(b => (b ? resolve(b) : reject(new Error('Could not export the design.'))), 'image/png'),
    )
  } finally {
    URL.revokeObjectURL(url)
  }
}

export function downloadBlob(blob: Blob, fileName: string) {
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = fileName
  document.body.appendChild(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

/**
 * Admin upload: any line drawing (JPG, PNG, WebP or SVG) → studio template SVG.
 * The image is redrawn at a working size, turned greyscale and traced.
 */
export async function convertDrawing(file: File, options: TraceOptions = {}): Promise<TraceResult & { previewUrl: string }> {
  const url = URL.createObjectURL(file)
  try {
    const img = new Image()
    await new Promise<void>((resolve, reject) => {
      img.onload = () => resolve()
      img.onerror = () => reject(new Error('Could not read that image.'))
      img.src = url
    })
    const natW = img.naturalWidth || 1200
    const natH = img.naturalHeight || 1200
    const scale = 1800 / Math.max(natW, natH)
    const w = Math.round(natW * scale)
    const h = Math.round(natH * scale)
    const canvas = document.createElement('canvas')
    canvas.width = w
    canvas.height = h
    const ctx = canvas.getContext('2d', { willReadFrequently: true })
    if (!ctx) throw new Error('Canvas is not available.')
    ctx.fillStyle = '#ffffff'
    ctx.fillRect(0, 0, w, h)
    ctx.imageSmoothingQuality = 'high'
    ctx.drawImage(img, 0, 0, w, h)
    const rgba = ctx.getImageData(0, 0, w, h).data
    const gray = new Uint8Array(w * h)
    for (let i = 0; i < w * h; i++) {
      gray[i] = Math.round(0.299 * rgba[i * 4] + 0.587 * rgba[i * 4 + 1] + 0.114 * rgba[i * 4 + 2])
    }
    const result = traceLineArt(gray, w, h, options)
    const previewUrl = URL.createObjectURL(new Blob([result.svg], { type: 'image/svg+xml' }))
    return { ...result, previewUrl }
  } finally {
    URL.revokeObjectURL(url)
  }
}

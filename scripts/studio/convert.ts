/**
 * Converts a line drawing (JPEG/PNG) into a Grounded Studio SVG template.
 *
 *   node scripts/studio/convert.ts <input.jpg> <output.svg> [threshold] [closeGaps] [preview.png]
 *
 * Uses the same converter as the admin upload (lib/studio/trace.ts).
 */
import { writeFileSync } from 'node:fs'
import sharp from 'sharp'

import { traceLineArt } from '../../lib/studio/trace.ts'

const [input, output, thresholdArg, gapsArg, previewPath] = process.argv.slice(2)
if (!input || !output) {
  console.error('Usage: node scripts/studio/convert.ts <input> <output.svg> [threshold] [closeGaps] [preview.png]')
  process.exit(1)
}

const LONG_SIDE = 1800
const meta = await sharp(input).metadata()
const scale = LONG_SIDE / Math.max(meta.width ?? LONG_SIDE, meta.height ?? LONG_SIDE)
const { data, info } = await sharp(input)
  .flatten({ background: '#ffffff' })
  .greyscale()
  .resize({ width: Math.round((meta.width ?? LONG_SIDE) * scale), kernel: 'lanczos3' })
  .raw()
  .toBuffer({ resolveWithObject: true })

const started = Date.now()
const result = traceLineArt(data, info.width, info.height, {
  threshold: thresholdArg ? Number(thresholdArg) : undefined,
  closeGaps: gapsArg ? Number(gapsArg) : undefined,
})
writeFileSync(output, result.svg)
console.log(`${output}: ${result.regionCount} regions, ${result.width}×${result.height}, ${(result.svg.length / 1024).toFixed(0)} KB, ${Date.now() - started} ms`)

if (previewPath) {
  // Colour every region with a random palette shade so gaps and merges are easy to spot
  const shades = ['#ccd5ae', '#a3b18a', '#e9edc9', '#7d5a3c', '#800000', '#01472e', '#fefae0']
  let i = 0
  const coloured = result.svg.replace(/fill="#fefae0"/g, () => `fill="${shades[(i++ * 7919) % shades.length]}"`)
  await sharp(Buffer.from(coloured)).resize({ width: 900 }).png().toFile(previewPath)
}

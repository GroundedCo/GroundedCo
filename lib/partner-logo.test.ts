import assert from 'node:assert/strict'
import { test } from 'node:test'

import { onSpine, readLogo } from './partner-logo.ts'
import { readPartners } from './partners-doc.ts'

/** A picture of one colour with a block of another in it. */
function picture(w: number, h: number, back: number[], mark: number[], [x0, y0, bw, bh]: number[]) {
  const data = new Uint8ClampedArray(w * h * 4)
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) data.set(x >= x0 && x < x0 + bw && y >= y0 && y < y0 + bh ? mark : back, (y * w + x) * 4)
  return data
}

test('a logo is trimmed to its edges and keeps its own colours', () => {
  const black = readLogo(picture(60, 40, [0, 0, 0, 255], [240, 240, 240, 255], [10, 15, 30, 5]), 60, 40)
  assert.deepEqual(black, { box: { x: 10, y: 15, width: 30, height: 5 }, ground: '#000000', ink: '#f0f0f0' })
})

test('a lone speck does not stop the trimming', () => {
  const data = picture(60, 40, [255, 255, 255, 255], [0, 0, 0, 255], [20, 10, 20, 20])
  data.set([0, 0, 0, 255], (35 * 60 + 55) * 4)
  assert.deepEqual(readLogo(data, 60, 40).box, { x: 20, y: 10, width: 20, height: 20 })
})

test('words are darkened until they can be read on the brand colour', () => {
  const { ground, ink } = readLogo(picture(60, 40, [233, 223, 202, 255], [123, 127, 90, 255], [20, 10, 20, 20]), 60, 40)
  assert.equal(ground, '#e9dfca')
  assert.notEqual(ink, '#7b7f5a')
})

test('a cut-out logo goes on whichever of our colours shows it', () => {
  const clear = [0, 0, 0, 0]
  assert.equal(readLogo(picture(60, 40, clear, [20, 20, 20, 255], [20, 10, 20, 20]), 60, 40).ground, '#fefae0')
  assert.equal(readLogo(picture(60, 40, clear, [250, 250, 250, 255], [20, 10, 20, 20]), 60, 40).ground, '#01472e')
})

test('a picture with nothing in it is kept whole', () => {
  assert.deepEqual(readLogo(picture(6, 4, [9, 9, 9, 255], [9, 9, 9, 255], [0, 0, 1, 1]), 6, 4).box, { x: 0, y: 0, width: 6, height: 4 })
})

test('wide logos run down the spine, others stand upright, and all fit across it', () => {
  assert.equal(onSpine({ width: 1000, height: 100 }).turned, true)
  assert.equal(onSpine({ width: 100, height: 100 }).turned, false)
  for (const [width, height] of [[1000, 100], [160, 100], [100, 100], [100, 400]]) {
    const on = onSpine({ width, height })
    assert.ok((on.turned ? on.height : on.width) <= 45, `${width}x${height}`)
  }
})

test('a damaged logo is dropped and the partner kept', () => {
  const read = (logo: unknown) => readPartners(JSON.stringify({ partners: [{ id: 'a', slug: 'a', logo }] }))![0].logo
  const good = { src: '/a.png', width: 10, height: 5, ground: '#ffffff', ink: '#000000' }
  assert.deepEqual(read(good), good)
  for (const bad of [undefined, null, 'x', { ...good, src: 'javascript:1' }, { ...good, ground: 'red;x' }, { ...good, width: 0 }]) assert.equal(read(bad), null)
})

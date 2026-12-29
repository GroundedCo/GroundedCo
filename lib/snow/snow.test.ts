import assert from 'node:assert/strict'
import { test } from 'node:test'

import { breakUp, COLUMN, land, makePile, pileOnShape, settle } from './pile.ts'
import { DEFAULT_SNOW, isSnowing, readSnow } from './settings.ts'

const at = (iso: string) => new Date(iso)
const on = { ...DEFAULT_SNOW, enabled: true }

test('missing or damaged settings mean no snow', () => {
  for (const bad of [null, undefined, '', '{', 'null', '[]', '{"enabled":"yes"}']) {
    assert.equal(readSnow(bad).enabled, false)
  }
  assert.deepEqual(readSnow('{"enabled":true,"amount":"blizzard","speed":9,"start":"soon","end":"2027-01-06"}'), {
    enabled: true, amount: 'light', speed: 'normal', start: '', end: '2027-01-06',
  })
})

test('settings survive being saved', () => {
  const settings = { enabled: true, amount: 'heavy', speed: 'slow', start: '2026-12-20', end: '2027-01-06' } as const
  assert.deepEqual(readSnow(JSON.stringify(settings)), settings)
})

test('snow follows the switch and the dates, in India time', () => {
  assert.equal(isSnowing(DEFAULT_SNOW, at('2026-12-29T10:00:00Z')), false)
  assert.equal(isSnowing(on, at('2026-12-29T10:00:00Z')), true)
  const season = { ...on, start: '2026-12-20', end: '2027-01-06' }
  assert.equal(isSnowing(season, at('2026-12-19T18:29:00Z')), false) // 23:59 on the 19th
  assert.equal(isSnowing(season, at('2026-12-19T18:31:00Z')), true) // 00:01 on the 20th
  assert.equal(isSnowing(season, at('2027-01-06T18:29:00Z')), true) // last minute of the last day
  assert.equal(isSnowing(season, at('2027-01-06T18:31:00Z')), false)
})

const half = () => 0.5
const fill = (width = 200, radius = 24) => {
  const pile = makePile(width, radius, 8, half)
  for (let i = 0; i < 4000; i++) land(pile, (i * 37) % width, 40)
  for (let i = 0; i < 200; i++) settle(pile, 0.05)
  return pile
}

test('snow builds where it lands, and gradually', () => {
  const pile = makePile(200, 24, 8, half)
  land(pile, 100, 40)
  const middle = Math.floor(100 / COLUMN)
  assert.equal(pile.height[middle], 0)
  settle(pile, 0.1)
  const early = pile.height[middle]
  assert.ok(early > 0)
  settle(pile, 0.5)
  assert.ok(pile.height[middle] > early)
  assert.equal(pile.height[Math.floor(40 / COLUMN)], 0)
})

test('a full pile stays within its depth and slips off the rounded ends', () => {
  const pile = fill()
  assert.ok(Math.max(...pile.height) <= 8)
  assert.ok(pile.height[Math.floor(pile.height.length / 2)] > 5)
  assert.ok(pile.height[0] < 0.5 && pile.height.at(-1)! < 0.5)
})

test('snow outside the button does not land', () => {
  const pile = makePile(200, 24, 8, half)
  land(pile, -30, 40)
  land(pile, 260, 40)
  settle(pile, 1)
  assert.equal(Math.max(...pile.height), 0)
})

test('breaking up takes all the snow, in several clumps, and leaves the button bare', () => {
  const pile = fill()
  const before = pile.height.reduce((a, b) => a + b, 0)
  const clumps = breakUp(pile, half)
  const after = clumps.flatMap((c) => c.height).reduce((a, b) => a + b, 0)
  assert.ok(clumps.length > 3)
  assert.ok(Math.abs(before - after) < before * 0.02)
  assert.equal(Math.max(...pile.height, ...pile.target), 0)
  assert.deepEqual(breakUp(pile, half), [])
})

// A U: two flat arms at the top, a deep hollow between them, and nothing past either side
const letterU = [...Array(3).fill(Infinity), ...Array(16).fill(20), ...Array(12).fill(260), ...Array(16).fill(20), ...Array(3).fill(Infinity)]

test('snow lies on both arms of a letter, not in its hollow or beside it', () => {
  const pile = pileOnShape(letterU, 10, half)
  for (let i = 0; i < 6000; i++) land(pile, (i * 37) % pile.width, 40)
  for (let i = 0; i < 200; i++) settle(pile, 0.05)
  assert.ok(pile.height[11] > 7 && pile.height[39] > 7)
  letterU.forEach((drop, i) => { if (drop !== 20) assert.equal(pile.height[i], 0) })
})

test('clumps never reach across a gap', () => {
  const pile = pileOnShape(letterU, 10, half)
  pile.height = [...pile.limit]
  const clumps = breakUp(pile, half)
  assert.ok(clumps.length >= 4)
  assert.ok(clumps.every((c) => c.drop.every((d) => d === 20)))
})

test('a steep stroke sheds its snow', () => {
  const slope = Array.from({ length: 40 }, (_, i) => i * COLUMN * 2)
  assert.equal(Math.max(...pileOnShape(slope, 10, half).limit), 0)
})

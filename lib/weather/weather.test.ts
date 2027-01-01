import assert from 'node:assert/strict'
import { test } from 'node:test'

import { hourAt, isNight, kindOf, readHours, weatherAt } from './forecast.ts'
import { DEFAULT_WEATHER, NOTE_MAX, noteFor, PLACES, readNotes, readPlace, readWeather } from './settings.ts'

const place = (name: string) => PLACES.find((p) => p.name === name)!

test('missing or damaged settings mean off', () => {
  for (const bad of [null, undefined, '', '{', 'null', '[]', '{"enabled":true}', '{"enabled":true,"place":{"lat":"9","lon":76}}', '{"enabled":true,"place":{"lat":95,"lon":76}}']) {
    assert.equal(readWeather(bad).enabled, false)
  }
  assert.equal(DEFAULT_WEATHER.place.name, 'Kochi')
})

test('settings survive being saved', () => {
  const settings = { enabled: true, place: place('Shimla'), notes: { rain: 'A note' } }
  assert.deepEqual(readWeather(JSON.stringify(settings)), settings)
})

test('places are real spots, listed once and in order', () => {
  const names = PLACES.map((p) => p.name)
  assert.equal(new Set(names).size, names.length)
  assert.deepEqual(names, [...names].sort())
  for (const p of PLACES) {
    assert.deepEqual(readPlace(p), p)
    assert.ok(p.lat > 8 && p.lat < 35 && p.lon > 68 && p.lon < 97, p.name)
  }
  assert.equal(readPlace({ name: 'x', lat: NaN, lon: 1 }), null)
})

test('night follows the sun at the place', () => {
  const kochi = place('Kochi') // on 1 January, sunrise about 6:42 and sunset about 18:13, India time
  assert.equal(isNight(kochi, new Date('2027-01-01T00:55:00Z')), true) // 6:25
  assert.equal(isNight(kochi, new Date('2027-01-01T01:30:00Z')), false) // 7:00
  assert.equal(isNight(kochi, new Date('2027-01-01T12:25:00Z')), false) // 17:55
  assert.equal(isNight(kochi, new Date('2027-01-01T13:00:00Z')), true) // 18:30
  const delhi = place('Delhi') // on 21 June, sunset about 19:22
  assert.equal(isNight(delhi, new Date('2027-06-21T13:35:00Z')), false) // 19:05
  assert.equal(isNight(delhi, new Date('2027-06-21T14:10:00Z')), true) // 19:40
})

test('every kind of forecast becomes one of ours', () => {
  const day = { clearsky_day: 'sunny', fair_day: 'sunny', partlycloudy_day: 'cloudy', cloudy: 'cloudy', fog: 'mist', lightrainshowers_day: 'rain', heavyrain: 'rain', sleet: 'rain', lightsnowshowers_day: 'snow', rainandthunder: 'storm', snowandthunder: 'storm' }
  for (const [symbol, kind] of Object.entries(day)) assert.equal(kindOf(symbol, false), kind, symbol)
  for (const symbol of ['clearsky_night', 'fair_night', 'partlycloudy_night', 'cloudy']) assert.equal(kindOf(symbol, true), 'night', symbol)
  assert.equal(kindOf('heavyrain', true), 'rain')
})

const forecast = (from: number, symbols: string[]) => ({
  properties: { timeseries: [
    ...symbols.map((s, i) => ({ time: new Date(from + i * 3_600_000).toISOString(), data: { instant: { details: { air_temperature: 28 + i } }, next_1_hours: { summary: { symbol_code: s } } } })),
    { time: new Date(from + 99 * 3_600_000).toISOString(), data: { instant: { details: { air_temperature: 1 } } } },
  ] },
})

test('the hour we are in is the one used', () => {
  const from = Date.parse('2027-01-01T10:00:00Z')
  const hours = readHours(forecast(from, ['cloudy', 'rain']))
  assert.equal(hours.length, 2)
  assert.equal(hourAt(hours, from + 59 * 60_000)?.symbol, 'cloudy')
  assert.equal(hourAt(hours, from + 60 * 60_000)?.symbol, 'rain')
  assert.equal(hourAt(hours, from + 120 * 60_000), null)
  assert.throws(() => readHours({}))
})

test('the service is asked once for many visitors, and a failure means no weather', async (t) => {
  const thisHour = Math.floor(Date.now() / 3_600_000) * 3_600_000
  const fetched = t.mock.method(globalThis, 'fetch', async () => Response.json(forecast(thisHour, ['heavyrain', 'heavyrain'])))
  const all = await Promise.all(Array.from({ length: 5 }, () => weatherAt(place('Kochi'), 'test')))
  assert.ok(all.every((w) => w?.kind === 'rain'))
  await weatherAt(place('Kochi'), 'test')
  assert.equal(fetched.mock.callCount(), 1)

  t.mock.method(console, 'error', () => {})
  fetched.mock.mockImplementation(async () => new Response('', { status: 503 }))
  assert.equal(await weatherAt(place('Delhi'), 'test'), null)
  assert.equal(await weatherAt(place('Delhi'), 'test'), null)
  assert.equal(fetched.mock.callCount(), 2) // waits before trying again
})

test('only notes with words in them are kept, and settings from before notes still work', () => {
  assert.deepEqual(readNotes({ rain: '  A note ', mist: '   ', snow: 4, other: 'x', hot: 'h'.repeat(999) }), { rain: 'A note', hot: 'h'.repeat(NOTE_MAX) })
  for (const none of [null, undefined, 'x', []]) assert.deepEqual(readNotes(none), {})
  assert.deepEqual(readWeather(JSON.stringify({ enabled: true, place: place('Kochi') })), { enabled: true, place: place('Kochi'), notes: {} })
})

test('a very hot day has its own note, unless it is raining or nobody wrote one', () => {
  const notes = { sunny: 'sun', rain: 'rain', hot: 'hot' }
  assert.equal(noteFor(notes, 'sunny', 35), 'hot')
  assert.equal(noteFor(notes, 'sunny', 34.9), 'sun')
  assert.equal(noteFor(notes, 'sunny', null), 'sun')
  assert.equal(noteFor(notes, 'rain', 36), 'rain')
  assert.equal(noteFor({ sunny: 'sun' }, 'sunny', 40), 'sun')
  assert.equal(noteFor(notes, 'mist', 20), null)
})

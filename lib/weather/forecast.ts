import { type Kind, type Place } from './settings.ts'

/** The weather at a place now, from MET Norway's hourly forecast (api.met.no; credit required). Server only. */

export interface Hour { at: number; symbol: string; temperature: number; humidity: number | null }
export interface Weather { kind: Kind; temperature: number; humidity: number | null }

/** Whether the sun is down at a place, to within a few minutes. */
export function isNight({ lat, lon }: Pick<Place, 'lat' | 'lon'>, now: Date) {
  const rad = Math.PI / 180
  const day = (now.getTime() - Date.UTC(now.getUTCFullYear(), 0, 0)) / 86_400_000
  const tilt = -23.44 * Math.cos(rad * (360 / 365) * (day + 10))
  const b = rad * (360 / 365) * (day - 81)
  const clock = 9.87 * Math.sin(2 * b) - 7.53 * Math.cos(b) - 1.5 * Math.sin(b) // minutes the sun runs ahead of the clock
  const hours = now.getUTCHours() + now.getUTCMinutes() / 60 + lon / 15 + clock / 60
  const height = Math.sin(rad * lat) * Math.sin(rad * tilt) + Math.cos(rad * lat) * Math.cos(rad * tilt) * Math.cos(rad * 15 * (hours - 12))
  return height < Math.sin(rad * -0.83)
}

/** One of our kinds for one of MET Norway's symbols, such as "lightrainshowers_day". */
export function kindOf(symbol: string, night: boolean): Kind {
  const name = symbol.split('_')[0]
  if (name.includes('thunder')) return 'storm'
  if (name.includes('snow')) return 'snow'
  if (name.includes('rain') || name.includes('sleet')) return 'rain'
  if (name === 'fog') return 'mist'
  if (night) return 'night'
  return name === 'cloudy' || name === 'partlycloudy' ? 'cloudy' : 'sunny'
}

/** The hours in a forecast that say what the weather will be. Throws if it is not a forecast. */
export function readHours(forecast: unknown): Hour[] {
  type Entry = { time: string; data: { instant: { details: { air_temperature: number; relative_humidity?: number } }; next_1_hours?: { summary: { symbol_code: string } } } }
  const series = (forecast as { properties: { timeseries: Entry[] } }).properties.timeseries
  const hours = series.flatMap(({ time, data }) =>
    data.next_1_hours ? [{ at: Date.parse(time), symbol: data.next_1_hours.summary.symbol_code, temperature: data.instant.details.air_temperature, humidity: data.instant.details.relative_humidity ?? null }] : [])
  if (!hours.length) throw new Error('The forecast has no hours in it')
  return hours
}

const HOUR = 3_600_000

/** The hour we are in, or null if the forecast does not reach it. */
export const hourAt = (hours: Hour[], now: number) => hours.find((h) => now >= h.at && now < h.at + HOUR) ?? null

const RETRY = 5 * 60_000
const KEEP = 30 * 60_000
const LONGEST = 6 * HOUR // an old forecast is better than none, up to a point

interface Kept { hours: Hour[]; fetched: number; next: number; asking?: Promise<void> }
const kept = new Map<string, Kept>()

async function ask(place: Place, entry: Kept, agent: string) {
  const now = Date.now()
  entry.next = now + RETRY
  try {
    const res = await fetch(`https://api.met.no/weatherapi/locationforecast/2.0/compact?lat=${place.lat}&lon=${place.lon}`, {
      headers: { 'User-Agent': agent },
      cache: 'no-store',
      signal: AbortSignal.timeout(8000),
    })
    if (!res.ok) throw new Error(`MET Norway answered ${res.status}`)
    entry.hours = readHours(await res.json())
    entry.fetched = now
    const expires = Date.parse(res.headers.get('expires') ?? '') || 0 // they ask not to be asked again before this
    entry.next = Math.min(Math.max(now + KEEP, expires), now + 2 * HOUR)
  } catch (err) {
    console.error('weather: forecast failed', err)
  }
}

/** The weather at a place now, or null if it cannot be found out. However many visitors, asks about twice an hour. */
export async function weatherAt(place: Place, agent: string): Promise<Weather | null> {
  const key = `${place.lat},${place.lon}`
  let entry = kept.get(key)
  if (!entry) {
    if (kept.size >= 20) kept.delete(kept.keys().next().value!)
    kept.set(key, (entry = { hours: [], fetched: 0, next: 0 }))
  }
  const it = entry
  if (Date.now() >= it.next) it.asking ??= ask(place, it, agent).finally(() => { it.asking = undefined })
  if (!hourAt(it.hours, Date.now())) await it.asking
  const now = new Date()
  const hour = now.getTime() - it.fetched < LONGEST ? hourAt(it.hours, now.getTime()) : null
  return hour && { kind: kindOf(hour.symbol, isNight(place, now)), temperature: hour.temperature, humidity: hour.humidity }
}

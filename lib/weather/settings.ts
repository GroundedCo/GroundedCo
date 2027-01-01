/** Live weather on the website, run from /admin/weather and kept as JSON in site_pages (slug WEATHER_SLUG). */

export const WEATHER_SLUG = 'weather'

export const KINDS = ['sunny', 'cloudy', 'rain', 'storm', 'mist', 'snow', 'night'] as const
export type Kind = (typeof KINDS)[number]
export const isKind = (value: unknown): value is Kind => KINDS.some((k) => k === value)

/** The one kind asked for in the address, as `?weather=rain`, for trying it out from admin. Browser only. */
export function previewedKind(): Kind | null {
  const asked = new URLSearchParams(window.location.search).get('weather')
  return isKind(asked) ? asked : null
}

export interface Place { name: string; lat: number; lon: number }
export interface WeatherSettings { enabled: boolean; place: Place; notes: Notes }

/** What each weather means for the making, in the makers' own words. Very hot days can have a note of their own. */
export const NOTE_KINDS = [...KINDS, 'hot'] as const
export type NoteKind = (typeof NOTE_KINDS)[number]
export type Notes = Partial<Record<NoteKind, string>>
export const NOTE_MAX = 400
export const HOT = 35 // °C

/** The notes that have something in them. */
export function readNotes(value: unknown): Notes {
  const saved = (value ?? {}) as Record<string, unknown>
  return Object.fromEntries(NOTE_KINDS.flatMap((k) => {
    const note = saved[k]
    const text = typeof note === 'string' ? note.trim().slice(0, NOTE_MAX) : ''
    return text ? [[k, text]] : []
  }))
}

/** The note for the weather now, or null if nobody has written one. */
export function noteFor(notes: Notes, kind: Kind, temperature: number | null) {
  const hot = temperature !== null && temperature >= HOT && (kind === 'sunny' || kind === 'cloudy')
  return (hot && notes.hot) || notes[kind] || null
}

/** The weather as visitors see it. Temperature and humidity are null when they are not known. */
export interface SiteWeather { kind: Kind; temperature: number | null; humidity: number | null; note: string | null }

/** Towns to choose from in admin. Anywhere else is entered by its coordinates. */
export const PLACES: readonly Place[] = ([
  ['Agra', 27.18, 78.01], ['Ahmedabad', 23.02, 72.57], ['Alappuzha', 9.5, 76.34], ['Amritsar', 31.63, 74.87],
  ['Bengaluru', 12.97, 77.59], ['Bhadohi', 25.39, 82.57], ['Bhopal', 23.26, 77.41], ['Bhubaneswar', 20.3, 85.82],
  ['Chandigarh', 30.73, 76.78], ['Chennai', 13.08, 80.27], ['Coimbatore', 11.02, 76.96], ['Darjeeling', 27.04, 88.26],
  ['Dehradun', 30.32, 78.03], ['Delhi', 28.61, 77.21], ['Gangtok', 27.33, 88.61], ['Goa (Panaji)', 15.49, 73.83],
  ['Gurugram', 28.46, 77.03], ['Guwahati', 26.14, 91.74], ['Hyderabad', 17.39, 78.49], ['Imphal', 24.82, 93.94],
  ['Indore', 22.72, 75.86], ['Jaipur', 26.91, 75.79], ['Jaisalmer', 26.92, 70.91], ['Jodhpur', 26.24, 73.02],
  ['Kannur', 11.87, 75.37], ['Kanpur', 26.45, 80.33], ['Kochi', 9.93, 76.27], ['Kolkata', 22.57, 88.36],
  ['Kollam', 8.89, 76.61], ['Kottayam', 9.59, 76.52], ['Kozhikode', 11.26, 75.78], ['Leh', 34.15, 77.58],
  ['Lucknow', 26.85, 80.95], ['Madurai', 9.93, 78.12], ['Manali', 32.24, 77.19], ['Mangaluru', 12.91, 74.86],
  ['Mirzapur', 25.15, 82.57], ['Mumbai', 19.08, 72.88], ['Munnar', 10.09, 77.06], ['Mysuru', 12.3, 76.64],
  ['Nagpur', 21.15, 79.09], ['Nashik', 20, 73.79], ['Noida', 28.54, 77.39], ['Ooty', 11.41, 76.7],
  ['Palakkad', 10.79, 76.65], ['Panipat', 29.39, 76.97], ['Patna', 25.59, 85.14], ['Puducherry', 11.94, 79.81],
  ['Pune', 18.52, 73.86], ['Raipur', 21.25, 81.63], ['Ranchi', 23.34, 85.31], ['Shillong', 25.58, 91.89],
  ['Shimla', 31.1, 77.17], ['Srinagar', 34.08, 74.8], ['Surat', 21.17, 72.83], ['Thiruvananthapuram', 8.52, 76.94],
  ['Thrissur', 10.53, 76.21], ['Udaipur', 24.59, 73.71], ['Vadodara', 22.31, 73.18], ['Varanasi', 25.32, 82.97],
  ['Vijayawada', 16.51, 80.65], ['Visakhapatnam', 17.69, 83.22], ['Wayanad', 11.61, 76.08],
] as const).map(([name, lat, lon]) => ({ name, lat, lon }))

export const DEFAULT_WEATHER: WeatherSettings = { enabled: false, place: PLACES.find((p) => p.name === 'Kochi')!, notes: {} }

/** A real spot on the globe, rounded to about a kilometre, which is all a forecast needs. Null if it is not one. */
export function readPlace(value: unknown): Place | null {
  const { name, lat, lon } = (value ?? {}) as Partial<Place>
  if (typeof lat !== 'number' || typeof lon !== 'number' || !(Math.abs(lat) <= 90) || !(Math.abs(lon) <= 180)) return null
  const round = (n: number) => Math.round(n * 100) / 100
  return { name: typeof name === 'string' ? name.trim().slice(0, 60) : '', lat: round(lat), lon: round(lon) }
}

/** What was saved. Anything missing or damaged means off. */
export function readWeather(content: string | null | undefined): WeatherSettings {
  try {
    const saved = JSON.parse(content || '{}') ?? {}
    const place = readPlace(saved.place)
    return place ? { enabled: saved.enabled === true, place, notes: readNotes(saved.notes) } : DEFAULT_WEATHER
  } catch {
    return DEFAULT_WEATHER
  }
}

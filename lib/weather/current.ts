import { isSnowing, readSnow, SNOW_SLUG } from '@/lib/snow/settings'
import { SITE_URL } from '@/lib/seo'
import { createAnonServerClient } from '@/lib/supabase/server'

import { weatherAt } from './forecast'
import { noteFor, readWeather, WEATHER_SLUG, type Kind, type Place, type SiteWeather } from './settings'

/** MET Norway asks that a live site say who it is. Development stays anonymous. */
const AGENT = process.env.NODE_ENV === 'production' ? `${new URL(SITE_URL).host}/1.0 ${SITE_URL}/contact` : 'weather-effect-dev/0.1'

export const weatherNow = (place: Place) => weatherAt(place, AGENT)

/** What is saved, and whether Snowfall is running, which takes the weather's place. */
async function saved() {
  const { data, error } = await createAnonServerClient().from('site_pages').select('slug, content').in('slug', [WEATHER_SLUG, SNOW_SLUG])
  if (error) throw error
  const content = (slug: string) => data.find((row) => row.slug === slug)?.content
  const weather = readWeather(content(WEATHER_SLUG))
  return { ...weather, snowing: isSnowing(readSnow(content(SNOW_SLUG))) }
}

/** Whether the website is following the weather at all. */
export async function isWeatherOn() {
  try {
    const { enabled, snowing } = await saved()
    return enabled && !snowing
  } catch {
    return false
  }
}

/** The weather visitors should see now, or null for none. */
export async function siteWeather(): Promise<SiteWeather | null> {
  try {
    const { enabled, snowing, place, notes } = await saved()
    const weather = enabled && !snowing ? await weatherNow(place) : null
    return weather && { ...weather, note: noteFor(notes, weather.kind, weather.temperature) }
  } catch {
    return null
  }
}

/** One kind of weather, for trying it out from admin: the note saved for it, with the temperature there now. */
export async function previewWeather(kind: Kind): Promise<SiteWeather> {
  try {
    const { notes, place } = await saved()
    const now = await weatherNow(place)
    return { kind, temperature: now?.temperature ?? null, humidity: now?.humidity ?? null, note: noteFor(notes, kind, null) }
  } catch {
    return { kind, temperature: null, humidity: null, note: null }
  }
}

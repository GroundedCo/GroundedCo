import { isSnowing, readSnow, SNOW_SLUG } from '@/lib/snow/settings'
import { SITE_URL } from '@/lib/seo'
import { createAnonServerClient } from '@/lib/supabase/server'

import { weatherAt, type Weather } from './forecast'
import { readWeather, WEATHER_SLUG, type Place } from './settings'

/** MET Norway asks that a live site say who it is. Development stays anonymous. */
const AGENT = process.env.NODE_ENV === 'production' ? `${new URL(SITE_URL).host}/1.0 ${SITE_URL}/contact` : 'weather-effect-dev/0.1'

export const weatherNow = (place: Place) => weatherAt(place, AGENT)

/** What is saved, and whether Snowfall is running, which takes the weather's place. */
async function saved() {
  const { data, error } = await createAnonServerClient().from('site_pages').select('slug, content').in('slug', [WEATHER_SLUG, SNOW_SLUG])
  if (error) throw error
  const content = (slug: string) => data.find((row) => row.slug === slug)?.content
  return { ...readWeather(content(WEATHER_SLUG)), snowing: isSnowing(readSnow(content(SNOW_SLUG))) }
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
export async function siteWeather(): Promise<Weather | null> {
  try {
    const { enabled, snowing, place } = await saved()
    return enabled && !snowing ? await weatherNow(place) : null
  } catch {
    return null
  }
}

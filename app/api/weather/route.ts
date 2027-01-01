import { siteWeather } from '@/lib/weather/current'

export const dynamic = 'force-dynamic' // changes with the weather, and is switched on and off in admin

/** The weather visitors should see now, or null for none. Says nothing of where it is. */
export async function GET() {
  return Response.json({ weather: await siteWeather() })
}

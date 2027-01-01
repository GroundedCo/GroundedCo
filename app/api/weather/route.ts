import { previewWeather, siteWeather } from '@/lib/weather/current'
import { isKind } from '@/lib/weather/settings'

export const dynamic = 'force-dynamic' // changes with the weather, and is switched on and off in admin

/** The weather visitors should see now, or null for none. Says nothing of where it is. `?weather=rain` tries a kind out. */
export async function GET(request: Request) {
  const asked = new URL(request.url).searchParams.get('weather')
  return Response.json({ weather: isKind(asked) ? await previewWeather(asked) : await siteWeather() })
}

import { isSnowing, readSnow, SNOW_SLUG } from '@/lib/snow/settings'
import { createAnonServerClient } from '@/lib/supabase/server'

export const dynamic = 'force-dynamic' // switched on and off in admin

/** The snow visitors should see now, or null for none. */
export async function GET() {
  try {
    const { data } = await createAnonServerClient().from('site_pages').select('content').eq('slug', SNOW_SLUG).maybeSingle()
    const settings = readSnow(data?.content)
    return Response.json({ snow: isSnowing(settings) ? { amount: settings.amount, speed: settings.speed } : null })
  } catch {
    return Response.json({ snow: null })
  }
}

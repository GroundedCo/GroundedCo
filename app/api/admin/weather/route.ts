import { NextRequest } from 'next/server'

import { isAdminRequest } from '@/lib/supabase/session'
import { weatherNow } from '@/lib/weather/current'
import { readPlace } from '@/lib/weather/settings'

/** The weather at any place now, for choosing one in admin. */
export async function GET(request: NextRequest) {
  if (!(await isAdminRequest())) return Response.json({ error: 'Not signed in' }, { status: 401 })
  const q = request.nextUrl.searchParams
  const place = readPlace({ lat: parseFloat(q.get('lat') ?? ''), lon: parseFloat(q.get('lon') ?? '') })
  if (!place) return Response.json({ error: 'Not a place' }, { status: 400 })
  return Response.json({ weather: await weatherNow(place) })
}

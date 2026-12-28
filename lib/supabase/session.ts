import { cookies } from 'next/headers'
import { createServerClient } from '@supabase/ssr'

/**
 * Whether the person making this request is signed in to admin, checked on the
 * server from their session cookie. For Route Handlers and Server Components
 * that proxy.ts does not cover (it guards /admin pages only).
 */
export async function isAdminRequest(): Promise<boolean> {
  const cookieStore = await cookies()
  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll: () => cookieStore.getAll(),
        // Read-only here: a refreshed session is written back by proxy.ts on the next admin page
        setAll: () => {},
      },
    },
  )

  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return false

  const { data: profile } = await supabase.from('profiles').select('role').eq('id', user.id).maybeSingle()
  return profile?.role === 'admin'
}

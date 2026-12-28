'use client'

import AdminSidebar from '@/components/admin/AdminSidebar'
import { usePathname, useRouter } from 'next/navigation'
import { useEffect, useState } from 'react'
import { createClient } from '@/lib/supabase/client'

export default function AdminLayoutClient({ children }: { children: React.ReactNode }) {
  const pathname = usePathname()
  const router = useRouter()
  const [loading, setLoading] = useState(true)

  // Set body background to olive for admin pages (prevents white bleed)
  useEffect(() => {
    if (pathname === '/admin/login') return
    document.body.style.backgroundColor = 'var(--color-olive, #e9edc9)'
    return () => { document.body.style.backgroundColor = '' }
  }, [pathname])

  useEffect(() => {
    if (pathname === '/admin/login') {
      return
    }

    const supabase = createClient()
    supabase.auth.getSession().then(({ data }) => {
      if (!data.session) {
        router.replace('/admin/login?error=unauthorized')
      } else {
        setLoading(false)
      }
    }).catch(() => {
      router.replace('/admin/login?error=unauthorized')
    })
  }, [pathname, router])

  if (pathname === '/admin/login') {
    return <>{children}</>
  }

  if (loading) {
    return (
      <div role="status" className="flex min-h-screen flex-col items-center justify-center gap-3 bg-forest text-cream">
        <p className="font-display text-4xl uppercase tracking-tight">Grounded</p>
        <p className="font-sans text-[15px] text-sage">Opening the workroom…</p>
      </div>
    )
  }

  // These editors show the real page, so they need the whole width of the window
  if (['about', 'founders', 'vanya'].some((page) => pathname === `/admin/pages/${page}`)) return <div className="admin-frame">{children}</div>

  return <AdminFrame>{children}</AdminFrame>
}

/** Sidebar and page, side by side. */
export function AdminFrame({ children }: { children: React.ReactNode }) {
  return (
    <div className="admin-frame flex min-h-screen bg-olive selection:bg-forest selection:text-cream">
      <AdminSidebar />
      <main className="min-w-0 flex-1 px-4 pb-16 pt-14 sm:px-6 lg:px-8 lg:pt-0">
        {children}
      </main>
    </div>
  )
}

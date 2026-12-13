'use client'

import Link from 'next/link'
import { useRouter } from 'next/navigation'
import type { ReactNode } from 'react'

/**
 * A "back" link that returns the visitor to wherever on this site they came
 * from (same page, same scroll position), like the browser's back button.
 *
 * If they arrived from outside the site (a shared link, a search result, a
 * new tab), going back would leave Grounded, so it falls back to `href`.
 */
export default function BackLink({
  href = '/',
  className,
  children,
}: {
  href?: string
  className?: string
  children: ReactNode
}) {
  const router = useRouter()

  const cameFromThisSite = () => {
    // Arrived by a full page load from one of our own pages
    if (document.referrer && new URL(document.referrer).origin === location.origin) return true
    // Or moved here inside the site after the first load (client-side navigation)
    const first = performance.getEntriesByType('navigation')[0] as PerformanceNavigationTiming | undefined
    // (the path only: opening something on the same page can change the rest of the address)
    return !!first && new URL(first.name).pathname !== location.pathname
  }

  return (
    <Link
      href={href}
      className={className}
      onClick={(e) => {
        // Leave modified clicks (new tab, new window) to the browser
        if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return
        if (window.history.length > 1 && cameFromThisSite()) {
          e.preventDefault()
          router.back()
        }
      }}
    >
      {children}
    </Link>
  )
}

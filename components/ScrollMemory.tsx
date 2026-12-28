'use client'

import { useEffect } from 'react'
import { usePathname } from 'next/navigation'

/**
 * Brings visitors back to the spot they left when they return to a page with
 * the browser's back/forward buttons or a BackLink (e.g. homepage -> rug page ->
 * "Back to Home" lands on that rug again, not the top of the homepage).
 *
 * Next's own restore runs before the page has re-grown to its full height
 * (products and photos load after it renders), so the old position doesn't
 * exist yet and it ends up at the top. Here the position is saved the moment a
 * link is followed, and on a back/forward visit it's re-applied as the page
 * grows, for up to RETRY_MS, unless the visitor starts scrolling themselves.
 */

const KEY = 'grounded:scroll'
const RETRY_MS = 2500

type Positions = Record<string, number>
const read = (): Positions => {
  try {
    return JSON.parse(sessionStorage.getItem(KEY) || '{}')
  } catch {
    return {}
  }
}
const here = () => location.pathname + location.search

export default function ScrollMemory() {
  const pathname = usePathname()

  // Remember where we are whenever we leave by a link or close/reload the page
  useEffect(() => {
    const save = () => {
      const all = read()
      all[here()] = window.scrollY
      try {
        sessionStorage.setItem(KEY, JSON.stringify(all))
      } catch {
        // Storage is full or turned off: the position is simply not remembered
      }
    }
    const onClick = (e: MouseEvent) => {
      if ((e.target as Element | null)?.closest?.('a[href]')) save()
    }
    document.addEventListener('click', onClick, true) // capture: before the router moves on
    window.addEventListener('pagehide', save)
    return () => {
      document.removeEventListener('click', onClick, true)
      window.removeEventListener('pagehide', save)
    }
  }, [])

  // Back/forward: flag the next page change for restoring
  useEffect(() => {
    const onPop = () => {
      // Same page, only the ?… part changed (a home closing): nothing to restore
      ;(window as unknown as { __groundedRestore?: boolean }).__groundedRestore = location.pathname !== pathname
    }
    window.addEventListener('popstate', onPop)
    return () => window.removeEventListener('popstate', onPop)
  }, [pathname])

  useEffect(() => {
    const w = window as unknown as { __groundedRestore?: boolean }
    if (!w.__groundedRestore) return
    w.__groundedRestore = false
    const y = read()[here()]
    if (!y) return

    let done = false
    const stop = () => (done = true)
    // The visitor taking over ends the restore
    window.addEventListener('wheel', stop, { passive: true, once: true })
    window.addEventListener('touchstart', stop, { passive: true, once: true })
    window.addEventListener('keydown', stop, { once: true })

    const until = performance.now() + RETRY_MS
    let raf = 0
    const tick = () => {
      if (done) return
      // Keep re-applying until time's up: the page may still be growing, and late images can shift it
      if (Math.abs(window.scrollY - y) > 2) window.scrollTo({ top: y, behavior: 'instant' })
      if (performance.now() < until) raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => {
      done = true
      cancelAnimationFrame(raf)
      window.removeEventListener('wheel', stop)
      window.removeEventListener('touchstart', stop)
      window.removeEventListener('keydown', stop)
    }
  }, [pathname])

  return null
}

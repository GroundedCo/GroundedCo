'use client'

import { Home } from 'lucide-react'
import { usePathname } from 'next/navigation'
import { useEffect, useRef, useState } from 'react'

import { FloatingDock } from '@/components/ui/floating-dock'

const SEEN_KEY = 'grounded-studio-seen'

/** The Studio's mark: a bead wound from four of the palette's yarns. Turns once on load. */
function YarnBead() {
  return (
    <svg viewBox="0 0 24 24" className="h-full w-full motion-safe:animate-[yarn-turn_1.6s_cubic-bezier(0.22,1,0.36,1)_0.4s_both]" aria-hidden="true">
      <circle cx="12" cy="12" r="10" fill="#ccd5ae" />
      <path d="M12 2a10 10 0 0 1 10 10H12z" fill="#800000" />
      <path d="M22 12a10 10 0 0 1-10 10V12z" fill="#c99a3c" />
      <path d="M12 22A10 10 0 0 1 2 12h10z" fill="#01472e" />
      <circle cx="12" cy="12" r="10" fill="none" stroke="#fefae0" strokeOpacity=".7" strokeWidth="1.5" />
      <circle cx="12" cy="12" r="2.6" fill="#fefae0" />
    </svg>
  )
}

/**
 * Site menu pinned to the top: Home and Studio. Slides away while scrolling
 * down and returns on scroll up. Studio carries a "New" tag until visited.
 */
export default function SiteDock() {
  const pathname = usePathname()
  const [hidden, setHidden] = useState(false)
  const [studioSeen, setStudioSeen] = useState(true)
  const lastY = useRef(0)

  useEffect(() => {
    const onScroll = () => {
      const y = window.scrollY
      setHidden(y > 140 && y > lastY.current)
      lastY.current = y
    }
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  useEffect(() => {
    const timer = window.setTimeout(() => {
      try {
        if (pathname.startsWith('/studio')) localStorage.setItem(SEEN_KEY, '1')
        setStudioSeen(localStorage.getItem(SEEN_KEY) === '1')
      } catch {
        setStudioSeen(false)
      }
    }, 0)
    return () => window.clearTimeout(timer)
  }, [pathname])

  const items = [
    { title: 'Home', href: '/', icon: <Home className="h-full w-full" strokeWidth={1.75} /> },
    { title: 'Studio', href: '/studio', icon: <YarnBead />, badge: studioSeen ? null : 'New' },
  ]

  return (
    <div
      className={`pointer-events-none fixed inset-x-0 top-3 z-50 flex justify-center px-4 transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] md:top-4 ${
        hidden ? '-translate-y-[150%]' : 'translate-y-0'
      }`}
    >
      <FloatingDock items={items} desktopClassName="pointer-events-auto" mobileClassName="pointer-events-auto" />
    </div>
  )
}

'use client'

import { Brush, HousePlus, Spool } from 'lucide-react'
import { usePathname } from 'next/navigation'
import { useEffect, useRef, useState } from 'react'

import { FloatingDock } from '@/components/ui/floating-dock'
import { ART_ARTIST_PATH, ART_ARTIST_TITLE } from '@/lib/art-artist'

const STUDIO_SEEN_KEY = 'grounded-studio-seen'
const ART_SEEN_KEY = 'grounded-art-seen'

/**
 * Site menu: Home, Studio and Art & The Artist. On phones it floats at the
 * bottom, in reach of the thumb, and shrinks to icons while scrolling down; on
 * wider screens it sits at the top and slides away. Both return on scroll up.
 * Studio carries a "New" tag until visited, then Art & The Artist does, so only
 * one shows at a time.
 */
export default function SiteDock() {
  const pathname = usePathname()
  const [scrolledDown, setScrolledDown] = useState(false)
  const [studioSeen, setStudioSeen] = useState(true)
  const [artSeen, setArtSeen] = useState(true)
  const lastY = useRef(0)

  useEffect(() => {
    const onScroll = () => {
      const y = window.scrollY
      // Ignore the small jitters of a resting thumb
      if (y > 140 && Math.abs(y - lastY.current) < 6) return
      setScrolledDown(y > 140 && y > lastY.current)
      lastY.current = y
    }
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  useEffect(() => {
    const timer = window.setTimeout(() => {
      try {
        if (pathname.startsWith('/studio')) localStorage.setItem(STUDIO_SEEN_KEY, '1')
        if (pathname.startsWith(ART_ARTIST_PATH)) localStorage.setItem(ART_SEEN_KEY, '1')
        setStudioSeen(localStorage.getItem(STUDIO_SEEN_KEY) === '1')
        setArtSeen(localStorage.getItem(ART_SEEN_KEY) === '1')
      } catch {
        setStudioSeen(false)
      }
    }, 0)
    return () => window.clearTimeout(timer)
  }, [pathname])

  const items = [
    { title: 'Home', href: '/', icon: <HousePlus className="h-full w-full" strokeWidth={1.75} aria-hidden="true" /> },
    { title: 'Studio', href: '/studio', icon: <Brush className="h-full w-full" strokeWidth={1.75} aria-hidden="true" />, badge: studioSeen ? null : 'New' },
    {
      title: ART_ARTIST_TITLE,
      shortTitle: 'Artist',
      href: ART_ARTIST_PATH,
      icon: <Spool className="h-full w-full" strokeWidth={1.75} aria-hidden="true" />,
      badge: studioSeen && !artSeen ? 'New' : null,
    },
  ]

  return (
    <div
      data-site-dock
      className={`pointer-events-none fixed inset-x-0 bottom-[max(env(safe-area-inset-bottom),0.875rem)] z-40 flex justify-center px-4 transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] md:bottom-auto md:top-4 md:z-50 ${
        scrolledDown ? 'md:-translate-y-[150%]' : ''
      }`}
    >
      <FloatingDock items={items} compact={scrolledDown} desktopClassName="pointer-events-auto" mobileClassName="pointer-events-auto" />
    </div>
  )
}

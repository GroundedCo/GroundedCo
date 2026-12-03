'use client'

import { Brush, HousePlus } from 'lucide-react'
import { usePathname } from 'next/navigation'
import { useEffect, useRef, useState } from 'react'

import { FloatingDock } from '@/components/ui/floating-dock'

const SEEN_KEY = 'grounded-studio-seen'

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
    { title: 'Home', href: '/', icon: <HousePlus className="h-full w-full" strokeWidth={1.75} aria-hidden="true" /> },
    { title: 'Studio', href: '/studio', icon: <Brush className="h-full w-full" strokeWidth={1.75} aria-hidden="true" />, badge: studioSeen ? null : 'New' },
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

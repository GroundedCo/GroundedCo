'use client'

import { usePathname } from 'next/navigation'
import { useEffect, useRef, useSyncExternalStore } from 'react'

import { SnowCanvas } from '@/components/Snowfall'
import { useWeather } from '@/lib/weather/live'

const MOTION = '(prefers-reduced-motion: reduce)'
const watchMotion = (changed: () => void) => {
  const query = window.matchMedia(MOTION)
  query.addEventListener('change', changed)
  return () => query.removeEventListener('change', changed)
}

/** The weather at the place chosen in /admin/weather, over every customer page. None for visitors who ask for less motion. */
export default function Weather() {
  const path = usePathname()
  const still = useSyncExternalStore(watchMotion, () => window.matchMedia(MOTION).matches, () => true)
  const kind = useWeather(!still && !path?.startsWith('/admin'))?.kind
  const canvas = useRef<HTMLCanvasElement>(null)

  // Tones the home page's photograph to match (globals.css)
  useEffect(() => {
    if (!kind) return
    document.documentElement.dataset.weather = kind
    return () => { delete document.documentElement.dataset.weather }
  }, [kind])

  useEffect(() => {
    if (!kind || kind === 'snow') return
    let left = false
    let stop = () => {}
    import('@/lib/weather/engine').then(({ startSun, startWeather }) => {
      if (left) return
      if (kind === 'sunny') stop = startSun()
      else if (canvas.current) stop = startWeather(canvas.current, kind)
    }).catch(() => {})
    return () => {
      left = true
      stop()
    }
  }, [kind, path])

  const over = 'fixed inset-0 z-[70] h-full w-full'
  if (!kind || kind === 'sunny') return null
  if (kind === 'snow') return <SnowCanvas amount="light" speed="normal" className={over} />
  return <canvas ref={canvas} aria-hidden="true" className={`pointer-events-none print:hidden ${over}`} />
}

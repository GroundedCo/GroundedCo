'use client'

import { usePathname } from 'next/navigation'
import { useEffect, useRef, useState, type RefObject } from 'react'

import type { Amount, Speed } from '@/lib/snow/settings'
import { previewedKind } from '@/lib/weather/settings'

type Snow = { amount: Amount; speed: Speed }

/** The snow itself, filling whatever it is placed in. Nothing moves for visitors who ask for less motion. */
export function SnowCanvas({ amount, speed, root, settled, className }: Snow & {
  /** Keeps the snow to the buttons in here, rather than the whole page */
  root?: RefObject<HTMLElement | null>
  settled?: number
  className: string
}) {
  const ref = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const still = window.matchMedia('(prefers-reduced-motion: reduce)')
    let stop = () => {}
    let run = 0
    const start = async () => {
      const mine = ++run
      stop()
      stop = () => {}
      if (still.matches) return
      const { startSnow } = await import('@/lib/snow/engine')
      if (mine !== run || !ref.current) return
      stop = startSnow(ref.current, { amount, speed, settled, root: root?.current ?? undefined })
    }
    start()
    still.addEventListener('change', start)
    return () => {
      run++
      stop()
      still.removeEventListener('change', start)
    }
  }, [amount, speed, settled, root])

  return <canvas ref={ref} aria-hidden="true" className={`pointer-events-none print:hidden ${className}`} />
}

/** Snow over every customer page while it is on in /admin/snowfall. */
export default function Snowfall() {
  const inAdmin = usePathname()?.startsWith('/admin') ?? false
  const [snow, setSnow] = useState<Snow | null>(null)

  useEffect(() => {
    if (inAdmin || previewedKind()) return
    const leaving = new AbortController()
    fetch('/api/snowfall', { signal: leaving.signal })
      .then((r) => r.json())
      .then((d: { snow: Snow | null }) => setSnow(d.snow))
      .catch(() => {}) // no snow is fine
    return () => leaving.abort()
  }, [inAdmin])

  if (inAdmin || !snow) return null
  return <SnowCanvas {...snow} className="fixed inset-0 z-[70] h-full w-full" />
}

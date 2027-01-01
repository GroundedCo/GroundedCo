'use client'

import Image from 'next/image'
import { useCallback, useEffect, useRef, useState } from 'react'
import { ChevronLeft, ChevronRight } from 'lucide-react'

import type { PartnerProject } from '@/lib/partners-doc'

import s from './Partners.module.css'

const ARROW = 'flex size-12 items-center justify-center rounded-full border border-forest/35 transition-colors duration-250 enabled:hover:bg-forest enabled:hover:text-cream disabled:opacity-35'

/** A studio's projects, side by side. The arrows are there only when there is somewhere to go. */
export default function WorkReel({ heading, work }: { heading: string; work: PartnerProject[] }) {
  const reel = useRef<HTMLUListElement>(null)
  // How much of it is in view and how far along, from 0 to 1
  const [at, setAt] = useState({ seen: 1, along: 0 })

  const measure = useCallback(() => {
    const el = reel.current
    if (!el) return
    const room = el.scrollWidth - el.clientWidth
    setAt({ seen: el.clientWidth / el.scrollWidth, along: room > 4 ? Math.min(1, el.scrollLeft / room) : 0 })
  }, [])

  useEffect(() => {
    const el = reel.current
    if (!el) return
    const watch = new ResizeObserver(measure)
    watch.observe(el)
    return () => watch.disconnect()
  }, [measure])

  const move = (way: 1 | -1) => {
    const el = reel.current
    const step = el?.firstElementChild?.getBoundingClientRect().width ?? 0
    el?.scrollBy({ left: way * (step + 22), behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' })
  }
  const scrolls = at.seen < 0.99

  return (
    <section aria-labelledby="work">
      <div className="mx-auto mb-6 flex min-h-12 max-w-7xl items-center justify-between gap-6 px-6 md:px-12">
        <h2 id="work" className="text-[clamp(2rem,3.6vw,3.1rem)] font-semibold leading-[1.08] tracking-tight">{heading}</h2>
        {scrolls && (
          <div className="flex gap-2">
            <button type="button" onClick={() => move(-1)} disabled={at.along < 0.01} aria-label="Previous project" className={ARROW}><ChevronLeft className="size-5" strokeWidth={1.75} aria-hidden="true" /></button>
            <button type="button" onClick={() => move(1)} disabled={at.along > 0.99} aria-label="Next project" className={ARROW}><ChevronRight className="size-5" strokeWidth={1.75} aria-hidden="true" /></button>
          </div>
        )}
      </div>
      <ul ref={reel} onScroll={measure} tabIndex={scrolls ? 0 : undefined} aria-label="Projects" className={s.reel}>
        {work.map((w, i) => (
          <li key={i}>
            <div className={s.reelPhoto}>
              <Image src={w.photo} alt={w.name || 'A project by the studio'} fill sizes="(max-width: 860px) 82vw, min(62vw, 800px)" className="object-cover" />
            </div>
            {(w.name || w.place) && (
              <p className="flex justify-between gap-4 pt-2.5">
                <span className="font-semibold">{w.name}</span>
                <span className="text-right text-forest/80">{w.place}</span>
              </p>
            )}
          </li>
        ))}
      </ul>
      {scrolls && (
        <div className="mx-auto mt-6 max-w-7xl px-6 md:px-12" aria-hidden="true">
          <div className="h-0.5 bg-forest/20">
            <div className="h-full origin-left bg-forest" style={{ transform: `scaleX(${at.seen + (1 - at.seen) * at.along})` }} />
          </div>
        </div>
      )}
    </section>
  )
}

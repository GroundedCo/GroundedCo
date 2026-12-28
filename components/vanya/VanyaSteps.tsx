'use client'

import Image from 'next/image'
import { useEffect, useRef, useState, type CSSProperties } from 'react'

import { STEP_DRAWINGS, VAAZHA } from '@/lib/vanya-doc'

export interface Step { photo: string; name: string; text: string; nameStyle: CSSProperties; textStyle: CSSProperties }

/** How each picture arrives: .vanya-* in globals.css. Anything chosen in admin unrolls, like the rug. */
const ARRIVES: Record<string, string> = {
  [VAAZHA]: 'vanya-grow',
  [STEP_DRAWINGS.washed]: 'vanya-roll',
  [STEP_DRAWINGS.cropped]: 'vanya-drop',
  [STEP_DRAWINGS.twisted]: 'vanya-twist',
}

/** One stretch of thread between two knots, with a loop in it. They are all alike, so knots are evenly spaced along it. */
const STRETCH = 'c50 -10 115 16 115 -8c0 -20 -30 -20 -30 0c0 24 55 20 115 8'

/**
 * From plant to rug on one screen, which stays put while scrolling changes the picture and words
 * and pulls a thread along to the next knot. A plain list for people who ask for less motion, and on
 * very short screens (the `play` variant in globals.css).
 */
export default function VanyaSteps({ steps }: { steps: Step[] }) {
  const track = useRef<HTMLElement>(null)
  const stage = useRef<HTMLDivElement>(null)
  const [now, setNow] = useState(0)
  const last = steps.length - 1

  useEffect(() => {
    let raf = 0
    const read = () => {
      raf = 0
      if (!track.current || !stage.current) return
      const travel = track.current.offsetHeight - stage.current.offsetHeight
      if (travel <= 0) return
      const through = Math.min(1, Math.max(0, -track.current.getBoundingClientRect().top / travel)) * steps.length
      setNow(Math.min(last, Math.floor(through)))
      // The thread reaches a knot just as its step begins
      stage.current.style.setProperty('--thread', String(Math.min(1, through / last)))
    }
    const wake = () => { raf ||= requestAnimationFrame(read) }
    wake()
    window.addEventListener('scroll', wake, { passive: true })
    window.addEventListener('resize', wake)
    return () => {
      cancelAnimationFrame(raf)
      window.removeEventListener('scroll', wake)
      window.removeEventListener('resize', wake)
    }
  }, [steps.length, last])

  return (
    <section
      ref={track}
      aria-labelledby="vanya-steps"
      data-nav-theme="light"
      style={{ '--steps': last } as CSSProperties}
      className="play:h-[calc(100svh+var(--steps)*50svh)]"
    >
      <h2 id="vanya-steps" className="sr-only">How Vanya is made</h2>
      {/* Its own cream, for a photograph on white paper to be multiplied with */}
      <div ref={stage} className="bg-cream px-6 py-14 md:px-12 play:sticky play:top-0 play:h-svh play:pb-28 play:pt-24 play:md:pb-12 play:md:pt-28">
        <div className="relative mx-auto h-full max-w-[1184px]">
          <ol className="mx-auto max-w-3xl space-y-10 play:max-w-none play:space-y-0">
            {steps.map((step, i) => (
              <li
                key={i}
                data-now={i === now || undefined}
                className="vanya-step grid grid-cols-[6.5rem_minmax(0,1fr)] items-center gap-6 md:grid-cols-[12rem_minmax(0,1fr)] play:absolute play:inset-0 play:grid-cols-[minmax(0,1fr)] play:grid-rows-[minmax(0,1fr)_15.5rem] play:gap-16 play:md:bottom-28 play:md:grid-cols-2 play:md:grid-rows-[minmax(0,1fr)] play:md:gap-14"
              >
                <div className={`vanya-pic relative aspect-square play:aspect-auto play:size-full ${step.photo in ARRIVES ? '' : 'mix-blend-multiply'}`}>
                  {step.photo && (
                    <div className={`absolute inset-0 ${ARRIVES[step.photo] ?? 'vanya-unroll'}`}>
                      <Image src={step.photo} alt="" fill sizes="(max-width: 767px) 100vw, 560px" className="object-contain" />
                    </div>
                  )}
                </div>
                <div className="vanya-words play:max-md:self-start play:max-md:text-center">
                  <h3 style={step.nameStyle} className="whitespace-pre-line font-display text-[length:calc(clamp(2.75rem,7.2vw,5.75rem)*var(--size))] uppercase leading-[0.97] tracking-tighter text-maroon wrap-anywhere">{step.name}</h3>
                  <p style={step.textStyle} className="mt-3 max-w-[32rem] whitespace-pre-line text-[length:calc(1rem*var(--size))] font-semibold leading-[1.55] text-pretty md:mt-5 md:text-[length:calc(1.125rem*var(--size))] lg:text-[length:calc(1.25rem*var(--size))] play:max-md:mx-auto">{step.text}</p>
                </div>
              </li>
            ))}
          </ol>

          <svg
            aria-hidden="true"
            viewBox={`-12 -26 ${last * 200 + 24} 52`}
            fill="none"
            className="absolute inset-x-0 bottom-[16.5rem] hidden w-full overflow-visible stroke-maroon play:block md:bottom-0"
          >
            <path d={`M0 0${STRETCH.repeat(last)}`} pathLength={1} strokeLinecap="round" className="vanya-thread stroke-5 md:stroke-2" />
            {steps.map((_, i) => (
              <circle key={i} cx={i * 200} r={6} data-tied={i <= now || undefined} className="vanya-knot stroke-4 md:stroke-2" />
            ))}
          </svg>
        </div>
      </div>
    </section>
  )
}

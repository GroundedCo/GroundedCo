'use client'

import { Cloud, CloudFog, CloudLightning, CloudRain, CloudSnow, Moon, Plus, Sun, X, type LucideIcon } from 'lucide-react'
import Link from 'next/link'
import { useRef, type ToggleEvent } from 'react'

import { useWeather } from '@/lib/weather/live'
import type { Kind } from '@/lib/weather/settings'

import WeatherScene from './WeatherScene'

const SKIES: Record<Kind, { icon: LucideIcon; word: string }> = {
  sunny: { icon: Sun, word: 'sunny' },
  cloudy: { icon: Cloud, word: 'cloudy' },
  rain: { icon: CloudRain, word: 'raining' },
  storm: { icon: CloudLightning, word: 'stormy' },
  mist: { icon: CloudFog, word: 'misty' },
  snow: { icon: CloudSnow, word: 'snowing' },
  night: { icon: Moon, word: 'night' }, // cloudy nights too, so never "a clear night"
}

const CARD = 'weather-note'
const LINE = 'mt-2 flex h-7 animate-fade-in items-center gap-2 whitespace-nowrap text-sm leading-5 text-cream/90 max-[359px]:gap-1.5 max-[359px]:text-[0.8125rem] md:mt-1'

/**
 * One quiet line saying what the weather is where the rugs are made, which is also what the effect
 * over the page is showing. The place is not named. `expected` keeps its room until it is known.
 * If the makers have a note for this weather (/admin/weather), the line opens it, with a link to `making`.
 */
export default function HeroWeather({ expected, making }: { expected: boolean; making: string }) {
  const weather = useWeather()
  const line = useRef<HTMLButtonElement>(null)
  if (!weather) return expected ? <div aria-hidden="true" className="mt-2 h-7 md:mt-1" /> : null

  const { kind, note } = weather
  const { icon: Icon, word } = SKIES[kind]
  const degrees = weather.temperature !== null && `${Math.round(weather.temperature)}°C`
  const humidity = weather.humidity !== null && `${Math.round(weather.humidity)}% humidity`
  const words = (
    <>
      <Icon className={`size-[1.125rem] shrink-0 text-sage ${note ? 'max-[359px]:hidden' : ''}`} strokeWidth={1.5} aria-hidden="true" />
      <span>It’s {word} where our rugs are made</span>
    </>
  )
  if (!note) return <p key={kind} className={LINE}>{words}{degrees && <span className="text-sage">{degrees}</span>}</p>

  // On wide screens the card stands on the line and scrolls with it; on phones it sits at the foot of the screen
  const place = (e: ToggleEvent<HTMLDivElement>) => {
    const box = line.current?.getBoundingClientRect()
    if (e.newState !== 'open' || !box) return
    e.currentTarget.style.setProperty('--x', `${box.left + window.scrollX}px`)
    e.currentTarget.style.setProperty('--y', `${document.documentElement.clientHeight - box.top - window.scrollY + 14}px`)
  }

  return (
    <>
      <button key={kind} ref={line} type="button" popoverTarget={CARD} className={`${LINE} group relative cursor-pointer after:absolute after:inset-x-0 after:-inset-y-2`}>
        {words}
        {/* A hairline outline: enough to say it can be pressed, without competing with the page's buttons */}
        <span className="ml-0.5 inline-flex h-6 items-center gap-1 rounded-full border border-sage/45 pl-2.5 pr-1.5 text-sage transition-colors duration-300 group-hover:border-cream group-hover:text-cream max-[359px]:ml-0">
          {degrees}
          <Plus className="size-3.5 shrink-0" strokeWidth={1.75} aria-hidden="true" />
        </span>
      </button>
      <div
        id={CARD}
        popover="auto"
        role="dialog"
        aria-labelledby={`${CARD}-title`}
        onBeforeToggle={place}
        className="fixed inset-x-0 bottom-0 top-auto m-0 w-full max-w-none translate-y-4 rounded-t-3xl bg-cream p-6 pb-0 text-left text-forest opacity-0 transition-[opacity,translate,display,overlay] duration-300 ease-out transition-discrete open:translate-y-0 open:opacity-100 motion-reduce:transition-none starting:open:translate-y-4 starting:open:opacity-0 max-md:backdrop:bg-forest/40 md:absolute md:bottom-[var(--y)] md:left-[var(--x)] md:right-auto md:w-[23rem] md:rounded-3xl md:shadow-2xl md:shadow-forest/30"
      >
        <div className="flex items-start justify-between gap-4">
          <h2 id={`${CARD}-title`} className="font-display text-2xl uppercase leading-none tracking-tight text-balance">
            It’s {word} where our rugs are made
          </h2>
          <button type="button" popoverTarget={CARD} popoverTargetAction="hide" aria-label="Close" className="-mr-3 -mt-3 grid size-11 shrink-0 cursor-pointer place-items-center rounded-full transition-colors duration-200 hover:bg-forest/10">
            <X className="size-5" strokeWidth={1.75} aria-hidden="true" />
          </button>
        </div>
        {(degrees || humidity) && <p className="mt-2 text-sm text-forest/75">{[degrees, humidity].filter(Boolean).join(' · ')}</p>}
        <p className="mt-4 whitespace-pre-line text-[1.0625rem] leading-relaxed">{note}</p>
        <Link href={making} className="relative z-10 mt-3 inline-flex min-h-11 items-center text-sm font-bold underline decoration-forest/40 underline-offset-4 hover:decoration-forest">
          See how our rugs are made
        </Link>
        <WeatherScene kind={kind} className="-mx-6 -mt-3 pb-[env(safe-area-inset-bottom,0px)]" />
      </div>
    </>
  )
}

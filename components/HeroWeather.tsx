'use client'

import { Cloud, CloudFog, CloudLightning, CloudRain, CloudSnow, Moon, Sun, type LucideIcon } from 'lucide-react'

import { useWeather } from '@/lib/weather/live'
import type { Kind } from '@/lib/weather/settings'

const SKIES: Record<Kind, { icon: LucideIcon; word: string }> = {
  sunny: { icon: Sun, word: 'sunny' },
  cloudy: { icon: Cloud, word: 'cloudy' },
  rain: { icon: CloudRain, word: 'raining' },
  storm: { icon: CloudLightning, word: 'stormy' },
  mist: { icon: CloudFog, word: 'misty' },
  snow: { icon: CloudSnow, word: 'snowing' },
  night: { icon: Moon, word: 'night' }, // cloudy nights too, so never "a clear night"
}

/**
 * One quiet line saying what the weather is where the rugs are made, which is also what the effect
 * over the page is showing. The place is not named. `expected` keeps its room until it is known.
 */
export default function HeroWeather({ expected }: { expected: boolean }) {
  const weather = useWeather()
  if (!weather) return expected ? <div aria-hidden="true" className="mt-3 h-5 md:mt-2" /> : null
  const { icon: Icon, word } = SKIES[weather.kind]
  return (
    <p key={weather.kind} className="mt-3 flex h-5 animate-fade-in items-center gap-2 whitespace-nowrap text-sm leading-5 text-cream/90 max-[359px]:text-[0.8125rem] md:mt-2">
      <Icon className="size-[1.125rem] shrink-0 text-sage" strokeWidth={1.5} aria-hidden="true" />
      <span>It’s {word} where our rugs are made</span>
      {weather.temperature !== null && <span className="text-sage">{Math.round(weather.temperature)}°C</span>}
    </p>
  )
}

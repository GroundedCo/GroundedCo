'use client'

import { useSyncExternalStore } from 'react'

import type { Weather } from './forecast'
import { isKind, previewedKind, type Kind } from './settings'

/** The weather as visitors see it. Trying a kind out from admin has no temperature, as it is not real. */
export interface LiveWeather { kind: Kind; temperature: number | null }

const REFRESH = 15 * 60_000

let now: LiveWeather | null = null
let timer: ReturnType<typeof setInterval> | undefined
const watching = new Set<() => void>()

function set(next: LiveWeather | null) {
  if (next?.kind === now?.kind && next?.temperature === now?.temperature) return
  now = next
  watching.forEach((changed) => changed())
}

async function look() {
  const asked = previewedKind()
  if (asked) {
    clearInterval(timer)
    return set({ kind: asked, temperature: null })
  }
  if (document.hidden) return
  try {
    const res = await fetch('/api/weather')
    const { weather } = (await res.json()) as { weather: Weather | null }
    set(weather && isKind(weather.kind) ? weather : null)
  } catch {} // no weather is fine
}

/** One check for everything on the page that follows the weather, so the words and the effect always agree. */
function watch(changed: () => void) {
  watching.add(changed)
  if (watching.size === 1) {
    timer = setInterval(look, REFRESH)
    look()
  }
  return () => {
    watching.delete(changed)
    if (!watching.size) clearInterval(timer)
  }
}

const never = () => () => {}

/** The weather now, if the website is following it. `?weather=rain` shows one kind, for trying it out from admin. */
export function useWeather(wanted = true) {
  return useSyncExternalStore(wanted ? watch : never, () => (wanted ? now : null), () => null)
}

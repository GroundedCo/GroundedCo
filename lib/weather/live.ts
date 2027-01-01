'use client'

import { useSyncExternalStore } from 'react'

import { isKind, previewedKind, type SiteWeather } from './settings'

const REFRESH = 15 * 60_000

let now: SiteWeather | null = null
let looked = 0
let timer: ReturnType<typeof setInterval> | undefined
const watching = new Set<() => void>()

function set(next: SiteWeather | null) {
  if (JSON.stringify(next) === JSON.stringify(now)) return
  now = next
  watching.forEach((changed) => changed())
}

async function look() {
  const asked = previewedKind()
  if (asked && now?.kind !== asked) set({ kind: asked, temperature: null, humidity: null, note: null })
  if (document.hidden) return
  looked = Date.now()
  try {
    const res = await fetch(asked ? `/api/weather?weather=${asked}` : '/api/weather')
    const { weather } = (await res.json()) as { weather: SiteWeather | null }
    set(weather && isKind(weather.kind) ? weather : null)
  } catch {} // no weather is fine
}

/** A page opened in a background tab, or left there a while, looks when it is next seen. */
const seen = () => { if (!document.hidden && Date.now() - looked >= REFRESH) look() }

/** One check for everything on the page that follows the weather, so the words and the effect always agree. */
function watch(changed: () => void) {
  watching.add(changed)
  if (watching.size === 1) {
    timer = setInterval(look, REFRESH)
    document.addEventListener('visibilitychange', seen)
    look()
  }
  return () => {
    watching.delete(changed)
    if (watching.size) return
    clearInterval(timer)
    document.removeEventListener('visibilitychange', seen)
  }
}

const never = () => () => {}

/** The weather now, if the website is following it. `?weather=rain` shows one kind, for trying it out from admin. */
export function useWeather(wanted = true) {
  return useSyncExternalStore(wanted ? watch : never, () => (wanted ? now : null), () => null)
}

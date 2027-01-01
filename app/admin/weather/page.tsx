'use client'

import { useEffect, useState } from 'react'
import { ArrowUpRight, Check } from 'lucide-react'

import { headingClass, hintClass, inputClass, labelClass, LoadingRows, Notice, PageHead, panelClass, primaryClass } from '@/components/admin/ui'
import { isSnowing, readSnow, SNOW_SLUG } from '@/lib/snow/settings'
import { createClient } from '@/lib/supabase/client'
import type { Weather } from '@/lib/weather/forecast'
import { DEFAULT_WEATHER, HOT, KINDS, NOTE_KINDS, NOTE_MAX, PLACES, readNotes, readPlace, readWeather, WEATHER_SLUG, type Kind, type Notes, type Place, type WeatherSettings } from '@/lib/weather/settings'

const LOOKS: Record<Kind, { name: string; look: string }> = {
  sunny: { name: 'Sunny', look: 'Palm shade sways over the home page photo. Other pages stay plain.' },
  cloudy: { name: 'Cloudy', look: 'Small woollen clouds drift by.' },
  rain: { name: 'Rain', look: 'Rain splashes off GROUNDED and the buttons, then drips.' },
  storm: { name: 'Storm', look: 'Slanting rain, with a soft flash and a bolt like yarn.' },
  mist: { name: 'Mist', look: 'Mist gathers at the foot of the letters and the page.' },
  snow: { name: 'Snow', look: 'Light snow that settles on the buttons.' },
  night: { name: 'Night', look: 'Fireflies settle on the letters and buttons.' },
}

const ELSEWHERE = 'elsewhere'
const sameNotes = (a: Notes, b: Notes) => NOTE_KINDS.every((k) => a[k] === b[k])
const samePlace = (a: Place, b: Place) => a.lat === b.lat && a.lon === b.lon && a.name === b.name

/** The form as typed. Coordinates stay text until they are checked. */
interface Form { enabled: boolean; choice: string; name: string; lat: string; lon: string; notes: Notes }
const formOf = ({ enabled, place, notes }: WeatherSettings): Form => ({
  enabled,
  choice: PLACES.some((p) => samePlace(p, place)) ? place.name : ELSEWHERE,
  name: place.name, lat: String(place.lat), lon: String(place.lon), notes,
})
const numberIn = (text: string) => (text.trim() ? Number(text) : NaN)

function placeOf(form: Form): Place | null {
  if (form.choice !== ELSEWHERE) return PLACES.find((p) => p.name === form.choice) ?? null
  const place = readPlace({ name: form.name, lat: numberIn(form.lat), lon: numberIn(form.lon) })
  return place?.name ? place : null
}

export default function AdminWeatherPage() {
  const [supabase] = useState(createClient)
  const [form, setForm] = useState<Form | null>(null)
  const [live, setLive] = useState(DEFAULT_WEATHER)
  const [snowing, setSnowing] = useState(false)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    let active = true
    supabase.from('site_pages').select('slug, content').in('slug', [WEATHER_SLUG, SNOW_SLUG]).then(({ data, error }) => {
      if (!active) return
      if (error) return setError(`The weather settings could not be loaded. Refresh to try again. (${error.message})`)
      const content = (slug: string) => data.find((row) => row.slug === slug)?.content
      const saved = readWeather(content(WEATHER_SLUG))
      setForm(formOf(saved))
      setLive(saved)
      setSnowing(isSnowing(readSnow(content(SNOW_SLUG))))
    })
    return () => { active = false }
  }, [supabase])

  const set = (patch: Partial<Form>) => setForm((f) => f && { ...f, ...patch })
  const place = form && placeOf(form)
  const changed = !!form && (form.enabled !== live.enabled || !place || !samePlace(place, live.place) || !sameNotes(readNotes(form.notes), live.notes))

  const save = async () => {
    if (!form || !place) return
    setSaving(true)
    setError('')
    const settings = { enabled: form.enabled, place, notes: readNotes(form.notes) }
    const { error } = await supabase
      .from('site_pages')
      .upsert({ slug: WEATHER_SLUG, title: 'Weather', content: JSON.stringify(settings), updated_at: new Date().toISOString() }, { onConflict: 'slug' })
    setSaving(false)
    if (error) return setError(`The weather settings were not saved. (${error.message})`)
    setLive(settings)
    setForm(formOf(settings))
  }

  return (
    <>
      <PageHead section="weather" title="Weather">
        The website follows the sky of a place you choose, and changes as it does.
      </PageHead>

      <div className="max-w-5xl space-y-5">
        <Notice>{error}</Notice>
        {!form && !error && <LoadingRows rows={4} />}
        {form && (
          <div className="grid gap-5 lg:grid-cols-2">
            <div className={`${panelClass} space-y-6 p-5 sm:p-7`}>
              <label className="flex cursor-pointer items-start gap-3">
                <input type="checkbox" checked={form.enabled} onChange={(e) => set({ enabled: e.target.checked })} className="mt-0.5 size-5 shrink-0 accent-forest" />
                <span>
                  <span className="block font-sans text-[15px] font-semibold text-forest">Live weather on the website</span>
                  <span className={hintClass}>On every page customers see. Never in admin.</span>
                </span>
              </label>

              <div className="space-y-4">
                <label className="block">
                  <span className={labelClass}>Place</span>
                  <select value={form.choice} onChange={(e) => set({ choice: e.target.value, ...(e.target.value === ELSEWHERE && form.choice !== ELSEWHERE ? { name: '', lat: '', lon: '' } : {}) })} className={inputClass}>
                    {PLACES.map((p) => <option key={p.name}>{p.name}</option>)}
                    <option value={ELSEWHERE}>Somewhere else…</option>
                  </select>
                  <span className={`${hintClass} mt-2 block`}>Choose where the rugs are made. The home page tells visitors its weather in those words, without naming the place.</span>
                </label>
                {form.choice === ELSEWHERE && (
                  <div>
                    <div className="grid gap-4 sm:grid-cols-3">
                      <label className="block">
                        <span className={labelClass}>Name</span>
                        <input value={form.name} maxLength={60} onChange={(e) => set({ name: e.target.value })} className={inputClass} />
                      </label>
                      <label className="block">
                        <span className={labelClass}>Latitude</span>
                        <input inputMode="decimal" value={form.lat} onChange={(e) => set({ lat: e.target.value })} placeholder="9.93" className={inputClass} />
                      </label>
                      <label className="block">
                        <span className={labelClass}>Longitude</span>
                        <input inputMode="decimal" value={form.lon} onChange={(e) => set({ lon: e.target.value })} placeholder="76.27" className={inputClass} />
                      </label>
                    </div>
                    <p className={`${hintClass} mt-2`}>In Google Maps, right-click the place: the two numbers at the top are its latitude and longitude.</p>
                  </div>
                )}
                {place ? <Now key={`${place.lat},${place.lon}`} place={place} /> : <p className={hintClass}>Fill in all three to see the weather there.</p>}
              </div>

              <details className="border-t border-forest/15 pt-5">
                <summary className="cursor-pointer font-sans text-[15px] font-semibold text-forest">
                  Notes on the making ({Object.keys(readNotes(form.notes)).length} of {NOTE_KINDS.length} written)
                </summary>
                <p className={`${hintClass} mt-2`}>
                  What each weather means for the work, from the people who make the rugs. Visitors tap the weather on the home page to read it. Where a box is empty, there is nothing to tap.
                </p>
                <div className="mt-4 space-y-4">
                  {NOTE_KINDS.map((kind) => (
                    <label key={kind} className="block">
                      <span className={labelClass}>{kind === 'hot' ? `Very hot (${HOT}°C and above, sunny or cloudy)` : LOOKS[kind].name}</span>
                      <textarea rows={3} maxLength={NOTE_MAX} value={form.notes[kind] ?? ''} onChange={(e) => set({ notes: { ...form.notes, [kind]: e.target.value } })} className={inputClass} />
                    </label>
                  ))}
                </div>
              </details>

              {form.enabled && snowing && <Notice>Snowfall is running, so visitors see snow instead of the weather until it ends.</Notice>}

              <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
                <button type="button" onClick={save} disabled={saving || !changed || !place} className={primaryClass}>
                  {!changed && !saving && <Check className="size-4" strokeWidth={2} aria-hidden="true" />}
                  {saving ? 'Saving…' : changed ? 'Save changes' : 'Saved'}
                </button>
                <p role="status" className="font-sans text-sm text-forest">
                  {changed ? 'Not saved yet.' : !live.enabled ? 'Off. Visitors see no weather.' : snowing ? 'On, once Snowfall ends.' : `Following the weather in ${live.place.name}.`}
                </p>
              </div>
            </div>

            <section aria-labelledby="looks" className="min-w-0">
              <h2 id="looks" className={headingClass}>See each kind on the website</h2>
              <p className={`${hintClass} mt-1`}>Opens the home page in a new tab. Only you see it.</p>
              <ul className="mt-4 divide-y divide-forest/15 border-y border-forest/15">
                {KINDS.map((kind) => (
                  <li key={kind}>
                    <a href={`/?weather=${kind}`} target="_blank" className="group flex min-h-11 items-start justify-between gap-4 py-3">
                      <span>
                        <span className="block font-sans text-[15px] font-semibold text-forest group-hover:underline group-hover:underline-offset-4">{LOOKS[kind].name}</span>
                        <span className={hintClass}>{LOOKS[kind].look}</span>
                      </span>
                      <ArrowUpRight className="mt-0.5 size-4 shrink-0 text-forest" strokeWidth={2} aria-hidden="true" />
                    </a>
                  </li>
                ))}
              </ul>
              <p className={`${hintClass} mt-3`}>
                Nothing shows on devices set to reduce motion. The weather is the forecast for the current hour, from{' '}
                <a href="https://api.met.no/" target="_blank" rel="noopener" className="underline underline-offset-4">MET Norway</a>.
              </p>
            </section>
          </div>
        )}
      </div>
    </>
  )
}

/** The weather at a place now, asked for once it has stayed chosen for a moment. */
function Now({ place: { name, lat, lon } }: { place: Place }) {
  const [now, setNow] = useState<Weather | 'looking' | 'unknown'>('looking')
  useEffect(() => {
    const leaving = new AbortController()
    const timer = setTimeout(async () => {
      try {
        const res = await fetch(`/api/admin/weather?lat=${lat}&lon=${lon}`, { signal: leaving.signal })
        const { weather } = (await res.json()) as { weather?: Weather | null }
        setNow(weather ?? 'unknown')
      } catch {
        if (!leaving.signal.aborted) setNow('unknown')
      }
    }, 500)
    return () => {
      clearTimeout(timer)
      leaving.abort()
    }
  }, [lat, lon])

  return (
    <p role="status" className="font-sans text-sm text-forest">
      {now === 'looking' ? `Looking up the weather in ${name}…`
        : now === 'unknown' ? `The weather in ${name} could not be found just now. Visitors see no weather until it can.`
        : `${name} now: ${LOOKS[now.kind].name.toLowerCase()}, ${Math.round(now.temperature)}°C. ${LOOKS[now.kind].look}`}
    </p>
  )
}

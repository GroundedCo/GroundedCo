'use client'

import { useEffect, useRef, useState } from 'react'
import { Check } from 'lucide-react'

import { SnowCanvas } from '@/components/Snowfall'
import { headingClass, hintClass, inputClass, labelClass, LoadingRows, Notice, PageHead, panelClass, primaryClass } from '@/components/admin/ui'
import { AMOUNTS, DEFAULT_SNOW, isSnowing, readSnow, SNOW_SLUG, SPEEDS, todayInIndia, type SnowSettings } from '@/lib/snow/settings'
import { createClient } from '@/lib/supabase/client'

const dayName = (day: string) => new Date(`${day}T00:00:00Z`).toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' })

/** What visitors see with these settings, in a sentence. */
function outcome(snow: SnowSettings) {
  if (!snow.enabled) return 'Off. Visitors see no snow.'
  if (isSnowing(snow)) return snow.end ? `Snowing until the end of ${dayName(snow.end)}.` : 'Snowing until you turn it off.'
  return snow.start > todayInIndia() ? `Starts on ${dayName(snow.start)}.` : `Finished on ${dayName(snow.end)}.`
}

export default function AdminSnowfallPage() {
  const [supabase] = useState(createClient)
  const [snow, setSnow] = useState<SnowSettings | null>(null)
  const [live, setLive] = useState<SnowSettings>(DEFAULT_SNOW)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const preview = useRef<HTMLDivElement>(null)

  useEffect(() => {
    let active = true
    supabase.from('site_pages').select('content').eq('slug', SNOW_SLUG).maybeSingle().then(({ data, error }) => {
      if (!active) return
      if (error) return setError(`The snow settings could not be loaded. Refresh to try again. (${error.message})`)
      const saved = readSnow(data?.content)
      setSnow(saved)
      setLive(saved)
    })
    return () => { active = false }
  }, [supabase])

  const set = (patch: Partial<SnowSettings>) => setSnow((s) => s && { ...s, ...patch })
  const backwards = !!snow && !!snow.start && !!snow.end && snow.end < snow.start
  const changed = !!snow && JSON.stringify(snow) !== JSON.stringify(live)

  const save = async () => {
    if (!snow || backwards) return
    setSaving(true)
    setError('')
    const { error } = await supabase
      .from('site_pages')
      .upsert({ slug: SNOW_SLUG, title: 'Snowfall', content: JSON.stringify(snow), updated_at: new Date().toISOString() }, { onConflict: 'slug' })
    setSaving(false)
    if (error) return setError(`The snow settings were not saved. (${error.message})`)
    setLive(snow)
  }

  return (
    <>
      <PageHead section="snowfall" title="Snowfall">
        Snow over the website that settles on the buttons and falls off when someone touches the page.
      </PageHead>

      <div className="max-w-5xl space-y-5">
        <Notice>{error}</Notice>
        {!snow && !error && <LoadingRows rows={4} />}
        {snow && (
          <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.15fr)]">
            <div className={`${panelClass} space-y-6 p-5 sm:p-7`}>
              <label className="flex cursor-pointer items-start gap-3">
                <input type="checkbox" checked={snow.enabled} onChange={(e) => set({ enabled: e.target.checked })} className="mt-0.5 size-5 shrink-0 accent-forest" />
                <span>
                  <span className="block font-sans text-[15px] font-semibold text-forest">Snow on the website</span>
                  <span className={hintClass}>On every page customers see. Never in admin.</span>
                </span>
              </label>

              <Choices label="Amount" options={AMOUNTS} value={snow.amount} onChange={(amount) => set({ amount })} />
              <Choices label="Speed" options={SPEEDS} value={snow.speed} onChange={(speed) => set({ speed })} />

              <div>
                <div className="grid gap-4 sm:grid-cols-2">
                  <label className="block">
                    <span className={labelClass}>First day</span>
                    <input type="date" value={snow.start} max={snow.end || undefined} onChange={(e) => set({ start: e.target.value })} className={inputClass} />
                  </label>
                  <label className="block">
                    <span className={labelClass}>Last day</span>
                    <input type="date" value={snow.end} min={snow.start || undefined} onChange={(e) => set({ end: e.target.value })} className={inputClass} />
                  </label>
                </div>
                <p className={`${hintClass} mt-2`}>Leave empty to run it by the switch alone. Days are in India time.</p>
              </div>

              {backwards && <Notice>The last day is before the first day.</Notice>}

              <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
                <button type="button" onClick={save} disabled={saving || backwards || !changed} className={primaryClass}>
                  {!changed && !saving && <Check className="size-4" strokeWidth={2} aria-hidden="true" />}
                  {saving ? 'Saving…' : changed ? 'Save changes' : 'Saved'}
                </button>
                <p role="status" className="font-sans text-sm text-forest">{changed ? 'Not saved yet.' : outcome(live)}</p>
              </div>
            </div>

            <section aria-label="Preview" className="min-w-0">
              <div ref={preview} className="relative flex min-h-96 flex-col overflow-hidden rounded-2xl bg-cream">
                <div className="flex flex-1 flex-col items-center justify-center gap-6 px-6 py-10">
                  <p className={headingClass}>Preview</p>
                  <span role="button" className="inline-flex h-13 cursor-pointer select-none items-center rounded-full bg-forest px-9 font-sans text-xs font-bold uppercase tracking-[0.16em] text-cream">Meet Vanya</span>
                </div>
                <div className="flex flex-1 items-center justify-center bg-forest px-6 py-10">
                  <span role="button" className="inline-flex h-13 cursor-pointer select-none items-center rounded-full bg-sage px-9 font-sans text-xs font-bold uppercase tracking-[0.16em] text-forest">Speak to us</span>
                </div>
                <SnowCanvas amount={snow.amount} speed={snow.speed} root={preview} settled={0.75} className="absolute inset-0 h-full w-full" />
              </div>
              <p className={`${hintClass} mt-2`}>
                Point at a button or click in the preview to knock the snow off. On the website the buttons start bare and fill up over the next minute or so.
                Nothing falls on devices set to reduce motion, this one included.
              </p>
            </section>
          </div>
        )}
      </div>
    </>
  )
}

function Choices<T extends string>({ label, options, value, onChange }: { label: string; options: readonly T[]; value: T; onChange: (value: T) => void }) {
  return (
    <fieldset>
      <legend className={labelClass}>{label}</legend>
      <div className="flex flex-wrap gap-2">
        {options.map((o) => (
          <label key={o} className="cursor-pointer">
            <input type="radio" name={label} checked={value === o} onChange={() => onChange(o)} className="peer sr-only" />
            <span className="inline-flex min-h-11 items-center rounded-full border border-forest/25 px-5 font-sans text-sm font-semibold capitalize text-forest transition-colors hover:border-forest peer-checked:border-forest peer-checked:bg-forest peer-checked:text-cream peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-forest">{o}</span>
          </label>
        ))}
      </div>
    </fieldset>
  )
}

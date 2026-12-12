'use client'

import Image from 'next/image'
import { useCallback, useEffect, useMemo, useState } from 'react'

import { buttonClass, ErrorBox, inputClass, labelClass, primaryClass } from '@/components/admin/studio/common'
import { ART_ARTIST_PATH } from '@/lib/art-artist'
import { createClient } from '@/lib/supabase/client'

import { artArtistError } from './errors'

interface Item {
  id: string
  name: string
  photo_url: string | null
}

interface Pairing {
  id: string
  is_live: boolean
  carpet: Item
  artisan: Item
}

function Photo({ item, className }: { item?: Item; className: string }) {
  return (
    <span className={`relative block overflow-hidden rounded-lg bg-forest/10 ${className}`}>
      {item?.photo_url && <Image src={item.photo_url} alt="" fill sizes="240px" className="object-cover" />}
    </span>
  )
}

/** Joins a saved carpet to its artisan, and picks the one pairing shown on the page. */
export default function PairingsPanel() {
  const supabase = useMemo(() => createClient(), [])
  const [carpets, setCarpets] = useState<Item[]>([])
  const [artisans, setArtisans] = useState<Item[]>([])
  const [pairings, setPairings] = useState<Pairing[]>([])
  const [carpetId, setCarpetId] = useState('')
  const [artisanId, setArtisanId] = useState('')
  const [loading, setLoading] = useState(true)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  const fetchAll = useCallback(
    () =>
      Promise.all([
        supabase.from('carpets').select('id, name, photo_url').order('created_at', { ascending: false }),
        supabase.from('artisans').select('id, name, photo_url').order('created_at', { ascending: false }),
        supabase
          .from('art_pairings')
          .select('id, is_live, carpet:carpets(id, name, photo_url), artisan:artisans(id, name, photo_url)')
          .order('created_at', { ascending: false })
          .overrideTypes<Pairing[], { merge: false }>(),
      ]),
    [supabase],
  )
  const apply = useCallback(([c, a, p]: Awaited<ReturnType<typeof fetchAll>>) => {
    const failed = c.error ?? a.error ?? p.error
    if (failed) setError(artArtistError(failed))
    else {
      setCarpets(c.data ?? [])
      setArtisans(a.data ?? [])
      setPairings(p.data ?? [])
    }
    setLoading(false)
  }, [])

  useEffect(() => {
    let active = true
    fetchAll().then((r) => { if (active) apply(r) })
    return () => { active = false }
  }, [fetchAll, apply])

  /** Runs one change, then reloads so the list always matches the database. */
  async function run(change: () => Promise<{ code?: string; message: string } | null>) {
    setBusy(true)
    setError('')
    const failed = await change()
    apply(await fetchAll())
    if (failed) setError(artArtistError(failed))
    setBusy(false)
    return !failed
  }

  const show = async (id: string) => (await supabase.rpc('show_art_pairing', { pairing_id: id })).error

  async function create(showNow: boolean) {
    const ok = await run(async () => {
      const { data, error: e } = await supabase
        .from('art_pairings')
        .insert({ carpet_id: carpetId, artisan_id: artisanId })
        .select('id')
        .single()
      if (e) return e
      return showNow ? show(data.id) : null
    })
    if (ok) { setCarpetId(''); setArtisanId('') }
  }

  const takeDown = (p: Pairing) =>
    run(async () => (await supabase.from('art_pairings').update({ is_live: false }).eq('id', p.id)).error)

  function remove(p: Pairing) {
    const warning = p.is_live ? ' It is on the page now; the newest shop rug will show instead.' : ''
    if (!confirm(`Delete the pairing of "${p.carpet.name}" and ${p.artisan.name}?${warning} The carpet and artisan stay saved.`)) return
    run(async () => (await supabase.from('art_pairings').delete().eq('id', p.id)).error)
  }

  const live = pairings.find((p) => p.is_live)
  const ready = !!carpetId && !!artisanId && !busy
  const choices = [
    { id: 'pair-carpet', label: 'Carpet', items: carpets, value: carpetId, set: setCarpetId, photo: 'aspect-[4/3] w-28' },
    { id: 'pair-artisan', label: 'Artisan', items: artisans, value: artisanId, set: setArtisanId, photo: 'aspect-[4/5] w-20' },
  ]

  if (loading) return <p className="py-14 text-center font-sans text-sm text-forest/70">Loading…</p>

  return (
    <div className="space-y-6">
      <ErrorBox message={error} />

      {/* What visitors see now */}
      <div className="rounded-2xl bg-forest p-5 text-cream sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="font-display text-2xl uppercase tracking-tighter">On the page now</h2>
          <a href={ART_ARTIST_PATH} target="_blank" rel="noreferrer" className="inline-flex min-h-11 items-center font-sans text-sm font-bold text-sage underline underline-offset-4 hover:text-cream">
            View page
          </a>
        </div>
        {live ? (
          <div className="mt-4 flex flex-wrap items-center gap-5">
            <Photo item={live.carpet} className="aspect-[4/3] w-32" />
            {live.artisan.photo_url && <Photo item={live.artisan} className="aspect-[4/5] w-20" />}
            <p className="min-w-40 flex-1 font-sans text-base leading-relaxed">
              <strong>{live.carpet.name}</strong>
              <br />
              made by {live.artisan.name}
            </p>
            <button type="button" disabled={busy} onClick={() => takeDown(live)} className="rounded-lg border border-cream/40 px-4 py-2 font-sans text-xs font-bold uppercase tracking-[0.15em] transition-colors hover:bg-cream hover:text-forest disabled:opacity-40">
              Take down
            </button>
          </div>
        ) : (
          <p className="mt-3 max-w-xl font-sans text-sm leading-relaxed text-cream/85">
            No pairing is live, so the page shows the newest rug in the shop and names no artisan.
          </p>
        )}
      </div>

      {/* New pairing */}
      <div className="rounded-2xl border border-forest/15 bg-wool-white p-5 sm:p-6">
        <h2 className="mb-5 font-display text-2xl uppercase tracking-tighter text-forest">Pair a carpet with its artisan</h2>
        <div className="grid gap-6 sm:grid-cols-2">
          {choices.map((c) => (
            <div key={c.id}>
              <label htmlFor={c.id} className={labelClass}>{c.label}</label>
              <select id={c.id} value={c.value} onChange={(e) => c.set(e.target.value)} disabled={c.items.length === 0} className={inputClass}>
                <option value="">{c.items.length ? `Choose ${c.label === 'Artisan' ? 'an artisan' : 'a carpet'}` : `Add one in the ${c.label}s tab first`}</option>
                {c.items.map((i) => <option key={i.id} value={i.id}>{i.name}</option>)}
              </select>
              {c.value && <Photo item={c.items.find((i) => i.id === c.value)} className={`mt-3 ${c.photo}`} />}
            </div>
          ))}
        </div>
        <div className="mt-6 flex flex-wrap justify-end gap-2 border-t border-forest/10 pt-5">
          <button type="button" disabled={!ready} onClick={() => create(false)} className={buttonClass}>Save for later</button>
          <button type="button" disabled={!ready} onClick={() => create(true)} className={primaryClass}>Save and show on page</button>
        </div>
      </div>

      {/* All pairings */}
      {pairings.length > 0 && (
        <div className="overflow-hidden rounded-2xl border border-forest/10 bg-cream">
          <ul className="divide-y divide-forest/10">
            {pairings.map((p) => (
              <li key={p.id} className="flex flex-wrap items-center gap-4 px-5 py-4">
                <Photo item={p.carpet} className="h-14 w-14 shrink-0" />
                <Photo item={p.artisan} className="h-14 w-14 shrink-0" />
                <div className="min-w-40 flex-1">
                  <p className="font-sans text-sm font-bold text-deep-obsidian">{p.carpet.name}</p>
                  <p className="font-sans text-xs text-forest/75">by {p.artisan.name}</p>
                </div>
                <div className="flex items-center gap-2">
                  {p.is_live ? (
                    <span className="rounded-full bg-sage px-4 py-2 font-sans text-xs font-bold text-forest">On the page</span>
                  ) : (
                    <button type="button" disabled={busy} onClick={() => run(() => show(p.id))} className={buttonClass}>Show on page</button>
                  )}
                  <button type="button" disabled={busy} onClick={() => remove(p)} className={`${buttonClass} hover:!bg-red-600`}>Delete</button>
                </div>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  )
}

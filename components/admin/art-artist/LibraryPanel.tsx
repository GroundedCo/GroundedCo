'use client'

import Image from 'next/image'
import { useCallback, useEffect, useMemo, useState } from 'react'
import { Plus } from 'lucide-react'

import ImageUpload from '@/components/admin/ImageUpload'
import { Monogram } from '@/components/admin/cloth'
import { ErrorBox } from '@/components/admin/studio/common'
import { buttonClass, dangerClass, EmptyLoom, headingClass, hintClass, inputClass, labelClass, LoadingRows, panelClass, primaryClass } from '@/components/admin/ui'
import { DEFAULT_ART_TEXT, defaultArtisanText } from '@/lib/art-artist'
import { createClient } from '@/lib/supabase/client'

import { artArtistError } from './errors'

interface Row {
  id: string
  name: string
  name_ml: string | null
  photo_url: string | null
  description: string | null
  years_at_loom?: number | null
}

interface Draft {
  id: string | null
  name: string
  name_ml: string
  years: string
  photo_url: string
  description: string
}

const EMPTY: Draft = { id: null, name: '', name_ml: '', years: '', photo_url: '', description: '' }

const KINDS = {
  artisans: {
    noun: 'artisan',
    columns: 'id, name, name_ml, years_at_loom, photo_url, description',
    namePlaceholder: 'For a team, e.g. Name & Name',
    photoLabel: 'Portrait or hands at the loom',
    photoHint: 'Tall (4:5). Without one, the page shows a stock picture of hands and wool.',
    aspect: 4 / 5,
    photoRequired: false,
  },
  carpets: {
    noun: 'carpet',
    columns: 'id, name, name_ml, photo_url, description',
    namePlaceholder: '',
    photoLabel: 'Carpet photo',
    photoHint: 'Wide (4:3). A straight-on photo of just the carpet works best.',
    aspect: 4 / 3,
    photoRequired: true,
  },
} as const

/** Add, edit and delete the saved artisans or the saved carpets. */
export default function LibraryPanel({ kind }: { kind: keyof typeof KINDS }) {
  const { noun, columns, namePlaceholder, photoLabel, photoHint, aspect, photoRequired } = KINDS[kind]
  const supabase = useMemo(() => createClient(), [])
  const [rows, setRows] = useState<Row[]>([])
  const [shopRugs, setShopRugs] = useState<{ id: string; name: string; image: string }[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [draft, setDraft] = useState<Draft | null>(null)
  const [saving, setSaving] = useState(false)

  const fetchRows = useCallback(
    () => supabase.from(kind).select(columns).order('created_at', { ascending: false }).overrideTypes<Row[], { merge: false }>(),
    [supabase, kind, columns],
  )
  const apply = useCallback(({ data, error: e }: Awaited<ReturnType<typeof fetchRows>>) => {
    if (e) setError(artArtistError(e))
    else setRows(data ?? [])
    setLoading(false)
  }, [])

  useEffect(() => {
    let active = true
    fetchRows().then((r) => { if (active) apply(r) })
    if (kind === 'carpets') {
      supabase.from('featured_products').select('id, name, image').order('created_at', { ascending: false })
        .then(({ data }) => { if (active && data) setShopRugs(data) })
    }
    return () => { active = false }
  }, [fetchRows, apply, kind, supabase])

  // Functional, so a photo that finishes uploading can't undo what was typed meanwhile
  const change = (patch: Partial<Draft>) => setDraft((d) => (d ? { ...d, ...patch } : d))

  async function save() {
    if (!draft) return
    const years = draft.years.trim()
    if (!draft.name.trim()) { setError(`Please give the ${noun} a name.`); return }
    if (photoRequired && !draft.photo_url) { setError(`Please add a photo of the ${noun}.`); return }
    if (years && !(/^\d+$/.test(years) && +years >= 1 && +years <= 80)) {
      setError('Years at the loom should be a whole number from 1 to 80.')
      return
    }
    setSaving(true)
    setError('')
    const row = {
      name: draft.name.trim(),
      name_ml: draft.name_ml.trim() || null,
      photo_url: draft.photo_url || null,
      description: draft.description.trim() || null,
      ...(kind === 'artisans' ? { years_at_loom: years ? Number(years) : null } : {}),
    }
    const { error: e } = draft.id
      ? await supabase.from(kind).update(row).eq('id', draft.id)
      : await supabase.from(kind).insert(row)
    setSaving(false)
    if (e) { setError(artArtistError(e)); return }
    setDraft(null)
    apply(await fetchRows())
  }

  async function remove(row: Row) {
    if (!confirm(`Delete "${row.name}"? This can't be undone.`)) return
    setError('')
    const { error: e } = await supabase.from(kind).delete().eq('id', row.id)
    if (e) setError(artArtistError(e))
    else setRows((rs) => rs.filter((r) => r.id !== row.id))
  }

  const edit = (row: Row) => {
    setError('')
    setDraft({
      id: row.id,
      name: row.name,
      name_ml: row.name_ml ?? '',
      years: row.years_at_loom ? String(row.years_at_loom) : '',
      photo_url: row.photo_url ?? '',
      description: row.description ?? '',
    })
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="font-sans text-[15px] text-forest/80">
          {rows.length} {rows.length === 1 ? noun : `${noun}s`} saved
        </p>
        <button type="button" onClick={() => { setError(''); setDraft({ ...EMPTY }) }} className={primaryClass}><Plus className="size-4" strokeWidth={2} aria-hidden="true" />Add {noun}</button>
      </div>

      {draft && (
        <div className={`${panelClass} p-5 sm:p-6`}>
          <h2 className={`${headingClass} mb-5`}>{draft.id ? `Edit ${noun}` : `New ${noun}`}</h2>

          {kind === 'carpets' && !draft.id && shopRugs.length > 0 && (
            <div className="mb-5">
              <label htmlFor="library-shop" className={labelClass}>Copy from the shop (optional)</label>
              <select
                id="library-shop"
                defaultValue=""
                onChange={(e) => {
                  const rug = shopRugs.find((r) => r.id === e.target.value)
                  if (rug) change({ name: rug.name, photo_url: rug.image })
                }}
                className={inputClass}
              >
                <option value="">Choose a rug to fill in its name and photo</option>
                {shopRugs.map((r) => <option key={r.id} value={r.id}>{r.name}</option>)}
              </select>
            </div>
          )}

          <div className="grid grid-cols-1 gap-6 md:grid-cols-[15rem_1fr]">
            <div>
              <p className={labelClass}>{photoLabel}</p>
              <ImageUpload
                key={draft.photo_url || 'empty'}
                currentUrl={draft.photo_url}
                folder={`art-artist/${kind}`}
                aspect={aspect}
                onUpload={(url) => change({ photo_url: url })}
              />
              <p className={`${hintClass} mt-2`}>{photoHint}</p>
            </div>
            <div className="space-y-4">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor="library-name" className={labelClass}>Name</label>
                  <input id="library-name" value={draft.name} maxLength={120} placeholder={namePlaceholder} onChange={(e) => change({ name: e.target.value })} className={inputClass} />
                </div>
                <div>
                  <label htmlFor="library-name-ml" className={labelClass}>Name in Malayalam (optional)</label>
                  <input id="library-name-ml" lang="ml" value={draft.name_ml} maxLength={120} onChange={(e) => change({ name_ml: e.target.value })} className={inputClass} />
                </div>
                {kind === 'artisans' && (
                  <div>
                    <label htmlFor="library-years" className={labelClass}>Years at the loom (optional)</label>
                    <input id="library-years" inputMode="numeric" value={draft.years} maxLength={2} onChange={(e) => change({ years: e.target.value })} className={inputClass} />
                  </div>
                )}
              </div>
              <div>
                <label htmlFor="library-description" className={labelClass}>Description (optional)</label>
                <textarea
                  id="library-description"
                  rows={5}
                  maxLength={1000}
                  value={draft.description}
                  placeholder={kind === 'artisans' ? defaultArtisanText(draft.name) : DEFAULT_ART_TEXT}
                  onChange={(e) => change({ description: e.target.value })}
                  className={inputClass}
                />
                <p className={`${hintClass} mt-1.5`}>Leave blank to use the standard line shown in the box.</p>
              </div>
            </div>
          </div>

          <div className="mt-6 space-y-4 border-t border-forest/10 pt-5">
            <ErrorBox message={error} />
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => { setError(''); setDraft(null) }} className={buttonClass}>Cancel</button>
              <button type="button" onClick={save} disabled={saving} className={primaryClass}>{saving ? 'Saving…' : `Save ${noun}`}</button>
            </div>
          </div>
        </div>
      )}

      {!draft && <ErrorBox message={error} />}

      {loading ? (
        <LoadingRows label={`Loading ${noun}s`} />
      ) : rows.length === 0 ? (
        <EmptyLoom title={`No ${noun}s yet`}>Add the first one, then pair {kind === 'artisans' ? 'them with a carpet' : 'it with its artisan'} under “On display”.</EmptyLoom>
      ) : (
        <ul className={`grid gap-5 ${kind === 'artisans' ? 'grid-cols-2 lg:grid-cols-4' : 'sm:grid-cols-2 lg:grid-cols-3'}`}>
          {rows.map((row) => (
            <li key={row.id} className={`${panelClass} flex flex-col overflow-hidden font-sans text-forest`}>
              <button type="button" onClick={() => edit(row)} aria-label={`Edit ${row.name}`} className="relative block w-full overflow-hidden bg-forest/10 -outline-offset-4" style={{ aspectRatio: aspect }}>
                {row.photo_url
                  ? <Image src={row.photo_url} alt="" fill sizes="(max-width: 640px) 100vw, 320px" className="object-cover" />
                  : <Monogram of={row.name} className="absolute inset-0 size-full" />}
              </button>
              <div className="flex flex-1 flex-col p-4">
                <p className="text-[15px] font-semibold leading-snug">
                  {row.name}
                  {row.name_ml && <span lang="ml" className="block font-normal text-forest/80">{row.name_ml}</span>}
                </p>
                {row.years_at_loom ? (
                  <p className="text-sm text-forest/75">{row.years_at_loom} {row.years_at_loom === 1 ? 'year' : 'years'} at the loom</p>
                ) : null}
                <div className="mt-auto flex flex-wrap gap-2 pt-3">
                  <button type="button" onClick={() => edit(row)} className={buttonClass}>Edit</button>
                  <button type="button" onClick={() => remove(row)} className={dangerClass}>Delete</button>
                </div>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}

'use client'

import { useCallback, useEffect, useMemo, useState } from 'react'
import { ArrowDown, ArrowUp, Plus } from 'lucide-react'

import { cmykToHex, hexToCmyk, isDark, isHex, type StudioColor } from '@/lib/studio/shared'
import { createClient } from '@/lib/supabase/client'

import { buttonClass, dangerClass, EmptyLoom, headingClass, hintClass, inputClass, labelClass, LoadingRows, panelClass, primaryClass } from '@/components/admin/ui'
import { ErrorBox } from './common'

interface Draft {
  id: string | null
  name: string
  hex: string
  c: number
  m: number
  y: number
  k: number
  yarn_code: string
  is_active: boolean
}

const EMPTY: Draft = { id: null, name: '', hex: '#01472e', ...hexToCmyk('#01472e'), yarn_code: '', is_active: true }
const CHANNELS = [
  { key: 'c', label: 'Cyan', track: 'linear-gradient(90deg,#fff,#00a0e3)' },
  { key: 'm', label: 'Magenta', track: 'linear-gradient(90deg,#fff,#e5007e)' },
  { key: 'y', label: 'Yellow', track: 'linear-gradient(90deg,#fff,#ffed00)' },
  { key: 'k', label: 'Key (black)', track: 'linear-gradient(90deg,#fff,#000)' },
] as const

/** Hex ↔ CMYK colour editor used for adding and editing palette colours. */
function ColorEditor({ draft, onChange }: { draft: Draft; onChange: (d: Draft) => void }) {
  const [hexText, setHexText] = useState(draft.hex)

  const setHex = (hex: string, fromText = false) => {
    if (!fromText) setHexText(hex.toLowerCase())
    onChange({ ...draft, hex: hex.toLowerCase(), ...hexToCmyk(hex) })
  }
  const setChannel = (key: 'c' | 'm' | 'y' | 'k', value: number) => {
    const next = { ...draft, [key]: Math.max(0, Math.min(100, Math.round(value || 0))) }
    const hex = cmykToHex(next.c, next.m, next.y, next.k)
    setHexText(hex)
    onChange({ ...next, hex })
  }

  return (
    <div className="grid grid-cols-1 gap-6 md:grid-cols-[10rem_1fr]">
      <label className="yarn relative block aspect-square w-40 cursor-pointer overflow-hidden rounded-full" style={{ backgroundColor: draft.hex }}>
        <input type="color" value={draft.hex} onChange={e => setHex(e.target.value)} className="absolute inset-0 h-full w-full cursor-pointer opacity-0" aria-label="Pick colour" />
        <span className={`pointer-events-none absolute inset-0 flex items-center justify-center font-sans text-sm font-semibold ${isDark(draft.hex) ? 'text-cream' : 'text-deep-obsidian'}`}>
          Pick a colour
        </span>
      </label>
      <div className="space-y-4">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="color-name" className={labelClass}>Name</label>
            <input id="color-name" value={draft.name} maxLength={60} onChange={e => onChange({ ...draft, name: e.target.value })} className={inputClass} placeholder="Monsoon Teal" />
          </div>
          <div>
            <label htmlFor="color-hex" className={labelClass}>Hex</label>
            <input
              id="color-hex"
              value={hexText}
              onChange={e => {
                const v = e.target.value.trim()
                setHexText(v)
                const withHash = v.startsWith('#') ? v : `#${v}`
                if (isHex(withHash)) setHex(withHash, true)
              }}
              className={`${inputClass} font-mono uppercase`}
              placeholder="#01472E"
            />
          </div>
        </div>
        <div className="space-y-3">
          {CHANNELS.map(ch => (
            <div key={ch.key} className="grid grid-cols-[5.5rem_1fr_4.5rem] items-center gap-3">
              <label htmlFor={`cmyk-${ch.key}`} className="font-sans text-sm text-forest">{ch.label}</label>
              <input
                type="range"
                min={0}
                max={100}
                value={draft[ch.key]}
                aria-label={`${ch.label} percentage`}
                onChange={e => setChannel(ch.key, Number(e.target.value))}
                className="h-2 w-full cursor-pointer appearance-none rounded-full accent-forest"
                style={{ background: ch.track }}
              />
              <div className="relative">
                <input
                  id={`cmyk-${ch.key}`}
                  type="number"
                  min={0}
                  max={100}
                  value={draft[ch.key]}
                  onChange={e => setChannel(ch.key, Number(e.target.value))}
                  className={`${inputClass} !min-h-10 !py-1.5 pr-8 text-right tabular-nums`}
                />
                <span className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 font-sans text-sm text-forest/75">%</span>
              </div>
            </div>
          ))}
        </div>
        <div>
          <label htmlFor="color-yarn" className={labelClass}>Yarn / dye code (optional)</label>
          <input id="color-yarn" value={draft.yarn_code} maxLength={60} onChange={e => onChange({ ...draft, yarn_code: e.target.value })} className={inputClass} placeholder="Supplier reference, like NZW-214" />
        </div>
        <p className={hintClass}>
          CMYK is stored as you enter it, for matching yarn and print references. The hex is what customers see on screen.
        </p>
      </div>
    </div>
  )
}

export default function ColorsPanel() {
  const supabase = useMemo(() => createClient(), [])
  const [colors, setColors] = useState<StudioColor[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [draft, setDraft] = useState<Draft | null>(null)
  const [saving, setSaving] = useState(false)

  const fetchColors = useCallback(
    () => supabase.from('studio_colors').select('id, name, hex, c, m, y, k, yarn_code, sort_order, is_active').order('sort_order'),
    [supabase],
  )
  const apply = useCallback(({ data, error: e }: Awaited<ReturnType<typeof fetchColors>>) => {
    if (e) setError(e.message)
    else setColors((data ?? []) as StudioColor[])
    setLoading(false)
  }, [])
  const load = async () => apply(await fetchColors())

  useEffect(() => {
    let active = true
    fetchColors().then(r => { if (active) apply(r) })
    return () => { active = false }
  }, [fetchColors, apply])

  async function save() {
    if (!draft) return
    if (!draft.name.trim()) { setError('Please give the colour a name.'); return }
    setSaving(true)
    setError('')
    const row = {
      name: draft.name.trim(),
      hex: draft.hex.toLowerCase(),
      c: draft.c, m: draft.m, y: draft.y, k: draft.k,
      yarn_code: draft.yarn_code.trim() || null,
      is_active: draft.is_active,
    }
    const { error: e } = draft.id
      ? await supabase.from('studio_colors').update(row).eq('id', draft.id)
      : await supabase.from('studio_colors').insert({ ...row, sort_order: (colors.at(-1)?.sort_order ?? 0) + 10 })
    setSaving(false)
    if (e) { setError(e.message); return }
    setDraft(null)
    load()
  }

  const edit = (c: StudioColor) =>
    setDraft({ id: c.id, name: c.name, hex: c.hex, c: c.c, m: c.m, y: c.y, k: c.k, yarn_code: c.yarn_code ?? '', is_active: c.is_active ?? true })

  async function toggle(color: StudioColor) {
    const { error: e } = await supabase.from('studio_colors').update({ is_active: !color.is_active }).eq('id', color.id)
    if (e) setError(e.message)
    else setColors(cs => cs.map(c => (c.id === color.id ? { ...c, is_active: !c.is_active } : c)))
  }

  async function remove(color: StudioColor) {
    if (!confirm(`Delete "${color.name}" from the palette? Past enquiries keep their colours.`)) return
    const { error: e } = await supabase.from('studio_colors').delete().eq('id', color.id)
    if (e) setError(e.message)
    else setColors(cs => cs.filter(c => c.id !== color.id))
  }

  async function move(index: number, dir: -1 | 1) {
    const other = index + dir
    if (other < 0 || other >= colors.length) return
    const next = [...colors]
    ;[next[index], next[other]] = [next[other], next[index]]
    const ordered = next.map((c, i) => ({ ...c, sort_order: (i + 1) * 10 }))
    setColors(ordered)
    const results = await Promise.all(
      [ordered[index], ordered[other]].map(c => supabase.from('studio_colors').update({ sort_order: c.sort_order }).eq('id', c.id)),
    )
    const failed = results.find(r => r.error)
    if (failed?.error) setError(failed.error.message)
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="font-sans text-[15px] text-forest/80">
          {colors.filter(c => c.is_active).length} of {colors.length} colours shown in the studio
        </p>
        <button type="button" onClick={() => setDraft({ ...EMPTY })} className={primaryClass}><Plus className="size-4" strokeWidth={2} aria-hidden="true" />Add colour</button>
      </div>

      <ErrorBox message={error} />

      {draft && (
        <div className={`${panelClass} p-5 sm:p-6`}>
          <h2 className={`${headingClass} mb-5`}>{draft.id ? 'Edit colour' : 'New colour'}</h2>
          <ColorEditor key={draft.id ?? 'new'} draft={draft} onChange={setDraft} />
          <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-forest/10 pt-5">
            <label className="flex items-center gap-2 font-sans text-[15px] text-forest">
              <input type="checkbox" checked={draft.is_active} onChange={e => setDraft({ ...draft, is_active: e.target.checked })} className="size-5 accent-forest" />
              Show in the studio
            </label>
            <div className="flex gap-2">
              <button type="button" onClick={() => setDraft(null)} className={buttonClass}>Cancel</button>
              <button type="button" onClick={save} disabled={saving} className={primaryClass}>{saving ? 'Saving…' : 'Save colour'}</button>
            </div>
          </div>
        </div>
      )}

      {loading ? (
        <LoadingRows label="Loading colours" />
      ) : colors.length === 0 ? (
        <EmptyLoom title="No colours yet">The Studio is using its built-in palette. Add a yarn and yours takes over.</EmptyLoom>
      ) : (
        <>
          {/* The palette as customers meet it: every yarn side by side, in order */}
          <ul className="flex flex-wrap gap-2" aria-label="The palette in order">
            {colors.map((c) => (
              <li key={c.id}>
                <button
                  type="button"
                  onClick={() => edit(c)}
                  title={c.name}
                  aria-label={`Edit ${c.name}`}
                  className={`yarn block size-14 rounded-full transition-transform duration-200 hover:-translate-y-1 sm:size-16 ${c.is_active ? '' : 'opacity-30'}`}
                  style={{ backgroundColor: c.hex }}
                />
              </li>
            ))}
          </ul>

          <ul className={`${panelClass} divide-y divide-forest/10`}>
            {colors.map((c, i) => (
              <li key={c.id} className="flex flex-wrap items-center gap-x-4 gap-y-3 px-4 py-3 font-sans text-forest sm:px-5">
                <div className="flex">
                  <button type="button" onClick={() => move(i, -1)} disabled={i === 0} className="flex size-10 items-center justify-center rounded-full text-forest/80 transition-colors hover:bg-forest/10 disabled:opacity-25" aria-label={`Move ${c.name} up`}>
                    <ArrowUp className="size-4" strokeWidth={1.75} aria-hidden="true" />
                  </button>
                  <button type="button" onClick={() => move(i, 1)} disabled={i === colors.length - 1} className="flex size-10 items-center justify-center rounded-full text-forest/80 transition-colors hover:bg-forest/10 disabled:opacity-25" aria-label={`Move ${c.name} down`}>
                    <ArrowDown className="size-4" strokeWidth={1.75} aria-hidden="true" />
                  </button>
                </div>
                <span className="yarn size-11 shrink-0 rounded-full" style={{ backgroundColor: c.hex }} aria-hidden="true" />
                <div className="min-w-32 flex-1">
                  <p className="text-[15px] font-semibold">{c.name}{!c.is_active && <span className="font-normal text-forest/75">, hidden</span>}</p>
                  <p className="text-[13px] uppercase tabular-nums text-forest/75">{c.hex}{c.yarn_code ? ` · ${c.yarn_code}` : ''}</p>
                </div>
                <p className="hidden text-[13px] tabular-nums text-forest/75 xl:block">C {c.c} · M {c.m} · Y {c.y} · K {c.k}</p>
                <div className="flex gap-2">
                  <button type="button" onClick={() => edit(c)} className={buttonClass}>Edit</button>
                  <button type="button" onClick={() => toggle(c)} className={buttonClass}>{c.is_active ? 'Hide' : 'Show'}</button>
                  <button type="button" onClick={() => remove(c)} className={dangerClass}>Delete</button>
                </div>
              </li>
            ))}
          </ul>
        </>
      )}
    </div>
  )
}

'use client'

import { useCallback, useEffect, useMemo, useState } from 'react'

import { cmykToHex, hexToCmyk, isDark, isHex, type StudioColor } from '@/lib/studio/shared'
import { createClient } from '@/lib/supabase/client'

import { buttonClass, ErrorBox, inputClass, labelClass, primaryClass } from './common'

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
      <label className="relative block aspect-square cursor-pointer overflow-hidden rounded-2xl border border-forest/15 shadow-inner" style={{ background: draft.hex }}>
        <input type="color" value={draft.hex} onChange={e => setHex(e.target.value)} className="absolute inset-0 h-full w-full cursor-pointer opacity-0" aria-label="Pick colour" />
        <span className={`absolute bottom-3 left-3 font-sans text-[10px] font-bold uppercase tracking-[0.15em] ${isDark(draft.hex) ? 'text-cream/80' : 'text-deep-obsidian/60'}`}>
          Tap to pick
        </span>
      </label>
      <div className="space-y-4">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="color-name" className={labelClass}>Name</label>
            <input id="color-name" value={draft.name} maxLength={60} onChange={e => onChange({ ...draft, name: e.target.value })} className={inputClass} placeholder="e.g. Monsoon Teal" />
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
              <label htmlFor={`cmyk-${ch.key}`} className="font-sans text-xs font-bold text-deep-obsidian/60">{ch.label}</label>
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
                  className={`${inputClass} !py-1.5 pr-6 text-right tabular-nums`}
                />
                <span className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 font-sans text-xs text-deep-obsidian/40">%</span>
              </div>
            </div>
          ))}
        </div>
        <div>
          <label htmlFor="color-yarn" className={labelClass}>Yarn / dye code (optional)</label>
          <input id="color-yarn" value={draft.yarn_code} maxLength={60} onChange={e => onChange({ ...draft, yarn_code: e.target.value })} className={inputClass} placeholder="Supplier reference, e.g. NZW-214" />
        </div>
        <p className="font-sans text-xs leading-relaxed text-deep-obsidian/40">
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
        <p className="font-sans text-sm text-forest/50">
          {colors.filter(c => c.is_active).length} of {colors.length} colours shown in the studio
        </p>
        <button type="button" onClick={() => setDraft({ ...EMPTY })} className={primaryClass}>+ Add colour</button>
      </div>

      <ErrorBox message={error} />

      {draft && (
        <div className="rounded-2xl border border-forest/15 bg-wool-white p-6">
          <h2 className="mb-5 font-display text-2xl uppercase tracking-tighter text-forest">{draft.id ? 'Edit colour' : 'New colour'}</h2>
          <ColorEditor key={draft.id ?? 'new'} draft={draft} onChange={setDraft} />
          <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-forest/10 pt-5">
            <label className="flex items-center gap-2 font-sans text-sm text-deep-obsidian/70">
              <input type="checkbox" checked={draft.is_active} onChange={e => setDraft({ ...draft, is_active: e.target.checked })} className="accent-forest" />
              Show in the studio
            </label>
            <div className="flex gap-2">
              <button type="button" onClick={() => setDraft(null)} className={buttonClass}>Cancel</button>
              <button type="button" onClick={save} disabled={saving} className={primaryClass}>{saving ? 'Saving…' : 'Save colour'}</button>
            </div>
          </div>
        </div>
      )}

      <div className="overflow-hidden rounded-2xl border border-forest/10 bg-cream">
        {loading ? (
          <div className="py-16 text-center font-sans text-sm text-deep-obsidian/30">Loading colours…</div>
        ) : colors.length === 0 ? (
          <div className="py-16 text-center font-sans text-sm text-deep-obsidian/30">No colours yet. The studio is using its built-in palette.</div>
        ) : (
          <ul className="divide-y divide-forest/5">
            {colors.map((c, i) => (
              <li key={c.id} className={`flex flex-wrap items-center gap-4 px-5 py-3 ${c.is_active ? '' : 'opacity-45'}`}>
                <div className="flex flex-col">
                  <button type="button" onClick={() => move(i, -1)} disabled={i === 0} className="px-1 text-xs text-forest/40 hover:text-forest disabled:opacity-20" aria-label={`Move ${c.name} up`}>▲</button>
                  <button type="button" onClick={() => move(i, 1)} disabled={i === colors.length - 1} className="px-1 text-xs text-forest/40 hover:text-forest disabled:opacity-20" aria-label={`Move ${c.name} down`}>▼</button>
                </div>
                <span className="h-10 w-10 shrink-0 rounded-full border border-forest/15" style={{ background: c.hex }} />
                <div className="min-w-40 flex-1">
                  <p className="font-sans text-sm font-bold text-deep-obsidian">{c.name}</p>
                  <p className="font-mono text-xs uppercase text-deep-obsidian/40">{c.hex}{c.yarn_code ? ` · ${c.yarn_code}` : ''}</p>
                </div>
                <p className="font-sans text-xs tabular-nums text-deep-obsidian/50">C {c.c} · M {c.m} · Y {c.y} · K {c.k}</p>
                <div className="flex gap-2">
                  <button type="button" onClick={() => toggle(c)} className={buttonClass}>{c.is_active ? 'Hide' : 'Show'}</button>
                  <button
                    type="button"
                    onClick={() => setDraft({ id: c.id, name: c.name, hex: c.hex, c: c.c, m: c.m, y: c.y, k: c.k, yarn_code: c.yarn_code ?? '', is_active: c.is_active ?? true })}
                    className={buttonClass}
                  >
                    Edit
                  </button>
                  <button type="button" onClick={() => remove(c)} className={`${buttonClass} hover:!bg-red-600`}>Delete</button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  )
}

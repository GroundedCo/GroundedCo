'use client'

import { useCallback, useEffect, useMemo, useState } from 'react'
import { ArrowLeft, ArrowRight, Plus } from 'lucide-react'

import { FALLBACK_COLORS, type StudioTemplate } from '@/lib/studio/shared'
import { convertDrawing, parseTemplate, serializeTemplate } from '@/lib/studio/template'
import { createClient } from '@/lib/supabase/client'

import { buttonClass, dangerClass, EmptyLoom, headingClass, hintClass, inputClass, labelClass, LoadingRows, panelClass, primaryClass } from '@/components/admin/ui'
import { ErrorBox } from './common'

interface Converted {
  svg: string
  previewUrl: string
  regionCount: number
}

const ACCEPT = 'image/jpeg,image/png,image/webp,image/svg+xml'

/** Colours each area so the admin can see exactly which areas the converter found. */
function checkerSvg(svg: string) {
  const shades = FALLBACK_COLORS.map(c => c.hex)
  let i = 0
  return svg.replace(/fill="#fefae0"/g, () => `fill="${shades[(i++ * 7) % shades.length]}"`)
}

function UploadForm({ onSaved, onCancel, nextOrder }: { onSaved: () => void; onCancel: () => void; nextOrder: number }) {
  const supabase = useMemo(() => createClient(), [])
  const [file, setFile] = useState<File | null>(null)
  const [originalUrl, setOriginalUrl] = useState('')
  const [name, setName] = useState('')
  const [description, setDescription] = useState('')
  const [threshold, setThreshold] = useState(170)
  const [closeGaps, setCloseGaps] = useState(1)
  const [detail, setDetail] = useState(4)
  const [converted, setConverted] = useState<Converted | null>(null)
  const [checkUrl, setCheckUrl] = useState('')
  const [working, setWorking] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => () => { if (originalUrl) URL.revokeObjectURL(originalUrl) }, [originalUrl])
  useEffect(() => () => { if (converted) URL.revokeObjectURL(converted.previewUrl) }, [converted])
  useEffect(() => () => { if (checkUrl) URL.revokeObjectURL(checkUrl) }, [checkUrl])

  const convert = useCallback(async (f: File) => {
    setWorking(true)
    setError('')
    try {
      // An SVG that already came out of the converter is used as-is
      if (f.type === 'image/svg+xml') {
        const text = await f.text()
        if (text.includes('data-studio-template')) {
          const tpl = parseTemplate(text)
          const svg = serializeTemplate(tpl)
          const previewUrl = URL.createObjectURL(new Blob([svg], { type: 'image/svg+xml' }))
          setConverted({ svg, previewUrl, regionCount: tpl.regions.length })
          setCheckUrl(URL.createObjectURL(new Blob([checkerSvg(svg)], { type: 'image/svg+xml' })))
          return
        }
      }
      // Let the spinner paint before the (synchronous) trace runs
      await new Promise(r => setTimeout(r, 30))
      const result = await convertDrawing(f, { threshold, closeGaps, minRegionFraction: detail * 0.00001 })
      setConverted({ svg: result.svg, previewUrl: result.previewUrl, regionCount: result.regionCount })
      setCheckUrl(URL.createObjectURL(new Blob([checkerSvg(result.svg)], { type: 'image/svg+xml' })))
    } catch (e) {
      setConverted(null)
      setError(e instanceof Error ? e.message : 'Could not convert this drawing.')
    } finally {
      setWorking(false)
    }
  }, [threshold, closeGaps, detail])

  function pick(f: File | undefined) {
    if (!f) return
    if (!ACCEPT.split(',').includes(f.type)) { setError('Please choose a JPG, PNG, WebP or SVG file.'); return }
    if (f.size > 15 * 1024 * 1024) { setError('Please choose a file under 15 MB.'); return }
    setFile(f)
    setOriginalUrl(URL.createObjectURL(f))
    if (!name) setName(f.name.replace(/\.[^.]+$/, '').replace(/[-_]+/g, ' ').replace(/\b\w/g, ch => ch.toUpperCase()).slice(0, 80))
    convert(f)
  }

  async function save() {
    if (!converted || !file) return
    if (!name.trim()) { setError('Please name the pattern.'); return }
    setWorking(true)
    setError('')
    const path = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}.svg`
    const { error: uploadError } = await supabase.storage
      .from('studio-templates')
      .upload(path, new Blob([converted.svg], { type: 'image/svg+xml' }), { contentType: 'image/svg+xml', upsert: false })
    if (uploadError) { setWorking(false); setError(uploadError.message); return }
    const { data: { publicUrl } } = supabase.storage.from('studio-templates').getPublicUrl(path)
    const { error: insertError } = await supabase.from('studio_templates').insert({
      name: name.trim(),
      description: description.trim() || null,
      svg_url: publicUrl,
      storage_path: path,
      region_count: converted.regionCount,
      sort_order: nextOrder,
    })
    setWorking(false)
    if (insertError) {
      await supabase.storage.from('studio-templates').remove([path])
      setError(insertError.message)
      return
    }
    onSaved()
  }

  const warning = converted && (
    converted.regionCount < 3 ? 'Very few areas were found. The lines may have gaps: try “Close gaps” or a higher line darkness.'
      : converted.regionCount > 900 ? 'This pattern has a lot of tiny areas. It will be fiddly on phones: try raising “Ignore tiny areas”.'
      : null
  )

  return (
    <div className={`${panelClass} space-y-6 p-5 sm:p-6`}>
      <div>
        <h2 className={headingClass}>New pattern</h2>
        <p className="mt-2 max-w-[65ch] font-sans text-[15px] leading-relaxed text-forest/80">
          Upload a black-and-white line drawing. Every enclosed area becomes something customers can colour. Clean, closed lines work best.
        </p>
      </div>

      <label
        className="flex cursor-pointer flex-col items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-forest/35 px-6 py-10 text-center transition-colors hover:border-forest hover:bg-olive/50 focus-within:border-forest"
        onDragOver={e => e.preventDefault()}
        onDrop={e => { e.preventDefault(); pick(e.dataTransfer.files?.[0]) }}
      >
        <span className="font-sans text-[15px] font-semibold text-forest">{file ? file.name : 'Drop a drawing or click to choose'}</span>
        <span className="font-sans text-[13px] text-forest/75">JPG, PNG, WebP or SVG · up to 15 MB</span>
        <input type="file" accept={ACCEPT} className="sr-only" onChange={e => pick(e.target.files?.[0])} />
      </label>

      {file && (
        <>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            <div>
              <label className={labelClass} htmlFor="tpl-threshold">Line darkness · {threshold}</label>
              <input id="tpl-threshold" type="range" min={80} max={235} value={threshold} onChange={e => setThreshold(Number(e.target.value))} className="w-full accent-forest" />
              <p className={hintClass}>Raise it for faint or grey lines.</p>
            </div>
            <div>
              <label className={labelClass} htmlFor="tpl-gaps">Close gaps · {closeGaps}px</label>
              <input id="tpl-gaps" type="range" min={0} max={4} value={closeGaps} onChange={e => setCloseGaps(Number(e.target.value))} className="w-full accent-forest" />
              <p className={hintClass}>Thickens lines so broken outlines close.</p>
            </div>
            <div>
              <label className={labelClass} htmlFor="tpl-detail">Ignore tiny areas · {detail}</label>
              <input id="tpl-detail" type="range" min={1} max={30} value={detail} onChange={e => setDetail(Number(e.target.value))} className="w-full accent-forest" />
              <p className={hintClass}>Merges specks into the lines.</p>
            </div>
          </div>
          <button type="button" onClick={() => convert(file)} disabled={working} className={buttonClass}>
            {working ? 'Converting…' : 'Convert again with these settings'}
          </button>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            {[
              { title: 'Original', url: originalUrl },
              { title: 'Studio pattern', url: converted?.previewUrl },
              { title: 'Areas found', url: checkUrl },
            ].map(p => (
              <figure key={p.title} className="rounded-xl bg-wool-white p-3">
                <div className="flex aspect-[3/4] items-center justify-center">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  {p.url && !working ? <img src={p.url} alt={p.title} className="max-h-full max-w-full object-contain" />
                    : <div className="h-6 w-6 animate-spin rounded-full border-2 border-sage border-t-forest" />}
                </div>
                <figcaption className="mt-2 text-center font-sans text-sm font-semibold text-forest">{p.title}</figcaption>
              </figure>
            ))}
          </div>
          {converted && (
            <p className="font-sans text-[15px] text-forest">
              <strong className="text-forest">{converted.regionCount}</strong> colourable areas.{' '}
              {warning && <span className="font-semibold text-maroon">{warning}</span>}
            </p>
          )}

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className={labelClass} htmlFor="tpl-name">Pattern name</label>
              <input id="tpl-name" value={name} maxLength={80} onChange={e => setName(e.target.value)} className={inputClass} />
            </div>
            <div>
              <label className={labelClass} htmlFor="tpl-desc">Short description</label>
              <input id="tpl-desc" value={description} maxLength={300} onChange={e => setDescription(e.target.value)} className={inputClass} placeholder="One line shown under the pattern" />
            </div>
          </div>
        </>
      )}

      <ErrorBox message={error} />

      <div className="flex justify-end gap-2 border-t border-forest/10 pt-5">
        <button type="button" onClick={onCancel} className={buttonClass}>Cancel</button>
        <button type="button" onClick={save} disabled={!converted || working} className={primaryClass}>Add to the studio</button>
      </div>
    </div>
  )
}

export default function TemplatesPanel() {
  const supabase = useMemo(() => createClient(), [])
  const [templates, setTemplates] = useState<Array<StudioTemplate & { storage_path: string | null }>>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [adding, setAdding] = useState(false)
  const [editing, setEditing] = useState<{ id: string; name: string; description: string } | null>(null)

  const fetchTemplates = useCallback(
    () => supabase
      .from('studio_templates')
      .select('id, name, description, svg_url, storage_path, region_count, sort_order, is_active')
      .order('sort_order'),
    [supabase],
  )
  const apply = useCallback(({ data, error: e }: Awaited<ReturnType<typeof fetchTemplates>>) => {
    if (e) setError(e.message)
    else setTemplates((data ?? []) as Array<StudioTemplate & { storage_path: string | null }>)
    setLoading(false)
  }, [])
  const load = async () => apply(await fetchTemplates())

  useEffect(() => {
    let active = true
    fetchTemplates().then(r => { if (active) apply(r) })
    return () => { active = false }
  }, [fetchTemplates, apply])

  async function update(id: string, patch: Partial<StudioTemplate>) {
    const { error: e } = await supabase.from('studio_templates').update(patch).eq('id', id)
    if (e) setError(e.message)
    else setTemplates(ts => ts.map(t => (t.id === id ? { ...t, ...patch } : t)))
  }

  async function remove(t: (typeof templates)[number]) {
    if (!confirm(`Delete the "${t.name}" pattern? Customers will no longer see it. Past enquiries keep their designs.`)) return
    const { error: e } = await supabase.from('studio_templates').delete().eq('id', t.id)
    if (e) { setError(e.message); return }
    if (t.storage_path) await supabase.storage.from('studio-templates').remove([t.storage_path])
    setTemplates(ts => ts.filter(x => x.id !== t.id))
  }

  async function move(index: number, dir: -1 | 1) {
    const other = index + dir
    if (other < 0 || other >= templates.length) return
    const next = [...templates]
    ;[next[index], next[other]] = [next[other], next[index]]
    const ordered = next.map((t, i) => ({ ...t, sort_order: (i + 1) * 10 }))
    setTemplates(ordered)
    const results = await Promise.all(
      [ordered[index], ordered[other]].map(t => supabase.from('studio_templates').update({ sort_order: t.sort_order }).eq('id', t.id)),
    )
    const failed = results.find(r => r.error)
    if (failed?.error) setError(failed.error.message)
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="font-sans text-[15px] text-forest/80">Patterns appear in the studio in this order.</p>
        {!adding && <button type="button" onClick={() => setAdding(true)} className={primaryClass}><Plus className="size-4" strokeWidth={2} aria-hidden="true" />Add pattern</button>}
      </div>

      <ErrorBox message={error} />

      {adding && (
        <UploadForm
          nextOrder={(templates.at(-1)?.sort_order ?? 0) + 10}
          onCancel={() => setAdding(false)}
          onSaved={() => { setAdding(false); load() }}
        />
      )}

      {loading ? (
        <LoadingRows label="Loading patterns" />
      ) : templates.length === 0 ? (
        <EmptyLoom title="No patterns of your own yet">The Studio is showing its four built-in patterns. Add one and it takes over.</EmptyLoom>
      ) : (
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 2xl:grid-cols-3">
          {templates.map((t, i) => (
            <div key={t.id} className={`${panelClass} flex flex-col overflow-hidden`}>
              <div className="relative flex aspect-[4/3] items-center justify-center bg-wool-white p-5">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={t.svg_url} alt="" className={`max-h-full max-w-full object-contain ${t.is_active ? '' : 'opacity-40'}`} loading="lazy" />
                {!t.is_active && <span className="absolute left-3 top-3 rounded-full bg-cream px-3 py-1 font-sans text-[13px] font-semibold text-forest">Hidden from the Studio</span>}
              </div>
              {editing?.id === t.id ? (
                <div className="space-y-2 p-4 pb-0 sm:p-5 sm:pb-0">
                  <input value={editing.name} maxLength={80} onChange={e => setEditing({ ...editing, name: e.target.value })} className={inputClass} aria-label="Pattern name" />
                  <input value={editing.description} maxLength={300} onChange={e => setEditing({ ...editing, description: e.target.value })} className={inputClass} aria-label="Description" />
                  <div className="flex gap-2">
                    <button type="button" onClick={() => setEditing(null)} className={buttonClass}>Cancel</button>
                    <button
                      type="button"
                      disabled={!editing.name.trim()}
                      onClick={async () => { await update(t.id, { name: editing.name.trim(), description: editing.description.trim() || null }); setEditing(null) }}
                      className={primaryClass}
                    >
                      Save
                    </button>
                  </div>
                </div>
              ) : (
                <div className="flex-1 px-4 pt-4 font-sans text-forest sm:px-5">
                  <p className="text-lg font-semibold leading-snug">{t.name}</p>
                  <p className="text-[15px] leading-snug text-forest/80">{t.description || 'No description'}</p>
                  <p className="mt-1 text-sm text-forest/75">{t.region_count} areas to colour</p>
                </div>
              )}
              <div className="flex flex-wrap gap-2 p-4 sm:p-5">
                <button type="button" onClick={() => move(i, -1)} disabled={i === 0} className={`${buttonClass} !px-3`} aria-label={`Move ${t.name} earlier`}><ArrowLeft className="size-4" strokeWidth={1.75} aria-hidden="true" /></button>
                <button type="button" onClick={() => move(i, 1)} disabled={i === templates.length - 1} className={`${buttonClass} !px-3`} aria-label={`Move ${t.name} later`}><ArrowRight className="size-4" strokeWidth={1.75} aria-hidden="true" /></button>
                <button type="button" onClick={() => update(t.id, { is_active: !t.is_active })} className={buttonClass}>{t.is_active ? 'Hide' : 'Show'}</button>
                <button type="button" onClick={() => setEditing({ id: t.id, name: t.name, description: t.description ?? '' })} className={buttonClass}>Edit</button>
                <button type="button" onClick={() => remove(t)} className={dangerClass}>Delete</button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

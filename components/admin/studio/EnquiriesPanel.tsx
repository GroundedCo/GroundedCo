'use client'

import { useCallback, useEffect, useMemo, useState } from 'react'

import { materialLabel, RUG_SHAPE_NAMES, SUBMISSION_STATUSES, type RugShape, type SubmissionStatus } from '@/lib/studio/shared'
import { designMarkup, downloadBlob, loadTemplate } from '@/lib/studio/template'
import { createClient } from '@/lib/supabase/client'

import { buttonClass, ErrorBox, inputClass, labelClass, primaryClass } from './common'

interface DesignColor { hex: string; name: string; c: number | null; m: number | null; y: number | null; k: number | null; yarn_code: string | null }
interface Submission {
  id: string
  template_name: string
  template_url: string
  design: {
    fills: Record<string, string>
    outline: string
    colors: DesignColor[]
    /** Set when the customer traced their own rug photo: both files live in studio-previews. */
    source?: 'photo'
    /** The traced rug's outline; older photo enquiries have none (rectangle). */
    shape?: RugShape
    template_path?: string | null
    photo_path?: string | null
  }
  preview_path: string | null
  size: string
  material: string
  notes: string | null
  name: string
  email: string
  phone: string | null
  project_context: string | null
  status: SubmissionStatus
  quote_amount: number | null
  admin_notes: string | null
  created_at: string
}

const STATUS_COLOR: Record<SubmissionStatus, string> = {
  new: 'bg-amber-100 text-amber-700',
  reviewing: 'bg-blue-100 text-blue-700',
  feasible: 'bg-teal-100 text-teal-700',
  quoted: 'bg-purple-100 text-purple-700',
  not_feasible: 'bg-red-100 text-red-700',
  commissioned: 'bg-green-100 text-green-700',
  closed: 'bg-gray-100 text-gray-600',
}
const STATUS_KEYS = Object.keys(SUBMISSION_STATUSES) as SubmissionStatus[]

const formatDate = (iso: string) =>
  new Date(iso).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' })

function whatsappNumber(phone: string) {
  const digits = phone.replace(/\D/g, '')
  return digits.length === 10 ? `91${digits}` : digits
}

function customerMessage(s: Submission, quote: string) {
  const first = s.name.split(' ')[0]
  const status = s.status
  const rug = s.design.source === 'photo' ? 'rug' : `${s.template_name} rug`
  const lines = [`Hello ${first},`, '', `Thank you for designing your ${rug} in The Grounded Studio.`]
  if (status === 'not_feasible') {
    lines.push('', 'We have reviewed your design carefully, and unfortunately we are unable to weave it as it stands. We would love to suggest a few changes that would make it possible.')
  } else if (quote) {
    lines.push('', `We have reviewed it and can weave it at ${s.size} in ${materialLabel(s.material)}. Our quotation is ₹${Number(quote).toLocaleString('en-IN')}.`)
  } else {
    lines.push('', 'Our studio is reviewing it for weaving and yarn matching, and we will share feasibility and pricing shortly.')
  }
  lines.push('', 'Warmly,', 'The Grounded Company')
  return lines.join('\n')
}

function Detail({ submission, onChange, onClose }: { submission: Submission; onChange: (s: Submission) => void; onClose: () => void }) {
  const supabase = useMemo(() => createClient(), [])
  const [previewUrl, setPreviewUrl] = useState('')
  const [quote, setQuote] = useState(submission.quote_amount?.toString() ?? '')
  const [notes, setNotes] = useState(submission.admin_notes ?? '')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    let active = true
    if (!submission.preview_path) return
    supabase.storage.from('studio-previews').createSignedUrl(submission.preview_path, 3600).then(({ data }) => {
      if (active && data?.signedUrl) setPreviewUrl(data.signedUrl)
    })
    return () => { active = false }
  }, [submission.preview_path, supabase])

  const photoPath = submission.design.photo_path
  const [photoUrl, setPhotoUrl] = useState('')
  useEffect(() => {
    let active = true
    if (!photoPath) return
    supabase.storage.from('studio-previews').createSignedUrl(photoPath, 3600).then(({ data }) => {
      if (active && data?.signedUrl) setPhotoUrl(data.signedUrl)
    })
    return () => { active = false }
  }, [photoPath, supabase])

  useEffect(() => {
    const close = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose() }
    const previous = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    window.addEventListener('keydown', close)
    return () => { document.body.style.overflow = previous; window.removeEventListener('keydown', close) }
  }, [onClose])

  async function save(patch: Partial<Submission>) {
    setSaving(true)
    setError('')
    const { error: e } = await supabase.from('studio_submissions').update(patch).eq('id', submission.id)
    setSaving(false)
    if (e) setError(e.message)
    else onChange({ ...submission, ...patch })
  }

  async function downloadDesign() {
    try {
      let url = submission.template_url
      if (submission.design.source === 'photo') {
        const path = submission.design.template_path
        const signed = path ? (await supabase.storage.from('studio-previews').createSignedUrl(path, 600)).data?.signedUrl : null
        if (!signed) throw new Error('The traced pattern for this design was not saved. Use the preview image instead.')
        url = signed
      }
      const tpl = await loadTemplate(url)
      const svg = designMarkup(tpl, submission.design.fills, submission.design.outline)
      downloadBlob(new Blob([svg], { type: 'image/svg+xml' }), `studio-${submission.name.replace(/\W+/g, '-').toLowerCase()}-${submission.id.slice(0, 6)}.svg`)
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not rebuild the design. The pattern may have been deleted.')
    }
  }

  const message = customerMessage(submission, quote)
  const subject = `Your Grounded Studio design — ${submission.template_name}`

  return (
    <div className="fixed inset-0 z-50 flex" role="dialog" aria-modal="true" aria-labelledby="studio-detail-title">
      <button type="button" aria-label="Close" onClick={onClose} className="flex-1 bg-black/45" />
      <div className="flex h-full w-full max-w-xl flex-col overflow-y-auto bg-wool-white shadow-2xl">
        <div className="sticky top-0 z-10 flex items-start justify-between border-b border-deep-obsidian/10 bg-wool-white px-6 py-5">
          <div>
            <p className="font-sans text-[10px] font-bold uppercase tracking-[0.2em] text-forest/45">{submission.template_name}</p>
            <h2 id="studio-detail-title" className="mt-1 font-display text-3xl uppercase tracking-tighter text-deep-obsidian">{submission.name}</h2>
          </div>
          <button type="button" onClick={onClose} aria-label="Close" className="flex h-9 w-9 items-center justify-center rounded-full text-deep-obsidian/40 hover:bg-deep-obsidian/5">✕</button>
        </div>

        <div className="flex-1 space-y-6 px-6 py-6">
          <div className="flex justify-center rounded-2xl bg-olive/50 p-5">
            {submission.preview_path ? (
              // eslint-disable-next-line @next/next/no-img-element
              previewUrl ? <img src={previewUrl} alt="Customer design" className="max-h-96 w-auto drop-shadow-xl" /> : <div className="h-40" />
            ) : (
              <p className="py-10 font-sans text-sm text-deep-obsidian/40">No preview image was saved.</p>
            )}
          </div>
          <div className="flex flex-wrap gap-2">
            <button type="button" onClick={downloadDesign} className={buttonClass}>↓ Design SVG</button>
            {previewUrl && <a href={previewUrl} target="_blank" rel="noreferrer" className={buttonClass}>Open image ↗</a>}
          </div>

          {submission.design.source === 'photo' && (
            <div className="rounded-2xl border border-forest/10 bg-cream p-5">
              <p className={labelClass}>Customer&rsquo;s rug photo</p>
              <p className="mb-3 font-sans text-xs text-deep-obsidian/50">The design above was traced from this photo in the customer&rsquo;s browser.</p>
              <p className="mb-3 font-sans text-sm text-deep-obsidian">
                Rug shape: <strong>{RUG_SHAPE_NAMES[submission.design.shape ?? 'rect'] ?? RUG_SHAPE_NAMES.rect}</strong>
              </p>
              {photoPath ? (
                photoUrl ? (
                  <a href={photoUrl} target="_blank" rel="noreferrer" className="block">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={photoUrl} alt="The customer's rug photo" className="max-h-72 w-auto rounded-xl" />
                  </a>
                ) : <div className="h-40" />
              ) : (
                <p className="font-sans text-sm text-deep-obsidian/40">The photo wasn&rsquo;t saved with this enquiry.</p>
              )}
            </div>
          )}

          <dl className="grid grid-cols-2 gap-4 rounded-2xl border border-forest/10 bg-cream p-5 font-sans text-sm">
            <div><dt className={labelClass}>Size</dt><dd className="text-deep-obsidian">{submission.size}</dd></div>
            <div><dt className={labelClass}>Material</dt><dd className="text-deep-obsidian">{materialLabel(submission.material)}</dd></div>
            <div className="col-span-2"><dt className={labelClass}>Submitted</dt><dd className="text-deep-obsidian">{formatDate(submission.created_at)}</dd></div>
          </dl>

          <div className="rounded-2xl border border-forest/10 bg-cream p-5">
            <p className={labelClass}>Colour configuration · {submission.design.colors?.length ?? 0}</p>
            <ul className="mt-2 space-y-2">
              {(submission.design.colors ?? []).map(c => (
                <li key={c.hex} className="flex items-center gap-3 font-sans text-sm">
                  <span className="h-6 w-6 shrink-0 rounded-full border border-forest/15" style={{ background: c.hex }} />
                  <span className="flex-1 font-bold text-deep-obsidian">
                    {c.name}{c.hex === submission.design.outline ? ' (lines)' : ''}
                    {c.yarn_code && <span className="font-normal text-deep-obsidian/45"> · {c.yarn_code}</span>}
                  </span>
                  <span className="font-mono text-[11px] uppercase text-deep-obsidian/45">{c.hex}</span>
                  {c.c !== null && <span className="text-[11px] tabular-nums text-deep-obsidian/45">C{c.c} M{c.m} Y{c.y} K{c.k}</span>}
                </li>
              ))}
            </ul>
          </div>

          <div className="rounded-2xl border border-forest/10 bg-cream p-5">
            {submission.project_context && (
              <>
                <p className={labelClass}>Project context</p>
                <p className="mb-4 font-sans text-sm text-deep-obsidian/70">{submission.project_context}</p>
              </>
            )}
            <p className={labelClass}>Customer notes</p>
            <p className="whitespace-pre-wrap font-sans text-sm leading-relaxed text-deep-obsidian/70">{submission.notes || 'No notes.'}</p>
          </div>

          <div className="space-y-4 rounded-2xl border border-forest/15 p-5">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="studio-status" className={labelClass}>Status</label>
                <select
                  id="studio-status"
                  value={submission.status}
                  disabled={saving}
                  onChange={e => save({ status: e.target.value as SubmissionStatus })}
                  className={`${inputClass} font-bold text-forest`}
                >
                  {STATUS_KEYS.map(s => <option key={s} value={s}>{SUBMISSION_STATUSES[s]}</option>)}
                </select>
              </div>
              <div>
                <label htmlFor="studio-quote" className={labelClass}>Quote (₹)</label>
                <input id="studio-quote" inputMode="numeric" value={quote} onChange={e => setQuote(e.target.value.replace(/\D/g, ''))} className={inputClass} placeholder="e.g. 48000" />
              </div>
            </div>
            <div>
              <label htmlFor="studio-notes" className={labelClass}>Internal notes</label>
              <textarea id="studio-notes" rows={3} maxLength={4000} value={notes} onChange={e => setNotes(e.target.value)} className={inputClass} placeholder="Feasibility, yarn substitutions, weaver…" />
            </div>
            <button
              type="button"
              disabled={saving}
              onClick={() => save({ quote_amount: quote ? Number(quote) : null, admin_notes: notes.trim() || null })}
              className={primaryClass}
            >
              {saving ? 'Saving…' : 'Save quote & notes'}
            </button>
            <ErrorBox message={error} />
          </div>

          <div className="rounded-2xl border border-forest/10 bg-cream p-5">
            <p className={labelClass}>Update the customer</p>
            <p className="mb-3 font-sans text-xs text-deep-obsidian/45">Opens a message pre-filled from the status and quote above. Review it before sending.</p>
            <div className="flex flex-wrap gap-2">
              {submission.phone && (
                <a
                  href={`https://wa.me/${whatsappNumber(submission.phone)}?text=${encodeURIComponent(message)}`}
                  target="_blank"
                  rel="noreferrer"
                  className={buttonClass}
                >
                  WhatsApp ↗
                </a>
              )}
              <a href={`mailto:${submission.email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(message)}`} className={buttonClass}>Email ↗</a>
              {submission.phone && <a href={`tel:${submission.phone}`} className={buttonClass}>Call</a>}
            </div>
            <p className="mt-3 font-sans text-xs text-deep-obsidian/50">{submission.email}{submission.phone ? ` · ${submission.phone}` : ' · No phone given'}</p>
          </div>
        </div>
      </div>
    </div>
  )
}

export default function EnquiriesPanel() {
  const supabase = useMemo(() => createClient(), [])
  const [rows, setRows] = useState<Submission[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [filter, setFilter] = useState<'all' | SubmissionStatus>('all')
  const [search, setSearch] = useState('')
  const [selected, setSelected] = useState<Submission | null>(null)
  const closeDetail = useCallback(() => setSelected(null), [])

  const fetchRows = useCallback(
    () => supabase
      .from('studio_submissions')
      .select('id, template_name, template_url, design, preview_path, size, material, notes, project_context, name, email, phone, status, quote_amount, admin_notes, created_at')
      .order('created_at', { ascending: false }),
    [supabase],
  )
  const apply = useCallback(({ data, error: e }: Awaited<ReturnType<typeof fetchRows>>) => {
    if (e) setError(e.message)
    else { setError(''); setRows((data ?? []) as Submission[]) }
    setLoading(false)
  }, [])
  const load = async () => { setLoading(true); apply(await fetchRows()) }

  useEffect(() => {
    let active = true
    fetchRows().then(r => { if (active) apply(r) })
    return () => { active = false }
  }, [fetchRows, apply])

  const counts = rows.reduce((acc, r) => ({ ...acc, [r.status]: (acc[r.status] ?? 0) + 1 }), {} as Partial<Record<SubmissionStatus, number>>)
  const q = search.trim().toLowerCase()
  const filtered = rows.filter(r =>
    (filter === 'all' || r.status === filter) &&
    (!q || [r.name, r.email, r.phone ?? '', r.template_name, r.notes ?? '', r.project_context ?? ''].some(v => v.toLowerCase().includes(q))),
  )

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="font-sans text-sm text-forest/50">{rows.length} {rows.length === 1 ? 'design' : 'designs'} received</p>
        <button type="button" onClick={load} className={buttonClass}>↻ Refresh</button>
      </div>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 xl:grid-cols-7">
        {STATUS_KEYS.map(s => (
          <button
            key={s}
            type="button"
            onClick={() => setFilter(filter === s ? 'all' : s)}
            className={`rounded-2xl border p-3 text-left transition-all ${filter === s ? 'border-forest bg-forest text-cream' : 'border-forest/10 bg-cream text-forest hover:border-forest/30'}`}
          >
            <span className="block font-display text-2xl tracking-tighter">{counts[s] ?? 0}</span>
            <span className={`block font-sans text-[10px] font-bold uppercase tracking-[0.14em] ${filter === s ? 'text-sage' : 'text-forest/45'}`}>{SUBMISSION_STATUSES[s]}</span>
          </button>
        ))}
      </div>

      <input
        type="search"
        value={search}
        onChange={e => setSearch(e.target.value)}
        placeholder="Search by name, email, phone, pattern or notes…"
        className={inputClass}
      />

      <ErrorBox message={error} />

      <div className="overflow-hidden rounded-2xl border border-forest/10 bg-cream">
        {loading ? (
          <div className="py-16 text-center font-sans text-sm text-deep-obsidian/30">Loading designs…</div>
        ) : filtered.length === 0 ? (
          <div className="py-16 text-center font-sans text-sm text-deep-obsidian/30">No designs found.</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-forest/10">
                  {['Customer', 'Pattern', 'Size · Material', 'Colours', 'Status', 'Received', ''].map(h => (
                    <th key={h} className="whitespace-nowrap px-5 py-3 text-left font-sans text-xs font-bold uppercase tracking-[0.15em] text-forest/40">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {filtered.map(r => (
                  <tr key={r.id} className="border-b border-forest/5 last:border-0 hover:bg-forest/5">
                    <td className="max-w-56 px-5 py-4">
                      <p className="truncate font-sans text-sm font-bold text-deep-obsidian">{r.name}</p>
                      <p className="truncate font-sans text-xs text-deep-obsidian/40">{r.email}</p>
                    </td>
                    <td className="whitespace-nowrap px-5 py-4 font-sans text-sm text-deep-obsidian/70">{r.template_name}</td>
                    <td className="whitespace-nowrap px-5 py-4 font-sans text-sm text-deep-obsidian/70">{r.size} · {materialLabel(r.material)}</td>
                    <td className="px-5 py-4">
                      <div className="flex -space-x-1.5">
                        {(r.design.colors ?? []).slice(0, 8).map(c => (
                          <span key={c.hex} title={c.name} className="h-5 w-5 rounded-full border-2 border-cream" style={{ background: c.hex }} />
                        ))}
                      </div>
                    </td>
                    <td className="px-5 py-4">
                      <span className={`inline-flex whitespace-nowrap rounded-full px-2.5 py-1 font-sans text-xs font-bold ${STATUS_COLOR[r.status]}`}>{SUBMISSION_STATUSES[r.status]}</span>
                    </td>
                    <td className="whitespace-nowrap px-5 py-4 font-sans text-xs text-deep-obsidian/40">{formatDate(r.created_at)}</td>
                    <td className="px-5 py-4">
                      <button type="button" onClick={() => setSelected(r)} className="font-sans text-xs font-bold text-forest hover:underline">Review</button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {selected && (
        <Detail
          key={selected.id}
          submission={selected}
          onClose={closeDetail}
          onChange={s => { setSelected(s); setRows(rs => rs.map(r => (r.id === s.id ? s : r))) }}
        />
      )}
    </div>
  )
}

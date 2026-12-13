'use client'

import { useCallback, useEffect, useMemo, useState } from 'react'
import { Download, Mail, MessageCircle, Phone } from 'lucide-react'

import { materialLabel, RUG_SHAPE_NAMES, SUBMISSION_STATUSES, type RugShape, type SubmissionStatus } from '@/lib/studio/shared'
import { designMarkup, downloadBlob, loadTemplate } from '@/lib/studio/template'
import { createClient } from '@/lib/supabase/client'

import {
  buttonClass, Drawer, EmptyLoom, hintClass, inputClass, labelClass, LoadingRows, panelClass, Part, primaryClass,
  RefreshButton, SearchField, StatusStrip, StatusTag, type Tone,
} from '@/components/admin/ui'
import { ErrorBox } from './common'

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

const STATUS_TONE: Record<SubmissionStatus, Tone> = {
  new: 'waiting',
  reviewing: 'talking',
  feasible: 'able',
  quoted: 'warm',
  not_feasible: 'lost',
  commissioned: 'done',
  closed: 'quiet',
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
    <Drawer section="studio" title={submission.name} sub={`${submission.template_name}, sent ${formatDate(submission.created_at)}`} onClose={onClose}>
      <div className="py-5">
        <div className="flex justify-center rounded-xl bg-olive p-6">
          {submission.preview_path ? (
            // eslint-disable-next-line @next/next/no-img-element
            previewUrl ? <img src={previewUrl} alt="Customer design" className="max-h-96 w-auto drop-shadow-xl" /> : <div className="cloth-loading h-40 w-28" />
          ) : (
            <p className="py-10 font-sans text-[15px] text-forest/80">No picture was saved with this design.</p>
          )}
        </div>
        <div className="mt-3 flex flex-wrap gap-2">
          <button type="button" onClick={downloadDesign} className={buttonClass}><Download className="size-4" strokeWidth={1.75} aria-hidden="true" />Design as SVG</button>
          {previewUrl && <a href={previewUrl} target="_blank" rel="noreferrer" className={buttonClass}>Open picture</a>}
        </div>
      </div>

      <Part title="What they want">
        <p className="font-semibold">{submission.size} in {materialLabel(submission.material)}</p>
        {submission.project_context && <p className="mt-2">{submission.project_context}</p>}
        <p className="mt-2 whitespace-pre-wrap">{submission.notes || 'They left no notes.'}</p>
      </Part>

      <Part title={`Yarns, ${submission.design.colors?.length ?? 0} colours`}>
        <ul className="mt-2 space-y-2">
          {(submission.design.colors ?? []).map(c => (
            <li key={c.hex} className="flex items-center gap-3 text-sm">
              <span className="yarn size-9 shrink-0 rounded-full" style={{ backgroundColor: c.hex }} aria-hidden="true" />
              <span className="min-w-0 flex-1 text-[15px] font-semibold">
                {c.name}{c.hex === submission.design.outline ? ' (lines)' : ''}
                {c.yarn_code && <span className="font-normal text-forest/75"> · {c.yarn_code}</span>}
              </span>
              <span className="text-right text-[13px] uppercase leading-snug tabular-nums text-forest/75">
                {c.hex}
                {c.c !== null && <span className="block">C{c.c} M{c.m} Y{c.y} K{c.k}</span>}
              </span>
            </li>
          ))}
        </ul>
      </Part>

      {submission.design.source === 'photo' && (
        <Part title="Photo of their rug">
          <p>The design was traced from this photo. Shape: <strong>{RUG_SHAPE_NAMES[submission.design.shape ?? 'rect'] ?? RUG_SHAPE_NAMES.rect}</strong></p>
          {photoPath ? (
            photoUrl ? (
              <a href={photoUrl} target="_blank" rel="noreferrer" className="mt-3 block">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={photoUrl} alt="The customer's rug photo" className="max-h-72 w-auto rounded-lg" />
              </a>
            ) : <div className="cloth-loading mt-3 h-40 w-56" />
          ) : (
            <p className="mt-1 text-forest/80">The photo wasn&rsquo;t saved with this enquiry.</p>
          )}
        </Part>
      )}

      <Part>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="studio-status" className={labelClass}>Status</label>
            <select
              id="studio-status"
              value={submission.status}
              disabled={saving}
              onChange={e => save({ status: e.target.value as SubmissionStatus })}
              className={`${inputClass} !bg-cream font-semibold`}
            >
              {STATUS_KEYS.map(s => <option key={s} value={s}>{SUBMISSION_STATUSES[s]}</option>)}
            </select>
          </div>
          <div>
            <label htmlFor="studio-quote" className={labelClass}>Quote (₹)</label>
            <input id="studio-quote" inputMode="numeric" value={quote} onChange={e => setQuote(e.target.value.replace(/\D/g, ''))} className={`${inputClass} !bg-cream tabular-nums`} placeholder="48000" />
          </div>
        </div>
        <div className="mt-4">
          <label htmlFor="studio-notes" className={labelClass}>Team notes</label>
          <textarea id="studio-notes" rows={3} maxLength={4000} value={notes} onChange={e => setNotes(e.target.value)} className={`${inputClass} resize-y !bg-cream`} placeholder="Feasibility, yarn substitutions, weaver" />
        </div>
        <button
          type="button"
          disabled={saving}
          onClick={() => save({ quote_amount: quote ? Number(quote) : null, admin_notes: notes.trim() || null })}
          className={`${primaryClass} mt-4`}
        >
          {saving ? 'Saving…' : 'Save quote and notes'}
        </button>
        <div className="mt-3 empty:hidden"><ErrorBox message={error} /></div>
      </Part>

      <Part title="Tell the customer">
        <p className={hintClass}>Opens a message written from the status and quote above. Read it through before you send it.</p>
        <div className="mt-3 flex flex-wrap gap-2">
          {submission.phone && (
            <a
              href={`https://wa.me/${whatsappNumber(submission.phone)}?text=${encodeURIComponent(message)}`}
              target="_blank"
              rel="noreferrer"
              className={primaryClass}
            >
              <MessageCircle className="size-4" strokeWidth={1.75} aria-hidden="true" />
              WhatsApp
            </a>
          )}
          <a href={`mailto:${submission.email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(message)}`} className={buttonClass}><Mail className="size-4" strokeWidth={1.75} aria-hidden="true" />Email</a>
          {submission.phone && <a href={`tel:${submission.phone}`} className={buttonClass}><Phone className="size-4" strokeWidth={1.75} aria-hidden="true" />Call</a>}
        </div>
        <p className="mt-3 break-words text-sm text-forest/80">{submission.email}{submission.phone ? ` · ${submission.phone}` : ' · No phone given'}</p>
      </Part>
    </Drawer>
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
      <StatusStrip
        label="Filter designs by status"
        options={STATUS_KEYS.map(key => ({ key, label: SUBMISSION_STATUSES[key], tone: STATUS_TONE[key], count: counts[key] ?? 0 }))}
        value={filter}
        onChange={setFilter}
      />

      <div className="flex gap-3">
        <SearchField value={search} onChange={setSearch} placeholder="Search by name, email, phone, pattern or notes" />
        <RefreshButton onClick={load} busy={loading} className={buttonClass} />
      </div>

      <ErrorBox message={error} />

      {loading ? (
        <LoadingRows label="Loading designs" />
      ) : filtered.length === 0 ? (
        rows.length === 0
          ? <EmptyLoom title="No designs yet">When a customer colours a rug in the Studio and sends it for a quote, it arrives here with its yarns.</EmptyLoom>
          : <EmptyLoom title="Nothing matches">Try another name or pattern, or choose All above.</EmptyLoom>
      ) : (
        <ul className="grid grid-cols-1 gap-4 md:grid-cols-2 2xl:grid-cols-3">
          {filtered.map(r => (
            <li key={r.id}>
              <button type="button" onClick={() => setSelected(r)} className={`${panelClass} group flex h-full w-full flex-col overflow-hidden text-left font-sans text-forest transition-colors hover:bg-wool-white`}>
                {/* The yarns they chose, as a length of cloth */}
                <span className="flex h-16 w-full" aria-hidden="true">
                  {(r.design.colors ?? []).slice(0, 10).map(c => (
                    <span key={c.hex} className="cloth-band flex-1 transition-[flex-grow] duration-300 ease-out first:grow-[2] group-hover:first:grow" style={{ backgroundColor: c.hex }} />
                  ))}
                </span>
                <span className="flex w-full flex-1 flex-col p-4 sm:p-5">
                  <span className="flex flex-wrap items-start justify-between gap-2">
                    <span className="min-w-0 truncate text-lg font-semibold leading-tight">{r.name}</span>
                    <StatusTag tone={STATUS_TONE[r.status]}>{SUBMISSION_STATUSES[r.status]}</StatusTag>
                  </span>
                  <span className="mt-1.5 text-[15px] leading-snug">{r.template_name}, {r.size}, {materialLabel(r.material)}</span>
                  <span className="mt-auto flex items-end justify-between gap-3 pt-4 text-[13px] text-forest/75">
                    {formatDate(r.created_at)}
                    {r.quote_amount !== null && <span className="font-display text-xl leading-none tracking-tight text-forest">₹{r.quote_amount.toLocaleString('en-IN')}</span>}
                  </span>
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}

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

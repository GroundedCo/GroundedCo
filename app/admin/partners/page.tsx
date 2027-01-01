'use client'

import { useCallback, useEffect, useMemo, useState } from 'react'
import { Globe, Mail, Phone } from 'lucide-react'

import { Monogram } from '@/components/admin/cloth'
import ShowcasePanel from '@/components/admin/partners/ShowcasePanel'
import {
  buttonClass, Drawer, EmptyLoom, inputClass, labelClass, linkClass, LoadingRows, Notice, PageHead, panelClass,
  Part, primaryClass, RefreshButton, rowClass, SearchField, StatusStrip, StatusTag, Tabs, tdClass, thClass, type Tone,
} from '@/components/admin/ui'
import type { Partner as ShownPartner } from '@/lib/partners-doc'
import { createClient } from '@/lib/supabase/client'
import {
  PARTNER_STATUSES,
  PRACTICE_TYPES,
  PROJECT_FOCUS,
  TIMELINES,
  type PartnerStatus,
} from '@/lib/spatial-partners'

interface Partner {
  id: string
  studio_name: string
  lead_designer: string
  practice_type: keyof typeof PRACTICE_TYPES
  regions: string
  portfolio_url: string
  project_focus: string[]
  timeline: keyof typeof TIMELINES
  email: string
  phone: string
  notes: string | null
  status: PartnerStatus
  created_at: string
}

const STATUS_TONE: Record<PartnerStatus, Tone> = {
  pending_review: 'waiting',
  approved: 'done',
  waitlisted: 'talking',
  declined: 'lost',
}

const STATUS_OPTIONS = Object.keys(PARTNER_STATUSES) as PartnerStatus[]

const TABS = [
  { key: 'registrations', label: 'Registrations' },
  { key: 'website', label: 'On the website' },
] as const

const label = <T extends Record<string, string>>(map: T, key: string) => map[key as keyof T] ?? key

function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString('en-IN', {
    day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit',
  })
}

export default function AdminPartnersPage() {
  const supabase = useMemo(() => createClient(), [])
  const [partners, setPartners] = useState<Partner[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState<'all' | PartnerStatus>('all')
  const [selected, setSelected] = useState<Partner | null>(null)
  const [updating, setUpdating] = useState<string | null>(null)
  const [tab, setTab] = useState<(typeof TABS)[number]['key']>('registrations')
  const [adding, setAdding] = useState<Partial<ShownPartner> | null>(null)
  const added = useCallback(() => setAdding(null), [])

  /** Starts a studio on the website from what they registered with. */
  function addToWebsite(p: Partner) {
    setAdding({ name: p.studio_name, practice: label(PRACTICE_TYPES, p.practice_type), city: p.regions, phone: p.phone, email: p.email, website: p.portfolio_url })
    setSelected(null)
    setTab('website')
  }

  const load = useCallback(async () => {
    const { data, error: fetchError } = await supabase
      .from('spatial_partners')
      .select('id, studio_name, lead_designer, practice_type, regions, portfolio_url, project_focus, timeline, email, phone, notes, status, created_at')
      .order('created_at', { ascending: false })
    return { rows: (data ?? []) as Partner[], error: fetchError?.message ?? null }
  }, [supabase])

  useEffect(() => {
    let active = true
    load().then(({ rows, error: e }) => {
      if (!active) return
      if (e) setError(e)
      else setPartners(rows)
      setLoading(false)
    })
    return () => { active = false }
  }, [load])

  async function refresh() {
    setLoading(true)
    setError('')
    const { rows, error: e } = await load()
    if (e) setError(e)
    else {
      setPartners(rows)
      setSelected(current => current ? rows.find(r => r.id === current.id) ?? null : null)
    }
    setLoading(false)
  }

  async function updateStatus(partner: Partner, status: PartnerStatus) {
    setUpdating(partner.id)
    setError('')
    const { error: updateError } = await supabase.from('spatial_partners').update({ status }).eq('id', partner.id)
    if (updateError) {
      setError(updateError.message)
    } else {
      setPartners(current => current.map(p => (p.id === partner.id ? { ...p, status } : p)))
      setSelected(current => (current?.id === partner.id ? { ...current, status } : current))
    }
    setUpdating(null)
  }

  const query = search.trim().toLowerCase()
  const filtered = partners.filter(p => {
    if (statusFilter !== 'all' && p.status !== statusFilter) return false
    if (!query) return true
    return [p.studio_name, p.lead_designer, p.regions, p.email, p.phone, p.notes ?? '']
      .some(v => v.toLowerCase().includes(query))
  })

  const counts = partners.reduce<Record<PartnerStatus, number>>((acc, p) => {
    acc[p.status] += 1
    return acc
  }, { pending_review: 0, approved: 0, waitlisted: 0, declined: 0 })

  return (
    <>
      <PageHead section="partners" title="Spatial partners" actions={<RefreshButton onClick={refresh} busy={loading} />}>
        {partners.length} {partners.length === 1 ? 'practice' : 'practices'} registered for early One of 1 previews and commissions.
      </PageHead>

      <Tabs label="Spatial partners" tabs={TABS} value={tab} onChange={setTab} />

      {/* Kept in the page while hidden, so an unsaved studio is still there on return */}
      <div hidden={tab !== 'website'} className="mt-5 max-w-5xl">
        <ShowcasePanel start={adding} onStarted={added} />
      </div>

      <div hidden={tab !== 'registrations'} className="mt-5 space-y-5">
        <StatusStrip
          label="Filter practices by status"
          options={STATUS_OPTIONS.map(key => ({ key, label: PARTNER_STATUSES[key], tone: STATUS_TONE[key], count: counts[key] }))}
          value={statusFilter}
          onChange={setStatusFilter}
        />
        <SearchField value={search} onChange={setSearch} placeholder="Search by studio, designer, region, email, phone or notes" />
        {!selected && <Notice>{error}</Notice>}

        {loading ? (
          <LoadingRows label="Loading practices" />
        ) : filtered.length === 0 ? (
          partners.length === 0
            ? <EmptyLoom title="No practices yet">Architects and designers who register on the Spatial Partners page are listed here for you to approve.</EmptyLoom>
            : <EmptyLoom title="Nothing matches">Try another studio or region, or choose All above.</EmptyLoom>
        ) : (
          <div className={`${panelClass} overflow-x-auto`}>
            <table className="w-full">
              <thead>
                <tr>
                  <th className={thClass}>Studio</th>
                  <th className={`${thClass} hidden lg:table-cell`}>Practice</th>
                  <th className={`${thClass} hidden md:table-cell`}>Timeline</th>
                  <th className={thClass}>Status</th>
                  <th className={`${thClass} hidden xl:table-cell`}>Registered</th>
                  <th className={`${thClass} hidden sm:table-cell`}><span className="sr-only">Actions</span></th>
                </tr>
              </thead>
              <tbody>
                {filtered.map(p => (
                  <tr key={p.id} onClick={() => setSelected(p)} className={`${rowClass} cursor-pointer`}>
                    <td className={`${tdClass} max-w-48 sm:max-w-72`}>
                      <span className="flex items-center gap-3.5">
                        <Monogram of={p.email} />
                        <span className="min-w-0">
                          <span className="block truncate font-semibold">{p.studio_name}</span>
                          <span className="block truncate text-forest/75">{p.lead_designer}, {p.regions}</span>
                        </span>
                      </span>
                    </td>
                    <td className={`${tdClass} hidden whitespace-nowrap lg:table-cell`}>{label(PRACTICE_TYPES, p.practice_type)}</td>
                    <td className={`${tdClass} hidden whitespace-nowrap md:table-cell`}>{label(TIMELINES, p.timeline)}</td>
                    <td className={tdClass}><StatusTag tone={STATUS_TONE[p.status]}>{PARTNER_STATUSES[p.status]}</StatusTag></td>
                    <td className={`${tdClass} hidden whitespace-nowrap text-forest/75 xl:table-cell`}>{formatDate(p.created_at)}</td>
                    <td className={`${tdClass} hidden text-right sm:table-cell`}>
                      <button type="button" onClick={() => setSelected(p)} aria-label={`Review ${p.studio_name}`} className={linkClass}>Review</button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {selected && (
        <Drawer section="partners" title={selected.studio_name} sub={label(PRACTICE_TYPES, selected.practice_type)} onClose={() => setSelected(null)}>
          {error && <div className="py-4"><Notice>{error}</Notice></div>}
          <Part>
            <label htmlFor="partner-status" className={labelClass}>Status</label>
            <select
              id="partner-status"
              value={selected.status}
              disabled={updating === selected.id}
              onChange={event => updateStatus(selected, event.target.value as PartnerStatus)}
              className={`${inputClass} !bg-cream font-semibold`}
            >
              {STATUS_OPTIONS.map(s => <option key={s} value={s}>{PARTNER_STATUSES[s]}</option>)}
            </select>
          </Part>

          <Part title="On the website">
            <p>Start their page with these details. Nothing is public until you save it and choose to show it.</p>
            <button type="button" onClick={() => addToWebsite(selected)} className={`${buttonClass} mt-3`}><Globe className="size-4" strokeWidth={1.75} aria-hidden="true" />Add to the website</button>
          </Part>

          <Part title="Their work">
            <a href={selected.portfolio_url} target="_blank" rel="noopener noreferrer nofollow" className={`${linkClass} break-all`}>{selected.portfolio_url}</a>
            <dl className="mt-4 grid grid-cols-[auto_1fr] gap-x-6 gap-y-2">
              {[
                ['Lead designer', selected.lead_designer],
                ['City or regions', selected.regions],
                ['Focus', selected.project_focus.map(f => label(PROJECT_FOCUS, f)).join(', ')],
                ['Timeline', label(TIMELINES, selected.timeline)],
              ].map(([k, v]) => (
                <div key={k} className="contents">
                  <dt className="text-forest/75">{k}</dt>
                  <dd className="font-semibold">{v}</dd>
                </div>
              ))}
            </dl>
          </Part>

          <Part title="Notes">
            <p className="whitespace-pre-wrap">{selected.notes || 'They left no notes.'}</p>
          </Part>

          <Part title="Get in touch">
            <div className="mt-2 flex flex-wrap gap-2">
              <a href={`tel:${selected.phone}`} className={primaryClass}><Phone className="size-4" strokeWidth={1.75} aria-hidden="true" />{selected.phone}</a>
              <a href={`mailto:${selected.email}`} className={`${buttonClass} max-w-full`}><Mail className="size-4 shrink-0" strokeWidth={1.75} aria-hidden="true" /><span className="truncate">{selected.email}</span></a>
            </div>
            <p className="mt-4 text-sm text-forest/75">Registered {formatDate(selected.created_at)}</p>
          </Part>
        </Drawer>
      )}
    </>
  )
}

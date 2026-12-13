'use client'

import Image from 'next/image'
import { useCallback, useEffect, useMemo, useState } from 'react'
import { Mail, Phone } from 'lucide-react'

import { Monogram } from '@/components/admin/cloth'
import {
  buttonClass, Drawer, EmptyLoom, hintClass, inputClass, labelClass, LoadingRows, Notice, PageHead, panelClass,
  Part, primaryClass, RefreshButton, SearchField, StatusStrip, StatusTag, type Tone,
} from '@/components/admin/ui'
import { createClient } from '@/lib/supabase/client'

type ConsultationStatus = 'pending' | 'contacted' | 'follow_up' | 'converted' | 'closed'

interface Consultation {
  id: string
  name: string
  mobile_number: string
  email: string | null
  image_path: string | null
  image_url: string | null
  notes: string | null
  status: ConsultationStatus
  created_at: string
}

const STATUS_CONFIG: Record<ConsultationStatus, { label: string; description: string; tone: Tone }> = {
  pending: {
    label: 'Pending',
    description: 'Awaiting the first response',
    tone: 'waiting',
  },
  contacted: {
    label: 'Contacted',
    description: 'Initial contact has been made',
    tone: 'talking',
  },
  follow_up: {
    label: 'Follow-up',
    description: 'Needs another conversation',
    tone: 'warm',
  },
  converted: {
    label: 'Converted',
    description: 'Consultation became a sale',
    tone: 'done',
  },
  closed: {
    label: 'Closed',
    description: 'No further action required',
    tone: 'quiet',
  },
}

const STATUS_OPTIONS = Object.keys(STATUS_CONFIG) as ConsultationStatus[]

function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })
}

export default function AdminConsultationsPage() {
  const supabase = useMemo(() => createClient(), [])
  const [consultations, setConsultations] = useState<Consultation[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState<'all' | ConsultationStatus>('all')
  const [selected, setSelected] = useState<Consultation | null>(null)
  const [updating, setUpdating] = useState<string | null>(null)

  const getConsultations = useCallback(async () => {
    const { data, error: fetchError } = await supabase
      .from('consultations')
      .select('id, name, mobile_number, email, image_path, notes, status, created_at')
      .order('created_at', { ascending: false })

    if (fetchError) {
      return { rows: null, error: fetchError.message }
    }

    const rows = (data ?? []) as Omit<Consultation, 'image_url'>[]
    const withImages = await Promise.all(rows.map(async (consultation) => {
      if (!consultation.image_path) return { ...consultation, image_url: null }

      const { data: signedImage } = await supabase.storage
        .from('consultation-images')
        .createSignedUrl(consultation.image_path, 3600)

      return { ...consultation, image_url: signedImage?.signedUrl ?? null }
    }))

    return { rows: withImages, error: null }
  }, [supabase])

  const fetchConsultations = useCallback(async () => {
    const result = await getConsultations()
    if (result.error) {
      setError(result.error)
      setLoading(false)
      return
    }

    setConsultations(result.rows ?? [])
    setSelected(current => current ? result.rows?.find(item => item.id === current.id) ?? null : null)
    setLoading(false)
  }, [getConsultations])

  useEffect(() => {
    let active = true
    getConsultations().then(result => {
      if (!active) return
      if (result.error) setError(result.error)
      else setConsultations(result.rows ?? [])
      setLoading(false)
    })

    return () => { active = false }
  }, [getConsultations])

  const filtered = consultations.filter(consultation => {
    const matchesStatus = statusFilter === 'all' || consultation.status === statusFilter
    const query = search.trim().toLowerCase()
    const matchesSearch = !query || [
      consultation.name,
      consultation.mobile_number,
      consultation.email ?? '',
      consultation.notes ?? '',
    ].some(value => value.toLowerCase().includes(query))

    return matchesStatus && matchesSearch
  })

  const statusCounts = consultations.reduce<Record<ConsultationStatus, number>>((counts, consultation) => {
    counts[consultation.status] += 1
    return counts
  }, { pending: 0, contacted: 0, follow_up: 0, converted: 0, closed: 0 })

  async function updateStatus(consultation: Consultation, status: ConsultationStatus) {
    setUpdating(consultation.id)
    setError('')

    const { error: updateError } = await supabase
      .from('consultations')
      .update({ status })
      .eq('id', consultation.id)

    if (updateError) {
      setError(updateError.message)
      setUpdating(null)
      return
    }

    setConsultations(current => current.map(item => (
      item.id === consultation.id ? { ...item, status } : item
    )))
    setSelected(current => current?.id === consultation.id ? { ...current, status } : current)
    setUpdating(null)
  }

  return (
    <>
      <PageHead
        section="consultations"
        title="Consultations"
        actions={
          <RefreshButton
            busy={loading}
            onClick={() => {
              setLoading(true)
              setError('')
              fetchConsultations()
            }}
          />
        }
      >
        {consultations.length} {consultations.length === 1 ? 'person has' : 'people have'} asked for help choosing a rug.
      </PageHead>

      <div className="space-y-5">
        <StatusStrip
          label="Filter consultations by status"
          options={STATUS_OPTIONS.map(key => ({ key, ...STATUS_CONFIG[key], count: statusCounts[key] }))}
          value={statusFilter}
          onChange={setStatusFilter}
        />
        <SearchField value={search} onChange={setSearch} placeholder="Search by name, mobile, email or notes" />
        {!selected && <Notice>{error}</Notice>}

        {loading ? (
          <LoadingRows label="Loading consultations" />
        ) : filtered.length === 0 ? (
          consultations.length === 0
            ? <EmptyLoom title="No requests yet">When someone fills in the Consult page, their room and notes show up here.</EmptyLoom>
            : <EmptyLoom title="Nothing matches">Try another name or number, or choose All above.</EmptyLoom>
        ) : (
          <ul className="grid grid-cols-1 gap-4 md:grid-cols-2 2xl:grid-cols-3">
            {filtered.map(consultation => (
              <li key={consultation.id}>
                <button
                  type="button"
                  onClick={() => setSelected(consultation)}
                  className={`${panelClass} group flex h-full w-full items-stretch overflow-hidden text-left transition-colors hover:bg-wool-white`}
                >
                  <span className="relative block w-28 shrink-0 overflow-hidden bg-forest/10 sm:w-36">
                    {consultation.image_url
                      ? <Image src={consultation.image_url} alt="" fill unoptimized sizes="144px" className="object-cover transition-transform duration-500 ease-out group-hover:scale-105" />
                      : <Monogram of={consultation.mobile_number || consultation.name} className="absolute inset-0 size-full" />}
                  </span>
                  <span className="flex min-h-40 min-w-0 flex-1 flex-col p-4 font-sans sm:p-5">
                    <span className="flex flex-wrap items-start justify-between gap-2">
                      <span className="min-w-0 truncate text-lg font-semibold leading-tight text-forest">{consultation.name}</span>
                      <StatusTag tone={STATUS_CONFIG[consultation.status].tone}>{STATUS_CONFIG[consultation.status].label}</StatusTag>
                    </span>
                    <span className="mt-1 text-sm text-forest/80">{consultation.mobile_number}</span>
                    <span className="mt-2 line-clamp-2 text-[15px] leading-snug text-forest">{consultation.notes || 'No notes left.'}</span>
                    <span className="mt-auto pt-3 text-[13px] text-forest/75">{formatDate(consultation.created_at)}</span>
                  </span>
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>

      {selected && (
        <Drawer section="consultations" title={selected.name} sub={`Asked on ${formatDate(selected.created_at)}`} onClose={() => setSelected(null)}>
          {error && <div className="py-4"><Notice>{error}</Notice></div>}
          <Part>
            <label htmlFor="consultation-status" className={labelClass}>Status</label>
            <select
              id="consultation-status"
              value={selected.status}
              disabled={updating === selected.id}
              onChange={event => updateStatus(selected, event.target.value as ConsultationStatus)}
              className={`${inputClass} !bg-cream font-semibold`}
            >
              {STATUS_OPTIONS.map(status => (
                <option key={status} value={status}>{STATUS_CONFIG[status].label}</option>
              ))}
            </select>
            <p className={`${hintClass} mt-2`}>{STATUS_CONFIG[selected.status].description}</p>
          </Part>

          {selected.image_url && (
            <Part title="Their space">
              <a href={selected.image_url} target="_blank" rel="noopener noreferrer" className="group relative mt-1 block aspect-[4/3] overflow-hidden rounded-lg bg-forest/10">
                <Image src={selected.image_url} alt={`Reference shared by ${selected.name}`} fill unoptimized className="object-cover transition-transform duration-500 ease-out group-hover:scale-[1.02]" sizes="(max-width: 576px) 100vw, 576px" />
                <span className="absolute bottom-3 right-3 rounded-full bg-cream px-3.5 py-1.5 text-sm font-semibold text-forest">Open full photo</span>
              </a>
            </Part>
          )}

          <Part title="Their notes">
            <p className="whitespace-pre-wrap">{selected.notes || 'No notes left.'}</p>
          </Part>

          <Part title="Get in touch">
            <div className="mt-2 flex flex-wrap gap-2">
              <a href={`tel:${selected.mobile_number}`} className={primaryClass}><Phone className="size-4" strokeWidth={1.75} aria-hidden="true" />{selected.mobile_number}</a>
              {selected.email && <a href={`mailto:${selected.email}`} className={`${buttonClass} max-w-full`}><Mail className="size-4 shrink-0" strokeWidth={1.75} aria-hidden="true" /><span className="truncate">{selected.email}</span></a>}
            </div>
          </Part>
        </Drawer>
      )}
    </>
  )
}

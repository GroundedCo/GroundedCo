'use client'

import { Suspense, useCallback, useEffect, useMemo, useState, type SyntheticEvent } from 'react'
import { useSearchParams } from 'next/navigation'
import { MessageSquare } from 'lucide-react'

import { Monogram } from '@/components/admin/cloth'
import { findPhoto, RugPhoto, type RugImage } from '@/components/admin/RugPhoto'
import {
  buttonClass, dangerClass, Drawer, EmptyLoom, hintClass, inputClass, labelClass, linkClass, LoadingRows, Notice, PageHead, panelClass,
  Part, primaryClass, RefreshButton, rowClass, SearchField, StatusStrip, StatusTag, tdClass, thClass, type Tone,
} from '@/components/admin/ui'
import { createClient } from '@/lib/supabase/client'

type BidStatus = 'pending' | 'contacted' | 'accepted' | 'declined' | 'closed'

interface Bid {
  id: string
  product_id: string | null
  piece_name: string
  name: string
  contact: string
  city_space: string
  bid_amount_inr: number
  spatial_notes: string | null
  status: BidStatus
  created_at: string
  comment_count: number
}

interface BidComment {
  id: string
  inquiry_id: string
  author_email: string | null
  body: string
  created_at: string
}

const STATUS_CONFIG: Record<BidStatus, { label: string; description: string; tone: Tone }> = {
  pending:   { label: 'Pending',   description: 'Not yet reviewed by the studio',      tone: 'waiting' },
  contacted: { label: 'Contacted', description: 'We have reached out to the bidder',   tone: 'talking' },
  accepted:  { label: 'Accepted',  description: 'Offer accepted, the piece is placed',     tone: 'done' },
  declined:  { label: 'Declined',  description: 'Offer was not accepted',               tone: 'lost' },
  closed:    { label: 'Closed',    description: 'No further action required',          tone: 'quiet' },
}

const STATUS_OPTIONS = Object.keys(STATUS_CONFIG) as BidStatus[]

const inr = (n: number) => `₹${n.toLocaleString('en-IN')}`

function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString('en-IN', {
    day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit',
  })
}

/** Email → mailto, otherwise treat as a WhatsApp number. */
function contactHref(contact: string) {
  if (contact.includes('@')) return `mailto:${contact}`
  let digits = contact.replace(/\D/g, '')
  if (digits.length === 10) digits = `91${digits}`
  return digits.length >= 10 ? `https://wa.me/${digits}` : null
}

export default function AdminBidsPage() {
  return (
    <Suspense fallback={<div className="pt-8"><LoadingRows label="Loading bids" /></div>}>
      <BidsView />
    </Suspense>
  )
}

function BidsView() {
  const supabase = useMemo(() => createClient(), [])
  const searchParams = useSearchParams()
  const [bids, setBids] = useState<Bid[]>([])
  const [rugs, setRugs] = useState<RugImage[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState<'all' | BidStatus>('all')
  const [pieceFilter, setPieceFilter] = useState<string>(() => searchParams.get('product') ?? 'all')
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [updating, setUpdating] = useState(false)

  const getBids = useCallback(async () => {
    const { data, error: fetchError } = await supabase
      .from('one_of_one_inquiries')
      .select('id, product_id, piece_name, name, contact, city_space, bid_amount_inr, spatial_notes, status, created_at, one_of_one_inquiry_comments(count)')
      .order('created_at', { ascending: false })

    if (fetchError) return { rows: null, error: fetchError.message }

    const rows = (data ?? []).map((row) => {
      const { one_of_one_inquiry_comments: c, ...rest } = row as typeof row & {
        one_of_one_inquiry_comments?: { count: number }[]
      }
      return { ...rest, comment_count: c?.[0]?.count ?? 0 } as Bid
    })
    return { rows, error: null }
  }, [supabase])

  const refresh = useCallback(async () => {
    setLoading(true)
    setError('')
    const result = await getBids()
    if (result.error) setError(result.error)
    else setBids(result.rows ?? [])
    setLoading(false)
  }, [getBids])

  useEffect(() => {
    let active = true
    getBids().then((result) => {
      if (!active) return
      if (result.error) setError(result.error)
      else setBids(result.rows ?? [])
      setLoading(false)
    })
    supabase.from('featured_products').select('id, name, image').then(({ data }) => {
      if (active) setRugs(data ?? [])
    })
    return () => { active = false }
  }, [getBids, supabase])

  const selected = bids.find((b) => b.id === selectedId) ?? null
  const closeDrawer = useCallback(() => setSelectedId(null), [])

  // Per-piece summary: bid count + highest bid
  const pieces = useMemo(() => {
    const map = new Map<string, { key: string; name: string; count: number; highest: number }>()
    for (const b of bids) {
      const key = b.product_id ?? b.piece_name
      const entry = map.get(key) ?? { key, name: b.piece_name, count: 0, highest: 0 }
      entry.count += 1
      entry.highest = Math.max(entry.highest, b.bid_amount_inr)
      map.set(key, entry)
    }
    return [...map.values()].sort((a, b) => b.count - a.count)
  }, [bids])

  const pieceScoped = bids.filter((b) => pieceFilter === 'all' || (b.product_id ?? b.piece_name) === pieceFilter)

  const filtered = pieceScoped.filter((b) => {
    const matchesStatus = statusFilter === 'all' || b.status === statusFilter
    const q = search.trim().toLowerCase()
    const matchesSearch = !q || [b.name, b.contact, b.city_space, b.piece_name, b.spatial_notes ?? '']
      .some((v) => v.toLowerCase().includes(q))
    return matchesStatus && matchesSearch
  })

  const statusCounts = pieceScoped.reduce<Record<BidStatus, number>>((acc, b) => {
    acc[b.status] += 1
    return acc
  }, { pending: 0, contacted: 0, accepted: 0, declined: 0, closed: 0 })

  async function updateStatus(bid: Bid, status: BidStatus) {
    setUpdating(true)
    setError('')
    const { error: updateError } = await supabase.from('one_of_one_inquiries').update({ status }).eq('id', bid.id)
    if (updateError) setError(updateError.message)
    else setBids((cur) => cur.map((b) => (b.id === bid.id ? { ...b, status } : b)))
    setUpdating(false)
  }

  async function deleteBid(bid: Bid) {
    if (!confirm(`Delete ${bid.name}'s bid of ${inr(bid.bid_amount_inr)} on ${bid.piece_name}? This also deletes its comments and cannot be undone.`)) return
    setUpdating(true)
    setError('')
    const { error: deleteError } = await supabase.from('one_of_one_inquiries').delete().eq('id', bid.id)
    if (deleteError) {
      setError(deleteError.message)
    } else {
      setBids((cur) => cur.filter((b) => b.id !== bid.id))
      setSelectedId(null)
    }
    setUpdating(false)
  }

  const setCommentCount = useCallback((id: string, count: number) => {
    setBids((cur) => cur.map((b) => (b.id === id ? { ...b, comment_count: count } : b)))
  }, [])

  return (
    <>
      <PageHead section="bids" title="One of 1 bids" actions={<RefreshButton onClick={refresh} busy={loading} />}>
        {bids.length} {bids.length === 1 ? 'bid' : 'bids'} across {pieces.length} {pieces.length === 1 ? 'piece' : 'pieces'}.
      </PageHead>

      <div className="space-y-5">
        {/* Each piece, with its highest bid. Choosing one narrows everything below */}
        {pieces.length > 0 && (
          <div role="group" aria-label="Filter by piece" className="flex gap-3 overflow-x-auto pb-1 [scrollbar-width:thin]">
            {pieces.map((p) => {
              const active = pieceFilter === p.key
              return (
                <button
                  type="button"
                  key={p.key}
                  aria-pressed={active}
                  onClick={() => setPieceFilter(active ? 'all' : p.key)}
                  className={`flex min-w-60 shrink-0 items-center gap-4 rounded-2xl p-3 pr-6 text-left font-sans transition-colors -outline-offset-2 ${
                    active ? 'bg-forest text-cream' : 'bg-cream text-forest hover:bg-wool-white'
                  }`}
                >
                  <RugPhoto src={findPhoto(rugs, p.key, p.name)} name={p.name} className="size-16" />
                  <span className="min-w-0">
                    <span className="block max-w-48 truncate text-sm font-semibold">{p.name}</span>
                    <span className="mt-0.5 block font-display text-2xl leading-none tracking-tight">{inr(p.highest)}</span>
                    <span className={`mt-1 block text-[13px] ${active ? 'text-sage' : 'text-forest/75'}`}>{p.count === 1 ? 'Only bid' : `Highest of ${p.count} bids`}</span>
                  </span>
                </button>
              )
            })}
          </div>
        )}

        <StatusStrip
          label="Filter bids by status"
          options={STATUS_OPTIONS.map((key) => ({ key, ...STATUS_CONFIG[key], count: statusCounts[key] }))}
          value={statusFilter}
          onChange={setStatusFilter}
        />

        <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
          <SearchField value={search} onChange={setSearch} placeholder="Search by name, contact, city or notes" />
          {pieceFilter !== 'all' && (
            <button type="button" onClick={() => setPieceFilter('all')} className={buttonClass}>Show all pieces</button>
          )}
        </div>

        {!selected && <Notice>{error}</Notice>}

        {loading ? (
          <LoadingRows label="Loading bids" />
        ) : filtered.length === 0 ? (
          pieceScoped.length === 0
            ? <EmptyLoom title={pieceFilter === 'all' ? 'No bids yet' : 'No bids on this piece yet'}>Offers made through “Inquire to Acquire” on a One of 1 rug arrive here.</EmptyLoom>
            : <EmptyLoom title="Nothing matches">Try another name or city, or choose All above.</EmptyLoom>
        ) : (
          <div className={`${panelClass} overflow-x-auto`}>
            <table className="w-full">
              <thead>
                <tr>
                  <th className={thClass}>Bidder</th>
                  <th className={`${thClass} !text-right`}>Bid</th>
                  <th className={`${thClass} hidden lg:table-cell`}>Piece</th>
                  <th className={`${thClass} hidden sm:table-cell`}>Status</th>
                  <th className={`${thClass} hidden xl:table-cell`}>Received</th>
                  <th className={thClass}><span className="sr-only">Actions</span></th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((b) => (
                  <tr key={b.id} onClick={() => setSelectedId(b.id)} className={`${rowClass} cursor-pointer`}>
                    <td className={`${tdClass} max-w-40 sm:max-w-64`}>
                      <span className="flex items-center gap-3.5">
                        <Monogram of={b.contact} />
                        <span className="min-w-0">
                          <span className="block truncate font-semibold">{b.name}</span>
                          <span className="block truncate text-forest/75">{b.city_space}</span>
                        </span>
                      </span>
                    </td>
                    <td className={`${tdClass} whitespace-nowrap text-right`}><span className="font-display text-2xl leading-none tracking-tight">{inr(b.bid_amount_inr)}</span></td>
                    <td className={`${tdClass} hidden max-w-48 truncate lg:table-cell`}>{b.piece_name}</td>
                    <td className={`${tdClass} hidden sm:table-cell`}><StatusTag tone={STATUS_CONFIG[b.status].tone}>{STATUS_CONFIG[b.status].label}</StatusTag></td>
                    <td className={`${tdClass} hidden whitespace-nowrap text-forest/75 xl:table-cell`}>{formatDate(b.created_at)}</td>
                    <td className={`${tdClass} whitespace-nowrap text-right`}>
                      <span className="inline-flex items-center gap-4">
                        {b.comment_count > 0 && (
                          <span className="hidden items-center gap-1.5 tabular-nums text-forest/80 sm:inline-flex" title={`${b.comment_count} team ${b.comment_count === 1 ? 'note' : 'notes'}`}>
                            <MessageSquare className="size-4" strokeWidth={1.75} aria-hidden="true" />
                            {b.comment_count}
                          </span>
                        )}
                        <button type="button" onClick={() => setSelectedId(b.id)} aria-label={`Open ${b.name}’s bid`} className={linkClass}>Open</button>
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {selected && (
        <BidDrawer
          key={selected.id}
          bid={selected}
          updating={updating}
          error={error}
          onClose={closeDrawer}
          onStatusChange={(s) => updateStatus(selected, s)}
          onDelete={() => deleteBid(selected)}
          onCommentCount={setCommentCount}
        />
      )}
    </>
  )
}

function BidDrawer({
  bid,
  updating,
  error: bidError,
  onClose,
  onStatusChange,
  onDelete,
  onCommentCount,
}: {
  bid: Bid
  updating: boolean
  error: string
  onClose: () => void
  onStatusChange: (s: BidStatus) => void
  onDelete: () => void
  onCommentCount: (id: string, count: number) => void
}) {
  const supabase = useMemo(() => createClient(), [])
  const [comments, setComments] = useState<BidComment[]>([])
  const [loadingComments, setLoadingComments] = useState(true)
  const [draft, setDraft] = useState('')
  const [saving, setSaving] = useState(false)
  const [commentError, setCommentError] = useState('')

  useEffect(() => {
    let active = true
    supabase
      .from('one_of_one_inquiry_comments')
      .select('id, inquiry_id, author_email, body, created_at')
      .eq('inquiry_id', bid.id)
      .order('created_at', { ascending: true })
      .then(({ data, error }) => {
        if (!active) return
        if (error) setCommentError(error.message)
        else setComments((data ?? []) as BidComment[])
        setLoadingComments(false)
      })
    return () => { active = false }
  }, [supabase, bid.id])

  async function addComment(e: SyntheticEvent<HTMLFormElement>) {
    e.preventDefault()
    const body = draft.trim()
    if (!body || saving) return
    setSaving(true)
    setCommentError('')
    const { data: { user } } = await supabase.auth.getUser()
    const { data, error } = await supabase
      .from('one_of_one_inquiry_comments')
      .insert({ inquiry_id: bid.id, body, author_email: user?.email ?? null })
      .select('id, inquiry_id, author_email, body, created_at')
      .single()
    if (error) {
      setCommentError(error.message)
    } else {
      const next = [...comments, data as BidComment]
      setComments(next)
      onCommentCount(bid.id, next.length)
      setDraft('')
    }
    setSaving(false)
  }

  async function deleteComment(c: BidComment) {
    if (!confirm('Delete this comment?')) return
    const { error } = await supabase.from('one_of_one_inquiry_comments').delete().eq('id', c.id)
    if (error) {
      setCommentError(error.message)
      return
    }
    const next = comments.filter((x) => x.id !== c.id)
    setComments(next)
    onCommentCount(bid.id, next.length)
  }

  const href = contactHref(bid.contact)

  return (
    <Drawer section="bids" title={inr(bid.bid_amount_inr)} sub={<>{bid.name}, for {bid.piece_name}</>} onClose={onClose}>
      {bidError && <div className="py-4"><Notice>{bidError}</Notice></div>}
      <Part>
        <label htmlFor="bid-status" className={labelClass}>Status</label>
        <select
          id="bid-status"
          value={bid.status}
          disabled={updating}
          onChange={(e) => onStatusChange(e.target.value as BidStatus)}
          className={`${inputClass} !bg-cream font-semibold`}
        >
          {STATUS_OPTIONS.map((s) => <option key={s} value={s}>{STATUS_CONFIG[s].label}</option>)}
        </select>
        <p className={`${hintClass} mt-2`}>{STATUS_CONFIG[bid.status].description}</p>
      </Part>

      <Part title="Bidder">
        <div className="flex items-start gap-4">
          <Monogram of={bid.contact} className="size-14" />
          <div className="min-w-0">
            <p className="font-semibold">{bid.name}</p>
            {href ? (
              <a href={href} target="_blank" rel="noopener noreferrer" className={`${linkClass} break-all`}>
                {bid.contact}{href.startsWith('https://wa.me') ? ' on WhatsApp' : ''}
              </a>
            ) : (
              <p className="break-all">{bid.contact}</p>
            )}
            <p>{bid.city_space}</p>
            <p className="mt-1 text-sm text-forest/75">Bid placed {formatDate(bid.created_at)}</p>
          </div>
        </div>
      </Part>

      <Part title="About their space">
        <p className="whitespace-pre-wrap">{bid.spatial_notes || 'They left no notes.'}</p>
      </Part>

      <Part title="Team notes">
        <p className={hintClass}>Only admins see these.</p>
        {loadingComments ? (
          <p role="status" className="mt-3 text-forest/75">Loading notes…</p>
        ) : comments.length > 0 && (
          <ul className="mt-3 space-y-2">
            {comments.map((c) => (
              <li key={c.id} className="rounded-xl bg-cream px-4 py-3">
                <p className="whitespace-pre-wrap">{c.body}</p>
                <div className="mt-1 flex items-center justify-between gap-3 text-[13px]">
                  <p className="min-w-0 truncate text-forest/75">{c.author_email ?? 'Admin'}, {formatDate(c.created_at)}</p>
                  <button type="button" onClick={() => deleteComment(c)} className="-mr-2 min-h-9 px-2 font-semibold text-maroon hover:underline">Delete</button>
                </div>
              </li>
            ))}
          </ul>
        )}
        <form onSubmit={addComment} className="mt-3 space-y-2.5">
          <textarea
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            rows={3}
            maxLength={2000}
            aria-label="New team note"
            placeholder="Add a note for the team"
            className={`${inputClass} resize-y !bg-cream`}
          />
          <button type="submit" disabled={saving || !draft.trim()} className={primaryClass}>{saving ? 'Saving…' : 'Add note'}</button>
          <Notice>{commentError}</Notice>
        </form>
      </Part>

      <Part>
        <button type="button" onClick={onDelete} disabled={updating} className={dangerClass}>Delete bid</button>
      </Part>
    </Drawer>
  )
}

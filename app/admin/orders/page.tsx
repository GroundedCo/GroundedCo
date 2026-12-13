'use client'

import { useState, useEffect, useCallback } from 'react'
import { createClient } from '@/lib/supabase/client'
import { Printer } from 'lucide-react'
import Image from 'next/image'

import { Monogram } from '@/components/admin/cloth'
import { ORDER_STATUS, type OrderStatus } from '@/components/admin/order-status'
import { findPhoto, RugPhoto, type RugImage } from '@/components/admin/RugPhoto'
import {
  buttonClass, dangerClass, Drawer, EmptyLoom, hintClass, inputClass, labelClass, linkClass, LoadingRows, PageHead, panelClass,
  Part, primaryClass, RefreshButton, rowClass, SearchField, StatusStrip, StatusTag, tdClass, thClass,
} from '@/components/admin/ui'

function formatINR(paise: number): string {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency', currency: 'INR', maximumFractionDigits: 0,
  }).format(paise / 100)
}

function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString('en-IN', {
    day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit',
  })
}

type Order = {
  id: string
  order_ref: string
  razorpay_order_id: string
  razorpay_payment_id: string
  product_id: string | null
  product_name: string
  quantity: number
  amount_paise: number
  status: string
  customer_name: string
  customer_email: string
  customer_phone: string
  address_line1: string
  address_line2: string
  address_city: string
  address_state: string
  address_pincode: string
  notes: string
  invoice_date: string | null
  created_at: string
}

// created_at as YYYY-MM-DD in India time, for the date input's default.
function toIndiaYMD(iso: string): string {
  return new Date(iso).toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' })
}

async function loadOrders(): Promise<Order[]> {
  const { data } = await createClient()
    .from('orders')
    .select('*')
    .order('created_at', { ascending: false })
  return data ?? []
}

async function loadRugs(): Promise<RugImage[]> {
  const { data } = await createClient().from('featured_products').select('id, name, image')
  return data ?? []
}

export default function AdminOrdersPage() {
  const [rugs, setRugs] = useState<RugImage[]>([])
  const [orders, setOrders] = useState<Order[]>([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState<'all' | OrderStatus>('all')
  const [selected, setSelected] = useState<Order | null>(null)
  const [updating, setUpdating] = useState<string | null>(null)
  const [invoiceDate, setInvoiceDate] = useState('')
  const [savingDate, setSavingDate] = useState(false)
  const [dateMsg, setDateMsg] = useState<string | null>(null)

  function openOrder(o: Order) {
    setSelected(o)
    setInvoiceDate(o.invoice_date ?? toIndiaYMD(o.created_at))
    setDateMsg(null)
  }

  async function saveInvoiceDate(order: Order, value: string | null) {
    setSavingDate(true)
    setDateMsg(null)
    const { error } = await createClient()
      .from('orders')
      .update({ invoice_date: value })
      .eq('id', order.id)
    setSavingDate(false)
    if (error) {
      setDateMsg(`Could not save: ${error.message}`)
      return
    }
    const updated = { ...order, invoice_date: value }
    setSelected(updated)
    setOrders(prev => prev.map(o => (o.id === order.id ? updated : o)))
    setInvoiceDate(value ?? toIndiaYMD(order.created_at))
    setDateMsg(value ? 'Invoice date saved' : 'Reset to order date')
  }

  const fetchOrders = useCallback(async () => {
    setLoading(true)
    setOrders(await loadOrders())
    setLoading(false)
  }, [])

  // First load: state is set only once the data arrives.
  useEffect(() => {
    let active = true
    Promise.all([loadOrders(), loadRugs()]).then(([data, rugData]) => {
      if (!active) return
      setOrders(data)
      setRugs(rugData)
      setLoading(false)
    })
    return () => { active = false }
  }, [])

  const filtered = orders.filter(o => {
    const matchStatus = statusFilter === 'all' || o.status === statusFilter
    const q = search.toLowerCase()
    const matchSearch = !q || [
      o.order_ref, o.customer_name, o.customer_email, o.product_name
    ].some(f => f?.toLowerCase().includes(q))
    return matchStatus && matchSearch
  })

  async function updateStatus(order: Order, status: string) {
    setUpdating(order.id)
    const supabase = createClient()
    await supabase.from('orders').update({ status }).eq('id', order.id)
    await fetchOrders()
    if (selected?.id === order.id) setSelected({ ...order, status })
    setUpdating(null)
  }

  const photoOf = (o: Order) => findPhoto(rugs, o.product_id, o.product_name)
  const selectedPhoto = selected && photoOf(selected)

  const addressParts = (o: Order) => [
    o.address_line1, o.address_line2, o.address_city, o.address_state, o.address_pincode
  ].filter(Boolean).join(', ')

  const statusOptions = (Object.keys(ORDER_STATUS) as OrderStatus[]).map(key => ({
    key,
    ...ORDER_STATUS[key],
    count: orders.filter(o => o.status === key).length,
  }))
  const tag = (status: string) => {
    const known = ORDER_STATUS[status as OrderStatus]
    return <StatusTag tone={known?.tone ?? 'quiet'}>{known?.label ?? status}</StatusTag>
  }

  return (
    <>
      <PageHead section="orders" title="Orders" actions={<RefreshButton onClick={fetchOrders} busy={loading} />}>
        {orders.length} {orders.length === 1 ? 'order' : 'orders'} so far, newest first.
      </PageHead>

      <div className="space-y-5">
        <StatusStrip label="Filter orders by status" options={statusOptions} value={statusFilter} onChange={setStatusFilter} />
        <SearchField value={search} onChange={setSearch} placeholder="Search by name, email, rug or order number" />

        {loading ? (
          <LoadingRows label="Loading orders" />
        ) : filtered.length === 0 ? (
          orders.length === 0
            ? <EmptyLoom title="No orders yet">When a customer checks out, their order lands here with the address and invoice.</EmptyLoom>
            : <EmptyLoom title="Nothing matches">Try another name or order number, or choose All above.</EmptyLoom>
        ) : (
          <div className={`${panelClass} overflow-x-auto`}>
            <table className="w-full">
              <thead>
                <tr>
                  <th className={thClass}>Customer</th>
                  <th className={`${thClass} hidden md:table-cell`}>Rug</th>
                  <th className={`${thClass} !text-right`}>Amount</th>
                  <th className={`${thClass} hidden sm:table-cell`}>Status</th>
                  <th className={`${thClass} hidden xl:table-cell`}>Placed</th>
                  <th className={thClass}><span className="sr-only">Actions</span></th>
                </tr>
              </thead>
              <tbody>
                {filtered.map(o => (
                  <tr key={o.id} onClick={() => openOrder(o)} className={`${rowClass} cursor-pointer`}>
                    <td className={`${tdClass} max-w-40 sm:max-w-60`}>
                      <span className="flex items-center gap-3.5">
                        <RugPhoto src={photoOf(o)} name={o.product_name} />
                        <span className="min-w-0">
                          <span className="block truncate font-semibold">{o.customer_name || 'No name given'}</span>
                          <span className="block truncate text-forest/75">{o.order_ref}</span>
                        </span>
                      </span>
                    </td>
                    <td className={`${tdClass} hidden max-w-52 truncate md:table-cell`}>{o.product_name}</td>
                    <td className={`${tdClass} whitespace-nowrap text-right font-semibold tabular-nums`}>{formatINR(o.amount_paise)}</td>
                    <td className={`${tdClass} hidden sm:table-cell`}>{tag(o.status)}</td>
                    <td className={`${tdClass} hidden whitespace-nowrap text-forest/75 xl:table-cell`}>{formatDate(o.created_at)}</td>
                    <td className={`${tdClass} whitespace-nowrap text-right`}>
                      <span className="inline-flex items-center gap-5">
                        <a
                          href={`/api/admin/invoice/${o.order_ref}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          onClick={e => e.stopPropagation()}
                          className={`${linkClass} hidden lg:inline`}
                        >
                          Invoice
                        </a>
                        <button type="button" onClick={() => openOrder(o)} aria-label={`Open order ${o.order_ref}`} className={linkClass}>
                          Open
                        </button>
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
        <Drawer
          section="orders"
          title={formatINR(selected.amount_paise)}
          sub={<>{selected.product_name}{selected.quantity > 1 ? ` × ${selected.quantity}` : ''}<br />{selected.order_ref}</>}
          onClose={() => setSelected(null)}
          footer={
            <a href={`/api/admin/invoice/${selected.order_ref}`} target="_blank" rel="noopener noreferrer" className={`${primaryClass} w-full`}>
              <Printer className="size-4" strokeWidth={1.75} aria-hidden="true" />
              Open invoice to print
            </a>
          }
        >
          {selectedPhoto && (
            <div className="relative my-5 aspect-4/3 overflow-hidden rounded-xl bg-forest/10">
              <Image src={selectedPhoto} alt={selected.product_name} fill sizes="520px" className="object-cover" />
            </div>
          )}
          <Part title="Status">
            <div className="flex flex-wrap items-center justify-between gap-3">
              {tag(selected.status)}
              {selected.status === 'paid' && (
                <button type="button" disabled={!!updating} onClick={() => updateStatus(selected, 'refunded')} className={dangerClass}>Mark refunded</button>
              )}
              {selected.status === 'pending' && (
                <button type="button" disabled={!!updating} onClick={() => updateStatus(selected, 'failed')} className={dangerClass}>Mark failed</button>
              )}
            </div>
          </Part>

          <Part title="Customer">
            <div className="flex items-start gap-4">
              <Monogram of={selected.customer_email || selected.customer_name || selected.id} className="size-14" />
              <div className="min-w-0">
                <p className="font-semibold">{selected.customer_name || 'No name given'}</p>
                {selected.customer_email && <a href={`mailto:${selected.customer_email}`} className={`${linkClass} block break-all`}>{selected.customer_email}</a>}
                {selected.customer_phone && <a href={`tel:${selected.customer_phone}`} className={`${linkClass} block`}>{selected.customer_phone}</a>}
              </div>
            </div>
          </Part>

          <Part title="Send to">
            <p>{addressParts(selected) || 'No address given'}</p>
            {selected.notes && <p className="mt-2 rounded-lg bg-olive px-3 py-2">Customer&rsquo;s note: {selected.notes}</p>}
          </Part>

          <Part>
            <label htmlFor="invoice-date" className={labelClass}>Invoice date</label>
            <div className="flex flex-wrap items-center gap-2">
              <input
                id="invoice-date"
                type="date"
                value={invoiceDate}
                onChange={e => { setInvoiceDate(e.target.value); setDateMsg(null) }}
                className={`${inputClass} !w-auto !bg-cream`}
              />
              <button
                type="button"
                disabled={savingDate || !invoiceDate || invoiceDate === (selected.invoice_date ?? toIndiaYMD(selected.created_at))}
                onClick={() => saveInvoiceDate(selected, invoiceDate)}
                className={primaryClass}
              >
                {savingDate ? 'Saving…' : 'Save date'}
              </button>
              {selected.invoice_date && (
                <button type="button" disabled={savingDate} onClick={() => saveInvoiceDate(selected, null)} className={buttonClass}>Use order date</button>
              )}
            </div>
            <p role="status" className={`${hintClass} mt-2`}>
              {dateMsg ?? (selected.invoice_date ? 'This invoice has its own date.' : 'The invoice uses the date the order was placed.')}
            </p>
          </Part>

          <Part title="Payment">
            <p>Placed {formatDate(selected.created_at)}</p>
            <dl className="mt-2 space-y-1.5 text-sm">
              <div><dt className="text-forest/75">Razorpay order</dt><dd className="break-all font-mono">{selected.razorpay_order_id}</dd></div>
              {selected.razorpay_payment_id && (
                <div><dt className="text-forest/75">Razorpay payment</dt><dd className="break-all font-mono">{selected.razorpay_payment_id}</dd></div>
              )}
            </dl>
          </Part>
        </Drawer>
      )}
    </>
  )
}

import Link from 'next/link'
import { ArrowRight, Check } from 'lucide-react'
import type { CSSProperties } from 'react'

import { headingClass, linkClass, panelClass, rowClass, tdClass } from './classes'
import { Cloth, DYE } from './cloth'
import { ORDER_STATUS, type OrderStatus } from './order-status'
import { RugPhoto } from './RugPhoto'
import { PageHead, StatusTag } from './ui'

export interface DashboardData {
  greeting: string
  today: string
  month: { name: string; paise: number; orders: number }
  allTime: { paise: number; orders: number }
  ordersToday: number
  days: { key: string; day: string; label: string; paise: number }[]
  waiting: { href: string; label: string; count: number; dye: string }[]
  recent: {
    id: string
    order_ref: string
    product_name: string
    photo: string | null
    customer_name: string
    customer_email: string
    amount_paise: number
    status: string
    created_at: string
  }[]
  lowStock: { id: string; name: string; image: string | null; stock_count: number }[]
  shelves: { href: string; label: string; count: number }[]
}

const inr = (paise: number) =>
  new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(paise / 100)

const shortDate = (iso: string) =>
  new Date(iso).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', timeZone: 'Asia/Kolkata' })

/** Fourteen days of paid orders, each day a strip of cloth woven as tall as what it took. */
function Loom({ data }: { data: DashboardData }) {
  const { days, month, allTime, ordersToday } = data
  const most = Math.max(...days.map((d) => d.paise))
  const best = days.findIndex((d) => d.paise === most && most > 0)

  return (
    <section aria-labelledby="sales-title" className="flex flex-col overflow-hidden rounded-2xl bg-forest text-cream lg:col-span-2">
      <div className="flex flex-wrap items-end justify-between gap-x-8 gap-y-4 px-5 pt-5 sm:px-6 sm:pt-6">
        <div>
          <h2 id="sales-title" className="font-sans text-[15px] font-semibold text-sage">Paid orders in {month.name}</h2>
          <p className="mt-1 font-display text-5xl leading-none tracking-tight">{inr(month.paise)}</p>
        </div>
        <p className="font-sans text-[15px] leading-relaxed text-cream/90 sm:text-right">
          {month.orders} {month.orders === 1 ? 'order' : 'orders'} this month, {ordersToday} today
          <br />
          {inr(allTime.paise)} from {allTime.orders} in all
        </p>
      </div>

      <div className="loom-warp mt-6 flex-1 px-3 sm:px-6">
        <ul className="flex h-52 items-stretch gap-1 sm:gap-2">
          {days.map((d, i) => (
            <li
              key={d.key}
              tabIndex={0}
              aria-label={`${d.label}: ${d.paise ? inr(d.paise) : 'no paid orders'}`}
              className="group relative flex flex-1 flex-col justify-end pt-9 -outline-offset-2 outline-cream"
            >
              <span
                aria-hidden="true"
                className={`pointer-events-none absolute z-10 whitespace-nowrap rounded-md bg-cream px-2.5 py-1 font-sans text-[13px] font-semibold text-forest transition-opacity duration-150 ${
                  i < 3 ? 'left-0' : i > 10 ? 'right-0' : 'left-1/2 -translate-x-1/2'
                } ${i === best ? 'opacity-100' : 'opacity-0 group-hover:opacity-100 group-focus-visible:opacity-100'} top-0 group-hover:z-20`}
              >
                {d.label} <span className="tabular-nums">{d.paise ? inr(d.paise) : 'no sales'}</span>
              </span>
              <span
                aria-hidden="true"
                className="loom-strip block overflow-hidden transition-[filter] duration-200 group-hover:brightness-110"
                style={{
                  '--turn': i,
                  height: d.paise ? `${Math.max(6, (d.paise / most) * 100)}%` : '3px',
                  background: d.paise ? DYE.cream : 'rgb(204 213 174 / 0.55)',
                } as CSSProperties}
              >
                {d.paise > 0 && <Cloth motif="medallion" dyes={[DYE.maroon, DYE.ochre, DYE.forest]} knot={3} />}
              </span>
            </li>
          ))}
        </ul>
      </div>
      <div className="flex gap-1 border-t border-cream/25 px-3 pb-4 pt-2 font-sans text-[13px] tabular-nums text-cream/85 sm:gap-2 sm:px-6" aria-hidden="true">
        {days.map((d, i) => (
          <span key={d.key} className={`flex-1 text-center ${i % 2 === 0 ? 'max-sm:invisible' : ''} ${i === days.length - 1 ? 'font-semibold text-cream' : ''}`}>
            {d.day}
          </span>
        ))}
      </div>
      {most === 0 && <p className="px-5 pb-5 font-sans text-[15px] text-sage sm:px-6">No paid orders in the last 14 days. The next one starts a new strip.</p>}
    </section>
  )
}

function Waiting({ items }: { items: DashboardData['waiting'] }) {
  const open = items.filter((i) => i.count > 0)
  return (
    <section aria-labelledby="waiting-title" className={`${panelClass} flex flex-col p-5 sm:p-6`}>
      <h2 id="waiting-title" className={headingClass}>Waiting for you</h2>
      {open.length === 0 ? (
        <div className="flex flex-1 flex-col items-start justify-center gap-3 py-8">
          <span className="yarn flex size-14 items-center justify-center rounded-full bg-sage">
            <Check className="size-7 text-forest" strokeWidth={2} aria-hidden="true" />
          </span>
          <p className="font-sans text-[15px] leading-relaxed text-forest/80">All answered. New enquiries, bids and orders to chase will show here.</p>
        </div>
      ) : (
        <ul className="-mx-3 mt-3">
          {open.map((item) => (
            <li key={item.href}>
              <Link href={item.href} className="group flex items-center gap-3.5 rounded-xl px-3 py-2.5 transition-colors hover:bg-olive/60">
                <span
                  className="yarn flex size-12 shrink-0 items-center justify-center rounded-full font-display text-xl leading-none"
                  style={{ backgroundColor: item.dye, color: item.dye === DYE.ochre || item.dye === DYE.moss ? DYE.obsidian : DYE.cream }}
                >
                  {item.count}
                </span>
                <span className="min-w-0 flex-1 font-sans text-[15px] font-semibold leading-snug text-forest">{item.label}</span>
                <ArrowRight className="size-[18px] text-forest/75 transition-transform duration-200 group-hover:translate-x-1" strokeWidth={1.75} aria-hidden="true" />
              </Link>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}

export default function DashboardView({ data }: { data: DashboardData }) {
  return (
    <>
      <PageHead section="dashboard" title={data.greeting}>{data.today}</PageHead>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
        <Loom data={data} />
        <Waiting items={data.waiting} />

        <section aria-labelledby="recent-title" className={`${panelClass} overflow-hidden lg:col-span-2`}>
          <div className="flex items-baseline justify-between gap-4 px-5 pb-4 pt-5 sm:px-6 sm:pt-6">
            <h2 id="recent-title" className={headingClass}>Latest orders</h2>
            <Link href="/admin/orders" className={`${linkClass} font-sans text-[15px]`}>All orders</Link>
          </div>
          {data.recent.length === 0 ? (
            <p className="px-5 pb-8 font-sans text-[15px] text-forest/80 sm:px-6">No orders yet. They will appear here once customers check out.</p>
          ) : (
            <table className="w-full">
              <thead className="sr-only">
                <tr><th>Customer and rug</th><th>Amount</th><th>Status</th><th>Date</th></tr>
              </thead>
              <tbody>
                {data.recent.map((o) => {
                  const status = ORDER_STATUS[o.status as OrderStatus]
                  return (
                    <tr key={o.id} className={rowClass}>
                      <td className={`${tdClass} w-full max-w-0`}>
                        <span className="flex items-center gap-3.5">
                          <RugPhoto src={o.photo} name={o.product_name} />
                          <span className="min-w-0">
                            <span className="block truncate font-semibold">{o.product_name}</span>
                            <span className="block truncate text-forest/75">{o.customer_name || o.order_ref}</span>
                          </span>
                        </span>
                      </td>
                      <td className={`${tdClass} whitespace-nowrap text-right font-semibold tabular-nums`}>{inr(o.amount_paise)}</td>
                      <td className={`${tdClass} hidden sm:table-cell`}><StatusTag tone={status?.tone ?? 'quiet'}>{status?.label ?? o.status}</StatusTag></td>
                      <td className={`${tdClass} hidden whitespace-nowrap text-right text-forest/75 md:table-cell`}>{shortDate(o.created_at)}</td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          )}
        </section>

        <div className="space-y-5">
          <section aria-labelledby="stock-title" className={`${panelClass} p-5 sm:p-6`}>
            <h2 id="stock-title" className={headingClass}>Running low</h2>
            {data.lowStock.length === 0 ? (
              <p className="mt-3 font-sans text-[15px] leading-relaxed text-forest/80">Every rug has more than 5 in stock.</p>
            ) : (
              <ul className="mt-4 space-y-3">
                {data.lowStock.map((p) => (
                  <li key={p.id} className="flex items-center gap-3.5">
                    <RugPhoto src={p.image} name={p.name} />
                    <span className="min-w-0 flex-1 truncate font-sans text-[15px] font-semibold text-forest">{p.name}</span>
                    <StatusTag tone={p.stock_count === 0 ? 'lost' : 'waiting'}>{p.stock_count === 0 ? 'Sold out' : `${p.stock_count} left`}</StatusTag>
                  </li>
                ))}
              </ul>
            )}
            <Link href="/admin/products" className={`${linkClass} mt-5 inline-block font-sans text-[15px]`}>Manage stock</Link>
          </section>

          <ul className="flex justify-between gap-3 px-1">
            {data.shelves.map((s) => (
              <li key={s.href}>
                <Link href={s.href} className="group block py-1 font-sans text-[15px] text-forest">
                  <span className="block font-display text-3xl leading-none tracking-tight">{s.count}</span>
                  <span className="underline decoration-forest/30 underline-offset-4 group-hover:decoration-forest">{s.label}</span>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </>
  )
}

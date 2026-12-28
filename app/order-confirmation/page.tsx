import Link from 'next/link'
import { createServerClient } from '@/lib/supabase/server'
import LooseThread from '@/components/LooseThread'
import PageBar from '@/components/PageBar'
import SubFooter from '@/components/SubFooter'

export const dynamic = 'force-dynamic'

function formatINR(paise: number): string {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency', currency: 'INR', maximumFractionDigits: 0,
  }).format(paise / 100)
}

interface ConfirmedOrder {
  product_name: string
  quantity: number
  amount_paise: number
  customer_name: string | null
  address_city: string | null
  address_state: string | null
}

async function findPaidOrder(ref: string): Promise<ConfirmedOrder | null> {
  const { data, error } = await createServerClient()
    .from('orders')
    .select('product_name, quantity, amount_paise, customer_name, address_city, address_state')
    .eq('order_ref', ref)
    .eq('status', 'paid')
    .maybeSingle()
  // Without the details the page still confirms the payment, so a failed lookup is only logged
  if (error) console.error(`Order confirmation lookup failed for "${ref}":`, error)
  return data
}

export default async function OrderConfirmationPage({
  searchParams,
}: {
  searchParams: Promise<{ ref?: string }>
}) {
  const { ref } = await searchParams
  const order = ref && ref !== 'unknown' ? await findPaidOrder(ref) : null
  // The order number is all it takes to open this page, so it shows no email or street address
  const shipsTo = order ? [order.address_city, order.address_state].filter(Boolean).join(', ') : ''

  return (
    <main className="min-h-screen overflow-x-clip bg-wool-white flex flex-col">
      <PageBar label="Back to Collection" direct />

      <div className="flex-1 max-w-lg mx-auto px-6 py-16 w-full">
        {/* Animated checkmark */}
        <div className="flex justify-center mb-10">
          <div className="relative w-24 h-24">
            <LooseThread shape="arrive" onLoad className="absolute top-1/2 right-full h-50 w-150 max-w-none -translate-y-1/2" />
            <svg viewBox="0 0 100 100" className="w-24 h-24">
              <circle
                cx="50" cy="50" r="46"
                fill="none" stroke="#01472e" strokeWidth="4"
                strokeDasharray="289" strokeDashoffset="0"
                style={{ animation: 'draw-circle 0.6s ease-out forwards' }}
              />
              <path
                d="M28 52 L43 67 L72 37"
                fill="none" stroke="#01472e" strokeWidth="5"
                strokeLinecap="round" strokeLinejoin="round"
                strokeDasharray="60" strokeDashoffset="60"
                style={{ animation: 'draw-check 0.4s ease-out 0.5s forwards' }}
              />
            </svg>
          </div>
        </div>

        <style>{`
          @keyframes draw-circle {
            from { stroke-dashoffset: 289; }
            to   { stroke-dashoffset: 0; }
          }
          @keyframes draw-check {
            from { stroke-dashoffset: 60; }
            to   { stroke-dashoffset: 0; }
          }
        `}</style>

        {/* Heading */}
        <div className="text-center mb-10">
          <p className="font-sans text-xs font-bold tracking-[0.25em] uppercase text-forest mb-2">Order Confirmed</p>
          <h1 className="font-display text-5xl uppercase tracking-tighter text-deep-obsidian mb-3">
            Thank You
          </h1>
          <p className="font-sans text-deep-obsidian/75 text-sm leading-relaxed">
            Your order has been placed and payment received.
            We&apos;ll be in touch shortly.
          </p>
        </div>

        {/* Order Reference */}
        {ref && ref !== 'unknown' && (
          <div className="bg-forest text-cream p-6 mb-6 text-center">
            <p className="font-sans text-xs font-bold tracking-[0.25em] uppercase text-sage mb-2">Order Reference</p>
            <p className="font-display text-4xl tracking-tighter">{ref}</p>
            <p className="font-sans text-cream/50 text-xs mt-2">Save this for tracking and support</p>
          </div>
        )}

        {/* Order details */}
        {order && (
          <div className="border border-deep-obsidian/10 divide-y divide-deep-obsidian/10 mb-6">
            <div className="px-5 py-4 flex justify-between items-center">
              <div>
                <p className="font-sans font-bold text-sm text-deep-obsidian">{order.product_name}</p>
                <p className="font-sans text-xs text-deep-obsidian/75">Qty: {order.quantity}</p>
              </div>
              <p className="font-sans font-bold text-sm text-deep-obsidian">
                {formatINR(order.amount_paise)}
              </p>
            </div>

            {order.customer_name && (
              <div className="px-5 py-4">
                <p className="font-sans text-xs font-bold tracking-[0.15em] uppercase text-deep-obsidian/75 mb-2">Customer</p>
                <p className="font-sans text-sm text-deep-obsidian">{order.customer_name}</p>
              </div>
            )}

            {shipsTo && (
              <div className="px-5 py-4">
                <p className="font-sans text-xs font-bold tracking-[0.15em] uppercase text-deep-obsidian/75 mb-2">Ships To</p>
                <p className="font-sans text-sm text-deep-obsidian">{shipsTo}</p>
              </div>
            )}
          </div>
        )}

        {/* Actions */}
        <div className="flex flex-col sm:flex-row gap-3">
          {ref && ref !== 'unknown' && (
            <a
              href={`/api/admin/invoice/${ref}`}
              target="_blank"
              rel="noopener noreferrer"
              className="flex-1 text-center font-sans text-xs font-bold tracking-[0.2em] uppercase border border-forest text-forest px-6 py-4 hover:bg-forest hover:text-cream transition-colors duration-300"
            >
              Download Invoice
            </a>
          )}
          <Link
            href="/"
            className="flex-1 text-center font-sans text-xs font-bold tracking-[0.2em] uppercase bg-deep-obsidian text-wool-white px-6 py-4 hover:bg-forest transition-colors duration-300"
          >
            Back to Collection
          </Link>
        </div>

        <p className="font-sans text-deep-obsidian/75 text-xs text-center mt-8 leading-relaxed">
          Questions? Reach us at{' '}
          <a href="/contact" className="underline hover:text-forest transition-colors">contact page</a>.
        </p>
      </div>

      <SubFooter />
    </main>
  )
}

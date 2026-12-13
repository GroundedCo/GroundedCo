import { DYE } from '@/components/admin/cloth'
import DashboardView, { type DashboardData } from '@/components/admin/DashboardView'
import { findPhoto, type RugImage } from '@/components/admin/RugPhoto'
import { createServerClient } from '@/lib/supabase/server'

export const dynamic = 'force-dynamic'

// The server's clock is not in India, so days and months are counted in India time here.
const INDIA = 'Asia/Kolkata'
const DAY_MS = 24 * 60 * 60 * 1000
const indiaDay = (date: Date | string) => new Date(date).toLocaleDateString('en-CA', { timeZone: INDIA })

type Order = Omit<DashboardData['recent'][number], 'photo'> & { product_id: string | null }
type Rug = RugImage & { stock_count: number | null }

export default async function AdminDashboard() {
  const supabase = createServerClient()
  const count = (table: string) => supabase.from(table).select('id', { count: 'exact', head: true })

  const [ordersRes, rugsRes, carousel, users, consultations, bids, designs, partners] = await Promise.all([
    supabase.from('orders').select('*').order('created_at', { ascending: false }),
    supabase.from('featured_products').select('id, name, image, stock_count').order('stock_count'),
    count('carousel_products'),
    count('profiles'),
    count('consultations').eq('status', 'pending'),
    count('one_of_one_inquiries').eq('status', 'pending'),
    count('studio_submissions').eq('status', 'new'),
    count('spatial_partners').eq('status', 'pending_review'),
  ])

  const orders: Order[] = ordersRes.data ?? []
  const rugs: Rug[] = rugsRes.data ?? []
  const paid = orders.filter((o) => o.status === 'paid')
  const pending = orders.filter((o) => o.status === 'pending').length
  const sum = (list: Order[]) => list.reduce((total, o) => total + o.amount_paise, 0)

  const now = new Date()
  const today = indiaDay(now)
  const paidThisMonth = paid.filter((o) => indiaDay(o.created_at).startsWith(today.slice(0, 7)))

  const takings = new Map<string, number>()
  for (const o of paid) {
    const day = indiaDay(o.created_at)
    takings.set(day, (takings.get(day) ?? 0) + o.amount_paise)
  }
  const days = Array.from({ length: 14 }, (_, i) => {
    const date = new Date(now.getTime() - (13 - i) * DAY_MS)
    const key = indiaDay(date)
    return {
      key,
      day: String(Number(key.slice(8))),
      label: date.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', timeZone: INDIA }),
      paise: takings.get(key) ?? 0,
    }
  })

  const hour = Number(now.toLocaleTimeString('en-GB', { hour: '2-digit', timeZone: INDIA }).slice(0, 2))
  const word = (n: number | null, one: string, many: string) => (n === 1 ? one : many)

  return (
    <DashboardView
      data={{
        greeting: hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening',
        today: now.toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', timeZone: INDIA }),
        month: {
          name: now.toLocaleDateString('en-IN', { month: 'long', timeZone: INDIA }),
          paise: sum(paidThisMonth),
          orders: paidThisMonth.length,
        },
        allTime: { paise: sum(paid), orders: paid.length },
        ordersToday: orders.filter((o) => indiaDay(o.created_at) === today).length,
        days,
        waiting: [
          { href: '/admin/consultations', label: word(consultations.count, 'consultation to answer', 'consultations to answer'), count: consultations.count ?? 0, dye: DYE.clay },
          { href: '/admin/bids', label: word(bids.count, 'One of 1 bid to review', 'One of 1 bids to review'), count: bids.count ?? 0, dye: DYE.ochre },
          { href: '/admin/studio', label: word(designs.count, 'new Studio design', 'new Studio designs'), count: designs.count ?? 0, dye: DYE.indigo },
          { href: '/admin/partners', label: word(partners.count, 'practice to approve', 'practices to approve'), count: partners.count ?? 0, dye: DYE.moss },
          { href: '/admin/orders', label: word(pending, 'order awaiting payment', 'orders awaiting payment'), count: pending, dye: DYE.maroon },
        ],
        recent: orders.slice(0, 8).map((o) => ({ ...o, photo: findPhoto(rugs, o.product_id, o.product_name) })),
        lowStock: rugs.flatMap((r) => (r.stock_count !== null && r.stock_count <= 5 ? [{ ...r, stock_count: r.stock_count }] : [])),
        shelves: [
          { href: '/admin/products', label: 'Products', count: rugs.length },
          { href: '/admin/carousel', label: 'In the carousel', count: carousel.count ?? 0 },
          { href: '/admin/users', label: 'Users', count: users.count ?? 0 },
        ],
      }}
    />
  )
}

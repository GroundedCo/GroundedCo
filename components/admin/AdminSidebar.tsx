'use client'

import { useEffect, useId, useState } from 'react'
import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import { motion } from 'framer-motion'
import {
  ArrowUpRight,
  Brush,
  CloudSun,
  DraftingCompass,
  FileText,
  GalleryHorizontalEnd,
  Gavel,
  LayoutDashboard,
  LogOut,
  MessagesSquare,
  Package,
  ReceiptText,
  Snowflake,
  Spool,
  Tags,
  UsersRound,
  type LucideIcon,
} from 'lucide-react'

import { createClient } from '@/lib/supabase/client'

type NavItem = { href: string; label: string; icon: LucideIcon }

const navGroups: { title?: string; items: NavItem[] }[] = [
  {
    items: [{ href: '/admin', label: 'Dashboard', icon: LayoutDashboard }],
  },
  {
    title: 'Customers',
    items: [
      { href: '/admin/orders', label: 'Orders', icon: Package },
      { href: '/admin/invoices', label: 'Invoices', icon: ReceiptText },
      { href: '/admin/consultations', label: 'Consultations', icon: MessagesSquare },
      { href: '/admin/bids', label: 'One of 1 Bids', icon: Gavel },
      { href: '/admin/partners', label: 'Spatial Partners', icon: DraftingCompass },
    ],
  },
  {
    title: 'Rugs & makers',
    items: [
      { href: '/admin/products', label: 'Products', icon: Tags },
      { href: '/admin/studio', label: 'Studio', icon: Brush },
      { href: '/admin/art-artist', label: 'Art & Artist', icon: Spool },
    ],
  },
  {
    title: 'Website',
    items: [
      { href: '/admin/carousel', label: 'Carousel', icon: GalleryHorizontalEnd },
      { href: '/admin/pages', label: 'Pages', icon: FileText },
      { href: '/admin/weather', label: 'Weather', icon: CloudSun },
      { href: '/admin/snowfall', label: 'Snowfall', icon: Snowflake },
      { href: '/admin/users', label: 'Users', icon: UsersRound },
    ],
  },
]

/** A strip of kilim border: stepped diamonds between two rows of weft. */
function KilimBand() {
  const id = useId()
  return (
    <svg aria-hidden="true" className="block h-7 w-full shrink-0" shapeRendering="crispEdges">
      <defs>
        <pattern id={id} width="32" height="28" patternUnits="userSpaceOnUse">
          <path d="M0 1h32M0 27h32" stroke="#ccd5ae" strokeWidth="2" />
          <path d="M14 5h4v2h4v2h4v2h4v6h-4v2h-4v2h-4v2h-4v-2h-4v-2H6v-2H2v-6h4V9h4V7h4z" fill="#ccd5ae" />
          <path d="M14 9h4v2h4v2h4v2h-4v2h-4v2h-4v-2h-4v-2H6v-2h4v-2h4z" fill="#01472e" />
          <path d="M14 12h4v4h-4z" fill="#fefae0" />
          <path d="M0 5h2v2H0zM30 5h2v2h-2zM0 21h2v2H0zM30 21h2v2h-2z" fill="#a3b18a" />
        </pattern>
      </defs>
      <rect width="100%" height="28" fill={`url(#${id})`} />
    </svg>
  )
}

function SidebarContent({ onNavigate }: { onNavigate?: () => void }) {
  const pathname = usePathname()
  const router = useRouter()
  // The desktop and phone menus are both mounted, so each needs its own marker
  const markerId = useId()

  const handleLogout = async () => {
    const supabase = createClient()
    await supabase.auth.signOut()
    router.push('/admin/login')
  }

  return (
    <>
      {/* Brand */}
      <div className="px-6 pb-5 pt-7">
        <Link href="/admin" className="font-display text-[2rem] uppercase leading-none tracking-tighter" onClick={onNavigate}>
          Grounded
        </Link>
        <p className="mt-1.5 font-sans text-sm text-sage">The workroom</p>
      </div>
      <KilimBand />

      {/* Nav */}
      <nav aria-label="Admin" className="min-h-0 flex-1 space-y-5 overflow-y-auto px-3 py-5 [scrollbar-color:rgb(204_213_174/0.3)_transparent] [scrollbar-width:thin]">
        {navGroups.map((group) => (
          <div key={group.title ?? 'home'}>
            {group.title && <p className="mb-1 px-3 font-sans text-[13px] text-sage/80">{group.title}</p>}
            <ul>
              {group.items.map(({ href, label, icon: Icon }) => {
                const isActive = pathname === href
                return (
                  <li key={href}>
                    <Link
                      href={href}
                      onClick={onNavigate}
                      aria-current={isActive ? 'page' : undefined}
                      className={`group relative flex h-11 items-center gap-3 rounded-full px-3 font-sans text-[15px] font-semibold lg:h-10 ${
                        isActive ? 'text-forest' : 'text-cream/85 transition-colors duration-200 hover:bg-cream/8 hover:text-cream'
                      }`}
                    >
                      {isActive && (
                        <motion.span
                          layoutId={markerId}
                          layoutDependency={pathname}
                          className="absolute inset-0 rounded-full bg-sage"
                          transition={{ type: 'spring', stiffness: 420, damping: 36 }}
                          aria-hidden="true"
                        />
                      )}
                      <Icon
                        className={`relative h-[18px] w-[18px] shrink-0 ${isActive ? '' : 'text-sage transition-colors duration-200 group-hover:text-cream'}`}
                        strokeWidth={1.75}
                        aria-hidden="true"
                      />
                      <span className="relative">{label}</span>
                    </Link>
                  </li>
                )
              })}
            </ul>
          </div>
        ))}
      </nav>

      {/* Bottom actions */}
      <div className="flex items-center justify-between border-t border-cream/15 px-3 py-3 font-sans text-sm font-semibold">
        <Link
          href="/"
          onClick={onNavigate}
          className="inline-flex h-11 items-center gap-1.5 rounded-full px-3 text-cream/85 transition-colors hover:bg-cream/8 hover:text-cream"
        >
          View store
          <ArrowUpRight className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
        </Link>
        <button
          onClick={handleLogout}
          className="inline-flex h-11 items-center gap-1.5 rounded-full px-3 text-cream/85 transition-colors hover:bg-cream/8 hover:text-cream"
        >
          <LogOut className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
          Sign out
        </button>
      </div>
    </>
  )
}
export default function AdminSidebar() {
  const [open, setOpen] = useState(false)

  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open])

  return (
    <>
      {/* Desktop sidebar: stays put while the page scrolls */}
      <aside className="sticky top-0 hidden lg:flex h-screen w-64 bg-forest text-cream flex-col shrink-0">
        <SidebarContent />
      </aside>

      {/* Mobile: top bar with hamburger */}
      <div className="lg:hidden fixed top-0 left-0 right-0 z-40 flex items-center justify-between h-14 px-4 bg-forest text-cream border-b border-cream/10">
        <Link href="/admin" className="font-display text-xl uppercase tracking-tighter">
          Grounded
        </Link>
        <button
          onClick={() => setOpen(true)}
          aria-label="Open menu"
          className="-mr-2 w-11 h-11 flex items-center justify-center text-cream/85 hover:text-cream"
        >
          <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
          </svg>
        </button>
      </div>

      {/* Mobile drawer overlay */}
      {open && (
        <div
          className="lg:hidden fixed inset-0 z-50 bg-deep-obsidian/60"
          onClick={() => setOpen(false)}
        />
      )}

      {/* Mobile drawer panel */}
      <aside
        inert={!open}
        className={`lg:hidden fixed top-0 left-0 bottom-0 z-50 w-72 bg-forest text-cream flex flex-col transition-transform duration-300 ease-in-out ${
          open ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        {/* Close button */}
        <button
          onClick={() => setOpen(false)}
          aria-label="Close menu"
          className="absolute top-5 right-3 w-11 h-11 flex items-center justify-center text-cream/85 hover:text-cream"
        >
          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
          </svg>
        </button>
        <SidebarContent onNavigate={() => setOpen(false)} />
      </aside>
    </>
  )
}

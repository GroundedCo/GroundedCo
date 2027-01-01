import { Fragment, Suspense } from 'react'

import FoundersLink from '@/components/founders/FoundersLink'
import PartnersLink from '@/components/partners/PartnersLink'
import WeatherCredit from '@/components/WeatherCredit'

const LINK_CLASS = 'inline-flex min-h-11 items-center font-sans font-bold text-forest/75 text-xs tracking-[0.2em] uppercase hover:text-forest transition-colors duration-200'

/** The one footer for every public page. Where the phone menu floats at the foot, it leaves room for it. */
export default function SubFooter() {
  const year = new Date().getFullYear()

  const links = [
    { label: 'Our Story', href: '/about' },
    { label: 'Studio', href: '/studio' },
    { label: 'Artist', href: '/art-and-the-artist' },
    { label: 'Contact', href: '/contact' },
    { label: 'Privacy', href: '/privacy' },
    { label: 'Shipping', href: '/shipping' },
  ]

  return (
    <footer data-nav-theme="light" className="relative border-t border-forest/10 bg-cream max-md:in-[main:has([data-site-dock])]:pb-20">
      <p className="px-6 py-10 text-center text-balance font-display text-2xl uppercase tracking-tighter text-forest/60 sm:text-3xl">
        Woven from heritage, designed for you.
      </p>

      <div className="border-t border-forest/10 px-6 py-8">
        <div className="max-w-6xl mx-auto flex flex-col md:flex-row items-center justify-between gap-4">
          {/* Brand */}
          <span className="font-display text-forest/60 text-2xl uppercase tracking-tighter whitespace-nowrap">
            The Grounded Co
          </span>

          {/* Links */}
          <nav className="flex flex-wrap items-center justify-center gap-x-6">
            {links.map((link) => (
              <Fragment key={link.label}>
                <a href={link.href} className={LINK_CLASS}>{link.label}</a>
                {/* Looked up on their own, so the footer never waits for them */}
                {link.href === '/about' && <Suspense><FoundersLink className={LINK_CLASS}>Founders</FoundersLink></Suspense>}
                {link.href === '/art-and-the-artist' && <Suspense><PartnersLink className={LINK_CLASS}>Spatial Partners</PartnersLink></Suspense>}
              </Fragment>
            ))}
          </nav>

          {/* Copyright */}
          <span className="font-sans font-bold text-forest/75 text-xs tracking-wide">
            © {year} The Grounded Co. All rights reserved.
          </span>
        </div>
        <Suspense><WeatherCredit /></Suspense>
      </div>
    </footer>
  )
}

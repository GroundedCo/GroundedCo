import Link from 'next/link'

import BackLink from '@/components/BackLink'
import SiteDock from '@/components/SiteDock'

const BACK_CLASS =
  'flex min-h-11 items-center gap-2 font-sans text-xs uppercase tracking-[0.2em] text-forest/75 transition-colors duration-200 hover:text-forest'

/**
 * Top of every inner page: the way back, the site menu and the wordmark. On
 * wider screens the menu floats in the gap between the other two, so the bar is
 * plain and scrolls away; on phones the menu is at the foot and the bar stays.
 *
 * `direct` always goes to `href`, for pages where "wherever they came from" is
 * the wrong place to send someone.
 */
export default function PageBar({
  href = '/',
  label = 'Back',
  direct = false,
}: {
  href?: string
  label?: string
  direct?: boolean
}) {
  const BackTo = direct ? Link : BackLink

  return (
    <>
      <div className="sticky top-0 z-30 border-b border-forest/10 bg-cream/80 backdrop-blur-md md:static md:border-0 md:bg-transparent md:backdrop-blur-none">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-6 md:h-24 md:px-12">
          <BackTo href={href} className={BACK_CLASS}>
            <svg className="size-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M10.5 19.5L3 12m0 0l7.5-7.5M3 12h18" />
            </svg>
            {label}
          </BackTo>
          <Link href="/" aria-label="Grounded, home" className="inline-flex min-h-11 items-center font-display text-xl uppercase tracking-tighter text-forest">
            Grounded
          </Link>
        </div>
      </div>
      {/* Outside the bar: its blur would otherwise trap the menu inside it */}
      <SiteDock />
    </>
  )
}

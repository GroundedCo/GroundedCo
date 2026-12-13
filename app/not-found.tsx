import type { Metadata } from 'next'
import Link from 'next/link'

import LooseThread from '@/components/LooseThread'
import PageBar from '@/components/PageBar'
import SubFooter from '@/components/SubFooter'

export const metadata: Metadata = {
  title: 'Page not found — Grounded',
  description: 'This page is not here. Find your way back to our rugs, or design your own in the Studio.',
}

const TEXT_LINK =
  'font-semibold text-forest underline decoration-forest/35 underline-offset-4 transition-colors hover:text-maroon hover:decoration-maroon'

/** Every address that leads nowhere, and rugs that are no longer listed. */
export default function NotFound() {
  return (
    <main className="flex min-h-screen flex-col overflow-x-clip bg-cream font-sans text-forest">
      <PageBar />

      <section className="flex flex-1 flex-col items-center justify-center px-6 pb-20 pt-12 text-center md:px-12 md:pb-26 md:pt-8">
        {/* One loose thread, writing 404 as it crosses the page */}
        <LooseThread shape="lost" onLoad width={9} className="h-auto w-full max-w-[20rem] sm:max-w-[32rem] lg:max-w-[42rem]" />

        <h1 className="mt-12 font-display text-[clamp(3rem,7vw,5.5rem)] uppercase leading-[0.98] tracking-tighter text-balance md:mt-14">
          <span className="sr-only">404: </span>
          We lost the thread
        </h1>
        <p className="mt-5 max-w-[30rem] text-[17px] leading-[1.7] text-forest/80 text-balance">
          This page broke. You can yell at someone, which is not nice, or refresh the page.
        </p>

        <Link
          href="/#collection"
          className="mt-8 inline-flex h-14 items-center justify-center rounded-full bg-forest px-9 text-xs font-bold uppercase tracking-[0.16em] whitespace-nowrap text-cream transition-colors duration-300 hover:bg-sage hover:text-forest"
        >
          See our rugs
        </Link>
        <p className="mt-7 text-[17px] leading-[1.7] text-forest/80 text-pretty">
          Or <Link href="/studio" className={TEXT_LINK}>design your own</Link>, or{' '}
          <Link href="/contact" className={TEXT_LINK}>ask us</Link> for help.
        </p>
      </section>

      <SubFooter />
    </main>
  )
}

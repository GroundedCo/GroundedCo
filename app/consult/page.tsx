import type { Metadata } from 'next'
import Link from 'next/link'

import BackLink from '@/components/BackLink'
import ConsultationForm from '@/components/ConsultationForm'
import { pageMetadata } from '@/lib/seo'
import SubFooter from '@/components/SubFooter'

export const metadata: Metadata = pageMetadata(
  'Consult — Grounded',
  'Share your space and preferences with Grounded for a personal rug consultation.',
)

const STUDIO_COLOURS_NOTE =
  "I'm designing a rug in The Grounded Studio and would like colours that aren't in the palette: "

export default async function ConsultPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>
}) {
  const { from } = await searchParams
  const fromStudioColours = from === 'studio-colours'

  const backClass =
    'flex min-h-11 items-center gap-2 text-xs uppercase tracking-[0.2em] text-forest/75 transition-colors duration-200 hover:text-forest'
  const arrow = (
    <svg className="size-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M10.5 19.5L3 12m0 0l7.5-7.5M3 12h18" />
    </svg>
  )

  return (
    <main className="min-h-screen overflow-x-clip bg-cream font-sans text-forest">
      <nav className="sticky top-0 z-50 border-b border-forest/10 bg-cream/80 backdrop-blur-md">
        <div className="mx-auto grid h-16 max-w-6xl grid-cols-[1fr_auto_1fr] items-center px-6 md:px-12">
          {fromStudioColours ? (
            <Link href="/studio" className={backClass}>{arrow}Your design</Link>
          ) : (
            <BackLink href="/" className={backClass}>{arrow}Back</BackLink>
          )}
          <Link href="/" aria-label="Grounded, home" className="inline-flex min-h-11 items-center font-display text-xl uppercase tracking-tighter">Grounded</Link>
        </div>
      </nav>

      <div className="mx-auto max-w-6xl px-6 pb-20 pt-12 md:px-12 md:pb-30 md:pt-16">
        <header className="mb-12 grid in-[main:has([data-sent])]:hidden gap-6 md:mb-18 lg:grid-cols-[1.25fr_1fr] lg:items-end lg:gap-x-20">
          <h1 className="font-display text-[clamp(4.25rem,10.4vw,8.75rem)] uppercase leading-[0.92] tracking-tighter">
            Let&apos;s <br />consult.
          </h1>
          <p className="max-w-md text-base leading-[1.8] text-forest/80 sm:text-[17px]">
            {fromStudioColours
              ? 'Tell us the shades you have in mind, or upload a photo of them. Your Studio design stays saved in this browser.'
              : 'Share a few details about your room and what you are looking for. Our team will get in touch to help you find the right piece.'}
          </p>
        </header>
        <ConsultationForm defaultNotes={fromStudioColours ? STUDIO_COLOURS_NOTE : ''} />
      </div>

      <SubFooter />
    </main>
  )
}

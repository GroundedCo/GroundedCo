import type { Metadata } from 'next'
import Image from 'next/image'
import { Suspense } from 'react'

import PageBar from '@/components/PageBar'
import SpatialPartnerForm from '@/components/SpatialPartnerForm'
import SubFooter from '@/components/SubFooter'
import PartnersLink from '@/components/partners/PartnersLink'
import RoomPlan from '@/components/partners/RoomPlan'
import YarnLibrary from '@/components/partners/YarnLibrary'
import { getFeaturedProducts } from '@/data/products'
import { pageMetadata } from '@/lib/seo'
import { getStudioData } from '@/lib/studio/data'

export const dynamic = 'force-dynamic'

export const metadata: Metadata = pageMetadata(
  'Spatial Partner Registry — The Grounded Company',
  'A private directory for architects, interior designers and spatial studios: priority One-of-1 previews, bespoke rug commissions and tactile material dossiers.',
  '/spatial-partners',
)

const HEADING = 'font-display uppercase leading-[0.98] tracking-tighter text-balance'

export default async function SpatialPartnersPage() {
  const [{ templates, colors }, products] = await Promise.all([getStudioData(), getFeaturedProducts()])
  // The room photographs come after the lead picture, which carries lettering
  const piece = products.find((p) => p.isOneOfOne && p.photos.length > 0)
  const spec = [
    ['Size', piece?.dimensions],
    ['Material', piece?.material],
    ['Technique', piece?.technique],
  ].filter(([, value]) => value)

  return (
    <main className="min-h-screen overflow-x-clip bg-cream font-sans text-forest">
      <PageBar />

      <section className="mx-auto grid max-w-7xl grid-cols-[minmax(0,1fr)] gap-y-9 px-6 pb-20 pt-8 md:px-12 md:pb-26 md:pt-2 lg:grid-cols-[minmax(0,0.72fr)_minmax(0,1.28fr)] lg:gap-x-14 xl:gap-x-20">
        <header className="lg:sticky lg:top-10 lg:self-start lg:pt-4">
          <h1 className={`${HEADING} text-[clamp(3.5rem,6.6vw,6rem)] text-maroon`}>We weave to your plan.</h1>
          <p className="mt-6 max-w-[30rem] text-[17px] leading-[1.7] text-forest/80 text-pretty">
            The Spatial Partner Registry is our private directory of architects, interior designers and spatial studios. Partners are considered for bespoke commissions, in custom sizes and palettes woven around the proportions and light of a project.
          </p>
          <p className="mt-4 max-w-[30rem] text-[17px] leading-[1.7] text-forest/80 text-pretty">
            Try it here: pull a corner of the rug to size it.
          </p>
          <div className="mt-8 flex flex-wrap items-center gap-x-8 gap-y-3">
          <a
            href="#register"
            className="inline-flex h-14 items-center justify-center rounded-full bg-forest px-9 text-xs font-bold uppercase tracking-[0.16em] whitespace-nowrap text-cream transition-colors duration-300 hover:bg-sage hover:text-forest"
          >
            Register your practice
          </a>
          <Suspense>
            <PartnersLink className="inline-flex min-h-11 items-center text-xs font-bold uppercase tracking-[0.16em] underline decoration-forest/35 decoration-1 underline-offset-8 transition-colors duration-300 hover:decoration-forest">Meet our partners</PartnersLink>
          </Suspense>
          </div>
        </header>

        <RoomPlan templates={templates.slice(0, 4)} />
      </section>

      <section
        aria-labelledby="previews"
        className="mx-auto grid max-w-7xl grid-cols-[minmax(0,1fr)] gap-y-8 px-6 pb-20 md:px-12 md:pb-30 lg:grid-cols-[minmax(0,1.28fr)_minmax(0,0.72fr)] lg:gap-x-14 xl:gap-x-20"
      >
        <div className="relative aspect-square overflow-hidden bg-olive">
          <Image
            src={piece ? piece.photos[Math.min(1, piece.photos.length - 1)] : '/images/prana-living-room.jpg'}
            alt={piece ? `${piece.name}, a one of one rug, in a room` : 'A pale hand-woven wool rug in a living room that opens onto a garden'}
            fill
            sizes="(max-width: 1023px) 100vw, 56vw"
            className="object-cover"
          />
        </div>
        <div className="flex flex-col justify-between gap-y-10">
          <div>
            <h2 id="previews" className={`${HEADING} text-[clamp(2.75rem,5vw,4.5rem)]`}>See one of ones before they open.</h2>
            <p className="mt-5 max-w-[30rem] text-[17px] leading-[1.7] text-forest/80 text-pretty">
              Some rugs are made once. Partners see each piece ahead of everyone else, with time to hold it for a client.
            </p>
          </div>
          {piece && (
            <div>
              <h3 className="font-display text-3xl uppercase leading-none tracking-tighter">{piece.name}</h3>
              <dl className="mt-5 border-t border-forest/20 text-base">
                {spec.map(([term, value]) => (
                  <div key={term} className="flex justify-between gap-6 border-b border-forest/20 py-3">
                    <dt className="text-forest/75">{term}</dt>
                    <dd className="text-right font-semibold">{value}</dd>
                  </div>
                ))}
              </dl>
            </div>
          )}
        </div>
      </section>

      <YarnLibrary colours={colors} />

      <section
        id="register"
        aria-labelledby="register-heading"
        className="mx-auto grid max-w-7xl scroll-mt-16 grid-cols-[minmax(0,1fr)] gap-y-10 px-6 py-20 md:scroll-mt-0 md:px-12 md:py-30 lg:grid-cols-[minmax(0,0.72fr)_minmax(0,1.28fr)] lg:gap-x-14 xl:gap-x-20"
      >
        <header className="lg:sticky lg:top-16 lg:self-start">
          <h2 id="register-heading" className={`${HEADING} text-[clamp(2.75rem,5vw,4.5rem)] text-maroon`}>Register your practice.</h2>
          <p className="mt-5 max-w-[30rem] text-[17px] leading-[1.7] text-forest/80 text-pretty">
            Our team reviews every registration personally before partner benefits begin, and will be in touch within a few working days.
          </p>
        </header>
        <SpatialPartnerForm />
      </section>

      <SubFooter />
    </main>
  )
}

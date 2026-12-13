import type { Metadata } from 'next'

import PageBar from '@/components/PageBar'
import RealHomes from '@/components/RealHomes'
import SubFooter from '@/components/SubFooter'
import TuftedGround from '@/components/TuftedGround'
import { getCarouselProducts } from '@/data/products'
import { pageMetadata } from '@/lib/seo'

export const dynamic = 'force-dynamic' // homes come and go in admin

type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> }

const DESCRIPTION = 'Grounded rugs in the homes they were made for, with the design each one began as and what its owner said.'

/** A link to one home previews that home; every version counts as the same page in search. */
export async function generateMetadata({ searchParams }: Props): Promise<Metadata> {
  const [{ home: id }, homes] = await Promise.all([searchParams, getCarouselProducts()])
  const home = homes.find((h) => h.id === id) ?? homes[0]
  if (!home) return { ...pageMetadata('Real Homes — Grounded', DESCRIPTION, '/real-homes'), robots: { index: false, follow: true } }
  return pageMetadata(
    home.id === id ? `${home.name}, Real Homes — Grounded` : 'Real Homes — Grounded',
    DESCRIPTION,
    '/real-homes',
    // Resized: the originals are too heavy for some apps to show in a preview
    { url: `/_next/image?url=${encodeURIComponent(home.ugcImage)}&w=1200&q=75`, alt: `${home.name}, a Grounded rug, in a customer's home` },
  )
}

export default async function RealHomesPage() {
  const homes = await getCarouselProducts()

  return (
    <main className="isolate min-h-screen overflow-x-clip bg-cream font-sans text-forest">
      <PageBar />

      <div className="mx-auto max-w-7xl px-6 pt-7 md:px-12">
        <header className="pb-14 md:pb-24">
          <h1 className="font-display text-[clamp(3.375rem,5.4vw,4.75rem)] uppercase leading-[0.98] tracking-tighter text-maroon">Real Homes</h1>
          <p className="mt-4 max-w-[34rem] text-base leading-[1.7] text-pretty text-forest/75 md:text-[17px]">
            {homes.length > 0
              ? 'Grounded rugs, in the homes they were made for. Open one to see the design it began as.'
              : 'The photographs could not be loaded just now. Please try again in a little while.'}
          </p>
        </header>

        <TuftedGround>
          <RealHomes homes={homes} />
        </TuftedGround>
      </div>

      <SubFooter />
    </main>
  )
}

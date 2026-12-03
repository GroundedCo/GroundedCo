import type { Metadata } from 'next'

import StudioBackdrop from '@/components/studio/StudioBackdrop'
import StudioClient from '@/components/studio/StudioClient'
import SiteDock from '@/components/SiteDock'
import SubFooter from '@/components/SubFooter'
import { pageMetadata } from '@/lib/seo'
import { getStudioData } from '@/lib/studio/data'

export const dynamic = 'force-dynamic'

export const metadata: Metadata = pageMetadata(
  'The Grounded Studio — Design Your Own Rug',
  'Choose a heritage pattern, colour it with our yarn palette, preview it as a finished rug and send it to The Grounded Company for a custom quotation.',
)

export default async function StudioPage() {
  const { templates, colors } = await getStudioData()

  return (
    <main className="relative isolate min-h-screen overflow-hidden text-forest">
      <StudioBackdrop />
      <SiteDock />

      {/* Top padding clears the floating site menu */}
      <header className="relative mx-auto max-w-7xl px-6 pb-10 pt-28 md:px-12 md:pt-36">
        <p className="mb-6 font-sans text-[10px] font-bold uppercase tracking-[0.3em] text-forest/75">The Grounded Studio</p>
        <div className="grid grid-cols-1 items-center gap-8 lg:grid-cols-[1.2fr_1fr]">
          <h1 className="font-display text-6xl uppercase leading-[0.86] tracking-tighter text-maroon sm:text-7xl lg:text-8xl">
            Grounded in<br />your vision.
          </h1>
          <p className="max-w-md font-sans text-base leading-relaxed text-forest/75">
            Meaningful spaces are built on pieces that carry intention. You bring the spark and the form; our studio brings earth-born yarns, the loom, and the patience to ground your manifestation into physical reality. One strand at a time.
          </p>
        </div>
      </header>

      <div className="relative mx-auto max-w-7xl px-6 pb-24 md:px-12">
        <StudioClient templates={templates} colors={colors} />
      </div>

      <p className="relative border-t border-forest/15 px-6 py-10 text-center font-display text-2xl uppercase tracking-tighter text-forest/60 sm:text-3xl">
        Woven from heritage, designed for you.
      </p>

      <SubFooter transparent />
    </main>
  )
}

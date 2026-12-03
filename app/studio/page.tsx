import type { Metadata } from 'next'

import StudioClient from '@/components/studio/StudioClient'
import SiteDock from '@/components/SiteDock'
import SubFooter from '@/components/SubFooter'
import { getStudioData } from '@/lib/studio/data'

export const dynamic = 'force-dynamic'

export const metadata: Metadata = {
  title: 'The Grounded Studio — Design Your Own Rug',
  description:
    'Choose a heritage pattern, colour it with our yarn palette, preview it as a finished rug and send it to The Grounded Company for a custom quotation.',
}

export default async function StudioPage() {
  const { templates, colors } = await getStudioData()

  return (
    <main className="min-h-screen bg-cream text-forest">
      <SiteDock />

      {/* Top padding clears the floating site menu */}
      <header className="mx-auto max-w-7xl px-6 pb-10 pt-28 md:px-12 md:pt-36">
        <p className="mb-6 font-sans text-[10px] font-bold uppercase tracking-[0.3em] text-forest/45">The Grounded Studio</p>
        <div className="grid grid-cols-1 items-end gap-8 lg:grid-cols-[1.2fr_1fr]">
          <h1 className="font-display text-6xl uppercase leading-[0.86] tracking-tighter text-maroon sm:text-7xl lg:text-8xl">
            Grounded in<br />your vision.
          </h1>
          <p className="max-w-md font-sans text-base leading-relaxed text-forest/60">
            Meaningful spaces are built on pieces that carry intention. You bring the spark and the form; our studio brings earth-born yarns, the loom, and the patience to ground your manifestation into physical reality. One strand at a time.
          </p>
        </div>
      </header>

      <div className="mx-auto max-w-7xl px-6 pb-24 md:px-12">
        <StudioClient templates={templates} colors={colors} />
      </div>

      <p className="border-t border-forest/10 px-6 py-10 text-center font-display text-2xl uppercase tracking-tighter text-forest/35 sm:text-3xl">
        Woven from heritage, designed for you.
      </p>

      <SubFooter />
    </main>
  )
}

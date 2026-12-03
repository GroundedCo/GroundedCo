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
            Don&rsquo;t just buy a rug.<br />Create yours.
          </h1>
          <p className="max-w-md font-sans text-base leading-relaxed text-forest/60">
            Pick a pattern, colour it with our yarn palette and see it as a finished rug. When it feels like yours, send it to our studio and we&rsquo;ll weave the conversation from there.
          </p>
        </div>
      </header>

      <div className="mx-auto max-w-7xl px-6 pb-24 md:px-12">
        <StudioClient templates={templates} colors={colors} />
      </div>

      <SubFooter />
    </main>
  )
}

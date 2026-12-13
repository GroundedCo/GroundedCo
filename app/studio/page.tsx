import type { Metadata } from 'next'

import StudioClient from '@/components/studio/StudioClient'
import SiteDock from '@/components/SiteDock'
import SubFooter from '@/components/SubFooter'
import { pageMetadata } from '@/lib/seo'
import { randomColouring } from '@/lib/studio/colourway'
import { getStudioData } from '@/lib/studio/data'

export const dynamic = 'force-dynamic'

export const metadata: Metadata = pageMetadata(
  'The Grounded Studio — Design Your Own Rug',
  'Choose a heritage pattern, colour it with our yarn palette, preview it as a finished rug and send it to The Grounded Company for a custom quotation.',
  '/studio',
)

export default async function StudioPage() {
  const { templates, colors } = await getStudioData()

  return (
    <main className="relative isolate min-h-screen overflow-x-clip bg-cream text-forest">
      <SiteDock />
      {/* The page's heading for search and screen readers; the letters on the grass are its visual form */}
      <h1 className="sr-only">The Grounded Studio: grounded in your vision</h1>
      <StudioClient templates={templates} colors={colors} firstWay={randomColouring()} />
      <SubFooter />
    </main>
  )
}

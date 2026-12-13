import type { Metadata } from 'next'

import ConsultationForm from '@/components/ConsultationForm'
import { pageMetadata } from '@/lib/seo'
import PageBar from '@/components/PageBar'
import SubFooter from '@/components/SubFooter'

export const metadata: Metadata = pageMetadata(
  'Consult — Grounded',
  'Share your space and preferences with Grounded for a personal rug consultation.',
  '/consult',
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

  return (
    <main className="min-h-screen overflow-x-clip bg-cream font-sans text-forest">
      {fromStudioColours ? <PageBar href="/studio" label="Your design" direct /> : <PageBar />}

      <div className="mx-auto max-w-7xl px-6 pb-20 pt-8 md:px-12 md:pb-26 md:pt-2">
        <ConsultationForm
          heading={fromStudioColours ? "Let's find your colours." : "Let's craft your rug."}
          intro={
            fromStudioColours
              ? 'Tell us the shades you have in mind, or add a photo of them. Your Studio design stays saved in this browser.'
              : 'Tell us a little about your room. Our team will get in touch and help you choose the right piece for it.'
          }
          defaultNotes={fromStudioColours ? STUDIO_COLOURS_NOTE : ''}
          defaultTopic={fromStudioColours ? 'colours' : undefined}
        />
      </div>

      <SubFooter />
    </main>
  )
}

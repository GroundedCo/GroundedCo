import PageBar from '@/components/PageBar'
import SubFooter from '@/components/SubFooter'
import VanyaView from '@/components/vanya/VanyaView'
import { pageMetadata } from '@/lib/seo'
import { loadVanya } from '@/lib/vanya'
import { withoutVanyaBlanks } from '@/lib/vanya-doc'

export const metadata = pageMetadata(
  'Vanya, the Bharat Edition — Grounded',
  'A botanical rug made by hand from banana stem, banana leaf, sabbai grass and virgin jute.',
  '/vanya',
)

export const dynamic = 'force-dynamic' // changed in admin

export default async function VanyaPage() {
  const { doc } = await loadVanya()
  return (
    <main className="min-h-screen overflow-x-clip bg-cream font-sans text-forest">
      <PageBar />
      <VanyaView doc={withoutVanyaBlanks(doc)} />
      <SubFooter />
    </main>
  )
}

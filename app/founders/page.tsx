import type { Metadata } from 'next'
import { notFound } from 'next/navigation'

import { FoundersPageView } from '@/components/founders/FoundersView'
import PageBar from '@/components/PageBar'
import SubFooter from '@/components/SubFooter'
import { getFounders } from '@/lib/founders'
import { pageMetadata } from '@/lib/seo'

export const dynamic = 'force-dynamic' // shown, hidden and changed in admin

export async function generateMetadata(): Promise<Metadata> {
  // Its own name stays private until the page is ready
  if (!(await getFounders())) return { title: 'Page not found — Grounded' }
  return pageMetadata('The Founders — Grounded', 'Meet the two founders of Grounded, in their own words.', '/founders')
}

export default async function FoundersPage() {
  const doc = await getFounders()
  if (!doc) notFound()

  return (
    <main className="min-h-screen overflow-x-clip bg-cream font-sans text-forest">
      <PageBar />
      <FoundersPageView doc={doc} />
      <SubFooter />
    </main>
  )
}

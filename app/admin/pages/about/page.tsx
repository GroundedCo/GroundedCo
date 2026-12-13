import Link from 'next/link'

import AboutEditor from '@/components/admin/about-editor/AboutEditor'
import { linkClass } from '@/components/admin/classes'
import { getCollectionPhotos, loadAbout } from '@/lib/about-page'

export default async function AboutEditorPage() {
  const [about, photos] = await Promise.all([loadAbout().catch(() => null), getCollectionPhotos()])
  // Never opened on stand-in words: saving those would replace the real ones
  if (!about) {
    return (
      <div className="flex min-h-screen flex-col items-start justify-center gap-4 bg-olive px-6 font-sans text-forest sm:items-center">
        <p className="text-lg font-semibold">The About page could not be loaded, so it is not safe to edit.</p>
        <p>Nothing has changed. Check your connection and reload. <Link href="/admin/pages" className={linkClass}>Back to Pages</Link></p>
      </div>
    )
  }
  return <AboutEditor initial={about.doc} previous={about.previous} photos={photos} />
}

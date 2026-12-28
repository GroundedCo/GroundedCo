import Link from 'next/link'

import { linkClass } from '@/components/admin/classes'
import FoundersEditor from '@/components/admin/founders-editor/FoundersEditor'
import { loadFounders } from '@/lib/founders'

export default async function FoundersEditorPage() {
  const founders = await loadFounders().catch(() => null)
  // Never opened on stand-in words: saving those would replace the real ones
  if (!founders) {
    return (
      <div className="flex min-h-screen flex-col items-start justify-center gap-4 bg-olive px-6 font-sans text-forest sm:items-center">
        <p className="text-lg font-semibold">The founders page could not be loaded, so it is not safe to edit.</p>
        <p>Nothing has changed. Check your connection and reload. <Link href="/admin/pages" className={linkClass}>Back to Pages</Link></p>
      </div>
    )
  }
  return <FoundersEditor initial={founders.doc} previous={founders.previous} />
}

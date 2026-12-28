import Link from 'next/link'

import { linkClass } from '@/components/admin/classes'
import VanyaEditor from '@/components/admin/vanya-editor/VanyaEditor'
import { loadVanya } from '@/lib/vanya'

export default async function VanyaEditorPage() {
  const vanya = await loadVanya().catch(() => null)
  // Never opened on stand-in words: saving those would replace the real ones
  if (!vanya) {
    return (
      <div className="flex min-h-screen flex-col items-start justify-center gap-4 bg-olive px-6 font-sans text-forest sm:items-center">
        <p className="text-lg font-semibold">The Vanya page could not be loaded, so it is not safe to edit.</p>
        <p>Nothing has changed. Check your connection and reload. <Link href="/admin/pages" className={linkClass}>Back to Pages</Link></p>
      </div>
    )
  }
  return <VanyaEditor initial={vanya.doc} previous={vanya.previous} />
}

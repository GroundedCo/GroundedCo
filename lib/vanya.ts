import { createAnonServerClient } from '@/lib/supabase/server'
import { DEFAULT_VANYA, readSavedVanya, VANYA_SLUG, type VanyaDoc } from '@/lib/vanya-doc'

/** The saved page and the version before. Throws when it cannot be read, so nobody is shown, or edits, a stand-in. */
export async function loadVanya(): Promise<{ doc: VanyaDoc; previous: VanyaDoc | null }> {
  const { data, error } = await createAnonServerClient().from('site_pages').select('content').eq('slug', VANYA_SLUG).maybeSingle()
  if (error) throw new Error(error.message)
  if (!data) return { doc: DEFAULT_VANYA, previous: null }
  const saved = readSavedVanya(data.content)
  if (!saved) throw new Error('The saved Vanya page could not be read')
  return saved
}

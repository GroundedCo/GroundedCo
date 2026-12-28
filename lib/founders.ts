import { cache } from 'react'

import { EMPTY_FOUNDERS, FOUNDERS_SLUG, isPublic, readSavedFounders, type FoundersDoc } from '@/lib/founders-doc'
import { createAnonServerClient } from '@/lib/supabase/server'

/** The saved founders and the version before. Throws when they cannot be read, so the editor never opens on a stand-in. */
export async function loadFounders(): Promise<{ doc: FoundersDoc; previous: FoundersDoc | null }> {
  const { data, error } = await createAnonServerClient().from('site_pages').select('content').eq('slug', FOUNDERS_SLUG).maybeSingle()
  if (error) throw new Error(error.message)
  if (!data) return { doc: EMPTY_FOUNDERS, previous: null }
  const saved = readSavedFounders(data.content)
  if (!saved) throw new Error('The saved founders page could not be read')
  return saved
}

/** The founders for visitors, or null while they are hidden or incomplete. Everything that mentions them asks this first. Never throws. */
export const getFounders = cache(async (): Promise<FoundersDoc | null> => {
  try {
    const { doc } = await loadFounders()
    return isPublic(doc) ? doc : null
  } catch {
    return null
  }
})

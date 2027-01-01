import { cache } from 'react'

import { isPublic, PARTNERS_SLUG, readPartners, type Partner } from '@/lib/partners-doc'
import { createAnonServerClient } from '@/lib/supabase/server'

/** The studios visitors can see, in order. Everything that mentions them asks this first. Never throws. */
export const getPartners = cache(async (): Promise<Partner[]> => {
  try {
    const { data, error } = await createAnonServerClient().from('site_pages').select('content').eq('slug', PARTNERS_SLUG).maybeSingle()
    if (error) throw new Error(error.message)
    // On a developer's own computer, stand-ins show the design until the first real one is saved
    if (!data && process.env.NODE_ENV === 'development') return (await import('./partners-sample')).SAMPLE_PARTNERS
    return (readPartners(data?.content) ?? []).filter(isPublic)
  } catch (err) {
    console.error('getPartners(): could not be read', err)
    return []
  }
})

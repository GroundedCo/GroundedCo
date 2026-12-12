import { createAnonServerClient } from '@/lib/supabase/server'
import type { Artisan, Carpet } from '@/lib/art-artist'

export interface ArtOnDisplay {
  carpet: Omit<Carpet, 'id'>
  /** Null while nothing is paired: a weaver is only credited for a carpet they were paired with */
  artisan: Omit<Artisan, 'id'> | null
}

/**
 * The pairing set live in admin. Until there is one, the newest rug in the
 * shop stands in, with no artisan named.
 */
export async function getArtOnDisplay(): Promise<ArtOnDisplay | null> {
  try {
    const supabase = createAnonServerClient()

    const { data: live } = await supabase
      .from('art_pairings')
      .select(
        'carpet:carpets(name, name_ml, photo_url, description), artisan:artisans(name, name_ml, years_at_loom, photo_url, description)',
      )
      .eq('is_live', true)
      .maybeSingle()
      .overrideTypes<ArtOnDisplay, { merge: false }>()
    if (live?.carpet && live.artisan) return live

    const { data: rug } = await supabase
      .from('featured_products')
      .select('name, image')
      .eq('is_visible', true)
      .order('created_at', { ascending: false })
      .limit(1)
      .maybeSingle()
    if (!rug?.name || !rug.image) return null
    return {
      carpet: { name: rug.name, name_ml: null, photo_url: rug.image, description: null },
      artisan: null,
    }
  } catch {
    return null
  }
}

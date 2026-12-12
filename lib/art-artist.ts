/**
 * "Art & The Artist": one carpet, shown with the artisan who made it.
 * Tables: supabase/art-artist.sql. Managed from /admin/art-artist.
 */

export const ART_ARTIST_TITLE = 'Art & The Artist'
export const ART_ARTIST_PATH = '/art-and-the-artist'

export interface Carpet {
  id: string
  name: string
  name_ml: string | null
  photo_url: string
  /** Null uses the standard line (DEFAULT_ART_TEXT) */
  description: string | null
}

export interface Artisan {
  id: string
  name: string
  name_ml: string | null
  years_at_loom: number | null
  photo_url: string | null
  /** Null uses the standard line (defaultArtisanText) */
  description: string | null
}

export const DEFAULT_ART_TEXT =
  'Shaped from raw, unhurried wool, this piece was composed to settle quietly into a room — holding light, shadow, and stillness across every hand-finished contour.'

export function defaultArtisanText(artisanName?: string) {
  return `Over weeks at the loom, ${artisanName?.trim() || 'our artisans'} guided every knot and shear by eye and instinct — giving the wool its dense, quiet weight and leaving behind the subtle trace of human hands that no machine can imitate.`
}

import { createAnonServerClient } from '@/lib/supabase/server'
import { DESIGN_SLUG, docFromText, isFiveHomes, readSaved, type AboutDoc } from '@/lib/about-doc'

export { ABOUT_ANCHORS, isFiveHomes, ROOTS_IMAGE } from '@/lib/about-doc'

// The 1280px upload the roots were redrawn from: the same picture, too soft to show large
const SOFT_ROOTS_UPLOAD = '1795341208911-eexzlgxxwcb.jpeg'

const FALLBACK_TITLE = 'About Us'
const FALLBACK_TEXT =
  'A rug is more than décor; it is a story woven in fibre, a fusion of heritage and modern design.\n\n' +
  'To be **grounded**, you have to know who you are, where you come from, and what you are up to. ' +
  'Every Grounded piece is made with that in mind.'

/** The saved page and the one before it. Throws when it cannot be read, so the editor never opens on a stand-in. */
export async function loadAbout(): Promise<{ doc: AboutDoc; previous: AboutDoc | null }> {
  const { data, error } = await createAnonServerClient()
    .from('site_pages')
    .select('*')
    .in('slug', ['about', DESIGN_SLUG])
  if (error) throw new Error(error.message)

  const design = readSaved(data.find((r) => r.slug === DESIGN_SLUG)?.content)
  if (design) return design

  const text = data.find((r) => r.slug === 'about')
  const image = text?.image_url ?? ''
  return {
    doc: docFromText(
      text?.title || FALLBACK_TITLE,
      text?.content?.trim() ? text.content : FALLBACK_TEXT,
      image.endsWith(SOFT_ROOTS_UPLOAD) ? '' : image,
    ),
    previous: null,
  }
}

/** The About page for visitors. Never throws. */
export async function getAboutDoc(): Promise<AboutDoc> {
  try {
    return (await loadAbout()).doc
  } catch {
    return docFromText(FALLBACK_TITLE, FALLBACK_TEXT, '')
  }
}

export interface RugPhoto { name: string; url: string }
export interface CollectionPhotos { fiveHomes?: RugPhoto; oneOfOne?: RugPhoto }

/** The newest rug from each collection, to stand beside the words about it. */
export async function getCollectionPhotos(): Promise<CollectionPhotos> {
  try {
    const { data } = await createAnonServerClient()
      .from('featured_products')
      .select('name, subtitle, image, photos, is_one_of_one')
      .eq('is_visible', true)
      .order('created_at', { ascending: false })
    const rugs = data ?? []
    // The last gallery photo is the close-up; the first carries printed captions
    const photo = (rug: (typeof rugs)[number] | undefined) => {
      const url = rug && (rug.photos?.at(-1) || rug.image)
      return url ? { name: rug.name as string, url: url as string } : undefined
    }
    return {
      fiveHomes: photo(rugs.find((r) => !r.is_one_of_one && isFiveHomes(r.subtitle ?? ''))),
      oneOfOne: photo(rugs.find((r) => r.is_one_of_one)),
    }
  } catch {
    return {}
  }
}

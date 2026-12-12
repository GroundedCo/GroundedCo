import { createAnonServerClient } from '@/lib/supabase/server'

export interface AboutPageData {
  title: string
  content: string
  image_url: string
}

/** The brand's roots, redrawn at 3840px. Any other artwork uploaded in admin takes its place. */
export const ROOTS_IMAGE = '/images/grounded-roots.webp'

// The 1280px upload it was redrawn from: the same picture, too soft to show large
const SOFT_ROOTS_UPLOAD = '1795341208911-eexzlgxxwcb.jpeg'

/** Places on the About page that other pages link straight to. */
export const ABOUT_ANCHORS = {
  making: 'making',
  fiveHomes: '5-homes',
  oneOfOne: 'one-of-1',
} as const

const FALLBACK: AboutPageData = {
  title: 'About Us',
  content:
    'A rug is more than décor; it is a story woven in fibre, a fusion of heritage and modern design.\n\n' +
    'To be **grounded**, you have to know who you are, where you come from, and what you are up to. ' +
    'Every Grounded piece is made with that in mind.',
  image_url: '',
}

export async function getAboutPage(): Promise<AboutPageData> {
  try {
    const supabase = createAnonServerClient()
    const { data, error } = await supabase
      .from('site_pages')
      .select('*')
      .eq('slug', 'about')
      .single()

    if (error || !data) return FALLBACK
    return {
      title: data.title || FALLBACK.title,
      content: data.content?.trim() ? data.content : FALLBACK.content,
      image_url: data.image_url?.endsWith(SOFT_ROOTS_UPLOAD) ? '' : data.image_url || '',
    }
  } catch {
    return FALLBACK
  }
}

export const isFiveHomes = (text: string) => /5\s*homes/i.test(text)
export const isOneOfOneTitle = (text: string) => /one[\s-]of[\s-](1|one)/i.test(text)

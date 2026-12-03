import type { Metadata } from 'next'

/** The picture every shared link shows (WhatsApp, Instagram, X…). */
export const SHARE_IMAGE = {
  url: '/og-image.jpg',
  width: 1200,
  height: 630,
  alt: 'A cream Grounded wool rug laid on open pasture, seen from above, with sheep grazing around it',
}

/**
 * Title and description for a page, repeated in its share previews.
 * A page's `openGraph` replaces the layout's whole object, so every shared
 * field (the image included) is set again here.
 */
export function pageMetadata(title: string, description: string): Metadata {
  return {
    title,
    description,
    openGraph: { type: 'website', siteName: 'Grounded', locale: 'en_IN', title, description, images: [SHARE_IMAGE] },
    twitter: { card: 'summary_large_image', title, description, images: [SHARE_IMAGE] },
  }
}

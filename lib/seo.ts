import type { Metadata } from 'next'
import { FALLBACK_FEATURED, type FeaturedProduct } from '@/data/products'

/** The one address search engines should know; www is sent here by next.config.ts. */
export const SITE_URL = 'https://thegrounded.co.in'
export const SITE_TITLE = 'Grounded — Handcrafted Rugs Rooted in Tradition'
export const SITE_DESCRIPTION =
  'Handcrafted rugs and carpets woven by master artisans across India. Natural fibres, time-honoured techniques, and designs that ground your home in warmth and character.'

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
 * field (the image included) is set again here. `path` is the page's main
 * address, so that copies of it (with ?from=… and the like) count as one.
 */
export function pageMetadata(
  title: string,
  description: string,
  path?: string,
  image: { url: string; alt: string; width?: number; height?: number } = SHARE_IMAGE,
): Metadata {
  return {
    title,
    description,
    ...(path && { alternates: { canonical: path } }),
    openGraph: { type: 'website', siteName: 'Grounded', locale: 'en_IN', title, description, images: [image], ...(path && { url: path }) },
    twitter: { card: 'summary_large_image', title, description, images: [image] },
  }
}

// ─── Rugs ─────────────────────────────────────────────────

// Rugs are named in Malayalam; people also search for them in English letters.
// A rug that is not listed here is simply found under the name it has.
const ENGLISH_NAMES: Record<string, string> = {
  'നില': 'Nila',
  'മായ': 'Maya',
  'പായ': 'Paya',
  'പ്രാണ': 'Prana',
}

/** "Prana (പ്രാണ)", or just the name where there is no English spelling. */
export function rugSearchName(product: FeaturedProduct): string {
  const name = product.name.trim()
  return ENGLISH_NAMES[name] ? `${ENGLISH_NAMES[name]} (${name})` : name
}

/**
 * Whether search engines may list a rug's own page. One of 1 pieces are offered by
 * inquiry, not through that page; hidden rugs and the built-in samples are not for sale.
 */
export function isRugSearchable(product: FeaturedProduct): boolean {
  return !product.isOneOfOne && !product.isHidden && !FALLBACK_FEATURED.includes(product)
}

// Descriptions typed into admin can carry invisible characters and line breaks
const tidy = (text: string) => text.replace(/[​﻿]/g, '').replace(/\s+/g, ' ').trim()

function shorten(text: string, max: number) {
  if (text.length <= max) return text
  return `${text.slice(0, text.lastIndexOf(' ', max - 1)).replace(/[,;:.\s—-]+$/, '')}…`
}

export function rugMetadata(product: FeaturedProduct): Metadata {
  const name = rugSearchName(product)
  const facts = [product.material, product.dimensions].map(tidy).filter(Boolean).join(', ')
  return {
    ...pageMetadata(
      `${name} Handcrafted Rug — Grounded`,
      shorten([facts, tidy(product.description)].filter(Boolean).join('. '), 160),
      `/checkout/${product.id}`,
      // Resized: the originals are too heavy for some apps to show in a preview
      product.image ? { url: `/_next/image?url=${encodeURIComponent(product.image)}&w=1200&q=75`, alt: `${name} rug` } : SHARE_IMAGE,
    ),
    ...(!isRugSearchable(product) && { robots: { index: false, follow: true } }),
  }
}

/** The rug described in the form Google reads for product results. */
export function rugJsonLd(product: FeaturedProduct) {
  const url = `${SITE_URL}/checkout/${product.id}`
  return {
    '@context': 'https://schema.org',
    '@type': 'Product',
    '@id': url,
    name: rugSearchName(product),
    description: tidy(product.description),
    image: [product.image, ...product.photos].filter(Boolean).map((src) => new URL(src, SITE_URL).href),
    sku: product.id,
    category: 'Rugs',
    brand: { '@type': 'Brand', name: 'Grounded' },
    ...(product.material && { material: tidy(product.material) }),
    ...(product.dimensions && { size: tidy(product.dimensions) }),
    // The price goes to Google only where admin has it showing on the site's cards
    ...(product.showPrice && product.price > 0 && {
      offers: {
        '@type': 'Offer',
        url,
        price: product.price,
        priceCurrency: 'INR',
        itemCondition: 'https://schema.org/NewCondition',
        availability: `https://schema.org/${(product.stockCount ?? 0) > 0 ? 'InStock' : 'SoldOut'}`,
      },
    }),
  }
}

/** Who runs the site, and the name Google should print above its results. */
export const SITE_JSON_LD = {
  '@context': 'https://schema.org',
  '@graph': [
    {
      '@type': 'WebSite',
      '@id': `${SITE_URL}/#website`,
      name: 'Grounded',
      alternateName: ['The Grounded Company', 'The Grounded Co'],
      url: `${SITE_URL}/`,
      publisher: { '@id': `${SITE_URL}/#organization` },
    },
    {
      '@type': 'Organization',
      '@id': `${SITE_URL}/#organization`,
      name: 'The Grounded Company',
      alternateName: 'Grounded',
      url: `${SITE_URL}/`,
      logo: `${SITE_URL}/roots.png`,
      description: SITE_DESCRIPTION,
      email: 'hello@thegrounded.co.in',
    },
  ],
}

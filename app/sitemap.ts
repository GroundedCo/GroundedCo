import type { MetadataRoute } from 'next'
import { getFeaturedProducts } from '@/data/products'
import { isRugSearchable, SITE_URL } from '@/lib/seo'

export const dynamic = 'force-dynamic' // rugs come and go in admin

const PAGES = ['', '/studio', '/real-homes', '/about', '/art-and-the-artist', '/consult', '/spatial-partners', '/contact', '/shipping', '/privacy']

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const rugs = (await getFeaturedProducts()).filter(isRugSearchable)
  return [
    ...PAGES.map((path) => ({ url: `${SITE_URL}${path || '/'}` })),
    ...rugs.map((rug) => ({ url: `${SITE_URL}/checkout/${rug.id}` })),
  ]
}

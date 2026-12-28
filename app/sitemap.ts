import type { MetadataRoute } from 'next'
import { getFeaturedProducts } from '@/data/products'
import { getFounders } from '@/lib/founders'
import { isRugSearchable, SITE_URL } from '@/lib/seo'

export const dynamic = 'force-dynamic' // rugs come and go in admin

const PAGES = ['', '/studio', '/real-homes', '/about', '/vanya', '/art-and-the-artist', '/consult', '/spatial-partners', '/contact', '/shipping', '/privacy']

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [products, founders] = await Promise.all([getFeaturedProducts(), getFounders()])
  const rugs = products.filter(isRugSearchable)
  return [
    ...[...PAGES, ...(founders ? ['/founders'] : [])].map((path) => ({ url: `${SITE_URL}${path || '/'}` })),
    ...rugs.map((rug) => ({ url: `${SITE_URL}/checkout/${rug.id}` })),
  ]
}

import type { MetadataRoute } from 'next'
import { SITE_URL } from '@/lib/seo'

// Admin is not blocked here on purpose: Google has to be able to open those pages to
// read the "do not list" header next.config.ts puts on them.
export default function robots(): MetadataRoute.Robots {
  return {
    rules: { userAgent: '*', allow: '/', disallow: '/api/' },
    sitemap: `${SITE_URL}/sitemap.xml`,
  }
}

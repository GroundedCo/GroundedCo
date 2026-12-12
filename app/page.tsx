import HeroSection from '@/components/HeroSection'
import InfiniteCarousel from '@/components/InfiniteCarousel'
import StorySection     from '@/components/StorySection'
import TryItOutSection  from '@/components/TryItOutSection'
import SubFooter        from '@/components/SubFooter'
import SiteDock         from '@/components/SiteDock'
import JsonLd           from '@/components/JsonLd'
import { getAboutPage } from '@/lib/about-page'
import { pageMetadata, SITE_DESCRIPTION, SITE_JSON_LD, SITE_TITLE } from '@/lib/seo'
import {
  getCarouselProducts,
  getFeaturedProducts,
  FALLBACK_CAROUSEL,
  FALLBACK_FEATURED,
  type CarouselProduct,
  type FeaturedProduct,
} from '@/data/products'

export const metadata = pageMetadata(SITE_TITLE, SITE_DESCRIPTION, '/')

export const dynamic = 'force-dynamic'
export const revalidate = 0 // Always fetch fresh stock from Supabase

export default async function Home() {
  let carouselProducts: CarouselProduct[] = FALLBACK_CAROUSEL
  let featuredProducts: FeaturedProduct[] = FALLBACK_FEATURED

  const about = getAboutPage() // never throws; falls back to the stand-in artwork

  try {
    const [carousel, featured] = await Promise.all([
      getCarouselProducts(),
      getFeaturedProducts(),
    ])
    if (Array.isArray(carousel) && carousel.length > 0) {
      carouselProducts = carousel
    }
    if (Array.isArray(featured) && featured.length > 0) {
      featuredProducts = featured
    }
  } catch (err) {
    console.error('Home(): product fetch failed', err)
  }

  return (
    <main className="min-h-screen bg-cream">
      <JsonLd data={SITE_JSON_LD} />
      <SiteDock />
      <HeroSection />
      <InfiniteCarousel products={carouselProducts} />
      <StorySection rootsImage={(await about).image_url} />
      <TryItOutSection products={featuredProducts} />
      <SubFooter />
    </main>
  )
}

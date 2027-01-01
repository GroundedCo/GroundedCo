import HeroSection from '@/components/HeroSection'
import Preloader        from '@/components/Preloader'
import InfiniteCarousel from '@/components/InfiniteCarousel'
import VanyaSection     from '@/components/VanyaSection'
import StorySection     from '@/components/StorySection'
import TryItOutSection  from '@/components/TryItOutSection'
import SubFooter        from '@/components/SubFooter'
import SiteDock         from '@/components/SiteDock'
import JsonLd           from '@/components/JsonLd'
import { getAboutDoc } from '@/lib/about-page'
import { isWeatherOn } from '@/lib/weather/current'
import { pageMetadata, SITE_DESCRIPTION, SITE_JSON_LD, SITE_TITLE } from '@/lib/seo'
import {
  getCarouselProducts,
  getFeaturedProducts,
  FALLBACK_FEATURED,
  type CarouselProduct,
  type FeaturedProduct,
} from '@/data/products'

export const metadata = pageMetadata(SITE_TITLE, SITE_DESCRIPTION, '/')

export const dynamic = 'force-dynamic'
export const revalidate = 0 // Always fetch fresh stock from Supabase

export default async function Home() {
  let carouselProducts: CarouselProduct[] = []
  let featuredProducts: FeaturedProduct[] = FALLBACK_FEATURED

  const about = getAboutDoc() // never throws; falls back to the stand-in artwork
  const weather = isWeatherOn() // never throws

  try {
    const [carousel, featured] = await Promise.all([
      getCarouselProducts(),
      getFeaturedProducts(),
    ])
    carouselProducts = carousel
    if (Array.isArray(featured) && featured.length > 0) {
      featuredProducts = featured
    }
  } catch (err) {
    console.error('Home(): product fetch failed', err)
  }

  return (
    <main className="min-h-screen bg-cream">
      <Preloader />
      <JsonLd data={SITE_JSON_LD} />
      <SiteDock />
      <HeroSection weather={await weather} />
      <InfiniteCarousel products={carouselProducts} />
      <VanyaSection />
      <StorySection rootsImage={(await about).banner} />
      <TryItOutSection products={featuredProducts} />
      <SubFooter />
    </main>
  )
}

import { createAnonServerClient } from '@/lib/supabase/server'

// ─── Types (unchanged from original) ─────────────────────────
export interface CarouselProduct {
  id: string
  name: string
  carouselImage: string
  studioImage: string
  ugcImage: string
  review: {
    author: string
    rating: number
    text: string
    date: string
  }
}

export interface FeaturedProduct {
  id: string
  name: string
  malayalamName?: string
  subtitle: string
  price: number
  image: string
  photos: string[]
  secondaryImage?: string
  badge?: string
  description: string
  material: string
  dimensions: string
  weight: string
  origin: string
  technique: string
  pileHeight: string
  careInstructions: string[]
  features: string[]
  delivery: {
    estimate: string
    shippingCost: string
    returnPolicy: string
  }
  stockCount?: number
  isOneOfOne?: boolean
  /** Show the price on the product card (set per product in admin). */
  showPrice?: boolean
  /** Show the "N available" stock count on the card (default true). */
  showStock?: boolean
  /** Taken off the shop in admin; its page still opens for anyone with the link. */
  isHidden?: boolean
}

// ─── Hardcoded Fallbacks (original data) ─────────────────────

export const FALLBACK_CAROUSEL: CarouselProduct[] = [
  {
    id: 'cp-01',
    name: 'Sahara Wool Blend',
    carouselImage: 'https://images.unsplash.com/photo-1585771724684-38269d6639fd?w=600&q=80&fm=webp',
    studioImage:   'https://images.unsplash.com/photo-1585771724684-38269d6639fd?w=900&q=90&fm=webp',
    ugcImage:      'https://images.unsplash.com/photo-1586023492125-27b2c045efd7?w=900&q=90&fm=webp',
    review: { author: 'Priya S.', rating: 5, text: 'Absolutely divine texture — my living room feels like a different world. The wool quality is exceptional and it arrived perfectly rolled.', date: 'January 2025' },
  },
  {
    id: 'cp-02',
    name: 'Atlas Hand-Knotted',
    carouselImage: 'https://images.unsplash.com/photo-1600166898405-da9535204843?w=600&q=80&fm=webp',
    studioImage:   'https://images.unsplash.com/photo-1600166898405-da9535204843?w=900&q=90&fm=webp',
    ugcImage:      'https://images.unsplash.com/photo-1555041469-a586c61ea9bc?w=900&q=90&fm=webp',
    review: { author: 'Rahul M.', rating: 5, text: 'Worth every rupee. The hand-knotted detail is visible and the colours are exactly as shown. My guests always ask where it\'s from.', date: 'February 2025' },
  },
  {
    id: 'cp-03',
    name: 'Ember Flatweave',
    carouselImage: 'https://images.unsplash.com/photo-1616486338812-3dadae4b4ace?w=600&q=80&fm=webp',
    studioImage:   'https://images.unsplash.com/photo-1616486338812-3dadae4b4ace?w=900&q=90&fm=webp',
    ugcImage:      'https://images.unsplash.com/photo-1493809842364-78817add7ffb?w=900&q=90&fm=webp',
    review: { author: 'Ananya K.', rating: 5, text: 'Perfect for our modern apartment. The flatweave is easy to maintain and the earthy tones tie the whole room together beautifully.', date: 'March 2025' },
  },
  {
    id: 'cp-04',
    name: 'Loom & Lattice',
    carouselImage: 'https://images.unsplash.com/photo-1560440021-33f9b867899d?w=600&q=80&fm=webp',
    studioImage:   'https://images.unsplash.com/photo-1560440021-33f9b867899d?w=900&q=90&fm=webp',
    ugcImage:      'https://images.unsplash.com/photo-1513694203232-719a280e022f?w=900&q=90&fm=webp',
    review: { author: 'Vikram T.', rating: 4, text: 'The geometric pattern is subtle and elegant. Shipping was fast and it came with a great anti-slip pad too.', date: 'March 2025' },
  },
  {
    id: 'cp-05',
    name: 'Dune Hand-Tufted',
    carouselImage: 'https://images.unsplash.com/photo-1567538096630-e0c55bd6374c?w=600&q=80&fm=webp',
    studioImage:   'https://images.unsplash.com/photo-1567538096630-e0c55bd6374c?w=900&q=90&fm=webp',
    ugcImage:      'https://images.unsplash.com/photo-1502005229762-cf1b2da7c5d6?w=900&q=90&fm=webp',
    review: { author: 'Meera J.', rating: 5, text: 'I was nervous ordering a rug online but the quality exceeded expectations. The tufted pile is thick and luxurious.', date: 'February 2025' },
  },
  {
    id: 'cp-06',
    name: 'Coastal Kilim',
    carouselImage: 'https://images.unsplash.com/photo-1600166898405-da9535204843?w=600&q=80&fm=webp',
    studioImage:   'https://images.unsplash.com/photo-1600166898405-da9535204843?w=900&q=90&fm=webp',
    ugcImage:      'https://images.unsplash.com/photo-1560185127-6ed189bf02f4?w=900&q=90&fm=webp',
    review: { author: 'Siddharth R.', rating: 5, text: 'The Kilim pattern is authentic and the colours are vibrant but not garish. Highly recommend for a boho-modern look.', date: 'January 2025' },
  },
]

export const FALLBACK_FEATURED: FeaturedProduct[] = [
  {
    id: 'fp-atlas',
    name: 'Maya',
    malayalamName: 'മായ',
    subtitle: '91.44 × 152.4 cm . Pure imported Yarn',
    price: 8999,
    image: '/maya_topdown_v2.webp',
    photos: ['/maya_organic_v2.webp'],
    secondaryImage: '/maya_organic_v2.webp',
    badge: 'Maya Edition',
    description: 'A masterpiece of traditional craftsmanship, the Atlas Hand-Knotted rug is woven by skilled artisans using time-honoured techniques passed down through generations.',
    material: 'Pure New Zealand Wool',
    dimensions: '200 × 300 cm (6.6 × 9.8 ft)',
    weight: '12.5 kg',
    origin: 'Handcrafted in Rajasthan, India',
    technique: 'Hand-Knotted (120 knots per sq. inch)',
    pileHeight: '12 mm',
    careInstructions: ['Professional dry cleaning recommended', 'Vacuum regularly without beater bar', 'Blot spills immediately with a dry cloth', 'Rotate every 6 months for even wear', 'Avoid direct sunlight to preserve colour'],
    features: ['GoodWeave® certified — no child labour', 'Natural, undyed wool with vegetable-dyed accents', 'Anti-slip backing included', 'Moth and stain resistant treatment', 'Comes with complimentary rug pad'],
    delivery: { estimate: '5–7 business days (Metro cities) · 8–12 business days (Rest of India)', shippingCost: 'Free shipping across India', returnPolicy: '30-day no-questions-asked return policy. Free reverse pickup.' },
    stockCount: 0,
    showPrice: true,
  },
  {
    id: 'fp-ember',
    name: 'Nila',
    malayalamName: 'നിലാ',
    subtitle: '121.92 × 182.88 CM . Sustainable',
    price: 12499,
    image: '/nila_kerala.png',
    photos: [],
    badge: 'Nila Edition',
    description: 'The Ember Flatweave brings a contemporary edge to any room with its clean lines and earthy palette.',
    material: '60% Cotton, 40% Natural Jute',
    dimensions: '160 × 230 cm (5.2 × 7.5 ft)',
    weight: '6.8 kg',
    origin: 'Handwoven in Varanasi, India',
    technique: 'Flatweave (Dhurrie style)',
    pileHeight: '4 mm (Low pile)',
    careInstructions: ['Machine washable on gentle cycle (cold water)', 'Air dry flat — do not tumble dry', 'Vacuum both sides regularly', 'Spot clean with mild detergent', 'Can be dry cleaned if preferred'],
    features: ['Reversible design — two looks in one', 'Eco-friendly natural fibres', 'Hypoallergenic and pet friendly', 'Lightweight and easy to move', 'Non-toxic AZO-free dyes'],
    delivery: { estimate: '3–5 business days (Metro cities) · 6–10 business days (Rest of India)', shippingCost: 'Free shipping across India', returnPolicy: '30-day no-questions-asked return policy. Free reverse pickup.' },
    stockCount: 0,
    showPrice: true,
  },
]

// ─── Fetchers (with fallback) ────────────────────────────────

export async function getCarouselProducts(): Promise<CarouselProduct[]> {
  try {
    const supabase = createAnonServerClient()

    const { data, error } = await supabase
      .from('carousel_products')
      .select('*')
      .eq('is_visible', true)
      .order('sort_order', { ascending: true })

    if (error || !data || data.length === 0) {
      console.warn('Supabase carousel fetch failed or empty, using fallback data')
      return FALLBACK_CAROUSEL
    }

    const result: CarouselProduct[] = data.map((row) => ({
      id: row.id,
      name: row.name,
      carouselImage: row.carousel_image,
      studioImage: row.studio_image,
      ugcImage: row.ugc_image,
      review: {
        author: row.review_author ?? '',
        rating: row.review_rating ?? 5,
        text: row.review_text ?? '',
        date: row.review_date ?? '',
      },
    }))
    return result.length > 0 ? result : FALLBACK_CAROUSEL
  } catch {
    console.warn('Supabase not available, using fallback carousel data')
    return FALLBACK_CAROUSEL
  }
}

export async function getFeaturedProducts(): Promise<FeaturedProduct[]> {
  try {
    const supabase = createAnonServerClient()

    const { data, error } = await supabase
      .from('featured_products')
      .select('*')
      .eq('is_visible', true)
      .order('sort_order', { ascending: true })

    if (error || !data || data.length === 0) {
      console.warn('Supabase featured fetch failed or empty, using fallback data')
      return FALLBACK_FEATURED
    }

    const mapped: FeaturedProduct[] = data.map((row) => ({
      id: row.id,
      name: row.name,
      malayalamName: row.malayalam_name,
      subtitle: row.subtitle ?? '',
      price: row.price,
      image: row.image,
      photos: row.photos || [],
      badge: row.badge || undefined,
      description: row.description ?? '',
      material: row.material ?? '',
      dimensions: row.dimensions ?? '',
      weight: row.weight ?? '',
      origin: row.origin ?? '',
      technique: row.technique ?? '',
      pileHeight: row.pile_height ?? '',
      careInstructions: row.care_instructions ?? [],
      features: row.features ?? [],
      delivery: {
        estimate: row.delivery_estimate ?? '',
        shippingCost: row.delivery_shipping ?? '',
        returnPolicy: row.delivery_return ?? '',
      },
      stockCount: row.stock_count ?? 0,
      isOneOfOne: row.is_one_of_one === true,
      showPrice: row.show_price === true,
      showStock: row.show_stock !== false,
    }))

    // In-stock products always on top
    const sorted = mapped.sort((a, b) => {
      const aInStock = (a.stockCount ?? 0) > 0 ? 1 : 0
      const bInStock = (b.stockCount ?? 0) > 0 ? 1 : 0
      return bInStock - aInStock
    })
    return sorted.length > 0 ? sorted : FALLBACK_FEATURED
  } catch {
    console.warn('Supabase not available, using fallback featured data')
    return FALLBACK_FEATURED
  }
}

export async function getFeaturedProductById(productId: string): Promise<FeaturedProduct | null> {
  try {
    const supabase = createAnonServerClient()

    const { data, error } = await supabase
      .from('featured_products')
      .select('*')
      .eq('id', productId)
      .single()

    if (error || !data) {
      // Try fallback
      return FALLBACK_FEATURED.find(p => p.id === productId) ?? null
    }

    return {
      id: data.id,
      name: data.name,
      malayalamName: data.malayalam_name,
      subtitle: data.subtitle ?? '',
      price: data.price,
      image: data.image,
      photos: data.photos || [],
      badge: data.badge || undefined,
      description: data.description ?? '',
      material: data.material ?? '',
      dimensions: data.dimensions ?? '',
      weight: data.weight ?? '',
      origin: data.origin ?? '',
      technique: data.technique ?? '',
      pileHeight: data.pile_height ?? '',
      careInstructions: data.care_instructions ?? [],
      features: data.features ?? [],
      delivery: {
        estimate: data.delivery_estimate ?? '',
        shippingCost: data.delivery_shipping ?? '',
        returnPolicy: data.delivery_return ?? '',
      },
      stockCount: data.stock_count ?? 0,
      isOneOfOne: data.is_one_of_one === true,
      showPrice: data.show_price === true,
      showStock: data.show_stock !== false,
      isHidden: data.is_visible === false,
    }
  } catch {
    return FALLBACK_FEATURED.find(p => p.id === productId) ?? null
  }
}

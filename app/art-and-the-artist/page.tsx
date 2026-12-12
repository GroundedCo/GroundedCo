import Image from 'next/image'
import { Anek_Malayalam } from 'next/font/google'

import SiteDock from '@/components/SiteDock'
import SubFooter from '@/components/SubFooter'
import WarpThreads from '@/components/WarpThreads'
import { getArtOnDisplay } from '@/data/art-artist'
import { DEFAULT_ART_TEXT, defaultArtisanText } from '@/lib/art-artist'
import { pageMetadata } from '@/lib/seo'

export const metadata = pageMetadata(
  'Art & The Artist — Grounded',
  'Our latest rug, and the hands that brought it into being.',
)

// Condensed Malayalam, to sit beside Anton
const anekMalayalam = Anek_Malayalam({
  subsets: ['malayalam'],
  axes: ['wdth'],
  variable: '--font-anek-ml',
  display: 'swap',
})

// Anton has no Malayalam letters, so those fall through to Anek
const NAME_CLASS =
  '[font-family:var(--font-anton),var(--font-anek-ml),sans-serif] font-stretch-75% uppercase tracking-tight leading-[1.02] text-balance [overflow-wrap:anywhere]'
const MALAYALAM_CLASS = '[font-family:var(--font-anek-ml),sans-serif] font-stretch-75% font-semibold'
const LABEL_CLASS = 'font-sans font-bold text-xs tracking-[0.2em] uppercase'

// Stands in until a photograph of the artisan is added in admin
const HANDS_IMAGE = '/images/wool_process/5_spinning.png'

const YEAR_THREADS = ['bg-cream', 'bg-sage', 'bg-moss']

export default async function ArtAndTheArtistPage() {
  const display = await getArtOnDisplay()
  const carpet = display?.carpet
  const artisan = display?.artisan

  const artisanName = artisan?.name ?? ''
  const severalArtisans = !artisanName || /,|&|\band\b/i.test(artisanName)
  const yearCount = artisan?.years_at_loom ?? 0
  const credit = [
    severalArtisans ? 'Master Weavers' : 'Master Weaver',
    yearCount > 0 ? `${yearCount} ${yearCount === 1 ? 'Year' : 'Years'} at the Loom` : '',
  ].filter(Boolean)

  return (
    <main className={`${anekMalayalam.variable} min-h-screen overflow-x-clip bg-cream`}>
      <SiteDock />

      {/* The loom: title strung on the warp, the rug woven at its foot */}
      <div className="relative bg-forest text-cream">
        <WarpThreads />

        {/* Top padding clears the floating site menu */}
        <header className="relative max-w-6xl mx-auto px-6 md:px-12 pt-28 md:pt-32 pb-16 sm:pb-26">
          <p className={`${LABEL_CLASS} text-sage mb-6 sm:mb-8`}>The Grounded Archive</p>
          <h1 aria-label="Art & The Artist · കലയും കലാകാരനും" className="text-[clamp(4.5rem,20vw,16rem)]">
            <span aria-hidden="true" className="flex items-center gap-[0.12em]">
              <span className="art-rise font-display uppercase tracking-tighter leading-[0.98] whitespace-nowrap">Art &amp;</span>
              <span
                lang="ml"
                className={`${MALAYALAM_CLASS} art-rise text-[0.36em] leading-[1.12] text-sage`}
                style={{ animationDelay: '0.3s' }}
              >
                കലയും
                <br />
                കലാകാരനും
              </span>
            </span>
            <span
              aria-hidden="true"
              className="art-rise block font-display uppercase tracking-tighter leading-[0.98] whitespace-nowrap"
              style={{ animationDelay: '0.15s' }}
            >
              The Artist
            </span>
          </h1>
          <div className="mt-10 sm:mt-14 grid gap-6 md:grid-cols-[1.6fr_1fr] md:gap-16">
            <p className="font-sans text-cream/85 text-lg sm:text-xl leading-[1.7] text-pretty">
              A rug is never merely laid upon a floor; it is composed. Before a piece enters a home as a One of 1,
              5 Homes Edition, or Bespoke work, it lives for weeks under the rhythm, tension, and intuition of its makers.
            </p>
            <p className="font-sans text-sage text-base sm:text-[17px] leading-[1.8] md:self-end">
              Below is our latest craft — and the hands that brought it into being.
            </p>
          </div>
        </header>

        {carpet && (
          <div className="relative max-w-6xl mx-auto px-6 md:px-12">
            <div className="art-loom relative">
              {/* Square corners: the photograph keeps the rug's own silhouette */}
              <div className="art-cloth relative aspect-[4/3] w-full overflow-hidden">
                <Image
                  src={carpet.photo_url}
                  alt={`${carpet.name}, our latest rug`}
                  fill
                  priority
                  sizes="(max-width: 1152px) 100vw, 1056px"
                  className="object-cover"
                />
              </div>
              {/* The shuttle, carrying the weft back and forth along the working edge */}
              <div aria-hidden="true" className="art-weft">
                <svg className="art-shuttle" viewBox="0 0 96 20" fill="none">
                  <path d="M0 10C16 1 30 0 48 0s32 1 48 10c-16 9-30 10-48 10S16 19 0 10Z" fill="#fefae0" />
                  <rect x="28" y="6" width="40" height="8" rx="4" fill="#01472e" />
                  <path d="M34 6v8m5-8v8m5-8v8m5-8v8m5-8v8m5-8v8" stroke="#ccd5ae" strokeWidth="2.5" />
                </svg>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* The Art */}
      {carpet && (
        <section aria-labelledby="the-art" className="max-w-6xl mx-auto px-6 md:px-12">
          <div aria-hidden="true" className="art-fringe" />
          <div className="pt-12 sm:pt-18">
            <h2 id="the-art" className={`${LABEL_CLASS} text-forest/75 mb-4`}>The Art</h2>
            <h3 className={`${NAME_CLASS} text-forest text-[clamp(3.5rem,11vw,9rem)]`}>{carpet.name}</h3>
            <div className="mt-6 grid gap-8 md:mt-10 md:grid-cols-[1fr_1.4fr] md:gap-16">
              <p lang="ml" className={`${MALAYALAM_CLASS} text-4xl sm:text-5xl leading-tight text-forest/75 empty:hidden md:empty:block`}>
                {carpet.name_ml}
              </p>
              <p className="font-sans text-forest/80 text-xl sm:text-2xl leading-[1.6] text-pretty">
                {carpet.description || DEFAULT_ART_TEXT}
              </p>
            </div>
          </div>
        </section>
      )}

      {/* One loose thread, from the rug to the hands that made it */}
      <div aria-hidden="true" className="relative z-10 mx-auto max-w-6xl px-6 md:px-12">
        <svg className="art-thread block w-full overflow-visible" viewBox="0 0 1000 320" fill="none">
          <path
            pathLength={1}
            d="M960 -20C960 90 820 120 690 110S470 20 420 80s30 130 100 100 40-130-60-130S300 160 240 210 180 280 180 330"
          />
        </svg>
      </div>

      {/* The Artisans */}
      <section aria-labelledby="the-artisans" className="relative bg-forest text-cream">
        <div className="max-w-6xl mx-auto grid items-start gap-10 px-6 pb-18 md:grid-cols-[1fr_1.15fr] md:gap-16 md:px-12 md:pb-26">
          {/* Pulled up over the edge, so the thread arrives at the photograph */}
          <div className="relative -mt-2 aspect-[4/5] w-full overflow-hidden bg-forest md:-mt-16">
            <Image
              src={artisan?.photo_url || HANDS_IMAGE}
              alt={artisan?.photo_url ? artisanName : 'Hands working a thick coil of undyed wool'}
              fill
              sizes="(max-width: 768px) 100vw, 480px"
              className="art-drift object-cover"
            />
          </div>
          <div className="min-w-0 md:pt-18">
            <h2 id="the-artisans" className={`${LABEL_CLASS} text-sage mb-4`}>The Artisans</h2>
            <h3 className={`${NAME_CLASS} text-[clamp(3.25rem,7.5vw,6.5rem)]`}>{artisanName || 'The hands behind it'}</h3>
            {artisan?.name_ml && (
              <p lang="ml" className={`${MALAYALAM_CLASS} mt-3 text-3xl sm:text-4xl text-sage`}>{artisan.name_ml}</p>
            )}
            {/* One thread for every year at the loom */}
            {yearCount > 0 && (
              <div aria-hidden="true" className="mt-8 flex h-14 gap-[5px]">
                {Array.from({ length: yearCount }, (_, i) => (
                  <span
                    key={i}
                    className={`art-year w-[3px] shrink rounded-full ${YEAR_THREADS[i % YEAR_THREADS.length]}`}
                    style={{ height: `${78 + ((i * 37) % 23)}%` }}
                  />
                ))}
              </div>
            )}
            <p className="mt-5 font-sans font-bold text-sm text-cream/85">{credit.join(' · ')}</p>
            <p className="mt-8 font-sans text-cream/85 text-xl sm:text-2xl leading-[1.6] text-pretty">
              {artisan?.description || defaultArtisanText(artisanName)}
            </p>
          </div>
        </div>
      </section>

      {/* The same closing line as the Studio */}
      <p className="px-6 py-10 text-center text-balance font-display text-2xl uppercase tracking-tighter text-forest/60 sm:text-3xl">
        Woven from heritage, designed for you.
      </p>

      <SubFooter />
    </main>
  )
}

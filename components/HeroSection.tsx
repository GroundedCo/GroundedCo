import { getImageProps, type StaticImageData } from 'next/image'
import Link from 'next/link'

import { ABOUT_ANCHORS } from '@/lib/about-page'
import groundTall from '@/public/images/hero-ground-tall.webp'
import groundWide from '@/public/images/hero-ground-wide.webp'
import overWide from '@/public/images/hero-over-wide.webp'

import AnimatedTextCycle from './AnimatedTextCycle'
import HeroWeather from './HeroWeather'
import { RevealText } from './RevealText'

const heroAlt =
  'Aerial view of a handwoven felted-wool rug laid on cracked earth in a pasture, with a live-edge wooden table, a woven pouf and a floor cushion with maroon pillows, as sheep graze nearby'

const WORD = 'GROUNDED'
const CYCLE = ['HANDCRAFTED.', 'THOUGHTFULLY DESIGNED.', 'PERFECTLY GROUNDED.']

const NOTHING = 'data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw=='

/**
 * One layer of the scene, picked on viewport *shape* rather than width.
 * `<picture>` means each viewport downloads only its own master; a layer with
 * no tall one costs upright screens nothing.
 */
function Layer({ wide, tall, alt }: { wide: StaticImageData; tall?: StaticImageData; alt: string }) {
  const common = { alt, sizes: '(min-aspect-ratio: 1/1) 100vw, 131vw', quality: 90 }
  const { props: { srcSet: wideSrcSet, alt: imgAlt, ...rest } } = getImageProps({ ...common, src: wide })
  const tallSrcSet = tall ? getImageProps({ ...common, src: tall }).props.srcSet : NOTHING
  return (
    <picture>
      <source media="(min-aspect-ratio: 1/1)" srcSet={wideSrcSet} sizes={common.sizes} />
      <source srcSet={tallSrcSet} sizes={tall && common.sizes} />
      <img {...rest} alt={imgAlt} loading="eager" fetchPriority="high" className="absolute inset-0 h-full w-full max-w-none" />
    </picture>
  )
}

/**
 * On wide screens the wordmark is painted on the pasture: the ground photograph,
 * then the letters, then the ground's own relief multiplied over them, then the
 * rug and sheep cut from the same photograph on top. Every layer shares one
 * stage, sized in globals.css (.hero-stage), so they stay in register.
 *
 * On upright screens the wordmark is the foundation instead: the green base rises
 * into the letters, and the rug lies behind them.
 */
export default function HeroSection({ weather }: { weather: boolean }) {
  return (
    <section className="relative flex h-[calc(100svh+env(safe-area-max-inset-bottom,0px))] min-h-[560px] w-full flex-col overflow-hidden bg-forest font-[family-name:var(--font-hind-siliguri)]">
      {/* The page's heading for search and screen readers; the letters below are its visual form */}
      <h1 className="sr-only">Grounded: handcrafted rugs woven by master artisans</h1>

      <div className="hero-scene relative min-h-0 flex-1 overflow-hidden">
        <div className="hero-stage">
          <Layer wide={groundWide} tall={groundTall} alt={heroAlt} />
          <div className="hero-word" data-snow-word="" aria-hidden="true">
            <RevealText text={WORD} overlayColor="text-maroon" fontSize="text-[length:var(--hero-type)]" />
          </div>
          <div className="hero-word hero-paint" aria-hidden="true">
            {WORD.split('').map((letter, i) => (
              <span key={i} className="font-display text-[length:var(--hero-type)] leading-none tracking-tighter">{letter}</span>
            ))}
          </div>
          <div className="pointer-events-none">
            <Layer wide={overWide} alt="" />
          </div>
        </div>
      </div>

      <div className="relative shrink-0 bg-forest">
        <div className="hero-footing" data-snow-word="" aria-hidden="true">
          <RevealText text={WORD} textColor="text-forest" overlayColor="text-maroon" fontSize="text-[length:var(--hero-type)]" />
        </div>

        {/* The base everything stands on. On phones its foot leaves room for the dock. */}
        <div className="relative px-5 pb-[calc(max(env(safe-area-max-inset-bottom,env(safe-area-inset-bottom,0px)),0.875rem)+5.5rem)] pt-7 text-cream md:px-12 md:py-6 lg:flex lg:items-center lg:justify-between lg:gap-10">
          <div className="animate-fade-in" style={{ animationDelay: '0.1s' }}>
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-[0.14em] sm:text-sm sm:tracking-[0.2em]">
              <span className="whitespace-nowrap text-sage">A HOME</span>
              <AnimatedTextCycle words={CYCLE} className="text-cream" interval={3500} />
            </div>
            <p className="mt-3 md:mt-2 max-w-[46rem] text-balance text-base leading-normal text-cream/90 md:text-lg">
              Bespoke rugs woven to measure in natural fibres by master artisans,
              anchoring a home with quiet permanence.
            </p>
            <HeroWeather expected={weather} making={`/about#${ABOUT_ANCHORS.making}`} />
          </div>

          {/* One button, one quiet link. On phones the button sits on the right, under the thumb */}
          <div className="mt-6 flex shrink-0 animate-fade-in flex-row-reverse items-center justify-between gap-3 md:mt-4 md:flex-row md:justify-start md:gap-8 lg:mt-0" style={{ animationDelay: '0.2s' }}>
            <Link
              href="/consult"
              className="inline-flex h-12 items-center justify-center whitespace-nowrap rounded-full bg-sage px-5 max-[359px]:px-4 text-xs font-bold uppercase tracking-[0.1em] md:h-13 md:px-10 md:text-[0.8125rem] md:tracking-[0.16em] text-forest transition-colors duration-300 hover:bg-cream"
            >
              Speak to us
            </Link>
            <Link
              href="/spatial-partners"
              className="group inline-flex min-h-11 items-center whitespace-nowrap text-[0.6875rem] font-bold uppercase tracking-[0.06em] max-[359px]:tracking-normal text-cream md:text-xs md:tracking-[0.14em]"
            >
              <span className="border-b border-cream/70 pb-1 transition-colors duration-300 group-hover:border-cream">
                Spatial Partner Registry
              </span>
            </Link>
          </div>
        </div>
      </div>
    </section>
  )
}

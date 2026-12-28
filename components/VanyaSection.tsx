import Image from 'next/image'
import Link from 'next/link'
import { Anek_Malayalam } from 'next/font/google'

// Malayalam at its widest, round like the letters are written; well below the fold, so not preloaded
const anekMalayalam = Anek_Malayalam({
  subsets: ['malayalam'],
  axes: ['wdth'],
  display: 'swap',
  preload: false,
})

const MALAYALAM = `${anekMalayalam.className} font-stretch-125% font-medium`
const PLATE_LABEL = 'absolute text-sm font-semibold leading-none sm:text-base'

/** Vanya, the Bharat Edition rug: the banana plant it comes from, drawn as a botanical plate. */
export default function VanyaSection() {
  return (
    <section
      id="vanya"
      data-nav-theme="light"
      aria-labelledby="vanya-heading"
      // The margin leaves room for the story's thread, which is drawn up into the section before it
      className="mb-16 bg-olive px-6 py-14 font-sans text-forest sm:mb-24 md:px-12 md:py-24"
    >
      <div className="mx-auto grid max-w-[1184px] grid-cols-[minmax(0,1fr)] items-center gap-y-8 md:grid-cols-2 md:gap-x-10 lg:gap-x-16">
        <figure className="mx-auto w-full max-w-[560px] border border-forest/25 bg-cream px-4.5 pb-4.5 pt-6 sm:px-9 sm:pb-7.5 sm:pt-10">
          <div className="relative aspect-[960/1010]">
            <Image
              src="/images/vanya/vaazha.svg"
              alt="Ink drawing of a banana plant with its leaves, stem, fruit and flower"
              fill
              unoptimized
            />
            <svg aria-hidden="true" viewBox="0 -10 960 1010" fill="none" className="absolute inset-0 size-full stroke-maroon" strokeWidth={3} strokeLinecap="round">
              <path d="M400 720C300 700 250 760 176 742" />
              <path d="M770 330C830 360 800 440 850 500" />
            </svg>
            <span className={`${PLATE_LABEL} right-[83.5%] top-[73.5%]`}>Stem</span>
            <span className={`${PLATE_LABEL} left-[85.5%] top-[52%]`}>Leaf</span>
          </div>
          <figcaption className="mt-5 flex items-baseline justify-between gap-4 border-t border-forest/30 pt-3.5">
            <span lang="ml" className={`${MALAYALAM} text-[26px] leading-tight sm:text-[34px]`}>വാഴ</span>
            <span className="text-right text-sm lg:text-base">Vaazha, the banana plant</span>
          </figcaption>
        </figure>

        <div>
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-forest/80 sm:text-sm">The Bharat Edition</p>
          <h2 id="vanya-heading">
            <span lang="ml" className={`${MALAYALAM} mt-1 block text-[min(30vw,11rem)] leading-none text-maroon md:text-[7rem] lg:text-[min(13.75vw,11rem)]`}>വാഴ</span>{' '}
            <span className="block font-display text-5xl uppercase leading-[0.97] tracking-tighter lg:text-[4rem]">Now it&rsquo;s Vanya</span>
          </h2>
          <p className="mt-5 max-w-[32rem] text-[17px] leading-[1.65] text-pretty lg:text-[19px]">
            The stem gives the rug its backbone. The leaf gives it dark-and-earth flecks. Sabbai grass and virgin jute hold it all together.
          </p>
          <Link
            href="/vanya"
            className="mt-7 inline-flex h-13 items-center justify-center rounded-full bg-forest px-9 text-xs font-bold uppercase tracking-[0.16em] whitespace-nowrap text-cream transition-colors duration-300 hover:bg-sage hover:text-forest"
          >
            See the Bharat Edition
          </Link>
        </div>
      </div>
    </section>
  )
}

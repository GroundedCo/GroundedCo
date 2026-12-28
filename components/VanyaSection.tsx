import Link from 'next/link'

import { MALAYALAM } from '@/components/vanya/malayalam'

/** Vanya, the Bharat Edition rug, named after the plant it comes from. */
export default function VanyaSection() {
  return (
    <section
      id="vanya"
      data-nav-theme="light"
      aria-labelledby="vanya-heading"
      // The margin leaves room for the story's thread, which is drawn up into the section before it
      className="mb-16 bg-olive px-6 py-14 font-sans text-forest sm:mb-24 md:px-12 md:py-24"
    >
      <div className="mx-auto grid max-w-[1184px] grid-cols-[minmax(0,1fr)] gap-y-5 md:grid-cols-2 md:items-end md:gap-x-10 lg:gap-x-16">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-forest/80 sm:text-sm">The Bharat Edition</p>
          <h2 id="vanya-heading">
            <span lang="ml" className={`${MALAYALAM} mt-1 block text-[min(30vw,11rem)] leading-none text-maroon md:text-[7rem] lg:text-[min(13.75vw,11rem)]`}>വാഴ</span>{' '}
            <span className="block font-display text-5xl uppercase leading-[0.97] tracking-tighter lg:text-[4rem]">Now it&rsquo;s Vanya</span>
          </h2>
        </div>
        <div>
          <p className="max-w-[32rem] text-[17px] leading-[1.65] text-pretty lg:text-[19px]">
            Banana stem gives the rug its backbone. Banana leaf gives it dark-and-earth flecks. Sabbai grass and virgin jute hold it all together.
          </p>
          <Link
            href="/vanya"
            className="mt-7 inline-flex h-13 items-center justify-center rounded-full bg-forest px-9 text-xs font-bold uppercase tracking-[0.16em] whitespace-nowrap text-cream transition-colors duration-300 hover:bg-sage hover:text-forest"
          >
            Meet Vanya
          </Link>
        </div>
      </div>
    </section>
  )
}

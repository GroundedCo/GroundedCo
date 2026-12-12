import Image from 'next/image'
import Link from 'next/link'
import { ABOUT_ANCHORS, isFiveHomes } from '@/lib/about-page'
import type { FeaturedProduct } from '@/data/products'

/** Under the Buy button: what this rug's collection promises, and the part of the About page that explains it. */
export default function HowItsMade({ product }: { product: FeaturedProduct }) {
  // Each claim belongs to one collection, so it only appears on that collection's rugs
  const [claim, anchor] = product.isOneOfOne
    ? ['Hand-tufted, 4000 GSM.', ABOUT_ANCHORS.oneOfOne]
    : isFiveHomes(product.subtitle)
      ? ['Made by hand, zero latex.', ABOUT_ANCHORS.fiveHomes]
      : ['Made by hand.', ABOUT_ANCHORS.making]

  return (
    <Link href={`/about#${anchor}`} className="group mb-8 flex items-center gap-5 border-y border-forest/20 py-5 text-forest">
      <span className="relative size-24 shrink-0 overflow-hidden bg-forest/10 sm:size-26">
        <Image src="/images/wool_process/3_carding.png" alt="" fill sizes="104px" className="object-cover" />
      </span>
      <span>
        <span className="block font-display text-[1.75rem] uppercase leading-none tracking-tighter text-balance sm:text-[1.9rem]">{claim}</span>
        <span className="mt-3.5 inline-block border-b border-forest/50 pb-1 font-sans text-xs font-bold uppercase tracking-[0.16em] transition-colors duration-300 group-hover:border-forest">
          See how it is made
        </span>
      </span>
    </Link>
  )
}

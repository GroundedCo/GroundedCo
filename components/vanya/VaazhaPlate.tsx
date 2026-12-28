import Image from 'next/image'

import { MALAYALAM } from './malayalam'
import { VAAZHA } from '@/lib/vanya-doc'

const LABEL = 'absolute text-sm font-semibold leading-none sm:text-base'

/** The banana plant Vanya comes from, drawn as a botanical plate. */
export default function VaazhaPlate({ preload = false }: { preload?: boolean }) {
  return (
    <figure className="mx-auto w-full max-w-[560px] border border-forest/25 bg-cream px-4.5 pb-4.5 pt-6 sm:px-9 sm:pb-7.5 sm:pt-10">
      <div className="relative aspect-[960/1010]">
        <Image src={VAAZHA} alt="Ink drawing of a banana plant with its leaves, stem, fruit and flower" fill unoptimized preload={preload} />
        <svg aria-hidden="true" viewBox="0 -10 960 1010" fill="none" className="absolute inset-0 size-full stroke-maroon" strokeWidth={3} strokeLinecap="round">
          <path d="M400 720C300 700 250 760 176 742" />
          <path d="M770 330C830 360 800 440 850 500" />
        </svg>
        <span className={`${LABEL} right-[83.5%] top-[73.5%]`}>Stem</span>
        <span className={`${LABEL} left-[85.5%] top-[52%]`}>Leaf</span>
      </div>
      <figcaption className="mt-5 flex items-baseline justify-between gap-4 border-t border-forest/30 pt-3.5">
        <span lang="ml" className={`${MALAYALAM} text-[26px] leading-tight sm:text-[34px]`}>വാഴ</span>
        <span className="text-right text-sm lg:text-base">Vaazha, the banana plant</span>
      </figcaption>
    </figure>
  )
}

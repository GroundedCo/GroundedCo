'use client'

import Image from 'next/image'
import { useState } from 'react'

import type { StudioColor } from '@/lib/studio/shared'

const LOOP = '/images/wool-loop.webp'
// Our Prana rug, close up
const CLOSE_UP =
  'https://grounded-api.app.vazhemadom.com/storage/v1/object/public/product-images/featured/1795766963086-n88k7cdutld.jpeg'

/** The yarn palette as a sample board: pick a shade and the close-up of the wool takes it. */
export default function YarnLibrary({ colours }: { colours: StudioColor[] }) {
  const [picked, setPicked] = useState(() => Math.max(0, colours.findIndex((c) => c.name === 'Terracotta')))
  const [src, setSrc] = useState(CLOSE_UP)
  const colour = colours[picked]

  return (
    <section aria-labelledby="dossier" className="bg-forest text-cream selection:bg-sage selection:text-forest">
      <div className="grid lg:grid-cols-2">
        <div className="relative isolate aspect-[4/3] overflow-hidden bg-wool-white lg:aspect-auto lg:min-h-[46rem]">
          <Image
            src={src}
            alt={`Looped wool pile, close up, shown in ${colour.name}`}
            fill
            sizes="(max-width: 1023px) 160vw, 100vw"
            onError={() => setSrc(LOOP)}
            className="origin-top-left scale-[1.9] object-cover object-left-top brightness-110 grayscale"
          />
          <div
            aria-hidden="true"
            className="absolute inset-0 mix-blend-multiply transition-colors duration-700 ease-out"
            style={{ backgroundColor: colour.hex }}
          />
        </div>

        <div className="mx-auto w-full max-w-2xl px-6 py-16 md:px-12 lg:mx-0 lg:self-center lg:py-22 lg:pl-16 xl:pl-24">
          <h2 id="dossier" className="font-display text-[clamp(2.5rem,4.4vw,4rem)] uppercase leading-[0.98] tracking-tighter text-balance">
            Samples for your library.
          </h2>
          <p className="mt-5 max-w-[32rem] text-[17px] leading-[1.7] text-cream/85 text-pretty">
            Partners receive material dossiers: swatch kits in 4000 GSM NZ wool and Zero Latex, for your studio shelves and client presentations. Start with the yarns on screen.
          </p>

          <div role="radiogroup" aria-label="Yarn colours" className="mt-9 grid grid-cols-5 gap-2 sm:grid-cols-7 lg:grid-cols-5 xl:grid-cols-7">
            {colours.map((c, i) => (
              <label
                key={c.id}
                title={c.name}
                className="relative block aspect-square cursor-pointer bg-cover outline-offset-2 outline-cream hover:outline-1 has-checked:outline-2 has-focus-visible:outline-3"
                style={{ backgroundColor: c.hex, backgroundImage: `url(${LOOP})`, backgroundBlendMode: 'multiply' }}
              >
                <input type="radio" name="yarn" aria-label={c.name} checked={picked === i} onChange={() => setPicked(i)} className="sr-only" />
              </label>
            ))}
          </div>

          <div aria-live="polite" className="mt-6 flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1 border-t border-cream/25 pt-5">
            <p className="font-display text-3xl uppercase tracking-tighter">{colour.name}</p>
            <p className="text-base text-cream/85 tabular-nums">
              C {colour.c} &ensp;M {colour.m} &ensp;Y {colour.y} &ensp;K {colour.k}
              {colour.yarn_code && <>&ensp; Yarn {colour.yarn_code}</>}
            </p>
          </div>
          <p className="mt-3 text-sm text-cream/75">Shown on screen, shades are a guide. The swatch is the reference.</p>
        </div>
      </div>
    </section>
  )
}

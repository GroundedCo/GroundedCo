'use client'

import { useEffect, useMemo, useRef } from 'react'

import { COLOURING_NAMES, colouringFills, readyPictures } from '@/lib/studio/colourway'
import { DEFAULT_OUTLINE, type StudioTemplate } from '@/lib/studio/shared'
import { designMarkup, type ParsedTemplate } from '@/lib/studio/template'

/**
 * Our own six colourings of the pattern being coloured, each shown on the
 * pattern itself. Picking one fills the whole design, ready to be changed.
 */
export default function GroundedPalettes({ template, parsed, fills, outline, onPick }: {
  template: StudioTemplate
  parsed: ParsedTemplate
  fills: Record<string, string>
  outline: string
  onPick: (fills: Record<string, string>) => void
}) {
  const palettes = useMemo(() => {
    const ready = readyPictures(template)
    return COLOURING_NAMES.map((name, way) => {
      const colours = colouringFills(template, parsed, way)
      const picture = ready?.small(way)
        ?? `data:image/svg+xml;charset=utf-8,${encodeURIComponent(designMarkup(parsed, colours, DEFAULT_OUTLINE))}`
      return { name, colours, picture }
    })
  }, [template, parsed])

  const current = outline === DEFAULT_OUTLINE
    ? palettes.findIndex(p => parsed.regions.every(r => fills[r.id] === p.colours[r.id]))
    : -1

  // Where the row scrolls, keep the chosen palette in sight
  const row = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const el = row.current
    const chosen = el?.children[current] as HTMLElement | undefined
    if (el && chosen) el.scrollTo({ left: chosen.offsetLeft - el.offsetLeft - (el.clientWidth - chosen.offsetWidth) / 2, behavior: 'smooth' })
  }, [current])

  return (
    <section aria-labelledby="grounded-palettes" className="mt-8">
      <h3 id="grounded-palettes" className="font-display text-2xl uppercase leading-none tracking-tighter text-forest">Grounded palettes</h3>
      <p className="mt-2 font-sans text-sm leading-relaxed text-forest/75">Start from one of our own colourings, then change any part you like.</p>
      {/* On phones the row runs off the edge, so it reads as one to swipe */}
      <div ref={row} className="-mx-6 mt-2 grid auto-cols-[5rem] grid-flow-col gap-3 overflow-x-auto px-6 py-2 [scrollbar-width:none] sm:mx-0 sm:auto-cols-auto sm:grid-flow-row sm:grid-cols-6 sm:gap-4 sm:px-0 lg:max-w-3xl">
        {palettes.map((p, i) => (
          <button
            key={p.name}
            type="button"
            aria-pressed={i === current}
            onClick={() => onPick(p.colours)}
            className="group flex flex-col items-center gap-2.5 text-center"
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={p.picture}
              alt=""
              className={`aspect-[5/6] w-full object-cover outline-2 outline-offset-4 transition-[outline-color] duration-300 ${
                i === current ? 'outline-forest' : 'outline-transparent group-hover:outline-forest/35'
              }`}
            />
            <span className={`whitespace-nowrap font-sans text-xs tracking-tight ${i === current ? 'font-bold text-forest' : 'font-semibold text-forest/75'}`}>{p.name}</span>
          </button>
        ))}
      </div>
    </section>
  )
}

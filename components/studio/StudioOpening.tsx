'use client'

import Image from 'next/image'
import { useEffect, useState, type CSSProperties } from 'react'

import { RevealText } from '@/components/RevealText'
import LivingRug, { loadPicture, rugView, type RugView } from '@/components/studio/LivingRug'
import ThreadStepper, { type Step } from '@/components/ui/thread-stepper'
import { COLOURINGS, readyPictures } from '@/lib/studio/colourway'
import type { StudioTemplate } from '@/lib/studio/shared'
import loomRug from '@/public/images/loom-rug.webp'
import ground from '@/public/images/studio-ground.webp'
import sheep from '@/public/images/studio-sheep.webp'

interface Card { src: string; small: string; ratio: number }

/** A still picture of every pattern, for the thumbnails and the list. Admin-added ones are coloured here. */
function useCards(templates: StudioTemplate[]) {
  const [made, setMade] = useState<Record<string, Card>>({})
  useEffect(() => {
    let gone = false
    for (const t of templates) {
      if (readyPictures(t)) continue
      rugView(t, 0)
        .then(({ src, ratio }) => { if (!gone) setMade(m => ({ ...m, [t.id]: { src, small: src, ratio } })) })
        .catch(() => { /* the pattern keeps showing as a line drawing */ })
    }
    return () => { gone = true }
  }, [templates])
  return (t: StudioTemplate): Card => {
    const ready = readyPictures(t)
    return ready ? { src: ready.src(0), small: ready.small(0), ratio: ready.ratio } : made[t.id] ?? { src: t.svg_url, small: t.svg_url, ratio: 2 / 3 }
  }
}

const detail = (regions: number) => (regions > 300 ? 'Intricate' : regions > 100 ? 'Detailed' : 'Bold & simple')

/** The letters' closing sweep is cream on cream, so no second colour passes over them. */
const Word = ({ children }: { children: string }) => (
  <RevealText text={children} fontSize="text-[length:1em]" overlayColor="text-cream" />
)

/** Rugs are plain files with their own small size, so the optimiser has nothing to add. */
function RugPicture({ src, className }: { src: string; className: string }) {
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={src} alt="" loading="lazy" className={className} />
}

const button = 'inline-flex h-12 shrink-0 items-center justify-center whitespace-nowrap rounded-full px-5 text-xs font-bold uppercase tracking-[0.1em] transition-colors duration-300 max-[359px]:px-4 md:h-13 md:px-9 md:text-[0.8125rem] md:tracking-[0.14em]'

/**
 * The Studio's first screen. The headline is laid on the home page's pasture
 * and the chosen pattern lies under it as a finished rug that keeps changing
 * colour, on its side on wide screens. Placement is in globals.css under "Studio opening".
 */
export default function StudioOpening({ templates, steps, initialId, firstWay, onStart, onPhoto }: {
  templates: StudioTemplate[]
  steps: Step[]
  initialId?: string
  /** The colouring to open on, chosen afresh for each visit. */
  firstWay: number
  /** Begin colouring a pattern, from the colouring it is showing. */
  onStart: (t: StudioTemplate, way: number) => void
  onPhoto: () => void
}) {
  const cardOf = useCards(templates)
  const [picked, setPicked] = useState(() => templates.find(t => t.id === initialId) ?? templates[0])
  // The colouring each pattern is showing. They start apart, so choosing another pattern changes the colours too.
  const [ways, setWays] = useState<Record<string, number>>(() =>
    Object.fromEntries(templates.map((t, i) => [t.id, (firstWay + i * 2) % COLOURINGS])))
  // What lies on the grass: a new rug unrolls over the one before it, once its picture has arrived
  const [laid, setLaid] = useState<{ rug: StudioTemplate; view: RugView; under: RugView | null }>(() => {
    const ready = readyPictures(picked)
    const way = ways[picked.id]
    return { rug: picked, view: { way, src: ready?.src(way) ?? picked.svg_url, ratio: ready?.ratio ?? 2 / 3 }, under: null }
  })

  const way = ways[picked.id]
  const waiting = laid.rug.id !== picked.id || laid.view.src === picked.svg_url
  useEffect(() => {
    if (!waiting) return
    let late = false
    rugView(picked, way)
      .then(async view => {
        await loadPicture(view.src)
        if (!late) setLaid(l => ({ rug: picked, view, under: l.view }))
      })
      .catch(() => { /* keep the rug that is there */ })
    return () => { late = true }
  }, [waiting, picked, way])

  return (
    <>
      <section
        aria-label="Choose a pattern"
        className="relative flex h-[calc(100svh+env(safe-area-max-inset-bottom,0px))] min-h-[540px] w-full flex-col overflow-hidden bg-forest font-[family-name:var(--font-hind-siliguri)]"
      >
        <div className="studio-scene relative min-h-0 flex-1 overflow-hidden">
          <div className="studio-stage">
            <Image src={ground} alt="" priority quality={90} sizes="(min-aspect-ratio: 6/5) 100vw, 228vw" className="studio-ground" />
            <div className="studio-title" aria-hidden="true">
              <span><Word>GROUNDED</Word><Word>IN</Word></span>
              <span><Word>YOUR</Word><Word>VISION.</Word></span>
            </div>
            <div className="studio-rugs">
              {laid.under && (
                <div className="studio-rug studio-rug-old" style={{ '--ratio': laid.under.ratio } as CSSProperties}>
                  <RugPicture src={laid.under.src} className="" />
                </div>
              )}
              <LivingRug
                key={laid.view.src === laid.rug.svg_url ? 'drawing' : laid.rug.id}
                template={laid.rug}
                view={laid.view}
                onTurn={w => setWays(all => ({ ...all, [laid.rug.id]: w }))}
                onSettled={view => setLaid(l => ({ ...l, view }))}
                onLaid={() => setLaid(l => ({ ...l, under: null }))}
              />
            </div>
            <Image src={sheep} alt="" sizes="100vw" className="studio-ground studio-sheep" />
          </div>
        </div>

        {/* The base: pick a pattern, then start. On phones its foot leaves room for the dock. */}
        <div className="relative shrink-0 bg-forest px-5 pb-[calc(max(env(safe-area-max-inset-bottom,env(safe-area-inset-bottom,0px)),0.875rem)+env(safe-area-max-inset-bottom,0px)+5.25rem)] pt-5 text-cream md:px-12 md:py-6 lg:flex lg:items-center lg:justify-between lg:gap-6 xl:gap-10">
          <div className="-m-2 grid auto-cols-[calc((100%-2.25rem)/4)] grid-flow-col gap-3 overflow-x-auto p-2 [scrollbar-width:none] md:auto-cols-[6.5rem] md:justify-start md:gap-4" role="group" aria-label="Patterns">
            {templates.map(t => (
              <button
                key={t.id}
                type="button"
                aria-pressed={t.id === picked.id}
                onClick={() => setPicked(t)}
                className="group flex flex-col items-center gap-2.5 text-center md:items-start md:text-left"
              >
                <RugPicture
                  src={cardOf(t).small}
                  className={`h-[5.75rem] w-full object-cover outline-2 outline-offset-4 transition-[outline-color] duration-300 [@media(max-height:700px)]:h-16 md:h-[5.5rem] md:w-[3.9rem] ${
                    t.id === picked.id ? 'outline-cream' : 'outline-transparent group-hover:outline-cream/40'
                  }`}
                />
                <span className={`text-[0.6875rem] font-semibold leading-tight tracking-tight max-[379px]:w-14 min-[380px]:whitespace-nowrap md:text-[0.8125rem] md:tracking-normal ${t.id === picked.id ? 'text-cream' : 'text-cream/80'}`}>{t.name}</span>
              </button>
            ))}
          </div>

          <div className="mt-4 shrink-0 md:mt-6 lg:mt-0">
            <p className="hidden max-w-xs text-balance text-base leading-snug text-cream/90 lg:mb-4 lg:block xl:max-w-none">Pick a pattern and it lies down on the ground above. Or bring your own.</p>
            <div className="flex flex-row-reverse items-center justify-between gap-3 md:flex-row md:justify-start md:gap-8">
              <button type="button" onClick={() => onStart(picked, ways[picked.id])} className={`${button} bg-sage text-forest hover:bg-cream`}>Start colouring</button>
              <button type="button" onClick={onPhoto} className="group inline-flex min-h-11 items-center whitespace-nowrap text-sm font-semibold text-cream md:text-base">
                <span className="border-b border-cream/70 pb-0.5 transition-colors duration-300 group-hover:border-cream">Upload a photo</span>
              </button>
            </div>
          </div>
        </div>
      </section>

      <div className="mx-auto max-w-7xl px-5 pb-24 pt-14 font-[family-name:var(--font-hind-siliguri)] text-forest md:px-12 md:pb-32 md:pt-24">
        <p className="max-w-3xl text-pretty text-lg leading-relaxed text-forest/90 md:text-2xl md:leading-normal">
          Meaningful spaces are built on pieces that carry intention. You bring the spark and the form; our studio brings earth-born yarns, the loom, and the patience to ground your manifestation into physical reality. One strand at a time.
        </p>
        {/* Wrapped, because the stepper's own styles reset its margins */}
        <div className="mt-12 max-w-4xl md:mt-20">
          <ThreadStepper steps={steps} current={0} />
        </div>

        <section aria-labelledby="studio-choose" className="mt-16 md:mt-28">
          <h2 id="studio-choose" className="max-w-3xl text-balance font-display text-4xl uppercase leading-[0.95] tracking-tighter sm:text-5xl md:text-6xl">Bring your own rug, or begin with ours</h2>
          <p className="mt-4 max-w-xl text-base leading-relaxed text-forest/80">
            Trace the pattern of a rug you already love, or start from one of our foundations. Either way, you colour it in our yarns.
          </p>

          <div className="-mx-5 mt-10 grid items-center gap-8 bg-forest px-5 py-10 text-cream md:mx-0 md:mt-14 md:grid-cols-2 md:gap-12 md:p-12 lg:p-16">
            <div>
              <h3 className="font-display text-3xl uppercase leading-[0.95] tracking-tighter md:text-5xl">Use a photo of your rug</h3>
              <p className="mt-4 max-w-md text-base leading-relaxed text-cream/90">
                Upload a picture, mark its four corners, and we turn the pattern into shapes you can recolour.
              </p>
              <button type="button" onClick={onPhoto} className={`${button} mt-7 bg-sage text-forest hover:bg-cream`}>Upload a photo</button>
            </div>
            {/* A woven rug becoming its outline: what the photo option does, at a glance */}
            <div className="order-first flex items-center gap-4 md:order-none md:justify-end md:gap-7" aria-hidden="true">
              <Image src={loomRug} alt="" sizes="(min-width: 768px) 220px, 38vw" className="w-[38%] max-w-[13.5rem]" />
              <svg viewBox="0 0 56 20" fill="none" stroke="currentColor" strokeWidth="1.75" className="w-9 shrink-0 md:w-14"><path d="M0 10h53M45 2.5 53 10l-8 7.500" /></svg>
              <RugPicture src="/studio/templates/ornate-oval.svg" className="w-[38%] max-w-[13.5rem]" />
            </div>
          </div>

          <h3 className="mt-16 font-display text-3xl uppercase leading-[0.95] tracking-tighter md:mt-24 md:text-5xl">Or pick one of our {templates.length} patterns</h3>
          {/* Side by side, each rug is as wide as its own shape asks, so a row of them shares one height */}
          <ul className="mt-8 grid gap-7 [--rug-height:26rem] [--rug-max:46rem] sm:flex sm:flex-wrap sm:gap-x-8 sm:gap-y-14 md:mt-12 md:[--rug-height:28rem] lg:[--rug-height:19rem] lg:[--rug-max:27rem]">
            {templates.map(t => (
              <li
                key={t.id}
                style={{ '--ratio': cardOf(t).ratio } as CSSProperties}
                className="min-w-0 sm:max-w-[calc(var(--ratio)*var(--rug-max))] sm:flex-[var(--ratio)_1_calc(var(--ratio)*var(--rug-height))]"
              >
                <button type="button" onClick={() => onStart(t, 0)} className="group flex w-full items-center gap-5 text-left sm:block">
                  <span className="block w-24 shrink-0 sm:w-full">
                    <RugPicture src={cardOf(t).src} className="block aspect-[var(--ratio)] w-full outline-2 outline-offset-4 outline-transparent transition-[outline-color] duration-300 group-hover:outline-forest/40" />
                  </span>
                  <span className="block sm:mt-5">
                    <span className="block font-display text-2xl uppercase leading-none tracking-tighter">{t.name}</span>
                    {t.description && <span className="mt-2 block text-[0.9375rem] leading-snug text-forest/80">{t.description}</span>}
                    <span className="mt-2.5 block text-sm font-semibold">
                      {detail(t.region_count)} · <span className="border-b border-forest/40 pb-px transition-colors duration-300 group-hover:border-forest">Select foundation</span>
                    </span>
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </>
  )
}

'use client'

import { useEffect, useRef, type CSSProperties } from 'react'

import { COLOURINGS, colouringFills, readyPictures } from '@/lib/studio/colourway'
import { createDye } from '@/lib/studio/dye'
import { DEFAULT_OUTLINE, type StudioTemplate } from '@/lib/studio/shared'
import { designMarkup, loadTemplate, markupToPng } from '@/lib/studio/template'

/** A rug picture as it lies: which colouring, where the file is, and its width over height. */
export interface RugView { way: number; src: string; ratio: number }

const made = new Map<string, Promise<RugView>>()

/** The picture of a pattern in one colouring. Admin-added patterns are coloured here, once each. */
export function rugView(t: StudioTemplate, way: number): Promise<RugView> {
  const ready = readyPictures(t)
  if (ready) return Promise.resolve({ way, src: ready.src(way), ratio: ready.ratio })
  const key = `${t.svg_url}#${way}`
  let pending = made.get(key)
  if (!pending) {
    pending = loadTemplate(t.svg_url).then(async tpl => {
      const png = await markupToPng(designMarkup(tpl, colouringFills(t, tpl, way), DEFAULT_OUTLINE, { rug: true }), 1000)
      return { way, src: URL.createObjectURL(png), ratio: tpl.width / tpl.height }
    })
    pending.catch(() => made.delete(key))
    made.set(key, pending)
  }
  return pending
}

/** A picture loaded and ready to paint. */
export async function loadPicture(src: string) {
  const img = new Image()
  img.src = src
  await img.decode()
  return img
}

const HOLD = 2600 // how long a finished colouring is left to be looked at
const RISE = 6500 // how long the next one takes to climb the rug

/**
 * The chosen rug on the grass. While it is in view its colours keep changing,
 * each new colouring rising through the last. It keeps still for anyone who
 * asks for less motion or less data.
 */
export default function LivingRug({ template, view, onTurn, onSettled, onLaid }: {
  template: StudioTemplate
  view: RugView
  /** A new colouring now covers more of the rug than the old one. */
  onTurn: (way: number) => void
  /** The new colouring covers it all. */
  onSettled: (view: RugView) => void
  /** The rug has finished unrolling. */
  onLaid: () => void
}) {
  const rug = useRef<HTMLDivElement>(null)
  const picture = useRef<HTMLImageElement>(null)
  const start = useRef(view.way)
  const tell = useRef({ onTurn, onSettled })
  useEffect(() => { tell.current = { onTurn, onSettled } })

  useEffect(() => {
    const el = rug.current
    const img = picture.current
    const saveData = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData
    if (!el || !img || saveData || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return

    let gone = false
    let seen = false
    let wake: (() => void) | null = null
    const watch = new IntersectionObserver(([entry]) => {
      seen = entry.isIntersecting
      if (seen) wake?.()
    })
    watch.observe(el)

    const dye = createDye()
    dye.element.setAttribute('aria-hidden', 'true')
    el.appendChild(dye.element)

    const live = async () => {
      let way = start.current
      for (;;) {
        const next = (way + 1) % COLOURINGS
        const rested = new Promise(r => setTimeout(r, HOLD))
        const coming = await rugView(template, next)
        const loaded = await loadPicture(coming.src)
        await rested
        if (!seen && !gone) await new Promise<void>(r => { wake = r })
        if (gone) return

        const box = el.getBoundingClientRect()
        const fold = el.closest('.studio-scene')?.getBoundingClientRect().bottom ?? box.bottom
        const done = await dye.fill(loaded, {
          turned: window.matchMedia('(min-aspect-ratio: 6/5)').matches,
          hidden: Math.min(0.8, Math.max(0, (box.bottom - fold) / box.height)),
          duration: RISE,
          onHalf: () => tell.current.onTurn(next),
        })
        if (!done || gone) return

        // Swap the picture underneath before lifting the dye away, so nothing flickers
        const caughtUp = new Promise<void>(r => img.addEventListener('load', () => r(), { once: true }))
        tell.current.onSettled(coming)
        await caughtUp
        await img.decode().catch(() => {})
        await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)))
        if (gone) return
        dye.clear()
        way = next
      }
    }
    live().catch(() => { /* a picture failed to load: the rug stays as it is */ })

    return () => {
      gone = true
      wake?.()
      watch.disconnect()
      dye.destroy()
    }
  }, [template])

  return (
    <div ref={rug} className="studio-rug studio-rug-new" style={{ '--ratio': view.ratio } as CSSProperties} onAnimationEnd={onLaid}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img ref={picture} src={view.src} alt={`${template.name} as a finished rug, lying on the grass`} decoding="sync" />
    </div>
  )
}

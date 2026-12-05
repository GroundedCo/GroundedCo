'use client'

import { useState, useCallback, useEffect, useMemo, useRef } from 'react'
import Image from 'next/image'
import type { CarouselProduct } from '@/data/products'
import ProductModal from './ProductModal'
import { MagneticText } from './MagneticText'

/**
 * Real Homes: an album that shows two homes at a time.
 *
 * - Every CYCLE_MS the next pair settles in (fade + slight upward drift, the
 *   second card trailing the first), looping from the last pair to the first.
 *   The motion itself lives in globals.css (.album-card), transform/opacity only.
 * - Hold a finger or the mouse on the album and it stays on the current pair;
 *   let go and it carries on. A quick tap (no drag, no hold) opens that home.
 * - It also waits while a mouse rests on it, a card has keyboard focus, a home
 *   is open, or the album is off screen / the tab is hidden.
 * - Only the current pair is visible and reachable; the rest are hidden and inert.
 */

const CYCLE_MS = 4500 // each pair on screen, transition included
const MIN_AFTER_RELEASE_MS = 1500 // after a hold, never jump straight away
const HOLD_MS = 350 // a press longer than this is a hold, not a tap
const TAP_SLOP = 10 // px a finger may wander and still count as a tap
const STAGGER_MS = 130 // second card trails the first

type PauseReason = 'held' | 'hover' | 'focus' | 'offscreen' | 'hidden' | 'modal'

function AlbumCard({
  product,
  onOpen,
  delay,
  active,
}: {
  product: CarouselProduct
  onOpen: (p: CarouselProduct) => void
  delay: number
  active: boolean
}) {
  return (
    <div
      className="album-card relative aspect-[3/4] md:aspect-[4/5]"
      data-active={active ? '' : undefined}
      style={{ '--album-delay': `${delay}ms` } as React.CSSProperties}
    >
      <button
        type="button"
        onClick={() => onOpen(product)}
        className="group absolute inset-0 cursor-pointer select-none overflow-hidden rounded-[1.5rem] md:rounded-[2.5rem] shadow-2xl focus:outline-none focus-visible:ring-4 focus-visible:ring-forest focus-visible:ring-offset-4 focus-visible:ring-offset-cream [-webkit-touch-callout:none]"
        aria-label={`View ${product.name}`}
      >
        <Image
          src={product.carouselImage}
          alt={product.name}
          fill
          draggable={false}
          sizes="(max-width: 768px) 50vw, 384px"
          className="pointer-events-none object-cover transition-transform duration-700 md:group-hover:scale-[1.03]"
        />

        {/* Faint woven grid, purely decorative */}
        <div aria-hidden="true" className="album-weave pointer-events-none absolute inset-0" />

        {/* Name: desktop hover and keyboard focus */}
        <div className="absolute inset-0 flex items-end bg-maroon/80 p-4 md:p-6 text-left opacity-0 transition-opacity duration-300 group-focus-visible:opacity-100 md:group-hover:opacity-100">
          <div>
            <p className="font-sans font-bold text-sage text-xs tracking-[0.2em] uppercase mb-1">Tap to explore</p>
            <h3 className="font-display text-cream text-2xl md:text-4xl uppercase tracking-tighter leading-none">
              {product.name}
            </h3>
          </div>
        </div>
      </button>
    </div>
  )
}

interface InfiniteCarouselProps {
  products?: CarouselProduct[]
}

export default function InfiniteCarousel({ products = [] }: InfiniteCarouselProps) {
  const safeProducts = useMemo(
    () => (Array.isArray(products) && products.length > 0 ? products : []),
    [products],
  )
  const [selected, setSelected] = useState<CarouselProduct | null>(null)
  const [active, setActive] = useState(0)

  // Pairs of homes; an odd last pair borrows the first home so every pair is full
  const groups = useMemo(() => {
    const n = safeProducts.length
    if (n <= 2) return n ? [safeProducts] : []
    const out: CarouselProduct[][] = []
    for (let i = 0; i < n; i += 2) out.push([safeProducts[i], safeProducts[(i + 1) % n]])
    return out
  }, [safeProducts])
  const groupCount = groups.length

  const albumRef = useRef<HTMLDivElement>(null)

  // --- the timer ---------------------------------------------------------------
  const paused = useRef<Record<PauseReason, boolean>>({
    held: false,
    hover: false,
    focus: false,
    offscreen: true, // until the observer says otherwise
    hidden: false,
    modal: false,
  })
  const timer = useRef(0)
  const remaining = useRef(CYCLE_MS)
  const startedAt = useRef(0)
  const sync = useRef<() => void>(() => {})

  useEffect(() => {
    sync.current = () => {
      if (groupCount < 2) return
      const isPaused = Object.values(paused.current).some(Boolean)
      if (isPaused) {
        if (timer.current) {
          clearTimeout(timer.current)
          timer.current = 0
          remaining.current -= performance.now() - startedAt.current
        }
        return
      }
      if (timer.current) return
      startedAt.current = performance.now()
      timer.current = window.setTimeout(() => {
        timer.current = 0
        remaining.current = CYCLE_MS
        setActive((a) => (a + 1) % groupCount)
        sync.current()
      }, Math.max(remaining.current, 0))
    }
    sync.current()
    return () => {
      clearTimeout(timer.current)
      timer.current = 0
    }
  }, [groupCount])

  const setPaused = useCallback((reason: PauseReason, value: boolean) => {
    if (paused.current[reason] === value) return
    paused.current[reason] = value
    sync.current()
  }, [])

  // Off screen or in a background tab: wait
  useEffect(() => {
    const el = albumRef.current
    if (!el) return
    const io = new IntersectionObserver(([e]) => setPaused('offscreen', !e.isIntersecting))
    io.observe(el)
    const onVis = () => setPaused('hidden', document.hidden)
    document.addEventListener('visibilitychange', onVis)
    return () => {
      io.disconnect()
      document.removeEventListener('visibilitychange', onVis)
    }
  }, [setPaused])

  useEffect(() => setPaused('modal', selected !== null), [selected, setPaused])

  // --- hold to pause, tap to explore -------------------------------------------
  const press = useRef<{ id: number; x: number; y: number; t: number; moved: boolean } | null>(null)
  const suppressClick = useRef(false)

  const onPointerDown = (e: React.PointerEvent) => {
    if (e.pointerType === 'mouse' && e.button !== 0) return
    press.current = { id: e.pointerId, x: e.clientX, y: e.clientY, t: e.timeStamp, moved: false }
    suppressClick.current = false
    setPaused('held', true)
  }
  const onPointerMove = (e: React.PointerEvent) => {
    const p = press.current
    if (!p || p.id !== e.pointerId || p.moved) return
    if (Math.hypot(e.clientX - p.x, e.clientY - p.y) > TAP_SLOP) p.moved = true
  }
  const release = (e: React.PointerEvent, cancelled: boolean) => {
    const p = press.current
    if (!p || p.id !== e.pointerId) return
    press.current = null
    // A hold or a drag must not open the home it ended on
    if (!cancelled && (p.moved || e.timeStamp - p.t > HOLD_MS)) suppressClick.current = true
    remaining.current = Math.max(remaining.current, MIN_AFTER_RELEASE_MS)
    setPaused('held', false)
  }
  const onClickCapture = (e: React.MouseEvent) => {
    if (!suppressClick.current) return
    suppressClick.current = false
    e.preventDefault()
    e.stopPropagation()
  }

  const handleOpen = useCallback((product: CarouselProduct) => setSelected(product), [])

  if (groupCount === 0) return null

  return (
    <section id="collection" data-nav-theme="light" className="py-16 sm:py-24 bg-cream overflow-hidden">
      {/* Section heading */}
      <div className="px-6 md:px-16 mb-8 sm:mb-12">
        <p className="font-sans font-bold text-forest/75 text-xs tracking-[0.2em] uppercase mb-3 text-center md:text-left">Woven Into Real Life</p>
        <div className="flex justify-center md:justify-start">
          <MagneticText text="Real Homes" hoverText="Real Homes" className="mix-blend-multiply opacity-90" />
        </div>
      </div>

      <div
        ref={albumRef}
        role="region"
        aria-roledescription="carousel"
        aria-label="Real homes with Grounded rugs"
        // pan-y: a vertical swipe that starts on the album still scrolls the page
        className="mx-auto grid max-w-3xl touch-pan-y px-6 py-2"
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={(e) => release(e, false)}
        onPointerCancel={(e) => release(e, true)}
        onPointerEnter={(e) => e.pointerType === 'mouse' && setPaused('hover', true)}
        onPointerLeave={(e) => e.pointerType === 'mouse' && setPaused('hover', false)}
        onClickCapture={onClickCapture}
        // A long press is a hold: no save-image menu popping up over the photo
        onContextMenu={(e) => (e.nativeEvent as PointerEvent).pointerType === 'touch' && e.preventDefault()}
        // Only keyboard focus holds the album; a tap also focuses the button on some phones
        onFocus={(e) => (e.target as Element).matches(':focus-visible') && setPaused('focus', true)}
        onBlur={(e) => {
          if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setPaused('focus', false)
        }}
      >
        {groups.map((pair, gi) => {
          const isActive = gi === active
          return (
            <div
              key={gi}
              role="group"
              aria-roledescription="slide"
              aria-label={`${gi + 1} of ${groupCount}`}
              aria-hidden={!isActive || undefined}
              inert={!isActive}
              className={`[grid-area:1/1] grid gap-3 md:gap-6 ${
                pair.length === 1 ? 'grid-cols-1 mx-auto w-1/2' : 'grid-cols-2'
              }`}
            >
              {pair.map((product, ci) => (
                <AlbumCard
                  key={`${gi}-${ci}`}
                  product={product}
                  onOpen={handleOpen}
                  delay={ci * STAGGER_MS}
                  active={isActive}
                />
              ))}
            </div>
          )
        })}
      </div>

      {/* Hint text */}
      <p className="text-center font-sans font-bold text-forest/75 text-xs tracking-widest uppercase mt-8 sm:mt-10 px-4">
        Hold to pause · Tap to explore
      </p>

      {/* Modal */}
      <ProductModal product={selected} onClose={() => setSelected(null)} />
    </section>
  )
}

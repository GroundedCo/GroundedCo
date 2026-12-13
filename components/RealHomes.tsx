'use client'

import { useCallback, useRef } from 'react'
import Image from 'next/image'
import Link from 'next/link'
import { useSearchParams } from 'next/navigation'

import ProductModal from '@/components/ProductModal'
import type { CarouselProduct } from '@/data/products'

/** How far the closing panel stretches, so the last row is always full. */
const PANEL_SPAN = ['lg:col-span-3', 'lg:col-span-2', 'lg:col-span-1']

/**
 * Every delivered rug on one page, the first one large. The open home lives in
 * the address (?home=…), so it can be shared and the back button closes it.
 */
export default function RealHomes({ homes }: { homes: CarouselProduct[] }) {
  const openId = useSearchParams().get('home')
  const selected = homes.find((h) => h.id === openId) ?? null
  const pushed = useRef(false) // whether the open home added a step to the history

  const open = (e: React.MouseEvent, id: string) => {
    // Leave modified clicks (new tab, new window) to the browser
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return
    e.preventDefault()
    pushed.current = true
    window.history.pushState(null, '', `?home=${id}`)
  }

  const close = useCallback(() => {
    if (pushed.current) {
      pushed.current = false
      window.history.back()
    } else {
      window.history.replaceState(null, '', window.location.pathname)
    }
  }, [])

  const n = homes.length
  // The large home takes a 2 by 2 block, so it needs two others beside it
  const panelSpan = n < 3 ? PANEL_SPAN[0] : PANEL_SPAN[n % 3]

  return (
    <>
      <ul className="grid grid-cols-2 gap-x-3.5 gap-y-7 lg:grid-cols-3 lg:gap-x-7 lg:gap-y-10">
        {homes.map((home, i) => {
          const lead = i === 0
          // On phones the others go two by two; a last one left alone takes the row
          const alone = !lead && i === n - 1 && n % 2 === 0
          return (
            <li
              key={home.id}
              className={lead ? 'col-span-2 lg:row-span-2' : alone ? 'max-lg:col-span-2' : undefined}
            >
              <a
                href={`?home=${home.id}`}
                onClick={(e) => open(e, home.id)}
                aria-haspopup="dialog"
                className="group flex h-full flex-col rounded-2xl"
              >
                <span
                  className={`relative block w-full overflow-hidden rounded-2xl bg-forest/10 ${
                    lead ? 'aspect-[4/3] lg:aspect-auto lg:min-h-96 lg:flex-1' : 'aspect-[4/3]'
                  }`}
                >
                  <Image
                    src={home.ugcImage}
                    alt={`${home.name}, a Grounded rug, in a customer's home`}
                    fill
                    preload={lead}
                    sizes={
                      lead
                        ? '(max-width: 1024px) 100vw, 780px'
                        : alone
                          ? '(max-width: 1024px) 100vw, 376px'
                          : '(max-width: 1024px) 50vw, 376px'
                    }
                    className="object-cover transition-transform duration-700 ease-out motion-reduce:transition-none md:group-hover:scale-[1.03]"
                  />
                </span>
                <span
                  className={`flex pt-3 ${
                    lead ? 'items-baseline justify-between gap-4' : 'flex-col gap-1 lg:flex-row lg:items-baseline lg:justify-between lg:gap-4'
                  }`}
                >
                  <span
                    className={`font-display uppercase leading-[1.1] tracking-tight text-forest ${
                      lead ? 'text-[32px] lg:text-[40px]' : 'text-[21px] lg:text-[25px]'
                    }`}
                  >
                    {home.name}
                  </span>
                  {home.review.author && (
                    <span className={`text-forest/90 ${lead ? 'text-base' : 'text-sm lg:shrink-0 lg:text-[15px]'}`}>{home.review.author}</span>
                  )}
                </span>
              </a>
            </li>
          )
        })}

        <li
          className={`col-span-2 flex flex-col justify-between gap-8 rounded-2xl bg-forest p-6 text-cream md:p-10 ${panelSpan} ${
            panelSpan === PANEL_SPAN[0] ? '' : 'lg:mb-11' // level with the photo beside it, not its caption
          }`}
        >
          <div>
            <h2 className="font-display text-[40px] uppercase leading-none tracking-tighter lg:text-[52px]">Your home next</h2>
            <p className="mt-3.5 max-w-[30rem] text-[17px] leading-[1.6] text-cream/85">
              Design a rug in the Studio, or tell us about your room and we&rsquo;ll help you choose.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-x-5 gap-y-3 md:gap-x-7">
            <Link
              href="/studio"
              className="inline-flex min-h-12 items-center rounded-full bg-sage px-5 text-xs font-bold uppercase tracking-[0.1em] md:tracking-[0.14em] whitespace-nowrap text-forest transition-colors duration-300 hover:bg-cream focus-visible:outline-cream md:px-8"
            >
              Open the Studio
            </Link>
            <Link
              href="/consult"
              className="inline-flex min-h-11 items-center text-xs font-bold uppercase tracking-[0.1em] md:tracking-[0.14em] whitespace-nowrap underline decoration-1 underline-offset-8 transition-colors duration-300 hover:text-sage focus-visible:outline-cream"
            >
              Speak to us
            </Link>
          </div>
        </li>
      </ul>

      <ProductModal product={selected} onClose={close} />
    </>
  )
}

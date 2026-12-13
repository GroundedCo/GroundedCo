'use client'

import { useEffect, useRef } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import Image from 'next/image'
import type { CarouselProduct } from '@/data/products'

interface ProductModalProps {
  product: CarouselProduct | null
  onClose: () => void
}

function StarRating({ rating }: { rating: number }) {
  return (
    <div className="flex gap-0.5" role="img" aria-label={`${rating} out of 5 stars`}>
      {Array.from({ length: 5 }).map((_, i) => (
        <svg
          key={i}
          className={`w-4 h-4 ${i < rating ? 'text-[#FBBC05]' : 'text-forest/20'}`}
          fill="currentColor"
          viewBox="0 0 20 20"
        >
          <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
        </svg>
      ))}
    </div>
  )
}

/** Whether a review says something in words; some are only a row of stars. */
const hasWords = (text: string) => /\p{L}{2,}/u.test(text)

export default function ProductModal({ product, onClose }: ProductModalProps) {
  const closeRef = useRef<HTMLButtonElement>(null)

  // Close on Escape. The close button is the only control, so Tab stays on it
  useEffect(() => {
    if (!product) return
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
      if (e.key === 'Tab') {
        e.preventDefault()
        closeRef.current?.focus()
      }
    }
    window.addEventListener('keydown', handleKey)
    return () => window.removeEventListener('keydown', handleKey)
  }, [product, onClose])

  // Focus moves into the dialog, and back to what opened it
  const isOpen = product !== null
  useEffect(() => {
    if (!isOpen) return
    const opener = document.activeElement as HTMLElement | null
    closeRef.current?.focus({ preventScroll: true })
    return () => opener?.focus({ preventScroll: true })
  }, [isOpen])

  // Prevent body scroll when modal open
  useEffect(() => {
    if (product) {
      document.body.style.overflow = 'hidden'
    } else {
      document.body.style.overflow = ''
    }
    return () => { document.body.style.overflow = '' }
  }, [product])

  return (
    <AnimatePresence>
      {product && (
        <>
          {/* Backdrop */}
          <motion.div
            className="fixed inset-0 z-50 bg-forest/80 backdrop-blur-sm"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0, transition: { duration: 0.25 } }}
            onClick={onClose}
          />

          {/* Modal panel */}
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-label={product.name}
            // This layer covers the backdrop, so a click outside the panel lands here
            onClick={(e) => e.target === e.currentTarget && onClose()}
            className="fixed inset-0 z-[51] flex items-center justify-center p-4 md:p-8"
            initial={{ opacity: 0, y: 100 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 40, transition: { duration: 0.25, ease: 'easeIn' } }}
            transition={{ duration: 0.8, ease: [0.16, 1, 0.3, 1] as [number, number, number, number] }}
          >
            <div className="relative bg-cream w-full max-w-4xl max-h-[90vh] overflow-y-auto rounded-[2.5rem] shadow-2xl">
              {/* Product name header */}
              <div className="sticky top-0 z-10 flex items-start justify-between gap-4 border-b border-forest/10 bg-cream px-6 pb-5 pt-6 md:px-8 md:pb-6 md:pt-9">
                <h2 className="font-display text-forest text-[40px] leading-none md:text-6xl md:leading-none uppercase tracking-tighter">{product.name}</h2>
                <button
                  ref={closeRef}
                  type="button"
                  onClick={onClose}
                  aria-label="Close"
                  className="flex size-11 shrink-0 items-center justify-center rounded-full bg-forest/5 text-forest transition-colors hover:bg-forest/10"
                >
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </button>
              </div>

              {/* Design, home and, where there is one, the review */}
              <div className={`grid grid-cols-1 ${hasWords(product.review.text) ? 'md:grid-cols-3' : 'md:grid-cols-2'} gap-0 divide-y md:divide-y-0 md:divide-x divide-forest/10`}>

                {/* Panel 1: Studio Photo */}
                <div className="p-8 flex flex-col gap-4">
                  <p className="font-sans font-bold text-forest/75 text-xs tracking-[0.2em] uppercase">The design</p>
                  <div className="relative aspect-[4/5] w-full overflow-hidden rounded-3xl">
                    <Image
                      src={product.studioImage}
                      alt={`${product.name}, the design`}
                      fill
                      sizes="(max-width: 768px) 90vw, 30vw"
                      className="object-cover"
                    />
                  </div>
                </div>

                {/* Panel 2: UGC Photo */}
                <div className="p-8 flex flex-col gap-4">
                  <p className="font-sans font-bold text-forest/75 text-xs tracking-[0.2em] uppercase">In the home</p>
                  <div className="relative aspect-[4/5] w-full overflow-hidden rounded-3xl">
                    <Image
                      src={product.ugcImage}
                      alt={`${product.name} in a customer's home`}
                      fill
                      sizes="(max-width: 768px) 90vw, 30vw"
                      className="object-cover"
                    />
                  </div>
                </div>

                {/* Panel 3: Review */}
                {hasWords(product.review.text) && (
                  <div className="p-8">
                    <p className="font-sans font-bold text-forest/75 text-xs tracking-[0.2em] uppercase mb-5">Review</p>
                    <StarRating rating={product.review.rating} />
                    <blockquote className="mt-5 text-[22px] leading-[1.35] tracking-tight text-pretty text-forest">
                      &ldquo;{product.review.text.trim()}&rdquo;
                    </blockquote>
                    <p className="mt-7 font-bold text-forest">{product.review.author}</p>
                    <p className="mt-1 text-sm text-forest/75">{product.review.date}</p>
                  </div>
                )}
              </div>
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  )
}

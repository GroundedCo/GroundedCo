'use client'

import Image from 'next/image'
import Link from 'next/link'
import { useEffect, useRef, useState, useSyncExternalStore, ViewTransition, type CSSProperties } from 'react'

import { onSpine, type PartnerLogo } from '@/lib/partner-logo'
import type { Partner } from '@/lib/partners-doc'

import s from './Partners.module.css'

const PHONE = '(max-width: 860px)'
const watchPhone = (changed: () => void) => {
  const query = window.matchMedia(PHONE)
  query.addEventListener('change', changed)
  return () => query.removeEventListener('change', changed)
}

/** Covers, in turn: the book's colour and its lettering. */
const COVERS = [['forest', 'cream'], ['sage', 'forest'], ['moss', 'forest'], ['olive', 'forest']]

/** The book last opened, so coming back from a portfolio returns to it. */
let lastOpened = ''
const remember = (id: string) => { lastOpened = id }

/** A partner's logo at the head of their spine. The name beside it says whose it is. */
function SpineLogo({ logo }: { logo: PartnerLogo }) {
  const { turned, width, height } = onSpine(logo)
  return (
    <span className={s.spineLogo} style={turned ? { width: height, height: width } : { width, height }}>
      <Image src={logo.src} alt="" loading="eager" quality={90} width={width} height={height} sizes={`${width}px`} className={turned ? s.turned : undefined} style={{ width, height }} />
    </span>
  )
}

/**
 * Every partner: panels side by side on wide screens; on phones a shelf of books, one open and the
 * rest closed to spines on its right. Both are in the page and CSS shows one. A photo's transition
 * name may only be used once, so it goes to whichever is on screen, and to neither until that is known.
 */
export default function PartnersList({ partners }: { partners: Partner[] }) {
  const onPhone = useSyncExternalStore(watchPhone, () => window.matchMedia(PHONE).matches, () => null)
  const [{ open, before }, setBooks] = useState(() => ({ open: Math.max(0, partners.findIndex((p) => p.id === lastOpened)), before: -1 }))
  const shelf = useRef<HTMLDivElement>(null)

  const choose = (i: number) => {
    setBooks({ open: i, before: open })
    shelf.current?.scrollTo({ left: 0, behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' })
  }

  // The spine that was pressed is gone, so whoever pressed it carries on from the open book
  useEffect(() => {
    if (before < 0) return
    remember(partners[open].id)
    shelf.current?.querySelector<HTMLElement>('[data-open] [data-view]')?.focus({ preventScroll: true })
  }, [partners, open, before])

  return (
    <>
      <ul className={`${s.panels} ${partners.length > 4 ? s.many : ''}`}>
        {partners.map((p, i) => (
          <li key={p.id} className={s.panel} style={{ '--i': i } as CSSProperties}>
            <Link href={`/partners/${p.slug}`} className={s.panelLink}>
              <ViewTransition name={onPhone === false ? `partner-${p.slug}` : undefined} share="partner-photo" default="none">
                <span className={s.panelPhoto}>
                  <Image src={p.photo} alt="" fill sizes={partners.length > 4 ? '(min-width: 861px) 34vw, 1px' : '(min-width: 861px) 48vw, 1px'} className="object-cover" />
                </span>
              </ViewTransition>
              <span className={s.plate}>
                <span className={s.panelName}>{p.name}</span>
                <span className={s.panelPlace}>{p.practice}<br />{p.city}</span>
                <span className={s.view}>View portfolio</span>
              </span>
            </Link>
          </li>
        ))}
      </ul>

      <div ref={shelf} className={s.shelf}>
        <ul className={s.track} style={{ '--spines': partners.length - 1, '--fit': Math.min(partners.length - 1, 2.5) } as CSSProperties}>
          {partners.map((p, i) => {
            const isOpen = i === open
            const [ground, ink] = COVERS[i % COVERS.length]
            return (
              <li
                key={p.id}
                data-open={isOpen || undefined}
                className={`${s.book} ${isOpen ? s.open : i === before ? s.going : ''}`}
                style={{ '--i': i, '--k': i < open ? i : i - 1, '--ground': `var(--color-${ground})`, '--ink': `var(--color-${ink})` } as CSSProperties}
              >
                <button type="button" inert={isOpen} onClick={() => choose(i)} aria-label={`Open ${p.name}, ${p.practice}`} className={`${s.spine} ${p.logo ? s.branded : ''}`} style={p.logo ? { background: p.logo.ground, color: p.logo.ink } : undefined}>
                  {p.logo && <SpineLogo logo={p.logo} />}
                  <b>{p.name}</b>
                  <small>{p.practice}</small>
                </button>
                <div inert={!isOpen} className={s.cover}>
                  <ViewTransition name={onPhone && isOpen ? `partner-${p.slug}` : undefined} share="partner-photo" default="none">
                    <Link href={`/partners/${p.slug}`} tabIndex={-1} aria-hidden="true" className={s.coverPhoto}>
                      <Image src={p.photo} alt="" fill sizes="(max-width: 860px) 90vw, 1px" className="object-cover" />
                    </Link>
                  </ViewTransition>
                  <div className={s.coverWords}>
                    <h2>{p.name}</h2>
                    <p>{p.practice}<br />{p.city}</p>
                    <Link href={`/partners/${p.slug}`} data-view aria-label={`View ${p.name}’s portfolio`} className={s.button}>View portfolio</Link>
                  </div>
                </div>
              </li>
            )
          })}
        </ul>
      </div>
    </>
  )
}

import Image from 'next/image'
import Link from 'next/link'
import type { CSSProperties, ReactNode } from 'react'

import { calledOf, EMPTY_FOUNDERS, shiftOf, sizeKey, sizeOf, type Founder, type FoundersDoc } from '@/lib/founders-doc'
import FounderThread from './FounderThread'

/** What the admin editor puts in place of the words, and over and under the photographs. */
export interface FoundersEdit {
  text: (field: { path: string; value: string; label: string; multi?: boolean }) => ReactNode
  /** Laid over a photograph, to say where the face is */
  face: (index: number, zoom: number) => ReactNode
  photo: (index: number) => ReactNode
  size: (key: string, label: string) => ReactNode
}

interface ViewProps { doc: FoundersDoc; edit?: FoundersEdit }

/** The size chosen in admin, for the classes below that multiply by --size. */
const sized = (doc: FoundersDoc, key: string) => ({ '--size': sizeOf(doc, sizeKey(key)) / 100 }) as CSSProperties

/** Its turn among the words that rise as the page opens. */
const after = (i: number) => ({ '--i': i }) as CSSProperties

const BUTTON_CLASS =
  'inline-flex min-h-13 items-center justify-center rounded-full px-9 py-2 font-sans text-[length:calc(0.75rem*var(--size))] font-bold uppercase tracking-[0.16em] text-center transition-colors duration-300 hover:bg-sage hover:text-forest'
const BODY_SIZE = 'text-[length:calc(1.0625rem*var(--size))]'
const LEAD_CLASS = 'whitespace-pre-line text-[length:calc(clamp(1.3125rem,1.9vw,1.6875rem)*var(--size))] font-semibold leading-normal text-pretty'

/** A line never starts with a dash. */
const tidy = (text: string) => text.replaceAll('—', '\u2060—')

/** A heading whose letters rise one after another. Read out, and found by search, as plain words. */
function Letters({ text }: { text: string }) {
  let turn = 0
  return (
    <>
      <span className="sr-only">{text}</span>
      <span aria-hidden="true">
        {text.split(/(\s+)/).map((word, w) => /^\s*$/.test(word) ? word : (
          <span key={w} className="inline-block">
            {[...new Intl.Segmenter('en').segment(word)].map(({ segment }, l) => (
              <span key={l} className="founder-letter inline-block" style={after(turn++)}>{segment}</span>
            ))}
          </span>
        ))}
      </span>
    </>
  )
}

/** The same place that FounderThread runs to */
const KNOT_AT = 'left-[min(3.5rem,33.333%)] md:left-1/2'

/** Where the thread ends: tied to the button, and pulled tighter when it is pointed at. */
const Knot = () => (
  <svg viewBox="-20 -13 40 22" className={`founder-knot pointer-events-none absolute bottom-full h-5.5 w-10 -translate-x-1/2 ${KNOT_AT}`} fill="none" aria-hidden="true">
    <path pathLength={1} d="M0 0C-5 -11 -18 -12 -16 -3C-14 4 -5 3 0 0C5 -11 18 -12 16 -3C14 4 5 3 0 0" />
    <path pathLength={1} d="M0 0C-3 4 -6 5 -9 8M0 0C3 4 6 5 10 7" />
    <ellipse rx="3.4" ry="3" />
  </svg>
)
/** A link for visitors; in the editor, the same thing with its words open to change. */
function Action({ href, edit, className, style, children }: { href: string; edit: boolean; className: string; style: CSSProperties; children: ReactNode }) {
  return edit
    ? <span className={className} style={style}>{children}</span>
    : <Link href={href} data-part="button" className={className} style={style}>{children}</Link>
}

/** A photograph filling its frame, with the face kept in view and brought to the middle as it is zoomed. */
function Portrait({ founder, zoom, sizes, preload }: { founder: Founder; zoom: number; sizes: string; preload?: boolean }) {
  const { x, y } = founder.focus
  return (
    <div className="absolute inset-0 overflow-hidden bg-sage">
      {founder.photo ? (
        <Image
          src={founder.photo}
          alt={founder.name}
          fill
          sizes={sizes}
          preload={preload}
          className="object-cover"
          style={{
            objectPosition: `${x}% ${y}%`,
            transformOrigin: `${x}% ${y}%`,
            transform: zoom > 1 ? `translate(${shiftOf(x / 100, zoom) * 100}%, ${shiftOf(y / 100, zoom) * 100}%) scale(${zoom})` : undefined,
          }}
        />
      ) : (
        <svg viewBox="0 0 80 100" preserveAspectRatio="xMidYMax meet" className="size-full fill-moss" aria-hidden="true">
          <ellipse cx="40" cy="36" rx="14" ry="17" />
          <path d="M4 100C4 72 20 60 40 60S76 72 76 100Z" />
        </svg>
      )}
    </div>
  )
}

const Tools = ({ children }: { children: ReactNode }) => <div className="flex flex-wrap items-center gap-2 bg-olive px-6 py-3 md:px-12">{children}</div>

/** Everything on /founders between the bar at the top and the footer. */
export function FoundersPageView({ doc, edit }: ViewProps) {
  const { page } = doc
  const words = (key: keyof typeof page, label: string, multi = false) =>
    edit ? edit.text({ path: `page.${key}`, value: page[key], label, multi }) : tidy(page[key])

  return (
    <div className="relative isolate font-sans text-forest">
      {!edit && <h1 className="sr-only">The founders of Grounded</h1>}
      {doc.founders.map((founder, i) => {
        const zoom = sizeOf(doc, `page-zoom-${i}`) / 100
        const field = (key: 'heading' | 'lead' | 'more' | 'role', label: string, multi = false) =>
          edit ? edit.text({ path: `founders.${i}.${key}`, value: founder[key], label: `${calledOf(doc, i)}: ${label}`, multi }) : tidy(founder[key])
        return (
          <section key={i} aria-labelledby={`founder-${i}`} data-nav-theme={i ? 'light' : 'dark'} className={`${i ? 'bg-cream' : 'bg-forest text-cream'} ${edit ? '' : i ? 'founder-seen' : 'founder-now'}`}>
            <div style={sized(doc, `page-height-${i}`)} className="md:grid md:min-h-[calc(38rem*var(--size))] md:grid-cols-2 lg:min-h-[calc(47.5rem*var(--size))]">
              <div data-part="photo" className={`founder-portrait relative z-1 h-[calc(29.5rem*var(--size))] md:h-auto ${i ? 'bg-olive md:order-2' : ''}`}>
                <div className="founder-photo absolute inset-0 overflow-clip">
                  <div className="founder-drift absolute inset-0">
                    <Portrait founder={founder} zoom={zoom} preload={!i && !edit} sizes="(max-width: 767px) 100vw, 50vw" />
                  </div>
                </div>
                {!edit && <><div className="founder-fringe" /><div className="founder-roll" /></>}
                {edit?.face(i, zoom)}
              </div>
              <div data-part="words" className="flex min-w-0 flex-col justify-center px-6 pb-13 pt-8 md:px-10 md:py-14 lg:px-16">
                <h2
                  id={`founder-${i}`}
                  style={sized(doc, `founders.${i}.heading`)}
                  className={`whitespace-pre-line font-display text-[length:calc(clamp(3.5rem,7.2vw,6.5rem)*var(--size))] uppercase leading-[1.02] tracking-tighter text-balance wrap-anywhere ${i ? 'text-maroon' : 'text-sage'}`}
                >
                  {edit ? field('heading', 'heading', true) : <Letters text={founder.heading || `I’m ${founder.name}`} />}
                </h2>
                <p style={{ ...sized(doc, `founders.${i}.lead`), ...after(0) }} className={`${edit ? '' : 'founder-lead'} mt-4 md:mt-6 ${LEAD_CLASS}`}>{field('lead', 'testimonial', true)}</p>
                {(founder.more || edit) && (
                  <p style={{ ...sized(doc, `founders.${i}.more`), ...after(1) }} className={`founder-words mt-4 max-w-[36em] whitespace-pre-line leading-[1.65] text-pretty ${BODY_SIZE}`}>{field('more', 'more of the testimonial (optional)', true)}</p>
                )}
                {(founder.role || edit) && <p style={{ ...sized(doc, `founders.${i}.role`), ...after(2) }} className="founder-words mt-5 text-[length:calc(1rem*var(--size))] font-bold text-balance">{field('role', 'what they look after')}</p>}
              </div>
            </div>
            {edit && <Tools>{edit.photo(i)}{edit.size(`page-zoom-${i}`, 'Photo zoom')}{edit.size(`page-height-${i}`, 'Section height')}</Tools>}
          </section>
        )
      })}

      {(page.quote || edit) && (
        <figure data-part="around" data-nav-theme="dark" className="founder-cloth relative bg-maroon px-6 py-13 text-center text-cream md:px-12 md:py-18">
          {!edit && <div className="founder-weft absolute inset-0 overflow-clip" />}
          <blockquote data-part="quote" style={sized(doc, 'page.quote')} className={`${edit ? '' : 'founder-quote'} relative mx-auto max-w-[24em] whitespace-pre-line text-[length:calc(clamp(1.5rem,2.8vw,2.375rem)*var(--size))] font-semibold leading-[1.35] text-balance`}>
            {words('quote', 'Quote from both (optional)', true)}
          </blockquote>
          {(page.by || edit) && <figcaption style={sized(doc, 'page.by')} className={`relative mt-5 font-bold ${BODY_SIZE}`}>{words('by', 'Who said it')}</figcaption>}
        </figure>
      )}

      <section aria-label="Talk to us" data-nav-theme="light" className="bg-cream">
        <div className="mx-auto flex max-w-7xl flex-col items-start justify-between gap-6 px-6 py-12 md:flex-row md:items-center md:px-12">
          <p style={sized(doc, 'page.closing')} className={`whitespace-pre-line leading-[1.7] text-forest/80 ${BODY_SIZE}`}>{words('closing', 'Closing line', true)}</p>
          <Action href="/consult" edit={Boolean(edit)} style={sized(doc, 'page.button')} className={`founder-button relative shrink-0 bg-forest text-cream ${BUTTON_CLASS}`}>
            {edit ? words('button', 'Closing button') : <><Knot />{page.button || EMPTY_FOUNDERS.page.button}</>}
          </Action>
        </div>
      </section>
      {!edit && <FounderThread />}
    </div>
  )
}

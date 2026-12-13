import Link from 'next/link'
import Image from 'next/image'
import type { ReactNode } from 'react'

import GroundLine from '@/components/GroundLine'
import GrowingRoots from '@/components/GrowingRoots'
import { ABOUT_ANCHORS, CLOSING_PHOTO, plainText, ROOTS_IMAGE, WOOL_STEPS, type AboutDoc, type AboutEntry, type AboutSection } from '@/lib/about-doc'
import type { CollectionPhotos, RugPhoto } from '@/lib/about-page'
import { Paragraphs, renderInline, type AboutEdit } from './inline'
import Story from './Story'

// Each photograph hangs a little lower than the last
const WOOL_DROP = ['', 'md:mt-12', 'md:mt-24', 'md:mt-36']

// The opening words and the roots are sized together, by the height of the screen as much as its
// width, so a wide monitor shows the whole of both at once and not just the top of them
const OPENING_SIZE = 'text-[clamp(3.75rem,min(11.6vw,(100svh-14.5rem)/5.3),13rem)]'
const OPENING_CLASS = `font-display uppercase tracking-[-0.025em] leading-[0.95] text-balance px-4 ${OPENING_SIZE}`

// The site's two voices: Anton for headings, a small tracked label above them
const HEADING_CLASS = 'font-display uppercase tracking-tighter leading-[0.95] text-balance'
const LABEL_CLASS = 'font-sans font-bold text-xs tracking-[0.2em] uppercase sm:text-sm'

const BUTTON_CLASS =
  'inline-flex h-13 items-center justify-center rounded-full bg-forest px-9 font-sans text-xs font-bold uppercase tracking-[0.16em] whitespace-nowrap text-cream transition-colors duration-300 hover:bg-sage hover:text-forest'
const LINK_CLASS = 'group inline-flex min-h-11 items-center font-sans text-xs font-bold uppercase tracking-[0.16em] whitespace-nowrap'

function Collection({ entry, path, newest, flip, edit }: { entry: AboutEntry; path: string; newest?: RugPhoto; flip: boolean; edit?: AboutEdit }) {
  const photo = entry.photo ? { name: plainText(entry.title), url: entry.photo } : newest
  return (
    <div id={entry.key ? ABOUT_ANCHORS[entry.key] : undefined} className={`grid scroll-mt-24 items-center gap-8 ${photo || edit ? 'md:grid-cols-2 md:gap-16' : ''}`}>
      {(photo || edit) && (
        <figure className={flip ? 'md:order-2' : ''}>
          <div className="relative aspect-square overflow-hidden bg-cream/10">
            {photo && <Image src={photo.url} alt={photo.name} fill sizes="(max-width: 768px) 100vw, 520px" className="art-drift object-cover" />}
            {edit?.photo({ path: `${path}.photo`, label: `the ${plainText(entry.title)} photo`, aspect: 1, reset: 'Use the newest rug' })}
          </div>
          {/* A photograph chosen by hand is not always one rug, so only the newest is named */}
          {photo && !entry.photo && <figcaption className="mt-3 text-base text-sage">{photo.name}</figcaption>}
        </figure>
      )}
      <div className={photo || edit ? '' : 'max-w-3xl'}>
        <h3 className={`${HEADING_CLASS} text-[clamp(3.25rem,7.5vw,6.5rem)]`}>
          {edit ? edit.text({ path: `${path}.title`, value: entry.title, label: 'Collection name' }) : entry.title}
        </h3>
        {(entry.line || edit) && (
          <p className="mt-4 text-xl font-semibold text-sage sm:text-2xl text-balance">
            {edit ? edit.text({ path: `${path}.line`, value: entry.line, label: 'Line under the name' }) : entry.line}
          </p>
        )}
        <div className="mt-6 max-w-[34rem] space-y-4 text-base leading-[1.8] text-cream/85 sm:text-[17px]">
          {edit
            ? edit.text({ path: `${path}.text`, value: entry.text, label: 'About this collection', multi: true, marks: ['bold'] })
            : <Paragraphs text={entry.text} />}
        </div>
      </div>
    </div>
  )
}

/** Points set as a ledger the first time, and as three short columns after that. */
function Points({ section, path, ledger, edit }: { section: AboutSection; path: string; ledger: boolean; edit?: AboutEdit }) {
  const rows = section.points.map((point, i) => ({
    name: edit ? edit.text({ path: `${path}.points.${i}.name`, value: point.name, label: 'Point name' }) : point.name,
    text: edit ? edit.text({ path: `${path}.points.${i}.text`, value: point.text, label: 'Point text', marks: ['bold'] }) : renderInline(point.text),
    remove: edit?.removePoint(`${path}.points`, i),
  }))
  return (
    <>
      {ledger ? (
        <dl className="mt-10 border-t border-forest/20 sm:mt-14">
          {rows.map((row, i) => (
            <div key={i} className="grid gap-3 border-b border-forest/20 py-8 md:grid-cols-2 md:items-center md:gap-16 md:py-10">
              <dt className={`${HEADING_CLASS} text-[clamp(2.75rem,5.6vw,5rem)]`}>{row.name}</dt>
              <dd className="max-w-[34rem] text-base leading-[1.8] text-forest/80 sm:text-[17px]">{row.text}{row.remove}</dd>
            </div>
          ))}
        </dl>
      ) : (
        <dl className="mt-10 grid gap-10 sm:mt-14 md:grid-cols-3 md:gap-12">
          {rows.map((row, i) => (
            <div key={i}>
              <dt className="text-xl font-bold">{row.name}</dt>
              <dd className="mt-2 text-base leading-[1.75] text-forest/85">{row.text}{row.remove}</dd>
            </div>
          ))}
        </dl>
      )}
      {edit?.addPoint(`${path}.points`)}
    </>
  )
}

/**
 * The About page, from what is saved in admin. With `edit` it is the same page with every word and
 * photograph open to change, standing still so it can be worked on.
 */
export default function AboutView({ doc, photos, edit, top, foot }: {
  doc: AboutDoc
  photos: CollectionPhotos
  edit?: AboutEdit
  top?: ReactNode
  foot?: ReactNode
}) {
  const firstPoints = doc.sections.findIndex((s) => s.points.length > 0)
  const { closing } = doc

  return (
    <main className={`min-h-screen overflow-x-clip bg-cream font-sans text-forest ${doc.banner || edit ? '[--arrive:0.7s]' : ''}`}>
      {top}

      {/* The words stand on the ground; the roots grow from them */}
      <header className="relative pt-10 text-center sm:pt-14">
        <h1 className="sr-only">{doc.title}</h1>
        {(doc.small || edit) && (
          <p className="mx-auto mb-4 px-6 text-xs font-bold uppercase leading-relaxed tracking-[0.2em] text-balance text-forest/75 sm:mb-6 sm:text-base sm:tracking-[0.25em]">
            {edit ? edit.text({ path: 'small', value: doc.small, label: 'Small opening line' }) : doc.small}
          </p>
        )}
        <p className={OPENING_CLASS}>{edit ? edit.text({ path: 'big', value: doc.big, label: 'Big opening line' }) : doc.big}</p>
        {/* The ground the words stand on. The trunk's rounded top is trimmed off (4.7% of the
            artwork's height, 2.65% of its width), so the roots start flush from the line */}
        <div className={`mx-auto mt-[calc(var(--roll)-0.02em)] max-w-[7.6em] ${OPENING_SIZE} [--roll:max(14px,0.16em)]`}>
          <GroundLine className="mx-auto w-[7.57em] max-w-[calc(100%-3rem)] sm:max-w-none" />
          {/* Multiplied, so the artwork's white paper becomes the page */}
          <div className="relative -mt-[2.65%] mix-blend-multiply [clip-path:inset(4.7%_0_0)]">
            {doc.banner ? (
              // Artwork from admin has no traced branches to grow along, so it fades in whole
              <Image
                src={doc.banner}
                alt=""
                width={1500}
                height={844}
                priority
                quality={90}
                sizes="(max-width: 1500px) 100vw, 1500px"
                className="animate-fade-in h-auto w-full"
              />
            ) : (
              <>
                <GrowingRoots src={ROOTS_IMAGE} />
                {/* The end of the longest root, where the thread below begins */}
                <span data-root-tip="" aria-hidden="true" className="absolute left-[46.67%] top-[99.5%]" />
              </>
            )}
          </div>
        </div>
        {edit?.photo({ path: 'banner', label: 'the opening artwork', aspect: 16 / 9, reset: 'Use the growing roots' })}
      </header>

      {(edit || doc.lead || doc.line || doc.rest || doc.story) && (
        <Story lead={doc.lead} line={doc.line} rest={doc.rest} story={doc.story} edit={edit} />
      )}

      {/* From fleece to yarn */}
      <section id={ABOUT_ANCHORS.making} aria-label="From fleece to yarn" className="scroll-mt-24 pb-16 md:pb-30">
        {/* Steps down to the right on wide screens, side to side on phones. The thread from the
            introduction runs through it (see Story), which is what the data attributes are for */}
        <ul data-wool="" className="wool space-y-16 px-6 md:grid md:grid-cols-4 md:gap-5 md:space-y-0 md:px-12">
          {WOOL_STEPS.map((step, i) => {
            const { label, photo } = doc.wool[i]
            return (
              <li key={step.label} className={`flex items-end gap-4 even:flex-row-reverse md:block ${WOOL_DROP[i]}`}>
                <div data-wool-photo="" className="wool-photo relative aspect-[4/5] w-[62%] shrink-0 overflow-hidden bg-olive md:w-auto">
                  <Image src={photo || step.src} alt={photo ? label : step.alt} fill sizes="(max-width: 768px) 62vw, 25vw" className="object-cover" />
                  {edit?.photo({ path: `wool.${i}.photo`, label: `the ${label} photo`, aspect: 4 / 5, reset: 'Use the original' })}
                </div>
                <p data-wool-label="" className={`${HEADING_CLASS} min-w-0 flex-1 text-[clamp(1.75rem,8vw,3rem)] md:mt-4 md:text-[clamp(2rem,3.6vw,3.25rem)]`}>
                  {edit ? edit.text({ path: `wool.${i}.label`, value: label, label: 'Word under the photo' }) : label}
                </p>
              </li>
            )
          })}
        </ul>
      </section>

      {doc.sections.map((section, s) => {
        const path = `sections.${s}`
        const title = edit ? edit.text({ path: `${path}.title`, value: section.title, label: 'Section heading' }) : section.title
        return section.entries.length > 0 ? (
          <section key={s} className="bg-forest text-cream">
            <div className="mx-auto max-w-6xl px-6 py-18 md:px-12 md:py-26">
              <h2 className={`${LABEL_CLASS} text-sage`}>{title}</h2>
              <div className="mt-10 space-y-18 md:mt-14 md:space-y-26">
                {section.entries.map((entry, i) => (
                  <Collection
                    key={i}
                    entry={entry}
                    path={`${path}.entries.${i}`}
                    newest={entry.key ? photos[entry.key] : undefined}
                    flip={i % 2 === 1}
                    edit={edit}
                  />
                ))}
              </div>
            </div>
          </section>
        ) : (
          <section key={s} className={section.points.length > 0 && s !== firstPoints ? 'bg-sage' : ''}>
            <div className="mx-auto max-w-6xl px-6 py-18 md:px-12 md:py-26">
              <h2
                className={
                  section.points.length > 0 && s === firstPoints
                    ? `${LABEL_CLASS} text-forest/75`
                    : `${HEADING_CLASS} text-[clamp(3.25rem,7.5vw,6.5rem)]`
                }
              >
                {title}
              </h2>
              {section.text && (
                <div className="mt-6 max-w-2xl space-y-5 text-base leading-[1.8] text-forest/80 sm:text-[17px]">
                  {edit
                    ? edit.text({ path: `${path}.text`, value: section.text, label: 'Section words', multi: true, marks: ['bold'] })
                    : <Paragraphs text={section.text} />}
                </div>
              )}
              {(section.points.length > 0 || edit) && <Points section={section} path={path} ledger={s === firstPoints} edit={edit} />}
            </div>
          </section>
        )
      })}

      {/* Where to go next */}
      <section className="relative md:flex md:min-h-[85svh] md:items-center">
        <div className="relative z-10 mx-auto w-full max-w-6xl px-6 pt-18 md:px-12 md:py-18">
          <h2 className={`${HEADING_CLASS} text-[clamp(4rem,9vw,8.5rem)] md:max-w-[4.5em]`}>
            {edit ? edit.text({ path: 'closing.title', value: closing.title, label: 'Closing heading' }) : closing.title}
          </h2>
          <div className="mt-8 flex flex-col items-start gap-3 lg:flex-row lg:items-center lg:gap-9">
            {edit ? (
              <>
                <span className={BUTTON_CLASS}>{edit.text({ path: 'closing.button', value: closing.button, label: 'Button, goes to the Studio' })}</span>
                <span className={LINK_CLASS}>{edit.text({ path: 'closing.link', value: closing.link, label: 'Link, goes to Consult' })}</span>
              </>
            ) : (
              <>
                {closing.button && <Link href="/studio" className={BUTTON_CLASS}>{closing.button}</Link>}
                {closing.link && (
                  <Link href="/consult" className={LINK_CLASS}>
                    <span className="border-b border-forest/50 pb-1 transition-colors duration-300 group-hover:border-forest">{closing.link}</span>
                  </Link>
                )}
              </>
            )}
          </div>
        </div>
        {/* The plaster wall dissolves into the page: upwards on phones, leftwards beside the words.
            Square on phones, as the photograph is, so it is never enlarged */}
        <div className="relative -mt-16 aspect-square mix-blend-multiply [mask-image:linear-gradient(to_bottom,transparent,rgb(0_0_0/0.08)_10%,rgb(0_0_0/0.5)_28%,rgb(0_0_0/0.92)_46%,black_56%)] md:absolute md:inset-y-0 md:right-0 md:mt-0 md:aspect-auto md:w-[72%] md:[mask-image:linear-gradient(to_right,transparent,rgb(0_0_0/0.08)_12%,rgb(0_0_0/0.5)_32%,rgb(0_0_0/0.92)_50%,black_60%)]">
          <Image
            src={closing.photo || CLOSING_PHOTO.src}
            alt={closing.photo ? '' : CLOSING_PHOTO.alt}
            fill
            quality={90}
            sizes="(max-width: 768px) 100vw, 75vw"
            className="object-cover object-bottom"
          />
        </div>
        {edit?.photo({ path: 'closing.photo', label: 'the closing photo', aspect: 1, reset: 'Use the original', className: 'z-20' })}
      </section>

      {foot}
    </main>
  )
}

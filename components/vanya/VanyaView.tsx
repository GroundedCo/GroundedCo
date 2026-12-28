import Image from 'next/image'
import Link from 'next/link'
import type { CSSProperties, ReactNode } from 'react'

import LoopVideo from './LoopVideo'
import { MALAYALAM } from './malayalam'
import VaazhaPlate from './VaazhaPlate'
import VanyaSteps from './VanyaSteps'
import { VAAZHA, vanyaSizeKey, type VanyaDoc, type VanyaList } from '@/lib/vanya-doc'

/** What the admin editor puts in place of the words, and beside the photographs and lists. */
export interface VanyaEdit {
  text: (field: { path: string; value: string; label: string; multi?: boolean }) => ReactNode
  photo: (path: string, label: string, aspect: number) => ReactNode
  video: (index: number) => ReactNode
  size: (key: string, label: string) => ReactNode
  /** Move or remove one thing in a list */
  item: (list: VanyaList, index: number, label: string) => ReactNode
  add: (list: VanyaList, label: string) => ReactNode
}

const HEADING = 'whitespace-pre-line font-display uppercase leading-[0.97] tracking-tighter wrap-anywhere'
const WIDE = 'mx-auto max-w-7xl px-6 md:px-12'
const BODY = 'whitespace-pre-line leading-[1.65] text-pretty'

const NoPhoto = () => <div className="flex size-full items-center justify-center bg-sage font-sans text-sm font-semibold text-forest">No photo yet</div>

/**
 * Malayalam in its own lettering, never spaced out, which would pull its joined letters apart.
 * A line that opens with it gets that word large on a line of its own, without the comma that followed it.
 */
const inMalayalam = (text: string) => {
  const parts = text.trim().split(/([\u0D00-\u0D7F\u200C\u200D]+)/)
  const opens = !parts[0]
  return parts.map((part, i) => {
    if (i % 2) return <span key={i} lang="ml" className={`${MALAYALAM} tracking-normal ${opens && i === 1 ? 'mb-2 block text-[5.5em] leading-[1.15]' : 'text-[1.5em] leading-none'}`}>{part}</span>
    return opens && i === 2 ? part.replace(/^[\s,·]+/, '') : part
  })
}

/** Everything on /vanya between the bar at the top and the footer. */
export default function VanyaView({ doc, edit }: { doc: VanyaDoc; edit?: VanyaEdit }) {
  const { page, fibres, steps, gallery, details } = doc
  const words = (path: string, value: string, label: string, multi = false) => (edit ? edit.text({ path, value, label, multi }) : value)
  /** The size chosen in admin, for the classes that multiply by --size. */
  const sized = (path: string) => ({ '--size': (doc.sizes[vanyaSizeKey(path)] ?? 100) / 100 }) as CSSProperties
  /** On phones an odd one out would leave a gap, so the first goes right across */
  const wideFirst = gallery.length > 1 && gallery.length % 2 === 1
  const Button = edit ? 'span' : Link

  /** The page opens with the drawing beside its title, or a photograph right across above it */
  const drawn = doc.hero === VAAZHA
  const title = (size: string) => (
    <>
      {(page.eyebrow || edit) && <p style={sized('page.eyebrow')} className="text-[length:calc(0.8125rem*var(--size))] font-bold uppercase tracking-[0.2em] text-forest/80 sm:text-[length:calc(0.875rem*var(--size))]">{edit ? words('page.eyebrow', page.eyebrow, 'Small line above the title') : inMalayalam(page.eyebrow)}</p>}
      <h1 style={sized('page.title')} className={`${HEADING} mt-4 ${size}`}>{words('page.title', page.title, 'Title', true)}</h1>
    </>
  )
  const intro = (page.intro || edit) && <p style={sized('page.intro')} className={`${BODY} text-[length:calc(1.0625rem*var(--size))] lg:text-[length:calc(1.1875rem*var(--size))]`}>{words('page.intro', page.intro, 'Introduction', true)}</p>

  return (
    <>
      {drawn ? (
        <section data-nav-theme="light" className="bg-olive py-10 md:py-18">
          <div className={`${WIDE} grid grid-cols-[minmax(0,1fr)] items-center gap-10 md:grid-cols-2 lg:gap-16`}>
            <div>
              <VaazhaPlate preload={!edit} />
              {edit && <div className="mx-auto mt-3 flex max-w-[560px] flex-wrap gap-2">{edit.photo('hero', 'the top of the page', 3 / 2)}</div>}
            </div>
            <div>
              {title('text-[length:calc(clamp(4.25rem,8.75vw,7.5rem)*var(--size))]')}
              {intro && <div className="mt-6">{intro}</div>}
            </div>
          </div>
        </section>
      ) : (
        <>
          {(doc.hero || edit) && (
            <div data-nav-theme="dark">
              <div style={sized('hero.height')} className="relative h-[calc(30rem*var(--size))] overflow-hidden bg-sage md:h-[calc(clamp(34rem,64vw,56rem)*var(--size))]">
                {doc.hero
                  ? <Image src={doc.hero} alt="The Vanya rug in a room" fill preload={!edit} quality={90} sizes="100vw" className="object-cover" />
                  : <NoPhoto />}
              </div>
              {edit && <div className="flex flex-wrap items-center gap-2 bg-olive px-6 py-3 md:px-12">{edit.photo('hero', 'the large photo', 3 / 2)}{edit.size('hero-height', 'Photo height')}</div>}
            </div>
          )}

          <section data-nav-theme="light" className={`${WIDE} grid grid-cols-[minmax(0,1fr)] gap-5 pb-16 pt-10 md:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)] md:items-end md:gap-14 md:pb-24 md:pt-18 lg:gap-18`}>
            <div>{title('text-[length:calc(clamp(4.25rem,10.3vw,8.25rem)*var(--size))]')}</div>
            {intro}
          </section>
        </>
      )}

      {(fibres.length > 0 || edit) && (
        <section data-nav-theme="dark" className="bg-forest py-16 text-cream md:py-24">
          <div className={WIDE}>
            {(page.fibresTitle || edit) && <h2 style={sized('page.fibresTitle')} className={`${HEADING} mb-8 text-[length:calc(clamp(3.5rem,6.9vw,5.5rem)*var(--size))] text-sage md:mb-12`}>{words('page.fibresTitle', page.fibresTitle, 'Heading', true)}</h2>}
            <ul className={`grid grid-cols-2 gap-x-4 gap-y-8 md:gap-x-6 md:gap-y-12 ${[3, 5, 6, 9].includes(fibres.length) ? 'md:grid-cols-3' : 'md:grid-cols-4'}`}>
              {fibres.map((fibre, i) => {
                const called = fibre.name || `Material ${i + 1}`
                return (
                  <li key={i} className="min-w-0">
                    {(fibre.photo || edit) && (
                      <div className="relative mb-4 aspect-4/5 overflow-hidden rounded-3xl md:mb-5">
                        {fibre.photo ? <Image src={fibre.photo} alt="" fill sizes="(max-width: 767px) 50vw, 400px" className="object-cover" /> : <NoPhoto />}
                      </div>
                    )}
                    {edit && <div className="mb-4 flex flex-wrap gap-2">{edit.photo(`fibres.${i}.photo`, called, 4 / 5)}</div>}
                    <h3 style={sized('fibres.name')} className={`${HEADING} text-[length:calc(clamp(1.6875rem,2.65vw,2.125rem)*var(--size))]`}>{words(`fibres.${i}.name`, fibre.name, 'Name')}</h3>
                    <p style={sized('fibres.text')} className={`${BODY} mt-2 text-[length:calc(0.9375rem*var(--size))] text-cream/88 md:text-[length:calc(1rem*var(--size))]`}>{words(`fibres.${i}.text`, fibre.text, 'What it brings', true)}</p>
                    {edit?.item('fibres', i, called)}
                  </li>
                )
              })}
            </ul>
            {edit?.add('fibres', 'Add a material')}
          </div>
        </section>
      )}

      {edit && (
        <section data-nav-theme="light" className={`${WIDE} pt-12 md:pt-14`}>
          <p className="mb-8 max-w-[60ch] text-[15px] leading-relaxed">From plant to rug: visitors see these one at a time as they scroll, ending with the photo and words below.</p>
          <ul className="grid grid-cols-2 gap-x-4 gap-y-8 md:grid-cols-4 md:gap-x-6">
            {steps.map((step, i) => {
              const called = step.name || `Step ${i + 1}`
              return (
                <li key={i} className="min-w-0">
                  <div className="relative mb-4 aspect-square overflow-hidden">
                    {step.photo ? <Image src={step.photo} alt="" fill sizes="(max-width: 767px) 50vw, 300px" className="object-contain" /> : <NoPhoto />}
                  </div>
                  <div className="mb-4 flex flex-wrap gap-2">{edit.photo(`steps.${i}.photo`, called, 1)}</div>
                  <h3 style={sized('steps.name')} className={`${HEADING} text-[length:calc(clamp(1.6875rem,2.65vw,2.125rem)*var(--size))] text-maroon`}>{words(`steps.${i}.name`, step.name, 'Step')}</h3>
                  <p style={sized('steps.text')} className={`${BODY} mt-2 text-[length:calc(1rem*var(--size))]`}>{words(`steps.${i}.text`, step.text, 'What happens', true)}</p>
                  {edit.item('steps', i, called)}
                </li>
              )
            })}
          </ul>
          {edit.add('steps', 'Add a step')}
        </section>
      )}

      {!edit && steps.length > 0 ? (
        <VanyaSteps
          steps={[
            ...steps.map((step) => ({ ...step, nameStyle: sized('steps.name'), textStyle: sized('steps.text') })),
            ...(page.craftTitle || page.craft || doc.craftPhoto ? [{ photo: doc.craftPhoto, name: page.craftTitle, text: page.craft, nameStyle: sized('page.craftTitle'), textStyle: sized('page.craft') }] : []),
          ]}
        />
      ) : (page.craftTitle || page.craft || doc.craftPhoto || edit) && (
        <section data-nav-theme="light" className={`${WIDE} grid grid-cols-[minmax(0,1fr)] items-center gap-8 py-12 md:gap-14 md:py-14 ${doc.craftPhoto || edit ? 'md:grid-cols-2' : 'md:py-24'}`}>
          {(doc.craftPhoto || edit) && (
            <div className="mx-auto w-full max-w-[500px]">
              {/* Multiplied, so a photograph on white paper stands on the page itself */}
              <div className="relative aspect-4/5 overflow-hidden rounded-3xl mix-blend-multiply">
                {doc.craftPhoto ? <Image src={doc.craftPhoto} alt="The whole Vanya rug, seen from above" fill sizes="(max-width: 767px) 100vw, 500px" className="object-contain" /> : <NoPhoto />}
              </div>
              {edit && <div className="mt-3 flex flex-wrap gap-2">{edit.photo('craftPhoto', 'the photo of the whole rug', 4 / 5)}</div>}
            </div>
          )}
          <div>
            {(page.craftTitle || edit) && <h2 style={sized('page.craftTitle')} className={`${HEADING} text-[length:calc(clamp(3.75rem,7.2vw,5.75rem)*var(--size))] text-maroon`}>{words('page.craftTitle', page.craftTitle, 'Heading', true)}</h2>}
            {(page.craft || edit) && <p style={sized('page.craft')} className="mt-5 max-w-[32rem] whitespace-pre-line text-[length:calc(1.125rem*var(--size))] font-semibold leading-[1.55] text-pretty lg:text-[length:calc(1.25rem*var(--size))]">{words('page.craft', page.craft, 'How it is made', true)}</p>}
          </div>
        </section>
      )}

      {(gallery.length > 0 || edit) && (
        <section aria-label="How it is made, in pictures" data-nav-theme="light" className={`${WIDE} pb-16 md:pb-24`}>
          {(page.galleryTitle || edit) && <h2 style={sized('page.galleryTitle')} className={`${HEADING} mb-8 text-[length:calc(clamp(3rem,5.6vw,4.5rem)*var(--size))]`}>{words('page.galleryTitle', page.galleryTitle, 'Heading for more photos (optional)', true)}</h2>}
          <ul className={`grid gap-4 md:gap-6 ${gallery.length === 1 ? 'mx-auto max-w-2xl grid-cols-1' : gallery.length % 3 && gallery.length < 5 ? 'grid-cols-2' : 'grid-cols-2 md:grid-cols-3'}`}>
            {gallery.map((item, i) => (
              <li key={i} className={`min-w-0 ${wideFirst && !i ? 'max-md:col-span-2' : ''}`}>
                <figure>
                  <div className={`relative aspect-4/5 overflow-hidden rounded-3xl ${wideFirst && !i ? 'max-md:aspect-4/3' : ''}`}>
                    {item.video ? <LoopVideo src={item.video} poster={item.photo} label={item.caption || 'The Vanya rug being made'} /> : item.photo ? <Image src={item.photo} alt={item.caption || 'The Vanya rug'} fill sizes={gallery.length === 1 ? '(max-width: 767px) 100vw, 672px' : '(max-width: 767px) 100vw, 600px'} className="object-cover" /> : <NoPhoto />}
                  </div>
                  {(item.caption || edit) && <figcaption style={sized('gallery.caption')} className={`${BODY} mt-3 text-[length:calc(1rem*var(--size))]`}>{words(`gallery.${i}.caption`, item.caption, 'Caption (optional)')}</figcaption>}
                </figure>
                {edit && <div className="mt-3 flex flex-wrap gap-2">{!item.video && edit.photo(`gallery.${i}.photo`, `photo ${i + 1}`, 4 / 5)}{edit.video(i)}</div>}
                {edit?.item('gallery', i, `photo ${i + 1}`)}
              </li>
            ))}
          </ul>
          {edit?.add('gallery', 'Add a photo or video')}
        </section>
      )}

      <section data-nav-theme="light" className="bg-olive py-14 md:py-22">
        <div className={`${WIDE} grid grid-cols-[minmax(0,1fr)] gap-7 md:grid-cols-[minmax(0,1fr)_minmax(0,1.7fr)] md:gap-14`}>
          <div>
            {(page.detailsTitle || edit) && <h2 style={sized('page.detailsTitle')} className={`${HEADING} mb-6 text-[length:calc(clamp(3.5rem,5.6vw,4.5rem)*var(--size))]`}>{words('page.detailsTitle', page.detailsTitle, 'Heading', true)}</h2>}
            {(page.button || edit) && (
              <Button href="/contact" style={sized('page.button')} className="inline-flex min-h-13 items-center justify-center rounded-full bg-forest px-9 py-2 text-center text-[length:calc(0.75rem*var(--size))] font-bold uppercase tracking-[0.16em] text-cream transition-colors duration-300 hover:bg-sage hover:text-forest">
                {words('page.button', page.button, 'Button')}
              </Button>
            )}
          </div>
          {(details.length > 0 || edit) && (
            <div>
              <dl className="border-t border-forest/25">
                {details.map((row, i) => (
                  <div key={i} className="grid gap-x-6 gap-y-0.5 border-b border-forest/25 py-4 lg:grid-cols-[170px_minmax(0,1fr)]">
                    <dt style={sized('details.name')} className="text-[length:calc(1.0625rem*var(--size))] font-bold leading-[1.65]">{words(`details.${i}.name`, row.name, 'Detail')}</dt>
                    <dd style={sized('details.text')} className={`${BODY} text-[length:calc(1.0625rem*var(--size))]`}>
                      {words(`details.${i}.text`, row.text, 'What it is', true)}
                      {edit?.item('details', i, row.name || `detail ${i + 1}`)}
                    </dd>
                  </div>
                ))}
              </dl>
              {edit?.add('details', 'Add a detail')}
            </div>
          )}
        </div>
      </section>
    </>
  )
}

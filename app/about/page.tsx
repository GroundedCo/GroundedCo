import Link from 'next/link'
import Image from 'next/image'
import BackLink from '@/components/BackLink'
import GrowingRoots from '@/components/GrowingRoots'
import { Fragment, type ReactNode } from 'react'
import { createAnonServerClient } from '@/lib/supabase/server'
import { ABOUT_ANCHORS, getAboutPage, isFiveHomes, isOneOfOneTitle, ROOTS_IMAGE } from '@/lib/about-page'
import { parseAbout, splitTitle, type AboutEntry, type AboutSection } from '@/lib/about-content'
import { pageMetadata } from '@/lib/seo'

export const metadata = pageMetadata(
  'About Us — Grounded',
  'The story behind Grounded: rugs woven from heritage, designed for you.',
)

interface RugPhoto {
  name: string
  url: string
}

const WOOL_STEPS = [
  { label: 'Shorn', src: '/images/wool_process/1_shearing.png', alt: 'Shears cutting through thick raw fleece' },
  { label: 'Carded', src: '/images/wool_process/3_carding.png', alt: 'Hands drawing wool across a wooden carding board' },
  { label: 'Spun', src: '/images/wool_process/5_spinning.png', alt: 'Hands working a thick coil of undyed wool' },
  { label: 'Wound', src: '/images/wool_process/6_yarn.png', alt: 'Balls and skeins of undyed yarn' },
]
// Each photograph hangs a little lower than the last
const WOOL_DROP = ['', 'md:mt-12', 'md:mt-24', 'md:mt-36']

// The site's two voices: Anton for headings, a small tracked label above them
const HEADING_CLASS = 'font-display uppercase tracking-tighter leading-[0.95] text-balance'
const LABEL_CLASS = 'font-sans font-bold text-xs tracking-[0.2em] uppercase sm:text-sm'

/** The newest rug from each collection, to stand beside the words about it. */
async function getCollectionPhotos(): Promise<{ fiveHomes?: RugPhoto; oneOfOne?: RugPhoto }> {
  try {
    const supabase = createAnonServerClient()
    const { data } = await supabase
      .from('featured_products')
      .select('name, subtitle, image, photos, is_one_of_one')
      .eq('is_visible', true)
      .order('created_at', { ascending: false })
    const rugs = data ?? []
    // The last gallery photo is the close-up; the first carries printed captions
    const photo = (rug: (typeof rugs)[number] | undefined) => {
      const url = rug && (rug.photos?.at(-1) || rug.image)
      return url ? { name: rug.name as string, url: url as string } : undefined
    }
    return {
      fiveHomes: photo(rugs.find((r) => !r.is_one_of_one && isFiveHomes(r.subtitle ?? ''))),
      oneOfOne: photo(rugs.find((r) => r.is_one_of_one)),
    }
  } catch {
    return {}
  }
}
/** Renders `**bold**` segments as <strong>; everything else as plain text. */
function renderInline(text: string): ReactNode {
  return text.split(/(\*\*[^*]+\*\*)/g).map((part, i) =>
    part.startsWith('**') && part.endsWith('**') ? (
      <strong key={i} className="font-bold">
        {part.slice(2, -2)}
      </strong>
    ) : (
      <Fragment key={i}>{part}</Fragment>
    ),
  )
}

function Collection({ entry, photo, flip }: { entry: AboutEntry; photo?: RugPhoto; flip: boolean }) {
  const [name, line] = splitTitle(entry.title)
  const anchor = isFiveHomes(entry.title) ? ABOUT_ANCHORS.fiveHomes : isOneOfOneTitle(entry.title) ? ABOUT_ANCHORS.oneOfOne : undefined
  return (
    <div id={anchor} className={`grid scroll-mt-24 items-center gap-8 ${photo ? 'md:grid-cols-2 md:gap-16' : ''}`}>
      {photo && (
        <figure className={flip ? 'md:order-2' : ''}>
          <div className="relative aspect-square overflow-hidden bg-cream/10">
            <Image src={photo.url} alt={photo.name} fill sizes="(max-width: 768px) 100vw, 520px" className="art-drift object-cover" />
          </div>
          <figcaption className="mt-3 text-base text-sage">{photo.name}</figcaption>
        </figure>
      )}
      <div className={photo ? '' : 'max-w-3xl'}>
        <h3 className={`${HEADING_CLASS} text-[clamp(3.25rem,7.5vw,6.5rem)]`}>{name}</h3>
        {line && <p className="mt-4 text-xl font-semibold text-sage sm:text-2xl text-balance">{line}</p>}
        <div className="mt-6 max-w-[34rem] space-y-4 text-base leading-[1.8] text-cream/85 sm:text-[17px]">
          {entry.body.map((para, i) => (
            <p key={i}>{renderInline(para)}</p>
          ))}
        </div>
      </div>
    </div>
  )
}

/** Points set as a ledger the first time, and as three short columns after that. */
function Points({ section, ledger }: { section: AboutSection; ledger: boolean }) {
  if (ledger) {
    return (
      <dl className="mt-10 border-t border-forest/20 sm:mt-14">
        {section.points.map((point) => (
          <div key={point.name} className="grid gap-3 border-b border-forest/20 py-8 md:grid-cols-2 md:items-center md:gap-16 md:py-10">
            <dt className={`${HEADING_CLASS} text-[clamp(2.75rem,5.6vw,5rem)]`}>{point.name}</dt>
            <dd className="max-w-[34rem] text-base leading-[1.8] text-forest/80 sm:text-[17px]">{renderInline(point.text)}</dd>
          </div>
        ))}
      </dl>
    )
  }
  return (
    <dl className="mt-10 grid gap-10 sm:mt-14 md:grid-cols-3 md:gap-12">
      {section.points.map((point) => (
        <div key={point.name}>
          <dt className="text-xl font-bold">{point.name}</dt>
          <dd className="mt-2 text-base leading-[1.75] text-forest/85">{renderInline(point.text)}</dd>
        </div>
      ))}
    </dl>
  )
}

export default async function AboutPage() {
  const [page, photos] = await Promise.all([getAboutPage(), getCollectionPhotos()])
  const { opening, intro, sections } = parseAbout(page.content)

  // The last sentence is the big one, with the roots growing out of it
  const big = opening.at(-1) ?? page.title
  const small = opening.slice(0, -1).join(' ')
  const firstPoints = sections.findIndex((s) => s.points.length > 0)

  const photoFor = (title: string) =>
    isFiveHomes(title) ? photos.fiveHomes : isOneOfOneTitle(title) ? photos.oneOfOne : undefined

  return (
    <main className="min-h-screen overflow-x-clip bg-cream font-sans text-forest">
      {/* Nav */}
      <nav className="sticky top-0 z-50 bg-cream/80 backdrop-blur-md border-b border-forest/10">
        <div className="max-w-6xl mx-auto px-6 md:px-12 flex items-center justify-between h-16">
          <BackLink
            href="/"
            className="font-sans text-forest/75 text-xs tracking-[0.2em] uppercase hover:text-forest transition-colors duration-200 flex items-center gap-2 min-h-11"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M10.5 19.5L3 12m0 0l7.5-7.5M3 12h18" />
            </svg>
            Back
          </BackLink>
          <Link href="/" aria-label="Grounded, home" className="inline-flex min-h-11 items-center font-display text-forest text-xl uppercase tracking-tighter">Grounded</Link>
          <div className="w-16" />
        </div>
      </nav>

      {/* The words stand on the ground; the roots grow from them */}
      <header className="pt-10 text-center sm:pt-14">
        {opening.length > 0 && <h1 className="sr-only">{page.title}</h1>}
        {small && (
          <p className="mx-auto mb-4 px-6 text-xs font-bold uppercase leading-relaxed tracking-[0.2em] text-balance text-forest/75 sm:mb-6 sm:text-base sm:tracking-[0.25em]">{small}</p>
        )}
        {opening.length > 0 ? (
          <p className={`${HEADING_CLASS} px-4 text-[clamp(3.75rem,11.6vw,13rem)]`}>{big}</p>
        ) : (
          <h1 className={`${HEADING_CLASS} px-4 text-[clamp(3.75rem,11.6vw,13rem)]`}>{big}</h1>
        )}
        {/* Multiplied, so the artwork's white paper becomes the page */}
        <div className="mx-auto mt-[-0.255em] max-w-[1500px] text-[clamp(3.75rem,11.6vw,13rem)] mix-blend-multiply">
          {page.image_url ? (
            // Artwork from admin has no traced branches to grow along, so it fades in whole
            <Image
              src={page.image_url}
              alt=""
              width={1500}
              height={844}
              priority
              quality={90}
              sizes="(max-width: 1500px) 100vw, 1500px"
              className="animate-fade-in h-auto w-full"
            />
          ) : (
            <GrowingRoots src={ROOTS_IMAGE} />
          )}
        </div>
      </header>

      {/* Introduction */}
      {intro.length > 0 && (
        <section className="mx-auto max-w-6xl px-6 pb-18 pt-12 md:px-12 md:pb-26 md:pt-18">
          <p className="max-w-5xl text-2xl leading-[1.4] tracking-[-0.015em] text-pretty sm:text-[2.25rem] sm:leading-[1.3]">{renderInline(intro[0])}</p>
          {intro.length > 1 && (
            <div className="mt-8 max-w-2xl space-y-5 text-base leading-[1.8] text-forest/80 sm:text-[17px] md:ml-auto md:mt-12">
              {intro.slice(1).map((para, i) => (
                <p key={i}>{renderInline(para)}</p>
              ))}
            </div>
          )}
        </section>
      )}

      {/* From fleece to yarn */}
      <section id={ABOUT_ANCHORS.making} aria-label="From fleece to yarn" className="scroll-mt-24 pb-20 md:pb-30">
        <ul className="flex snap-x snap-mandatory gap-3 overflow-x-auto px-6 [scrollbar-width:none] md:grid md:grid-cols-4 md:gap-5 md:overflow-visible md:px-12">
          {WOOL_STEPS.map((step, i) => (
            <li key={step.label} className={`w-[68vw] shrink-0 snap-center sm:w-[44vw] md:w-auto ${WOOL_DROP[i]}`}>
              <div className="relative aspect-[4/5] overflow-hidden bg-forest/10">
                <Image src={step.src} alt={step.alt} fill sizes="(max-width: 640px) 68vw, (max-width: 768px) 44vw, 25vw" className="object-cover" />
              </div>
              <p className={`${HEADING_CLASS} mt-4 text-4xl md:text-[clamp(2rem,3.6vw,3.25rem)]`}>{step.label}</p>
            </li>
          ))}
        </ul>
      </section>

      {sections.map((section, s) =>
        section.entries.length > 0 ? (
          <section key={s} className="bg-forest text-cream">
            <div className="mx-auto max-w-6xl px-6 py-18 md:px-12 md:py-26">
              <h2 className={`${LABEL_CLASS} text-sage`}>{section.title}</h2>
              <div className="mt-10 space-y-18 md:mt-14 md:space-y-26">
                {section.entries.map((entry, i) => (
                  <Collection key={entry.title} entry={entry} photo={photoFor(entry.title)} flip={i % 2 === 1} />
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
                {section.title}
              </h2>
              {section.body.length > 0 && (
                <div className="mt-6 max-w-2xl space-y-5 text-base leading-[1.8] text-forest/80 sm:text-[17px]">
                  {section.body.map((para, i) => (
                    <p key={i}>{renderInline(para)}</p>
                  ))}
                </div>
              )}
              {section.points.length > 0 && <Points section={section} ledger={s === firstPoints} />}
            </div>
          </section>
        ),
      )}

      {/* Where to go next */}
      <section className="relative md:flex md:min-h-[85svh] md:items-center">
        <div className="relative z-10 mx-auto w-full max-w-6xl px-6 pt-18 md:px-12 md:py-18">
          <h2 className={`${HEADING_CLASS} text-[clamp(4rem,9vw,8.5rem)] md:max-w-[4.5em]`}>Put down roots.</h2>
          <div className="mt-8 flex flex-col items-start gap-3 lg:flex-row lg:items-center lg:gap-9">
            <Link
              href="/studio"
              className="inline-flex h-13 items-center justify-center rounded-full bg-forest px-9 font-sans text-xs font-bold uppercase tracking-[0.16em] whitespace-nowrap text-cream transition-colors duration-300 hover:bg-sage hover:text-forest"
            >
              Design your own rug
            </Link>
            <Link href="/consult" className="group inline-flex min-h-11 items-center font-sans text-xs font-bold uppercase tracking-[0.16em] whitespace-nowrap">
              <span className="border-b border-forest/50 pb-1 transition-colors duration-300 group-hover:border-forest">Speak to us</span>
            </Link>
          </div>
        </div>
        {/* The plaster wall dissolves into the page: upwards on phones, leftwards beside the words.
            Square on phones, as the photograph is, so it is never enlarged */}
        <div className="relative -mt-16 aspect-square mix-blend-multiply [mask-image:linear-gradient(to_bottom,transparent,rgb(0_0_0/0.08)_10%,rgb(0_0_0/0.5)_28%,rgb(0_0_0/0.92)_46%,black_56%)] md:absolute md:inset-y-0 md:right-0 md:mt-0 md:aspect-auto md:w-[72%] md:[mask-image:linear-gradient(to_right,transparent,rgb(0_0_0/0.08)_12%,rgb(0_0_0/0.5)_32%,rgb(0_0_0/0.92)_50%,black_60%)]">
          <Image
            src="/images/prana-living-room.jpg"
            alt="A pale hand-woven wool rug in a living room, under a live-edge wooden table, with a garden beyond the glass"
            fill
            quality={90}
            sizes="(max-width: 768px) 100vw, 75vw"
            className="object-cover object-bottom"
          />
        </div>
      </section>

      {/* Footer strip */}
      <section className="border-t border-forest/10 py-10">
        <div className="max-w-6xl mx-auto px-6 md:px-12 flex flex-wrap gap-6 items-center justify-between">
          <span className="font-display text-forest/30 text-2xl uppercase tracking-tighter whitespace-nowrap">The Grounded Co</span>
          <div className="flex items-center gap-6">
            <Link href="/shipping" className="font-sans font-bold text-forest/75 text-xs tracking-[0.2em] uppercase hover:text-forest transition-colors">Shipping</Link>
            <Link href="/privacy" className="font-sans font-bold text-forest/75 text-xs tracking-[0.2em] uppercase hover:text-forest transition-colors">Privacy</Link>
            <Link href="/contact" className="font-sans font-bold text-forest/75 text-xs tracking-[0.2em] uppercase hover:text-forest transition-colors">Contact</Link>
          </div>
        </div>
      </section>
    </main>
  )
}

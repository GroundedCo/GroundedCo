import type { Metadata } from 'next'
import Image from 'next/image'
import { notFound } from 'next/navigation'
import { ViewTransition } from 'react'

import PageBar from '@/components/PageBar'
import CopyButton from '@/components/partners/CopyButton'
import s from '@/components/partners/Partners.module.css'
import WorkReel from '@/components/partners/WorkReel'
import SubFooter from '@/components/SubFooter'
import LoopVideo from '@/components/vanya/LoopVideo'
import { getPartners } from '@/lib/partners'
import { contactsOf, hasMade, placeOf } from '@/lib/partners-doc'
import { pageMetadata } from '@/lib/seo'

export const dynamic = 'force-dynamic' // changed in admin

type Props = { params: Promise<{ slug: string }> }

async function find({ params }: Props) {
  const [{ slug }, partners] = await Promise.all([params, getPartners()])
  return partners.find((p) => p.slug === slug)
}

export async function generateMetadata(props: Props): Promise<Metadata> {
  const p = await find(props)
  if (!p) return { title: 'Page not found — Grounded' }
  const about = p.about.replace(/\s+/g, ' ').trim()
  return pageMetadata(
    `${p.name}, ${p.practice} — Grounded Spatial Partner`,
    about.length > 160 ? `${about.slice(0, about.lastIndexOf(' ', 158))}…` : about,
    `/partners/${p.slug}`,
    // Resized: the originals are too heavy for some apps to show in a preview
    { url: `/_next/image?url=${encodeURIComponent(p.photo)}&w=1200&q=75`, alt: `A project by ${p.name}` },
  )
}

const HEADING = 'text-[clamp(2rem,3.6vw,3.1rem)] font-semibold leading-[1.08] tracking-tight text-balance'

export default async function PartnerPage(props: Props) {
  const p = await find(props)
  if (!p) notFound()

  const contacts = contactsOf(p)
  const facts = [['Rug', p.made.rug], ['Size', p.made.size], ['Material', p.made.material]].filter(([, value]) => value.trim())

  return (
    <main className="min-h-screen overflow-x-clip bg-cream font-sans text-[17px] leading-[1.6] text-forest">
      <PageBar href="/partners" label="All partners" direct />

      <ViewTransition name={`partner-${p.slug}`} share="partner-photo" default="none">
        <div className={s.hero}>
          <Image src={p.photo} alt={`Latest project by ${p.name}`} fill preload sizes="100vw" className="object-cover" />
        </div>
      </ViewTransition>
      <header className={s.nameplate}>
        <h1>{p.name}</h1>
        <p className="mt-3 text-cream/90">{placeOf(p)}</p>
      </header>

      <section className="mx-auto flex max-w-7xl flex-col items-start justify-between gap-7 px-6 pb-16 pt-10 md:px-12 md:pb-22 md:pt-16 lg:flex-row lg:items-end lg:gap-14">
        <p className="max-w-[46rem] whitespace-pre-line text-[clamp(1.3rem,2.2vw,1.9rem)] leading-[1.42] text-pretty">{p.about}</p>
        <a href="#contact" className="inline-flex min-h-13 shrink-0 items-center whitespace-nowrap rounded-full bg-forest px-7 text-base font-semibold text-cream transition-colors duration-300 hover:bg-sage hover:text-forest">
          Contact the studio
        </a>
      </section>

      {p.work.length > 0 && <div className="pb-20 md:pb-26"><WorkReel heading="Their work" work={p.work} /></div>}

      {hasMade(p) && (
        <section aria-labelledby="made" className="mx-auto grid max-w-7xl items-center gap-x-16 gap-y-8 px-6 pb-20 md:px-12 md:pb-26 lg:grid-cols-[1.2fr_0.8fr]">
          <div className={`${s.reveal} relative aspect-[5/4] overflow-hidden bg-olive`}>
            {p.made.video ? (
              <LoopVideo src={p.made.video} poster={p.made.photo} label={`${p.name}'s project with Grounded`} />
            ) : (
              <Image src={p.made.photo} alt={`${p.name}'s project with Grounded`} fill sizes="(max-width: 1023px) 100vw, 55vw" className="object-cover" />
            )}
          </div>
          <div>
            <h2 id="made" className={HEADING}>Made with Grounded</h2>
            {p.made.text.trim() && <p className="mt-4 max-w-[30rem] whitespace-pre-line text-pretty text-forest/80">{p.made.text}</p>}
            {facts.length > 0 && (
              <dl className="mt-7 border-t border-forest/20 text-base">
                {facts.map(([term, value]) => (
                  <div key={term} className="flex justify-between gap-6 border-b border-forest/20 py-3">
                    <dt className="text-forest/80">{term}</dt>
                    <dd className="text-right font-semibold">{value}</dd>
                  </div>
                ))}
              </dl>
            )}
          </div>
        </section>
      )}

      <section id="contact" aria-labelledby="contact-heading" className="scroll-mt-16 bg-forest text-cream md:scroll-mt-0">
        <div className="mx-auto grid max-w-7xl gap-x-14 gap-y-7 px-6 py-14 md:px-12 md:py-20 lg:grid-cols-[0.8fr_1.2fr]">
          <div>
            <h2 id="contact-heading" className={HEADING}>Contact the studio</h2>
            <p className="mt-3 text-cream/85">These reach {p.name} directly.</p>
          </div>
          <ul className="border-t border-cream/25 text-base">
            {contacts.map((c) => (
              <li key={c.label} className="grid min-h-15 grid-cols-[4.75rem_minmax(0,1fr)_auto] items-center gap-3 border-b border-cream/25 sm:grid-cols-[6.5rem_minmax(0,1fr)_auto]">
                <span className="text-cream/80">{c.label}</span>
                <a
                  href={c.href}
                  {...(c.href.startsWith('http') && { target: '_blank', rel: 'noopener noreferrer' })}
                  className="flex min-h-11 items-center font-semibold [overflow-wrap:anywhere] hover:text-sage focus-visible:outline-cream"
                >
                  {c.value}
                </a>
                <CopyButton value={c.value} label={c.label} />
              </li>
            ))}
          </ul>
        </div>
      </section>

      <SubFooter />
    </main>
  )
}

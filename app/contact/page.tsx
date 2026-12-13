import Image from 'next/image'
import Link from 'next/link'
import LooseThread from '@/components/LooseThread'
import PageBar from '@/components/PageBar'
import SubFooter from '@/components/SubFooter'
import { pageMetadata } from '@/lib/seo'
import { createAnonServerClient } from '@/lib/supabase/server'

export const metadata = pageMetadata(
  'Contact — Grounded',
  'Reach out to the Grounded team. We\'d love to hear from you.',
  '/contact',
)

interface ContactSettings {
  brand_name: string
  tagline: string
  email: string
  whatsapp: string
  location: string
  story_text: string
}

// Studio address and its Google Maps place link (from the business's own share link).
const STUDIO_ADDRESS = 'Puthiya Palli Masjid, Irumbichi Road, Mattancherry, Kochi, Kerala 682002'
const STUDIO_MAP_URL = 'https://share.google/GAw7nR5Tb9vlD9cRM'

// Only brand copy has fallbacks — contact details are never invented.
const EMPTY: ContactSettings = {
  brand_name: '',
  tagline: '',
  email: '',
  whatsapp: '',
  location: '',
  story_text: '',
}

async function getContactSettings(): Promise<ContactSettings> {
  try {
    const supabase = createAnonServerClient()
    const { data, error } = await supabase
      .from('contact_settings')
      .select('*')
      .order('updated_at', { ascending: false })
      .limit(1)
      .single()
    if (error || !data) return EMPTY
    return {
      brand_name: data.brand_name?.trim() ?? '',
      tagline: data.tagline?.trim() ?? '',
      email: data.email?.trim() ?? '',
      whatsapp: data.whatsapp?.trim() ?? '',
      location: data.location?.trim() ?? '',
      story_text: data.story_text?.trim() ?? '',
    }
  } catch {
    return EMPTY
  }
}

const HEADING = 'font-display uppercase leading-[0.98] tracking-tighter text-balance'

/** Indian mobile numbers in their usual two halves; anything else as it was typed in admin. */
const spaced = (phone: string) => phone.replace(/^(\+91)\s*(\d{5})(\d{5})$/, '$1 $2 $3')

function ContactLine({ href, external, label, value }: { href: string; external?: boolean; label: string; value: string }) {
  return (
    <li className="border-t border-forest/20 last:border-b">
      <a
        href={href}
        {...(external ? { target: '_blank', rel: 'noopener noreferrer' } : {})}
        className="group block py-6 transition-colors duration-300 hover:text-maroon"
      >
        <span className="block text-base text-forest/75">{label}</span>
        <span className="strand mt-1.5 inline-block pb-2 font-display text-[clamp(1.75rem,3vw,2.625rem)] leading-tight tracking-tight wrap-anywhere">
          {value}
        </span>
      </a>
    </li>
  )
}

export default async function ContactPage() {
  const contact = await getContactSettings()
  const brand = contact.brand_name || 'Grounded'
  const tagline = contact.tagline || 'Woven from heritage, designed for you.'
  const whatsappDigits = contact.whatsapp.replace(/[^0-9]/g, '')

  // A short opening line in the admin text is its title
  const paragraphs = contact.story_text.split(/\n+/).map((p) => p.trim()).filter(Boolean)
  const titled = paragraphs.length > 1 && paragraphs[0].length <= 80 && !/[.!?]$/.test(paragraphs[0])
  const storyHeading = titled ? paragraphs[0] : 'Our story'
  const [lead, ...rest] = titled ? paragraphs.slice(1) : paragraphs

  return (
    <main className="min-h-screen overflow-x-clip bg-cream font-sans text-forest">
      <PageBar />

      <section className="mx-auto grid max-w-7xl grid-cols-[minmax(0,1fr)] gap-y-14 px-6 pt-8 md:px-12 md:pb-20 md:pt-2 lg:grid-cols-2 lg:gap-x-14 lg:pb-26 xl:gap-x-20">
        <div className="flex flex-col justify-between gap-y-12 lg:pt-4">
          <header>
            <h1 className={`${HEADING} text-[clamp(4rem,8vw,7rem)] text-maroon`}>Get in touch</h1>
            <p className="mt-6 max-w-[30rem] text-[17px] leading-[1.7] text-forest/80 text-pretty">{tagline}</p>
          </header>

          <div>
            <ul>
              {whatsappDigits && (
                <ContactLine
                  href={`https://wa.me/${whatsappDigits}`}
                  external
                  label="Chat with us directly on WhatsApp"
                  value={spaced(contact.whatsapp)}
                />
              )}
              {contact.email && (
                <ContactLine
                  href={`mailto:${contact.email}`}
                  label="Write to us. We reply within 24 hours"
                  value={contact.email.toLowerCase()}
                />
              )}
            </ul>
            <p className="mt-6 text-[17px] leading-[1.7] text-forest/80">
              Choosing a rug for a room?{' '}
              <Link href="/consult" className="font-semibold whitespace-nowrap text-forest underline decoration-forest/35 underline-offset-4 transition-colors hover:text-maroon hover:decoration-maroon">
                Tell us about it
              </Link>
              .
            </p>
          </div>
        </div>

        {/* The studio's address, on a maker's tag hung by a loose thread */}
        <div className="relative -mx-6 aspect-4/5 bg-olive md:mx-0">
          <Image
            src="/images/wool_process/6_yarn.png"
            alt="Balls and skeins of undyed wool yarn in window light"
            fill
            priority
            sizes="(max-width: 1023px) 100vw, 600px"
            className="object-cover"
          />
          <div className="absolute left-1/4 top-[22.67%] md:left-[10%] md:top-[26.67%]">
            <a
              href={STUDIO_MAP_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="maker-tag group absolute -left-22 -top-5 block w-44 md:-left-26 md:w-52 xl:-left-30 xl:w-60"
            >
              <span className="maker-tag-card block bg-forest px-5 pb-6 pt-14 text-cream md:px-6 xl:px-7 xl:pb-8">
                <span className="block font-display text-2xl uppercase leading-[0.98] tracking-tighter text-sage text-balance md:text-[2rem]">{brand}</span>
                <span className="mt-3 block text-sm leading-relaxed text-cream/90 md:text-base md:leading-relaxed">{STUDIO_ADDRESS}</span>
                <span className="mt-4 inline-block text-sm font-semibold underline decoration-cream/40 underline-offset-4 transition-colors group-hover:decoration-cream md:text-base">
                  Open in Maps
                </span>
              </span>
            </a>
          </div>
          {/* After the tag, so the thread is tied through its eyelet */}
          <LooseThread shape="tagShort" still width={5} className="absolute inset-0 size-full md:hidden" />
          <LooseThread shape="tag" still className="absolute inset-0 hidden size-full md:block" />
        </div>
      </section>

      {lead && (
        <section aria-labelledby="story" className="bg-forest text-cream">
          <div className="mx-auto grid max-w-7xl grid-cols-[minmax(0,1fr)] gap-y-10 px-6 py-20 md:px-12 md:py-28 lg:grid-cols-[minmax(0,0.72fr)_minmax(0,1.28fr)] lg:gap-x-14 xl:gap-x-20">
            <h2 id="story" className={`${HEADING} text-[clamp(2.75rem,5vw,4.5rem)] text-sage`}>{storyHeading}</h2>
            <div>
              <p className="max-w-[44rem] text-xl leading-[1.6] text-pretty md:text-2xl md:leading-[1.55]">{lead}</p>
              {rest.length > 0 && (
                <div className="mt-10 gap-x-12 text-[17px] leading-[1.7] text-cream/85 md:columns-2">
                  {rest.map((para, i) => (
                    <p key={i} className="mb-5 [orphans:3] [widows:3] text-pretty">{para}</p>
                  ))}
                </div>
              )}
              <Link
                href="/about"
                className="mt-8 inline-flex h-14 items-center justify-center rounded-full bg-cream px-9 text-xs font-bold uppercase tracking-[0.16em] whitespace-nowrap text-forest transition-colors duration-300 hover:bg-sage"
              >
                See how we make them
              </Link>
            </div>
          </div>
        </section>
      )}

      <SubFooter />
    </main>
  )
}

import { photo } from './about-doc.ts'
import type { PartnerLogo } from './partner-logo.ts'

/**
 * The studios shown at /partners, each with a page of its own. Edited in /admin/partners and kept
 * as JSON in site_pages (slug PARTNERS_SLUG). Visitors see a studio once it is switched on and
 * complete (see missingDetails). These are not the registrations, which have their own table.
 */

export const PARTNERS_SLUG = 'partners-showcase'

export interface PartnerProject { photo: string; name: string; place: string }

export interface Partner {
  id: string
  /** Its address under /partners. Fixed when first saved, so shared links keep working. */
  slug: string
  shown: boolean
  name: string
  practice: string
  city: string
  about: string
  photo: string
  /** On their closed book on phones. Without one the book keeps our colours. */
  logo: PartnerLogo | null
  phone: string
  email: string
  instagram: string
  website: string
  work: PartnerProject[]
  /** What they made with Grounded. Left off the page while there is no photo or video. */
  made: { photo: string; video: string; text: string; rug: string; size: string; material: string }
}

export const EMPTY_PARTNER: Omit<Partner, 'id'> = {
  slug: '', shown: false, name: '', practice: '', city: '', about: '', photo: '', logo: null,
  phone: '', email: '', instagram: '', website: '', work: [],
  made: { photo: '', video: '', text: '', rug: '', size: '', material: '' },
}

/* ─── Contact details ─────────────────────────────── */

/** "studio.com" or a full address → a full address, or '' if it is not one. */
export function websiteUrl(text: string): string {
  const typed = text.trim()
  if (!typed) return ''
  try {
    const url = new URL(/^[a-z][a-z\d+.-]*:/i.test(typed) ? typed : `https://${typed}`)
    return /^https?:$/.test(url.protocol) && url.hostname.includes('.') ? url.href : ''
  } catch {
    return ''
  }
}

/** "@studio", "studio" or a profile address → "studio", or '' if it is not one. */
export function instagramName(text: string): string {
  const name = text.trim().replace(/^(https?:\/\/)?(www\.)?instagram\.com\//i, '').replace(/^@/, '').split(/[/?#]/)[0]
  return /^[\w.]{1,30}$/.test(name) ? name : ''
}

export const isEmail = (text: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(text.trim())
export const isPhone = (text: string) => /^[+\d][\d\s()-]*$/.test(text.trim()) && text.replace(/\D/g, '').length >= 7

export interface Contact { label: string; value: string; href: string }

/** The ways to reach a studio, leaving out anything empty or mistyped. */
export function contactsOf(p: Partner): Contact[] {
  const site = websiteUrl(p.website)
  const insta = instagramName(p.instagram)
  return [
    isPhone(p.phone) && { label: 'Phone', value: p.phone.trim(), href: `tel:${p.phone.replace(/[^\d+]/g, '')}` },
    isEmail(p.email) && { label: 'Email', value: p.email.trim(), href: `mailto:${p.email.trim()}` },
    insta && { label: 'Instagram', value: `@${insta}`, href: `https://www.instagram.com/${insta}/` },
    site && { label: 'Website', value: site.replace(/^https?:\/\/(www\.)?/, '').replace(/\/$/, ''), href: site },
  ].filter((c): c is Contact => !!c)
}

/* ─── What visitors see ───────────────────────────── */

/** What is still needed before visitors can see a studio. */
export function missingDetails(p: Partner): string[] {
  return [
    !p.name.trim() && 'name',
    !p.practice.trim() && 'practice',
    !p.about.trim() && 'introduction',
    !p.photo && 'photo',
    contactsOf(p).length === 0 && 'a contact',
  ].filter((need): need is string => !!need)
}

export const isPublic = (p: Partner) => p.shown && missingDetails(p).length === 0
export const placeOf = (p: Partner) => [p.practice, p.city].map((s) => s.trim()).filter(Boolean).join(', ')
export const hasMade = (p: Partner) => !!(p.made.photo || p.made.video)

const WORDS = ['No', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten']
export const countOf = (n: number) => `${WORDS[n] ?? n} ${n === 1 ? 'studio is' : 'studios are'} registered with Grounded.`

/** An address for a new studio that no other one has. */
export function slugFor(name: string, id: string, taken: string[]): string {
  const base = name.normalize('NFKD').toLowerCase().replace(/&/g, ' and ').replace(/[\u0300-\u036f'’]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '') || `studio-${id.slice(0, 6)}`
  let slug = base
  for (let n = 2; taken.includes(slug); n++) slug = `${base}-${n}`
  return slug
}

/* ─── Reading it back ─────────────────────────────── */

type Loose = Record<string, unknown>
const loose = (v: unknown): Loose => (v && typeof v === 'object' ? (v as Loose) : {})
const str = (v: unknown) => (typeof v === 'string' ? v : '')

function readLogo(value: unknown): PartnerLogo | null {
  const l = loose(value)
  const src = photo(l.src)
  const size = (v: unknown) => (typeof v === 'number' && v > 0 && Number.isFinite(v) ? v : 0)
  const colour = (v: unknown) => (/^#[\da-f]{6}$/i.test(str(v)) ? str(v) : '')
  const logo = { src, width: size(l.width), height: size(l.height), ground: colour(l.ground), ink: colour(l.ink) }
  return Object.values(logo).every(Boolean) ? logo : null
}

function readPartner(value: unknown): Partner | null {
  const p = loose(value)
  const made = loose(p.made)
  if (!str(p.id) || !str(p.slug)) return null
  return {
    id: str(p.id), slug: str(p.slug), shown: p.shown === true,
    name: str(p.name), practice: str(p.practice), city: str(p.city), about: str(p.about), photo: photo(p.photo), logo: readLogo(p.logo),
    phone: str(p.phone), email: str(p.email), instagram: str(p.instagram), website: str(p.website),
    work: (Array.isArray(p.work) ? p.work : []).map(loose)
      .map((w) => ({ photo: photo(w.photo), name: str(w.name), place: str(w.place) }))
      .filter((w) => w.photo),
    made: { photo: photo(made.photo), video: photo(made.video), text: str(made.text), rug: str(made.rug), size: str(made.size), material: str(made.material) },
  }
}

/** The saved studios, in order. Null when what is saved cannot be read, so it is never saved over. */
export function readPartners(content: string | null | undefined): Partner[] | null {
  if (!content) return []
  try {
    const saved = loose(JSON.parse(content))
    return Array.isArray(saved.partners) ? saved.partners.map(readPartner).filter((p): p is Partner => !!p) : null
  } catch {
    return null
  }
}

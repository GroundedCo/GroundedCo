import { photo } from './about-doc'

/**
 * The founders, at /founders. Every word, photograph and size is edited
 * in /admin/pages/founders and kept as JSON in site_pages (slug FOUNDERS_SLUG), like the About page.
 * Visitors see none of it until both founders are complete (see missingDetails).
 */

export const FOUNDERS_SLUG = 'founders-design'

/** Where the face is in a photograph, in percent from its top left. */
export interface Focus { x: number; y: number }

export interface Founder {
  name: string
  role: string
  /** The heading, then the testimonial, its first part larger */
  heading: string
  lead: string
  more: string
  photo: string
  focus: Focus
}

export interface FoundersDoc {
  /** Kept off the website even when it is complete */
  hidden: boolean
  page: { quote: string; by: string; closing: string; button: string }
  founders: [Founder, Founder]
  /** Percentages, by sizeKey. Anything not listed is at its own 100%. */
  sizes: Record<string, number>
}

/* ─── Sizes ───────────────────────────────────────── */

export const SIZE_STEP = 5
/** How far each kind of thing can go before the page around it stops fitting. */
export const SIZE_LIMITS = {
  text: [70, 130],
  zoom: [100, 200],
  height: [75, 130],
} as const
export type SizeKind = keyof typeof SIZE_LIMITS

/** 'founders.0.name' → 'founders-0-name': dots would be read as places inside `sizes`. */
export const sizeKey = (path: string) => path.replaceAll('.', '-')

export const kindOf = (key: string): SizeKind =>
  /-zoom-/.test(key) ? 'zoom' : /-height/.test(key) ? 'height' : 'text'

export function fitSize(key: string, size: number) {
  const [least, most] = SIZE_LIMITS[kindOf(key)]
  return Math.min(most, Math.max(least, Math.round(size)))
}

export const sizeOf = (doc: FoundersDoc, key: string) => doc.sizes[key] ?? 100

/* ─── Keeping the face in view ────────────────────── */

/** How far a zoomed photograph moves to bring the face to the middle, without baring an edge. In frames. */
export const shiftOf = (at: number, zoom: number) => Math.min(at * (zoom - 1), Math.max((at - 1) * (zoom - 1), 0.5 - at))

/** Where in the photograph a point in its frame falls, both from 0 to 1. The reverse of how it is drawn. */
export function pointInPhoto(point: number, at: number, zoom: number, frame: number, picture: number) {
  const unzoomed = (point - shiftOf(at, zoom) - at) / zoom + at
  return Math.min(1, Math.max(0, (unzoomed * frame - (frame - picture) * at) / picture))
}

/* ─── The page before it is first saved ───────────── */

/** Where a face usually is, until it is clicked in the editor. */
export const FACE: Focus = { x: 50, y: 38 }

export const EMPTY_FOUNDERS: FoundersDoc = {
  hidden: true, // complete, but shown only once it is turned on in admin
  page: {
    quote: '“We founded The Grounded to unite earthy fibers with a conscious, foundational community—creating bespoke art that ages gracefully.”',
    by: 'Athulya and Nousil',
    closing: 'Choosing a rug for a room? We would like to hear about it.',
    button: 'Talk to us',
  },
  founders: [
    {
      name: 'Athulya',
      role: 'Earthy Fibers, Artisanal Process & Functional Art',
      heading: 'I’m Athulya',
      lead: 'For me, the home has always been a sanctuary—the one place where slow living should feel effortless. I set out to craft for that sanctuary from earthy fibers that refuse to compete with time, welcoming patina instead of hiding from it.',
      more: 'At the heart of those pieces is artisanal process as functional art: bespoke proportions, deliberate handwork, and tactile restraint. Every weave is made to serve daily ritual—holding light, touch, and memory—so art is never distant from utility, only deeper for being lived with.',
      photo: '/images/founders/athulya.webp',
      focus: { x: 50, y: 30 },
    },
    {
      name: 'Nousil',
      role: 'Heritage, Craft & Foundational Community',
      heading: 'I’m Nousil',
      lead: 'For me, the origin was always the people behind the loom. I wanted to honor our artisans and time-honored craftsmanship as a conscious, foundational community—protecting bespoke skill, dignified livelihoods, and living heritage so craft stays vital in the home rather than fading into nostalgia.',
      more: '',
      photo: '/images/founders/nousil.webp',
      focus: { x: 50, y: 33 },
    },
  ],
  sizes: {},
}

/** What to call a founder, even while the name is empty. */
export const calledOf = (doc: FoundersDoc, i: number) => doc.founders[i].name.trim() || ['Founder one', 'Founder two'][i]

/** What is still needed before visitors can see the founders. */
export function missingDetails(doc: FoundersDoc): string[] {
  return doc.founders.flatMap((f, i) => {
    const needs = [!f.name.trim() && 'name', !f.photo && 'photo', !f.lead.trim() && 'testimonial'].filter(Boolean)
    return needs.length ? [`${calledOf(doc, i)}: ${needs.join(', ')}`] : []
  })
}

export const isPublic = (doc: FoundersDoc) => !doc.hidden && missingDetails(doc).length === 0

/* ─── Reading it back ─────────────────────────────── */

type Loose = Record<string, unknown>
const loose = (v: unknown): Loose => (v && typeof v === 'object' ? (v as Loose) : {})
const str = (v: unknown, or = '') => (typeof v === 'string' ? v : or)
const percent = (v: unknown, or: number) => (typeof v === 'number' && v >= 0 && v <= 100 ? v : or)

function readFounder(value: unknown): Founder {
  const f = loose(value)
  const focus = loose(f.focus)
  return {
    name: str(f.name), role: str(f.role), heading: str(f.heading), lead: str(f.lead), more: str(f.more),
    photo: photo(f.photo),
    focus: { x: percent(focus.x, FACE.x), y: percent(focus.y, FACE.y) },
  }
}

function readDoc(value: unknown): FoundersDoc | null {
  const d = loose(value)
  if (!Array.isArray(d.founders)) return null
  const page = loose(d.page)
  const { page: p } = EMPTY_FOUNDERS
  return {
    hidden: d.hidden === true,
    page: { quote: str(page.quote, p.quote), by: str(page.by, p.by), closing: str(page.closing, p.closing), button: str(page.button, p.button) },
    founders: [readFounder(d.founders[0]), readFounder(d.founders[1])],
    sizes: Object.fromEntries(
      Object.entries(loose(d.sizes))
        .filter((s): s is [string, number] => typeof s[1] === 'number' && Number.isFinite(s[1]))
        .map(([key, size]) => [key, fitSize(key, size)]),
    ),
  }
}

/** What is saved: the page, and the one it replaced so it can be brought back. */
export function readSavedFounders(content: string | null | undefined): { doc: FoundersDoc; previous: FoundersDoc | null } | null {
  if (!content) return null
  try {
    const saved = loose(JSON.parse(content))
    const doc = readDoc(saved.doc)
    return doc && { doc, previous: readDoc(saved.previous) }
  } catch {
    return null
  }
}

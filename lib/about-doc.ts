import { parseAbout, splitTitle } from './about-content.ts'

/**
 * The About page with a place of its own for every word and photograph, edited in
 * /admin/pages/about. It is kept as JSON in site_pages (slug DESIGN_SLUG). Until it is first
 * saved, the page is worked out from the plain text in the 'about' row (see docFromText).
 */

export const DESIGN_SLUG = 'about-design'

/** The brand's roots, redrawn at 3840px. Any other artwork uploaded in admin takes its place. */
export const ROOTS_IMAGE = '/images/grounded-roots.webp'

/** Places on the About page that other pages link straight to. */
export const ABOUT_ANCHORS = {
  making: 'making',
  fiveHomes: '5-homes',
  oneOfOne: 'one-of-1',
} as const

export const isFiveHomes = (text: string) => /5\s*homes/i.test(text)
export const isOneOfOneTitle = (text: string) => /one[\s-]of[\s-](1|one)/i.test(text)

/* ─── Marked text ─────────────────────────────────── */

/** The words the thread sews under, and the words lit as the rug is drawn, measured and woven. */
export type Highlight = 'seam' | 'sketch' | 'blueprint' | 'woven'
export type Mark = Highlight | 'bold'
export interface Run { text: string; mark?: Mark }

export const STAGES: Highlight[] = ['sketch', 'blueprint', 'woven']

const TOKEN = /\[\[(seam|sketch|blueprint|woven)\|([^\]]+)\]\]|\*\*([^*]+)\*\*/g

/** "an [[sketch|original artwork]], **by hand**" → its plain and marked pieces, in order. */
export function readRuns(text: string): Run[] {
  const runs: Run[] = []
  let at = 0
  for (const m of text.matchAll(TOKEN)) {
    if (m.index > at) runs.push({ text: text.slice(at, m.index) })
    runs.push(m[1] ? { text: m[2], mark: m[1] as Highlight } : { text: m[3], mark: 'bold' })
    at = m.index + m[0].length
  }
  if (at < text.length) runs.push({ text: text.slice(at) })
  return runs
}

export function writeRuns(runs: Run[]): string {
  const joined: Run[] = []
  for (const run of runs) {
    const last = joined.at(-1)
    if (last && last.mark === run.mark) last.text += run.text
    else if (run.text) joined.push({ ...run })
  }
  return joined
    .map(({ text, mark }) => {
      if (!mark || !text.trim()) return text
      const clean = text.replace(/[[\]*]/g, '')
      return mark === 'bold' ? `**${clean}**` : `[[${mark}|${clean}]]`
    })
    .join('')
}

export const plainText = (text: string) => readRuns(text).map((r) => r.text).join('')

/** Marks the letters from one place to another, or clears them. Each highlight is used once. */
export function markRange(text: string, from: number, to: number, mark: Mark | undefined): string {
  const runs = readRuns(text)
  const letters = runs.flatMap((r) => r.text.split('').map((letter) => ({ letter, mark: r.mark })))
  while (from < to && /\s/.test(letters[from]?.letter ?? '')) from++
  const line = letters.findIndex((l, i) => i >= from && i < to && l.letter === '\n')
  if (line >= 0) to = line
  while (to > from && /\s/.test(letters[to - 1]?.letter ?? '')) to--
  if (to <= from) return text
  return writeRuns(
    letters.map((l, i) => {
      if (i >= from && i < to) return { text: l.letter, mark }
      return { text: l.letter, mark: mark && mark !== 'bold' && l.mark === mark ? undefined : l.mark }
    }),
  )
}

export const paragraphs = (text: string) => text.split(/\n+/).map((p) => p.trim()).filter(Boolean)

/* ─── The page ────────────────────────────────────── */

export interface AboutPoint { name: string; text: string }

export interface AboutEntry {
  /** Which collection this is, however it is renamed: product pages link to it */
  key: 'fiveHomes' | 'oneOfOne' | ''
  title: string
  line: string
  text: string
  /** Empty shows the newest rug of the collection */
  photo: string
}

export interface AboutSection {
  title: string
  text: string
  entries: AboutEntry[]
  points: AboutPoint[]
}

export interface AboutDoc {
  title: string
  small: string
  big: string
  /** Empty shows the brand's roots, growing */
  banner: string
  lead: string
  line: string
  rest: string
  story: string
  wool: { label: string; photo: string }[]
  sections: AboutSection[]
  closing: { title: string; button: string; link: string; photo: string }
}

export const WOOL_STEPS = [
  { label: 'Shorn', src: '/images/wool_process/1_shearing.png', alt: 'Shears cutting through thick raw fleece' },
  { label: 'Carded', src: '/images/wool_process/3_carding.png', alt: 'Hands drawing wool across a wooden carding board' },
  { label: 'Spun', src: '/images/wool_process/5_spinning.png', alt: 'Hands working a thick coil of undyed wool' },
  { label: 'Wound', src: '/images/wool_process/6_yarn.png', alt: 'Balls and skeins of undyed yarn' },
]

export const CLOSING_PHOTO = {
  src: '/images/prana-living-room.jpg',
  alt: 'A pale hand-woven wool rug in a living room, under a live-edge wooden table, with a garden beyond the glass',
}

const CLOSING = { title: 'Put down roots.', button: 'Design your own rug', link: 'Speak to us', photo: '' }

/** "Built on a conviction: a rug should…. The rest" → the lead-in, the line worth setting large, the rest. */
function splitOpening(text: string) {
  const first = text.match(/^[\s\S]*?[.!?](?=\s|$)/)?.[0] ?? text
  const colon = first.indexOf(':')
  const line = (colon > 0 ? first.slice(colon + 1) : first).replace(/\*\*/g, '').trim()
  return {
    lead: colon > 0 ? first.slice(0, colon + 1) : '',
    // Set on its own, it starts like a sentence
    line: line.charAt(0).toUpperCase() + line.slice(1),
    rest: text.slice(first.length).trim(),
  }
}

/** The page as it is laid out from plain text, with the phrases first chosen for the thread. */
export function docFromText(title: string, content: string, banner: string): AboutDoc {
  const { opening, intro, sections } = parseAbout(content)
  const { lead, line, rest } = splitOpening(intro[0] ?? '')
  return {
    title,
    small: opening.slice(0, -1).join(' '),
    big: opening.at(-1) ?? title,
    banner,
    lead,
    line: line.replace(/anchor a room/i, '[[seam|$&]]'),
    rest,
    story: intro
      .slice(1)
      .join('\n\n')
      .replace(/original artwork/i, '[[sketch|$&]]')
      .replace(/custom CAD blueprints/i, '[[blueprint|$&]]')
      .replace(/brought to life by hand/i, '[[woven|$&]]'),
    wool: WOOL_STEPS.map(({ label }) => ({ label, photo: '' })),
    sections: sections.map((s) => ({
      title: s.title,
      text: s.body.join('\n\n'),
      entries: s.entries.map((e, i) => {
        const [name, under] = splitTitle(e.title)
        // Points typed under a collection belong to its words
        const stray = i === s.entries.length - 1 ? s.points.map((p) => `${p.name}: ${p.text}`) : []
        return {
          key: isFiveHomes(e.title) ? 'fiveHomes' : isOneOfOneTitle(e.title) ? 'oneOfOne' : '',
          title: name,
          line: under ?? '',
          text: [...e.body, ...stray].join('\n\n'),
          photo: '',
        }
      }),
      points: s.entries.length ? [] : s.points,
    })),
    closing: CLOSING,
  }
}

/* ─── Reading it back ─────────────────────────────── */

type Loose = Record<string, unknown>
const loose = (v: unknown): Loose => (v && typeof v === 'object' ? (v as Loose) : {})
const list = (v: unknown): Loose[] => (Array.isArray(v) ? v.map(loose) : [])
const str = (v: unknown, or = '') => (typeof v === 'string' ? v : or)
// next/image stops the whole page for a picture from anywhere not listed in next.config.ts
export const photo = (v: unknown) =>
  /^(\/(?!\/)|https:\/\/(images\.unsplash\.com|grounded-api\.app\.vazhemadom\.com)\/)/.test(str(v)) ? str(v) : ''

function readDoc(value: unknown): AboutDoc | null {
  const d = loose(value)
  if (typeof d.big !== 'string' || !Array.isArray(d.sections)) return null
  const wool = list(d.wool)
  const closing = loose(d.closing)
  return {
    title: str(d.title, 'About Us'),
    small: str(d.small),
    big: d.big,
    banner: photo(d.banner),
    lead: str(d.lead),
    line: str(d.line),
    rest: str(d.rest),
    story: str(d.story),
    wool: WOOL_STEPS.map((step, i) => ({ label: str(wool[i]?.label, step.label), photo: photo(wool[i]?.photo) })),
    sections: list(d.sections).map((s) => ({
      title: str(s.title),
      text: str(s.text),
      entries: list(s.entries).map((e) => ({
        key: e.key === 'fiveHomes' || e.key === 'oneOfOne' ? e.key : '',
        title: str(e.title),
        line: str(e.line),
        text: str(e.text),
        photo: photo(e.photo),
      })),
      points: list(s.points).map((p) => ({ name: str(p.name), text: str(p.text) })),
    })),
    closing: {
      title: str(closing.title, CLOSING.title),
      button: str(closing.button, CLOSING.button),
      link: str(closing.link, CLOSING.link),
      photo: photo(closing.photo),
    },
  }
}

/** What is saved: the page, and the one it replaced so it can be brought back. */
export function readSaved(content: string | null | undefined): { doc: AboutDoc; previous: AboutDoc | null } | null {
  if (!content) return null
  try {
    const saved = loose(JSON.parse(content))
    const doc = readDoc(saved.doc)
    return doc && { doc, previous: readDoc(saved.previous) }
  } catch {
    return null
  }
}

/** The page without anything left empty, as visitors see it. */
export function withoutBlanks(doc: AboutDoc): AboutDoc {
  const has = (...texts: string[]) => texts.some((t) => plainText(t).trim())
  return {
    ...doc,
    big: has(doc.big) ? doc.big : doc.title,
    sections: doc.sections
      .map((s) => ({
        ...s,
        entries: s.entries.filter((e) => has(e.title, e.line, e.text)),
        points: s.points.filter((p) => has(p.name, p.text)),
      }))
      .filter((s) => s.entries.length || s.points.length || has(s.title, s.text)),
  }
}

/** A copy of the page with one thing changed: setAt(doc, 'wool.2.label', 'Spun'). */
export function setAt<T>(target: T, path: string, value: unknown): T {
  const [key, ...rest] = path.split('.')
  const next = rest.length ? setAt((target as Loose)[key], rest.join('.'), value) : value
  if (Array.isArray(target)) return target.map((item, i) => (i === Number(key) ? next : item)) as T
  return { ...target, [key]: next }
}

export const getAt = (target: unknown, path: string): unknown =>
  path.split('.').reduce<unknown>((value, key) => (value as Loose | undefined)?.[key], target)

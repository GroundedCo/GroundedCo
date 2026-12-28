import { photo } from './about-doc'
import { fitSize } from './founders-doc'

/**
 * Vanya, the Bharat Edition rug, at /vanya. Every word, photograph and size is edited in
 * /admin/pages/vanya and kept as JSON in site_pages (slug VANYA_SLUG), like the About page.
 */

export const VANYA_SLUG = 'vanya-design'

export interface VanyaFibre { photo: string; name: string; text: string }
/** With a video, the photograph is what shows until it plays */
export interface VanyaPhoto { photo: string; video: string; caption: string }
/** One step on the way from plant to rug */
export interface VanyaStep { photo: string; name: string; text: string }
export interface VanyaDetail { name: string; text: string }

export interface VanyaDoc {
  hero: string
  page: {
    eyebrow: string
    title: string
    intro: string
    fibresTitle: string
    craftTitle: string
    craft: string
    galleryTitle: string
    detailsTitle: string
    button: string
  }
  fibres: VanyaFibre[]
  /** What happens before the last step, which is the craft photograph and words */
  steps: VanyaStep[]
  craftPhoto: string
  /** More photographs and videos, shown before the details while there are any */
  gallery: VanyaPhoto[]
  details: VanyaDetail[]
  /** Percentages, by vanyaSizeKey. Anything not listed is at its own 100%. */
  sizes: Record<string, number>
}

/** Things in a list share one size, so it stays put as they are added, moved and removed. */
export const vanyaSizeKey = (path: string) => path.replace(/\.\d+/, '').replaceAll('.', '-')

/** A new, empty item for each list. */
export const BLANKS = {
  fibres: { photo: '', name: '', text: '' },
  steps: { photo: '', name: '', text: '' },
  gallery: { photo: '', video: '', caption: '' },
  details: { name: '', text: '' },
} satisfies { fibres: VanyaFibre; steps: VanyaStep; gallery: VanyaPhoto; details: VanyaDetail }
export type VanyaList = keyof typeof BLANKS

/** The drawing at the top of the page until a photograph is chosen in its place. */
export const VAAZHA = '/images/vanya/vaazha.svg'
export const STEP_DRAWINGS = {
  washed: '/images/vanya/washed.svg',
  cropped: '/images/vanya/cropped.svg',
  twisted: '/images/vanya/twisted-loom.svg',
}

/** The page before it is first saved. */
export const DEFAULT_VANYA: VanyaDoc = {
  hero: VAAZHA,
  page: {
    eyebrow: 'Vanya, the Bharat Edition',
    title: 'Four plants.\nOne rug.',
    intro: 'Introducing Bharat’s debut botanical rug: a deliberate study in raw restraint, hand-held tension, and unhurried craft. The Bharat Edition moves away from synthetic softness and uniform factory finishes, letting four honest plant fibers speak in their own cadence.',
    fibresTitle: 'What it is made of',
    craftTitle: 'Pulled by hand',
    craft: 'Every knot is pulled by hand to lock in tension across the field. Viewed from across a room, the grid reads calm and architectural; up close, the raw twists, variations, and bound edge reveal a piece that belongs to a real hand and a real place.',
    galleryTitle: 'From stem to edge',
    detailsTitle: 'The details',
    button: 'Ask about Vanya',
  },
  fibres: [
    { photo: '/images/vanya/banana-stem-fibre.webp', name: 'Banana stem', text: 'Washed, cropped thin and twisted into the warp and weft. It gives the rug its backbone.' },
    { photo: '/images/vanya/banana-leaf-fibre.webp', name: 'Banana leaf', text: 'Organic tonal shifts, and dark-and-earth flecks across the surface.' },
    { photo: '/images/vanya/sabbai-grass-fibre.webp', name: 'Sabbai grass', text: 'Crisp, resilient botanical character that resists flattening.' },
    { photo: '/images/vanya/virgin-jute-fibre.webp', name: 'Virgin jute', text: 'Warm, unbleached strength, and a clean, stable perimeter.' },
  ],
  steps: [
    { photo: VAAZHA, name: 'The vaazha', text: 'It starts with a banana plant.' },
    { photo: STEP_DRAWINGS.washed, name: 'Washed', text: 'The stem is washed clean.' },
    { photo: STEP_DRAWINGS.cropped, name: 'Cropped thin', text: 'Then it is cropped into thin strips.' },
    { photo: STEP_DRAWINGS.twisted, name: 'Twisted', text: 'The strips are twisted straight into the warp and weft.' },
  ],
  craftPhoto: '/images/vanya/rug.webp',
  gallery: [
    { photo: '/images/vanya/stem-halved.webp', video: '', caption: 'The banana stem, cut open' },
    { photo: '/images/vanya/dried-stem.webp', video: '', caption: 'A layer of the stem, dried' },
    { photo: '/images/vanya/loom.webp', video: '', caption: 'On the loom' },
    { photo: '/images/vanya/jute-edge.webp', video: '/images/vanya/jute-edge.mp4', caption: 'The jute edge, sewn on by hand' },
    { photo: '/images/vanya/corner.webp', video: '', caption: 'The finished corner' },
    { photo: '/images/vanya/weave.webp', video: '', caption: 'The weave, up close' },
  ],
  details: [
    { name: 'Category', text: 'Botanical Rug (Bharat Edition)' },
    { name: 'Construction', text: '100% handknotted, handmade' },
    { name: 'Fibers', text: 'Banana stem, banana leaf, sabbai grass, virgin jute' },
    { name: 'Edge finish', text: 'Bound perimeter' },
    { name: 'Natural variation', text: 'Subtle shifts in grain, shade, and twist are inherent marks of unbleached botanical fibers and hand-tensioned knotting.' },
    { name: 'Care', text: 'Vacuum gently on low suction without a beater bar; blot spills dry immediately; avoid soaking; rotate periodically for balanced wear.' },
  ],
  sizes: {},
}

/** The page without anything left empty, as visitors see it. */
export function withoutVanyaBlanks(doc: VanyaDoc): VanyaDoc {
  const has = (...values: string[]) => values.some((v) => v.trim())
  return {
    ...doc,
    fibres: doc.fibres.filter((f) => has(f.photo, f.name, f.text)),
    steps: doc.steps.filter((s) => has(s.photo, s.name, s.text)),
    gallery: doc.gallery.filter((g) => g.photo || g.video),
    details: doc.details.filter((d) => has(d.name, d.text)),
  }
}

/* ─── Reading it back ─────────────────────────────── */

type Loose = Record<string, unknown>
const loose = (v: unknown): Loose => (v && typeof v === 'object' ? (v as Loose) : {})
const list = (v: unknown): Loose[] => (Array.isArray(v) ? v.map(loose) : [])
const str = (v: unknown, or = '') => (typeof v === 'string' ? v : or)

function readDoc(value: unknown): VanyaDoc | null {
  const d = loose(value)
  if (!d.page || !Array.isArray(d.fibres)) return null
  const page = loose(d.page)
  return {
    hero: photo(d.hero),
    page: Object.fromEntries(
      Object.entries(DEFAULT_VANYA.page).map(([key, text]) => [key, str(page[key], text)]),
    ) as VanyaDoc['page'],
    fibres: list(d.fibres).map((f) => ({ photo: photo(f.photo), name: str(f.name), text: str(f.text) })),
    steps: Array.isArray(d.steps) ? list(d.steps).map((s) => ({ photo: photo(s.photo), name: str(s.name), text: str(s.text) })) : DEFAULT_VANYA.steps,
    craftPhoto: photo(d.craftPhoto),
    gallery: list(d.gallery).map((g) => ({ photo: photo(g.photo), video: photo(g.video), caption: str(g.caption) })),
    details: list(d.details).map((r) => ({ name: str(r.name), text: str(r.text) })),
    sizes: Object.fromEntries(
      Object.entries(loose(d.sizes))
        .filter((s): s is [string, number] => typeof s[1] === 'number' && Number.isFinite(s[1]))
        .map(([key, size]) => [key, fitSize(key, size)]),
    ),
  }
}

/** What is saved: the page, and the one it replaced so it can be brought back. */
export function readSavedVanya(content: string | null | undefined): { doc: VanyaDoc; previous: VanyaDoc | null } | null {
  if (!content) return null
  try {
    const saved = loose(JSON.parse(content))
    const doc = readDoc(saved.doc)
    return doc && { doc, previous: readDoc(saved.previous) }
  } catch {
    return null
  }
}

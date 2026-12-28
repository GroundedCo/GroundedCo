'use client'

import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react'
import { Plus, RotateCcw, Trash2 } from 'lucide-react'

import AboutView from '@/components/about/AboutView'
import type { AboutEdit } from '@/components/about/inline'
import ImageUpload from '@/components/admin/ImageUpload'
import EditorBar, { barButton, pill, quiet } from '@/components/admin/page-editor/EditorBar'
import { useDocEditor } from '@/components/admin/page-editor/useDocEditor'
import { DESIGN_SLUG, getAt, markRange, readRuns, withoutBlanks, type AboutDoc, type AboutPoint, type Mark } from '@/lib/about-doc'
import type { CollectionPhotos } from '@/lib/about-page'
import EditText, { selectedLetters, selectLetters, type Field } from './EditText'

/* ─── The bar of highlights ───────────────────────── */

const MARKS: { mark: Mark; label: string; does: string }[] = [
  { mark: 'seam', label: 'Sew the thread under', does: 'the thread is sewn under them' },
  { mark: 'sketch', label: 'As the rug is drawn', does: 'they light up as the rug is drawn' },
  { mark: 'blueprint', label: 'As it is measured', does: 'they light up as the rug is measured' },
  { mark: 'woven', label: 'As it is woven', does: 'they light up as the rug is woven' },
  { mark: 'bold', label: 'Bold', does: 'they are bold' },
]

/** Keeps the words selected while a button beside them is pressed. */
const holdSelection = (e: { preventDefault: () => void }) => e.preventDefault()

/** The marked words the cursor is in, or the selection overlaps. */
function markedAt(value: string, from: number, to: number) {
  let at = 0
  for (const { text, mark } of readRuns(value)) {
    const end = at + text.length
    if (mark && (from === to ? from >= at && from <= end : from < end && to > at)) return { mark, from: at, to: end }
    at = end
  }
  return null
}

function MarkBar({ field, value, letters, onMark }: {
  field: Field
  value: string
  letters: [number, number]
  onMark: (mark: Mark | undefined, from: number, to: number) => void
}) {
  const [from, to] = letters
  const touched = markedAt(value, from, to)
  const options = MARKS.filter((m) => field.marks.includes(m.mark))

  return (
    <div
      role="toolbar"
      aria-label="Highlight the selected words"
      onPointerDown={holdSelection}
      onMouseDown={holdSelection}
      className="fixed inset-x-3 bottom-[max(env(safe-area-inset-bottom),0.75rem)] z-50 mx-auto flex w-fit max-w-[calc(100%-1.5rem)] flex-wrap items-center gap-x-1 gap-y-1 rounded-3xl bg-forest px-3 py-2 text-cream sm:bottom-5"
    >
      <p className="px-2 py-1 font-sans text-sm text-cream/90" aria-live="polite">
        {from !== to ? 'Highlight these words:' : touched ? `Here, ${MARKS.find((m) => m.mark === touched.mark)?.does}.` : 'Select words to highlight them.'}
      </p>
      {from !== to && options.map(({ mark, label }) => (
        <button
          key={mark}
          type="button"
          aria-pressed={touched?.mark === mark}
          onClick={() => onMark(mark, from, to)}
          className={touched?.mark === mark ? `${barButton} bg-cream text-forest` : quiet}
        >
          {label}
        </button>
      ))}
      {touched && (
        <button type="button" onClick={() => onMark(undefined, touched.from, touched.to)} className={`${quiet} underline underline-offset-4`}>
          Remove highlight
        </button>
      )}
    </div>
  )
}

/* ─── The editor ──────────────────────────────────── */

/** The About page, open for editing: words are typed over where they stand, photographs swapped one by one. */
export default function AboutEditor({ initial, previous, photos }: {
  initial: AboutDoc
  previous: AboutDoc | null
  photos: CollectionPhotos
}) {
  const editor = useDocEditor({ initial, previous, slug: DESIGN_SLUG, title: 'About page design' })
  const { doc, set, type } = editor
  const [previewing, setPreviewing] = useState(false)
  const [active, setActive] = useState<Field | null>(null)
  const [letters, setLetters] = useState<[number, number]>([0, 0])
  const activeEl = useRef<HTMLElement | null>(null)

  const focusField = useCallback((field: Field, el: HTMLElement) => {
    activeEl.current = el
    setActive(field)
    setLetters(selectedLetters(el) ?? [0, 0])
  }, [])
  const leaveField = useCallback(() => setActive(null), [])

  useEffect(() => {
    const onSelect = () => {
      const now = activeEl.current && selectedLetters(activeEl.current)
      if (now) setLetters((old) => (old[0] === now[0] && old[1] === now[1] ? old : now))
    }
    document.addEventListener('selectionchange', onSelect)
    return () => document.removeEventListener('selectionchange', onSelect)
  }, [])

  const mark = (which: Mark | undefined, from: number, to: number) => {
    const el = activeEl.current
    if (!active || !el) return
    set(active.path, markRange(String(getAt(doc, active.path) ?? ''), from, to, which))
    // Once the words have been drawn again
    requestAnimationFrame(() => selectLetters(el, from, to))
  }

  const edit: AboutEdit = {
    text: ({ path, value, label, multi = false, marks = [] }) => (
      <EditText key={path} field={{ path, label, multi, marks }} value={value} onChange={type} onFocus={focusField} onBlur={leaveField} />
    ),
    photo: ({ path, label, aspect, reset, className = '' }) => (
      <div className={`absolute bottom-3 right-3 z-10 flex flex-col items-end gap-2 ${className}`}>
        {Boolean(getAt(doc, path)) && (
          <button type="button" onClick={() => set(path, '')} className={pill}>
            <RotateCcw className="size-4" strokeWidth={1.75} aria-hidden="true" />
            {reset}
          </button>
        )}
        <ImageUpload folder="about" aspect={aspect} trigger="Change photo" triggerLabel={`Change ${label}`} onUpload={(url) => set(path, url)} />
      </div>
    ),
    addPoint: (path): ReactNode => (
      <button type="button" onClick={() => set(path, [...(getAt(doc, path) as AboutPoint[]), { name: '', text: '' }])} className={`${pill} mt-8`}>
        <Plus className="size-4" strokeWidth={1.75} aria-hidden="true" />
        Add a point
      </button>
    ),
    removePoint: (path, index): ReactNode => (
      <button
        type="button"
        onClick={() => set(path, (getAt(doc, path) as AboutPoint[]).filter((_, i) => i !== index))}
        className="mt-2 inline-flex min-h-11 items-center gap-2 font-sans text-sm font-semibold text-maroon underline decoration-maroon/40 underline-offset-4 hover:decoration-maroon"
      >
        <Trash2 className="size-4" strokeWidth={1.75} aria-hidden="true" />
        Remove this point
      </button>
    ),
  }

  const view = (on: boolean) => {
    setPreviewing(on)
    setActive(null)
    window.scrollTo({ top: 0, behavior: 'instant' })
  }

  return (
    <>
      <EditorBar editor={editor} previewing={previewing} onPreview={view} />

      {previewing
        ? <AboutView key="preview" doc={withoutBlanks(doc)} photos={photos} />
        : <AboutView key="edit" doc={doc} photos={photos} edit={edit} />}

      {!previewing && active && active.marks.length > 0 && (
        <MarkBar field={active} value={String(getAt(doc, active.path) ?? '')} letters={letters} onMark={mark} />
      )}
    </>
  )
}

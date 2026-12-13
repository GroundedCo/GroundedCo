'use client'

import Link from 'next/link'
import { useCallback, useEffect, useMemo, useReducer, useRef, useState, type ReactNode } from 'react'
import { ArrowLeft, Check, History, Plus, Redo2, RotateCcw, Trash2, Undo2 } from 'lucide-react'

import AboutView from '@/components/about/AboutView'
import type { AboutEdit } from '@/components/about/inline'
import ImageUpload from '@/components/admin/ImageUpload'
import { DESIGN_SLUG, getAt, markRange, readRuns, setAt, withoutBlanks, type AboutDoc, type AboutPoint, type Mark } from '@/lib/about-doc'
import type { CollectionPhotos } from '@/lib/about-page'
import { createClient } from '@/lib/supabase/client'
import EditText, { selectedLetters, selectLetters, type Field } from './EditText'

/* ─── Changes, with undo ──────────────────────────── */

interface Changes {
  doc: AboutDoc
  past: AboutDoc[]
  future: AboutDoc[]
  /** What was last changed and when, so a burst of typing is one step to undo */
  last: { path: string; at: number }
}

type Action =
  | { kind: 'set'; path: string; value: unknown; at: number; typing?: boolean }
  | { kind: 'replace'; doc: AboutDoc }
  | { kind: 'undo' }
  | { kind: 'redo' }

const NOTHING = { path: '', at: 0 }

function change(state: Changes, action: Action): Changes {
  const { doc, past, future, last } = state
  if (action.kind === 'undo') {
    return past.length ? { doc: past[past.length - 1], past: past.slice(0, -1), future: [doc, ...future], last: NOTHING } : state
  }
  if (action.kind === 'redo') {
    return future.length ? { doc: future[0], past: [...past, doc], future: future.slice(1), last: NOTHING } : state
  }
  if (action.kind === 'replace') return { doc: action.doc, past: [...past, doc], future: [], last: NOTHING }
  const next = setAt(doc, action.path, action.value)
  const same = action.typing && last.path === action.path && action.at - last.at < 1200
  return {
    doc: next,
    past: same ? past : [...past.slice(-99), doc],
    future: [],
    last: action.typing ? { path: action.path, at: action.at } : NOTHING,
  }
}

/* ─── The bar of highlights ───────────────────────── */

const MARKS: { mark: Mark; label: string; does: string }[] = [
  { mark: 'seam', label: 'Sew the thread under', does: 'the thread is sewn under them' },
  { mark: 'sketch', label: 'As the rug is drawn', does: 'they light up as the rug is drawn' },
  { mark: 'blueprint', label: 'As it is measured', does: 'they light up as the rug is measured' },
  { mark: 'woven', label: 'As it is woven', does: 'they light up as the rug is woven' },
  { mark: 'bold', label: 'Bold', does: 'they are bold' },
]

const barButton =
  'inline-flex min-h-11 items-center justify-center gap-2 whitespace-nowrap rounded-full px-4 font-sans text-sm font-semibold transition-colors duration-200 disabled:cursor-not-allowed disabled:opacity-40 lg:min-h-10'
const quiet = `${barButton} text-cream enabled:hover:bg-cream/15`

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

const pill =
  'inline-flex min-h-11 items-center gap-2 rounded-full border border-forest/25 bg-cream px-4 font-sans text-sm font-semibold normal-case tracking-normal text-forest transition-colors hover:bg-sage lg:min-h-10'

/** The About page, open for editing: words are typed over where they stand, photographs swapped one by one. */
export default function AboutEditor({ initial, previous: before, photos }: {
  initial: AboutDoc
  previous: AboutDoc | null
  photos: CollectionPhotos
}) {
  const [{ doc, past, future }, dispatch] = useReducer(change, { doc: initial, past: [], future: [], last: NOTHING })
  const [saved, setSaved] = useState(initial)
  const [previous, setPrevious] = useState(before)
  const [previewing, setPreviewing] = useState(false)
  const [status, setStatus] = useState<'idle' | 'saving' | 'saved'>('idle')
  const [error, setError] = useState('')
  const [active, setActive] = useState<Field | null>(null)
  const [letters, setLetters] = useState<[number, number]>([0, 0])
  const activeEl = useRef<HTMLElement | null>(null)

  const dirty = useMemo(() => doc !== saved && JSON.stringify(doc) !== JSON.stringify(saved), [doc, saved])

  const set = useCallback((path: string, value: unknown) => dispatch({ kind: 'set', path, value, at: Date.now() }), [])
  const type = useCallback((path: string, value: string) => dispatch({ kind: 'set', path, value, at: Date.now(), typing: true }), [])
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

  // The browser's own undo does not know about highlights or photographs
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (!(e.ctrlKey || e.metaKey) || e.altKey) return
      const key = e.key.toLowerCase()
      if (key !== 'z' && key !== 'y') return
      e.preventDefault()
      dispatch({ kind: key === 'y' || e.shiftKey ? 'redo' : 'undo' })
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  useEffect(() => {
    if (!dirty) return
    const warn = (e: BeforeUnloadEvent) => e.preventDefault()
    window.addEventListener('beforeunload', warn)
    return () => window.removeEventListener('beforeunload', warn)
  }, [dirty])

  const mark = (which: Mark | undefined, from: number, to: number) => {
    const el = activeEl.current
    if (!active || !el) return
    set(active.path, markRange(String(getAt(doc, active.path) ?? ''), from, to, which))
    // Once the words have been drawn again
    requestAnimationFrame(() => selectLetters(el, from, to))
  }

  const save = async () => {
    setStatus('saving')
    setError('')
    const { data, error: failed } = await createClient()
      .from('site_pages')
      .upsert(
        { slug: DESIGN_SLUG, title: 'About page design', content: JSON.stringify({ doc, previous: saved }), updated_at: new Date().toISOString() },
        { onConflict: 'slug' },
      )
      .select('slug')
    if (failed || !data?.length) {
      setStatus('idle')
      setError(`Not saved: ${failed?.message ?? 'you may have been signed out'}. Your changes are still here, so try again.`)
      return
    }
    setPrevious(saved)
    setSaved(doc)
    setStatus('saved')
    setTimeout(() => setStatus((s) => (s === 'saved' ? 'idle' : s)), 2500)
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
      <div className="sticky top-0 z-40 border-b border-cream/25 bg-forest text-cream">
        <div className="flex flex-wrap items-center gap-x-1 gap-y-1 px-3 py-2 sm:px-5">
          <Link
            href="/admin/pages"
            onClick={(e) => {
              if (dirty && !confirm('Leave without saving your changes?')) e.preventDefault()
            }}
            className={`${barButton} -ml-2 hover:bg-cream/15`}
          >
            <ArrowLeft className="size-4" strokeWidth={1.75} aria-hidden="true" />
            Pages
          </Link>

          <div role="group" aria-label="View" className="mx-auto flex rounded-full bg-cream/15 p-0.5">
            {[['Edit', false], ['Preview', true]].map(([label, on]) => (
              <button
                key={String(label)}
                type="button"
                aria-pressed={previewing === on}
                onClick={() => view(Boolean(on))}
                className={`${barButton} ${previewing === on ? 'bg-cream text-forest' : 'text-cream'}`}
              >
                {label}
              </button>
            ))}
          </div>

          <div className="flex items-center max-sm:w-full max-sm:justify-between">
            <button type="button" aria-label="Undo" title="Undo" disabled={!past.length} onClick={() => dispatch({ kind: 'undo' })} className={quiet}>
              <Undo2 className="size-[18px]" strokeWidth={1.75} aria-hidden="true" />
            </button>
            <button type="button" aria-label="Redo" title="Redo" disabled={!future.length} onClick={() => dispatch({ kind: 'redo' })} className={quiet}>
              <Redo2 className="size-[18px]" strokeWidth={1.75} aria-hidden="true" />
            </button>
            {previous && (
              <button type="button" onClick={() => dispatch({ kind: 'replace', doc: previous })} className={quiet} title="Bring back the page as it was before the last save">
                <History className="size-[18px]" strokeWidth={1.75} aria-hidden="true" />
                Last version
              </button>
            )}
            <button type="button" onClick={save} disabled={!dirty || status === 'saving'} className={`${barButton} ml-2 bg-cream text-forest enabled:hover:bg-sage`}>
              {status === 'saved' && !dirty && <Check className="size-4" strokeWidth={2} aria-hidden="true" />}
              {status === 'saving' ? 'Saving…' : status === 'saved' && !dirty ? 'Saved' : 'Save to website'}
            </button>
          </div>
        </div>
        {error && <p role="alert" className="bg-maroon px-5 py-3 font-sans text-[15px] font-semibold text-cream">{error}</p>}
      </div>

      {previewing
        ? <AboutView key="preview" doc={withoutBlanks(doc)} photos={photos} />
        : <AboutView key="edit" doc={doc} photos={photos} edit={edit} />}

      {!previewing && active && active.marks.length > 0 && (
        <MarkBar field={active} value={String(getAt(doc, active.path) ?? '')} letters={letters} onMark={mark} />
      )}
    </>
  )
}

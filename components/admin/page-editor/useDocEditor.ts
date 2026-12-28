import { useCallback, useEffect, useMemo, useReducer, useState } from 'react'

import { setAt } from '@/lib/about-doc'
import { createClient } from '@/lib/supabase/client'

/** A page kept as one JSON document in site_pages: changing it with undo, and saving it. */

interface Changes<T> {
  doc: T
  past: T[]
  future: T[]
  /** What was last changed and when, so a burst of typing is one step to undo */
  last: { path: string; at: number }
}

type Action<T> =
  | { kind: 'set'; path: string; value: unknown; at: number; typing?: boolean }
  | { kind: 'replace'; doc: T }
  | { kind: 'undo' }
  | { kind: 'redo' }

const NOTHING = { path: '', at: 0 }

function change<T>(state: Changes<T>, action: Action<T>): Changes<T> {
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

export function useDocEditor<T>({ initial, previous: before, slug, title }: { initial: T; previous: T | null; slug: string; title: string }) {
  const [{ doc, past, future }, dispatch] = useReducer(change<T>, { doc: initial, past: [], future: [], last: NOTHING })
  const [saved, setSaved] = useState(initial)
  const [previous, setPrevious] = useState(before)
  const [status, setStatus] = useState<'idle' | 'saving' | 'saved'>('idle')
  const [error, setError] = useState('')

  const dirty = useMemo(() => doc !== saved && JSON.stringify(doc) !== JSON.stringify(saved), [doc, saved])

  const set = useCallback((path: string, value: unknown) => dispatch({ kind: 'set', path, value, at: Date.now() }), [])
  const type = useCallback((path: string, value: unknown) => dispatch({ kind: 'set', path, value, at: Date.now(), typing: true }), [])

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

  const save = async () => {
    setStatus('saving')
    setError('')
    const { data, error: failed } = await createClient()
      .from('site_pages')
      .upsert(
        { slug, title, content: JSON.stringify({ doc, previous: saved }), updated_at: new Date().toISOString() },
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

  return {
    doc, dirty, status, error, set, type, save,
    undo: past.length ? () => dispatch({ kind: 'undo' }) : undefined,
    redo: future.length ? () => dispatch({ kind: 'redo' }) : undefined,
    restore: previous ? () => dispatch({ kind: 'replace', doc: previous }) : undefined,
  }
}

import Link from 'next/link'
import type { ReactNode } from 'react'
import { ArrowLeft, Check, History, Redo2, Undo2 } from 'lucide-react'

import type { useDocEditor } from './useDocEditor'

export const barButton =
  'inline-flex min-h-11 items-center justify-center gap-2 whitespace-nowrap rounded-full px-4 font-sans text-sm font-semibold transition-colors duration-200 disabled:cursor-not-allowed disabled:opacity-40 lg:min-h-10'
export const quiet = `${barButton} text-cream enabled:hover:bg-cream/15`
export const pill =
  'inline-flex min-h-11 items-center gap-2 rounded-full border border-forest/25 bg-cream px-4 font-sans text-sm font-semibold normal-case tracking-normal text-forest transition-colors hover:bg-sage lg:min-h-10'

type Editor = Pick<ReturnType<typeof useDocEditor>, 'dirty' | 'status' | 'error' | 'save' | 'undo' | 'redo' | 'restore'>

/** The bar over a page being edited: the way back, edit or preview, undo, and save. */
export default function EditorBar({ editor, previewing, onPreview, children }: {
  editor: Editor
  previewing: boolean
  onPreview: (on: boolean) => void
  /** A line of its own under the buttons */
  children?: ReactNode
}) {
  const { dirty, status, error, save, undo, redo, restore } = editor
  return (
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
              onClick={() => onPreview(Boolean(on))}
              className={`${barButton} ${previewing === on ? 'bg-cream text-forest' : 'text-cream'}`}
            >
              {label}
            </button>
          ))}
        </div>

        <div className="flex items-center max-sm:w-full max-sm:justify-between">
          <button type="button" aria-label="Undo" title="Undo" disabled={!undo} onClick={undo} className={quiet}>
            <Undo2 className="size-[18px]" strokeWidth={1.75} aria-hidden="true" />
          </button>
          <button type="button" aria-label="Redo" title="Redo" disabled={!redo} onClick={redo} className={quiet}>
            <Redo2 className="size-[18px]" strokeWidth={1.75} aria-hidden="true" />
          </button>
          {restore && (
            <button type="button" onClick={restore} className={quiet} title="Bring back the page as it was before the last save">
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
      {children}
      {error && <p role="alert" className="bg-maroon px-5 py-3 font-sans text-[15px] font-semibold text-cream">{error}</p>}
    </div>
  )
}

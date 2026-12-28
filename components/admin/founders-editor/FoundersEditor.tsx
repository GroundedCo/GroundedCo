'use client'

import { useCallback, useState } from 'react'
import { Minus, Plus, RotateCcw } from 'lucide-react'

import EditText, { type Field } from '@/components/admin/about-editor/EditText'
import ImageUpload from '@/components/admin/ImageUpload'
import EditorBar, { barButton, pill, quiet } from '@/components/admin/page-editor/EditorBar'
import { useDocEditor } from '@/components/admin/page-editor/useDocEditor'
import { FoundersPageView, type FoundersEdit } from '@/components/founders/FoundersView'
import {
  calledOf, FACE, FOUNDERS_SLUG, fitSize, kindOf, missingDetails, SIZE_LIMITS, SIZE_STEP, sizeKey, sizeOf, type FoundersDoc,
} from '@/lib/founders-doc'
import FacePicker from './FacePicker'

/** Smaller, bigger, and back to how it was designed. */
function SizeButtons({ name, id, size, onSize, dark = false }: { name: string; id: string; size: number; onSize: (id: string, size: number) => void; dark?: boolean }) {
  const [least, most] = SIZE_LIMITS[kindOf(id)]
  const button = `inline-flex size-11 items-center justify-center rounded-full transition-colors disabled:cursor-not-allowed disabled:opacity-35 lg:size-9 ${dark ? 'enabled:hover:bg-cream/15' : 'enabled:hover:bg-sage'}`
  return (
    <div
      role="group"
      aria-label={name}
      // Keeps the cursor in the words being resized
      onMouseDown={(e) => e.preventDefault()}
      className={`flex w-fit max-w-full flex-wrap items-center rounded-full pl-4 font-sans text-sm font-semibold normal-case tracking-normal ${dark ? 'text-cream' : 'border border-forest/25 bg-cream text-forest'}`}
    >
      <span className="mr-1">{name}</span>
      <button type="button" aria-label={`${name}: smaller`} disabled={size <= least} onClick={() => onSize(id, size - SIZE_STEP)} className={button}>
        <Minus className="size-4" strokeWidth={2} aria-hidden="true" />
      </button>
      <span aria-live="polite" className="min-w-11 text-center tabular-nums">{size}%</span>
      <button type="button" aria-label={`${name}: bigger`} disabled={size >= most} onClick={() => onSize(id, size + SIZE_STEP)} className={button}>
        <Plus className="size-4" strokeWidth={2} aria-hidden="true" />
      </button>
      {size !== 100 && (
        <button type="button" aria-label={`${name}: back to 100%`} title="Back to 100%" onClick={() => onSize(id, 100)} className={button}>
          <RotateCcw className="size-4" strokeWidth={1.75} aria-hidden="true" />
        </button>
      )}
    </div>
  )
}

/** The founders page, open for editing where it stands. */
export default function FoundersEditor({ initial, previous }: { initial: FoundersDoc; previous: FoundersDoc | null }) {
  const editor = useDocEditor({ initial, previous, slug: FOUNDERS_SLUG, title: 'Founders page design' })
  const { doc, set, type } = editor
  const [previewing, setPreviewing] = useState(false)
  const [active, setActive] = useState<Field | null>(null)
  const missing = missingDetails(doc)

  const focusField = useCallback((field: Field) => setActive(field), [])
  const leaveField = useCallback(() => setActive(null), [])
  // As typing, so several presses are one step to undo
  const resize = (key: string, size: number) => type(`sizes.${key}`, fitSize(key, size))

  const edit: FoundersEdit = {
    text: ({ path, value, label, multi = false }) => (
      <EditText field={{ path, label, multi, marks: [] }} value={value} onChange={type} onFocus={focusField} onBlur={leaveField} />
    ),
    photo: (i) => (
      <>
        <ImageUpload folder="founders" aspect={4 / 5} trigger={doc.founders[i].photo ? 'Change photo' : 'Add photo'} triggerLabel={`${calledOf(doc, i)}: choose a photo`} onUpload={(url) => set(`founders.${i}`, { ...doc.founders[i], photo: url, focus: FACE })} />
        {doc.founders[i].photo && (
          <button type="button" onClick={() => set(`founders.${i}.photo`, '')} className={pill}>Remove photo</button>
        )}
      </>
    ),
    // Typed, so nudging with the arrow keys is one step to undo
    face: (i, zoom) => doc.founders[i].photo && (
      <FacePicker name={calledOf(doc, i)} focus={doc.founders[i].focus} zoom={zoom} onPick={(focus) => type(`founders.${i}.focus`, focus)} />
    ),
    size: (key, label) => <SizeButtons name={label} id={key} size={sizeOf(doc, key)} onSize={resize} />,
  }

  const view = (on: boolean) => {
    setPreviewing(on)
    setActive(null)
    window.scrollTo({ top: 0, behavior: 'instant' })
  }
  const shown = previewing ? undefined : edit
  const activeKey = active && sizeKey(active.path)

  return (
    <>
      <EditorBar editor={editor} previewing={previewing} onPreview={view}>
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 border-t border-cream/20 px-4 py-2 font-sans text-sm sm:px-6">
          <p className="min-w-0 flex-1 basis-72" aria-live="polite">
            {missing.length > 0
              ? <><strong>Hidden from visitors.</strong> Still needed: {missing.join('. ')}.</>
              : doc.hidden
                ? <><strong>Hidden from visitors.</strong> Everything is filled in.</>
                : <><strong>Ready.</strong> Visitors see this once it is saved.</>}
          </p>
          <button type="button" aria-pressed={doc.hidden} onClick={() => set('hidden', !doc.hidden)} className={`${quiet} underline underline-offset-4`}>
            {doc.hidden ? 'Let it show' : 'Keep it hidden'}
          </button>
        </div>
      </EditorBar>

      <main key={previewing ? 'preview' : 'edit'} className="overflow-x-clip bg-cream pb-24 text-forest">
        <FoundersPageView doc={doc} edit={shown} />
      </main>

      {active && activeKey && (
        <div className="fixed inset-x-3 bottom-[max(env(safe-area-inset-bottom),0.75rem)] z-50 mx-auto flex w-fit max-w-[calc(100%-1.5rem)] items-center rounded-3xl bg-forest px-2 py-1.5 sm:bottom-5">
          <SizeButtons name="Text size" id={activeKey} size={sizeOf(doc, activeKey)} onSize={resize} dark />
          <button type="button" onClick={() => (document.activeElement as HTMLElement | null)?.blur()} onMouseDown={(e) => e.preventDefault()} className={`${barButton} text-cream hover:bg-cream/15`}>Done</button>
        </div>
      )}
    </>
  )
}

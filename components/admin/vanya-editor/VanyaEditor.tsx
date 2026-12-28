'use client'

import { useCallback, useState } from 'react'
import { ArrowUp, Plus, Trash2 } from 'lucide-react'

import EditText, { type Field } from '@/components/admin/about-editor/EditText'
import ImageUpload from '@/components/admin/ImageUpload'
import EditorBar, { barButton, pill } from '@/components/admin/page-editor/EditorBar'
import SizeButtons from '@/components/admin/page-editor/SizeButtons'
import { useDocEditor } from '@/components/admin/page-editor/useDocEditor'
import VanyaView, { type VanyaEdit } from '@/components/vanya/VanyaView'
import { getAt } from '@/lib/about-doc'
import { fitSize } from '@/lib/founders-doc'
import { BLANKS, VANYA_SLUG, vanyaSizeKey, withoutVanyaBlanks, type VanyaDoc } from '@/lib/vanya-doc'
import VideoUpload from './VideoUpload'

/** The Vanya page, open for editing where it stands. */
export default function VanyaEditor({ initial, previous }: { initial: VanyaDoc; previous: VanyaDoc | null }) {
  const editor = useDocEditor({ initial, previous, slug: VANYA_SLUG, title: 'Vanya page design' })
  const { doc, set, type } = editor
  const [previewing, setPreviewing] = useState(false)
  const [active, setActive] = useState<Field | null>(null)

  const focusField = useCallback((field: Field) => setActive(field), [])
  const leaveField = useCallback(() => setActive(null), [])
  const sizeOf = (key: string) => doc.sizes[key] ?? 100
  // As typing, so several presses are one step to undo
  const resize = (key: string, size: number) => type(`sizes.${key}`, fitSize(key, size))

  const edit: VanyaEdit = {
    text: ({ path, value, label, multi = false }) => (
      <EditText field={{ path, label, multi, marks: [] }} value={value} onChange={type} onFocus={focusField} onBlur={leaveField} />
    ),
    photo: (path, label, aspect) => (
      <>
        <ImageUpload folder="vanya" aspect={aspect} trigger={getAt(doc, path) ? 'Change photo' : 'Add photo'} triggerLabel={`Choose a photo for ${label}`} onUpload={(url) => set(path, url)} />
        {Boolean(getAt(doc, path)) && <button type="button" aria-label={`Remove the photo: ${label}`} onClick={() => set(path, '')} className={pill}>Remove photo</button>}
      </>
    ),
    video: (i) => {
      const { video } = doc.gallery[i]
      return (
        <>
          <VideoUpload
            trigger={video ? 'Change video' : 'Add video'}
            label={`Choose a video for photo ${i + 1}`}
            onUpload={(url) => {
              set(`gallery.${i}.video`, url)
              if (video) set(`gallery.${i}.photo`, '') // the still from the old video
            }}
          />
          {video && <button type="button" aria-label={`Remove video ${i + 1}`} onClick={() => set(`gallery.${i}.video`, '')} className={pill}>Remove video</button>}
        </>
      )
    },
    size: (key, label) => <SizeButtons name={label} id={key} size={sizeOf(key)} onSize={resize} />,
    item: (list, index, label) => (
      <span className="mt-3 flex flex-wrap gap-2">
        {index > 0 && (
          <button
            type="button"
            aria-label={`Move ${label} earlier`}
            onClick={() => {
              const items: unknown[] = [...doc[list]]
              items.splice(index - 1, 0, ...items.splice(index, 1))
              set(list, items)
            }}
            className={pill}
          >
            <ArrowUp className="size-4" strokeWidth={1.75} aria-hidden="true" />
            Move earlier
          </button>
        )}
        <button type="button" aria-label={`Delete ${label}`} onClick={() => set(list, (doc[list] as unknown[]).filter((_, i) => i !== index))} className={`${pill} text-maroon`}>
          <Trash2 className="size-4" strokeWidth={1.75} aria-hidden="true" />
          Delete
        </button>
      </span>
    ),
    add: (list, label) => (
      <button type="button" onClick={() => set(list, [...doc[list], BLANKS[list]])} className={`${pill} mt-8`}>
        <Plus className="size-4" strokeWidth={1.75} aria-hidden="true" />
        {label}
      </button>
    ),
  }

  const view = (on: boolean) => {
    setPreviewing(on)
    setActive(null)
    window.scrollTo({ top: 0, behavior: 'instant' })
  }
  const activeKey = active && vanyaSizeKey(active.path)

  return (
    <>
      <EditorBar editor={editor} previewing={previewing} onPreview={view} />

      <main key={previewing ? 'preview' : 'edit'} className="overflow-x-clip bg-cream pb-24 font-sans text-forest">
        {previewing ? <VanyaView doc={withoutVanyaBlanks(doc)} /> : <VanyaView doc={doc} edit={edit} />}
      </main>

      {active && activeKey && (
        <div className="fixed inset-x-3 bottom-[max(env(safe-area-inset-bottom),0.75rem)] z-50 mx-auto flex w-fit max-w-[calc(100%-1.5rem)] items-center rounded-3xl bg-forest px-2 py-1.5 sm:bottom-5">
          <SizeButtons name="Text size" id={activeKey} size={sizeOf(activeKey)} onSize={resize} dark />
          <button type="button" onClick={() => (document.activeElement as HTMLElement | null)?.blur()} onMouseDown={(e) => e.preventDefault()} className={`${barButton} text-cream hover:bg-cream/15`}>Done</button>
        </div>
      )}
    </>
  )
}

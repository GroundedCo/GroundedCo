'use client'

import { useState } from 'react'
import { Film, LoaderCircle } from 'lucide-react'

import { pill } from '@/components/admin/page-editor/EditorBar'
import { createClient } from '@/lib/supabase/client'

const MOST_MB = 30
const TYPES: Record<string, string> = { 'video/mp4': 'mp4', 'video/webm': 'webm' } // the ones every browser plays

/** Chooses a video and stores it beside the photographs. */
export default function VideoUpload({ trigger, label, onUpload, folder = 'vanya' }: { trigger: string; label: string; onUpload: (url: string) => void; folder?: string }) {
  const [uploading, setUploading] = useState(false)

  const upload = async (file: File) => {
    const ext = TYPES[file.type]
    if (!ext) return alert('Please choose an MP4 video.')
    if (file.size > MOST_MB * 1024 * 1024) return alert(`That video is too large. Please choose one under ${MOST_MB} MB.`)
    setUploading(true)
    try {
      const bucket = createClient().storage.from('product-images')
      const name = `${folder}/${Date.now()}-${Math.random().toString(36).slice(2)}.${ext}`
      const { error } = await bucket.upload(name, file, { contentType: file.type })
      if (error) throw error
      onUpload(bucket.getPublicUrl(name).data.publicUrl)
    } catch (err) {
      console.error('Video upload failed:', err)
      alert('The video could not be uploaded. Please try again.')
    } finally {
      setUploading(false)
    }
  }

  return (
    <label className={`${pill} cursor-pointer focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-forest`}>
      {uploading ? <LoaderCircle className="size-4 animate-spin" strokeWidth={1.75} aria-hidden="true" /> : <Film className="size-4" strokeWidth={1.75} aria-hidden="true" />}
      {uploading ? 'Uploading…' : trigger}
      <input
        type="file"
        accept={Object.keys(TYPES).join(',')}
        aria-label={label}
        disabled={uploading}
        onChange={(e) => {
          const file = e.target.files?.[0]
          e.target.value = '' // so the same video can be chosen again
          if (file) upload(file)
        }}
        className="sr-only"
      />
    </label>
  )
}

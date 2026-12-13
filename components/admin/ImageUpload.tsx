'use client'

import { useState, useCallback } from 'react'
import { createPortal } from 'react-dom'
import Image from 'next/image'
import { ImagePlus, LoaderCircle } from 'lucide-react'
import { createClient } from '@/lib/supabase/client'
import { buttonClass, primaryClass } from '@/components/admin/ui'
import Cropper, { Area } from 'react-easy-crop'
import getCroppedImg from '@/utils/cropImage'

interface ImageUploadProps {
  currentUrl?: string
  onUpload: (url: string) => void
  folder?: string
  resetAfterUpload?: boolean
  aspect?: number
  /** Shows only a button with these words, for a photo that is already on the page */
  trigger?: string
  triggerLabel?: string
}

export default function ImageUpload({
  currentUrl,
  onUpload,
  folder = 'products',
  resetAfterUpload = false,
  aspect = 4 / 3,
  trigger,
  triggerLabel,
}: ImageUploadProps) {
  const [uploading, setUploading] = useState(false)
  const [preview, setPreview] = useState(currentUrl || '')
  const [dragOver, setDragOver] = useState(false)

  // Cropper State
  const [loadedFileUrl, setLoadedFileUrl] = useState<string | null>(null)
  const [crop, setCrop] = useState({ x: 0, y: 0 })
  const [zoom, setZoom] = useState(1)
  const [croppedAreaPixels, setCroppedAreaPixels] = useState<Area | null>(null)

  const onCropComplete = useCallback((croppedArea: Area, croppedAreaPixels: Area) => {
    setCroppedAreaPixels(croppedAreaPixels)
  }, [])

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    e.target.value = '' // so the same photo can be chosen again
    if (file) {
      setLoadedFileUrl(URL.createObjectURL(file))
    }
  }

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault()
    setDragOver(false)
    const file = e.dataTransfer.files?.[0]
    if (file) {
      setLoadedFileUrl(URL.createObjectURL(file))
    }
  }

  const uploadFile = useCallback(async (file: File) => {
    setUploading(true)
    try {
      const supabase = createClient()
      const ext = file.name.split('.').pop() || 'jpeg'
      const fileName = `${folder}/${Date.now()}-${Math.random().toString(36).slice(2)}.${ext}`

      const { error } = await supabase.storage
        .from('product-images')
        .upload(fileName, file, { upsert: true, contentType: file.type })

      if (error) throw error

      const { data: { publicUrl } } = supabase.storage
        .from('product-images')
        .getPublicUrl(fileName)

      if (!resetAfterUpload) {
        setPreview(publicUrl)
      } else {
        setPreview('')
      }
      onUpload(publicUrl)
    } catch (err) {
      console.error('Upload failed:', err)
      alert('Upload failed. Please try again.')
    } finally {
      setUploading(false)
    }
  }, [folder, onUpload, resetAfterUpload])

  const saveCrop = async () => {
    if (!loadedFileUrl || !croppedAreaPixels) return

    try {
      setUploading(true)
      const croppedFile = await getCroppedImg(loadedFileUrl, croppedAreaPixels)
      if (croppedFile) {
        await uploadFile(croppedFile)
      }
    } catch (e) {
      console.error(e)
      alert('Failed to crop image')
      setUploading(false)
    } finally {
      setLoadedFileUrl(null)
    }
  }

  const cancelCrop = () => {
    setLoadedFileUrl(null)
  }

  return (
    <>
      {trigger ? (
        <label className="inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-full border border-forest/25 bg-cream px-4 font-sans text-sm font-semibold normal-case tracking-normal text-forest transition-colors hover:bg-sage focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-forest lg:min-h-10">
          {uploading ? <LoaderCircle className="size-4 animate-spin" strokeWidth={1.75} aria-hidden="true" /> : <ImagePlus className="size-4" strokeWidth={1.75} aria-hidden="true" />}
          {uploading ? 'Uploading…' : trigger}
          <input type="file" accept="image/*" aria-label={triggerLabel} disabled={uploading} onChange={handleFileChange} className="sr-only" />
        </label>
      ) : (
      <div
        className={`relative border-2 border-dashed rounded-xl overflow-hidden transition-colors duration-200 ${
          preview && !uploading ? 'border-transparent' : dragOver ? 'border-forest bg-sage/50' : 'border-forest/35 hover:border-forest hover:bg-olive/50 focus-within:border-forest'
        }`}
        style={{ aspectRatio: aspect }}
        onDragOver={(e) => { e.preventDefault(); setDragOver(true) }}
        onDragLeave={() => setDragOver(false)}
        onDrop={handleDrop}
      >
        {preview && !uploading ? (
          <div className="absolute inset-0">
            <Image
              src={preview}
              alt="Current photo"
              fill
              className="object-cover"
              sizes="(max-width: 1024px) 100vw, 480px"
            />
            <div className="absolute bottom-2.5 right-2.5">
              <label className="inline-flex min-h-11 cursor-pointer items-center rounded-full bg-cream px-5 font-sans text-sm font-semibold text-forest transition-colors hover:bg-sage focus-within:bg-sage">
                Replace
                <input type="file" accept="image/*" onChange={handleFileChange} className="sr-only" />
              </label>
            </div>
          </div>
        ) : (
          <label className="absolute inset-0 flex flex-col items-center justify-center cursor-pointer p-3">
            {uploading ? (
              <div className="flex flex-col items-center gap-2 relative z-10">
                <LoaderCircle className="size-7 animate-spin text-forest" strokeWidth={1.75} aria-hidden="true" />
                <span className="font-sans text-sm text-forest">Uploading…</span>
              </div>
            ) : (
              <div className="flex flex-col items-center gap-1 text-center">
                <ImagePlus className="mb-1 size-7 text-forest" strokeWidth={1.5} aria-hidden="true" />
                <span className="font-sans text-sm font-semibold leading-tight text-forest">
                  Drop a photo or choose one
                </span>
                <span className="hidden font-sans text-[13px] text-forest/75 sm:block">PNG or JPG, up to 5 MB</span>
              </div>
            )}
            <input type="file" accept="image/*" onChange={handleFileChange} className="sr-only" />
          </label>
        )}
      </div>
      )}

      {/* Fullscreen Cropper Modal, outside the page so that nothing around the button clips it */}
      {loadedFileUrl && createPortal(
        <div className="fixed inset-0 z-[100] bg-deep-obsidian flex flex-col">
          <div className="relative flex-1 w-full bg-black/50">
            <Cropper
              image={loadedFileUrl}
              crop={crop}
              zoom={zoom}
              aspect={aspect}
              onCropChange={setCrop}
              onCropComplete={onCropComplete}
              onZoomChange={setZoom}
            />
          </div>
          <div className="bg-wool-white p-6 md:px-12 flex flex-col md:flex-row items-center justify-between gap-6 pb-safe border-t border-deep-obsidian/10">
            <div className="flex items-center gap-4 w-full md:max-w-xs">
              <span className="font-sans text-sm font-semibold text-forest">Zoom</span>
              <input
                type="range"
                value={zoom}
                min={1}
                max={3}
                step={0.1}
                aria-label="Zoom"
                onChange={(e) => setZoom(Number(e.target.value))}
                className="w-full accent-forest"
              />
            </div>
            <div className="flex gap-4 w-full md:w-auto">
              <button
                onClick={cancelCrop}
                className={`${buttonClass} flex-1 md:flex-none`}
                disabled={uploading}
              >
                Cancel
              </button>
              <button
                onClick={saveCrop}
                className={`${primaryClass} flex-1 md:flex-none`}
                disabled={uploading}
              >
                {uploading ? 'Uploading…' : 'Use this crop'}
              </button>
            </div>
          </div>
        </div>,
        document.body,
      )}
    </>
  )
}

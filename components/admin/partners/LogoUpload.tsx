'use client'

import { useState } from 'react'

import { buttonClass, hintClass, labelClass } from '@/components/admin/ui'
import { readLogo, type PartnerLogo } from '@/lib/partner-logo'
import { createClient } from '@/lib/supabase/client'
import { createImage } from '@/utils/cropImage'

const MAX = 1000 // px on its longest side, plenty for a spine

/** Trims the empty space around a logo, reads its colours, and keeps it as a PNG. */
async function prepare(file: File) {
  const url = URL.createObjectURL(file)
  try {
    const image = await createImage(url)
    const scale = Math.min(1, MAX / Math.max(image.naturalWidth, image.naturalHeight))
    const canvas = document.createElement('canvas')
    canvas.width = Math.max(1, Math.round(image.naturalWidth * scale))
    canvas.height = Math.max(1, Math.round(image.naturalHeight * scale))
    const c = canvas.getContext('2d', { willReadFrequently: true })!
    c.drawImage(image, 0, 0, canvas.width, canvas.height)
    const { box, ground, ink } = readLogo(c.getImageData(0, 0, canvas.width, canvas.height).data, canvas.width, canvas.height)
    const trimmed = c.getImageData(box.x, box.y, box.width, box.height)
    canvas.width = box.width
    canvas.height = box.height
    c.putImageData(trimmed, 0, 0)
    const blob = await new Promise<Blob | null>((done) => canvas.toBlob(done, 'image/png'))
    if (!blob) throw new Error('the logo could not be read')
    return { blob, width: box.width, height: box.height, ground, ink }
  } finally {
    URL.revokeObjectURL(url)
  }
}

/** The logo on a partner's closed book, shown here in the colours it will have there. */
export default function LogoUpload({ logo, onChange }: { logo: PartnerLogo | null; onChange: (logo: PartnerLogo | null) => void }) {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  const upload = async (file: File) => {
    setBusy(true)
    setError('')
    try {
      const { blob, ...rest } = await prepare(file)
      const path = `partners/logo-${Date.now()}-${Math.random().toString(36).slice(2)}.png`
      const bucket = createClient().storage.from('product-images')
      const { error: failed } = await bucket.upload(path, blob, { contentType: 'image/png' })
      if (failed) throw failed
      onChange({ src: bucket.getPublicUrl(path).data.publicUrl, ...rest })
    } catch (err) {
      console.error('Logo upload failed:', err)
      setError('The logo could not be uploaded. Try a PNG or JPG.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div>
      <p className={labelClass}>Logo (optional)</p>
      {logo && (
        <div className="mb-3 grid h-28 place-items-center rounded-xl border border-forest/15 p-4" style={{ background: logo.ground }}>
          {/* eslint-disable-next-line @next/next/no-img-element -- a small preview of any shape */}
          <img src={logo.src} alt="The logo now" className="max-h-20 max-w-full" />
        </div>
      )}
      <div className="flex flex-wrap gap-2">
        <label className={`${buttonClass} cursor-pointer focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-forest`}>
          {busy ? 'Uploading…' : logo ? 'Change logo' : 'Add logo'}
          <input type="file" accept="image/*" disabled={busy} className="sr-only" onChange={(e) => {
            const file = e.target.files?.[0]
            e.target.value = '' // so the same file can be chosen again
            if (file) upload(file)
          }} />
        </label>
        {logo && <button type="button" disabled={busy} onClick={() => onChange(null)} className={buttonClass}>Remove logo</button>}
      </div>
      {error && <p role="alert" className="mt-2 text-sm text-maroon">{error}</p>}
      <p className={`${hintClass} mt-2`}>Shown on their closed book on phones, which takes the colour behind the logo. Empty space around it is trimmed.</p>
    </div>
  )
}

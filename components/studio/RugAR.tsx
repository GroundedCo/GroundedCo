'use client'

import { useEffect, useRef, useState } from 'react'

import { buildRugGlb, type RugSize } from '@/lib/studio/rug-model'
import { designMarkup, markupToPng, type ParsedTemplate } from '@/lib/studio/template'

type ModelViewer = HTMLElement & { canActivateAR: boolean; activateAR: () => Promise<void>; src: string | null }

const FT_TO_CM = 30.48

/**
 * The customer's rug as a 3D model they can turn, and, on phones that support
 * it, place on their own floor at true size. The AR library loads only here.
 */
export default function RugAR({
  parsed,
  fills,
  outline,
  size,
  name,
}: {
  parsed: ParsedTemplate
  fills: Record<string, string>
  outline: string
  size: RugSize
  name: string
}) {
  const hostRef = useRef<HTMLDivElement>(null)
  const viewerRef = useRef<ModelViewer | null>(null)
  const textureRef = useRef<{ markup: string; png: Promise<ArrayBuffer> } | null>(null)
  const [libReady, setLibReady] = useState(false)
  const [status, setStatus] = useState<'loading' | 'ready' | 'error'>('loading')
  const [canAR, setCanAR] = useState(false)

  // Load model-viewer once and mount its element.
  useEffect(() => {
    let alive = true
    let viewer: ModelViewer | null = null
    import('@google/model-viewer')
      .then(() => {
        if (!alive || !hostRef.current) return
        viewer = document.createElement('model-viewer') as ModelViewer
        const attrs: Record<string, string> = {
          ar: '',
          'ar-modes': 'webxr scene-viewer quick-look',
          'ar-placement': 'floor',
          'ar-scale': 'fixed',
          'camera-controls': '',
          'touch-action': 'pan-y',
          'camera-orbit': '15deg 62deg auto',
          'interaction-prompt': 'none',
          'shadow-intensity': '1',
          'shadow-softness': '0.9',
          'environment-image': 'neutral',
          exposure: '1.05',
          alt: `Your ${name} rug in 3D`,
        }
        for (const [k, v] of Object.entries(attrs)) viewer.setAttribute(k, v)
        viewer.style.width = '100%'
        viewer.style.height = '100%'
        viewer.style.setProperty('--poster-color', 'transparent')
        // We draw our own AR button, so hide the built-in one.
        const hiddenButton = document.createElement('span')
        hiddenButton.slot = 'ar-button'
        hiddenButton.style.display = 'none'
        viewer.appendChild(hiddenButton)
        viewer.addEventListener('load', () => {
          setStatus('ready')
          setCanAR(Boolean(viewer?.canActivateAR))
        })
        viewer.addEventListener('error', () => setStatus('error'))
        hostRef.current.appendChild(viewer)
        viewerRef.current = viewer
        setLibReady(true)
      })
      .catch(() => alive && setStatus('error'))
    return () => {
      alive = false
      viewer?.remove()
      viewerRef.current = null
    }
  }, [name])

  // (Re)build the rug whenever the design or size changes.
  useEffect(() => {
    const viewer = viewerRef.current
    if (!libReady || !viewer) return
    let alive = true
    let url = ''
    const markup = designMarkup(parsed, fills, outline, { rug: true })
    if (textureRef.current?.markup !== markup) {
      textureRef.current = { markup, png: markupToPng(markup, 1536).then(b => b.arrayBuffer()) }
    }
    const fringe = Math.round(parsed.height * 0.035) // matches designMarkup's fringe
    const bodyFraction = parsed.height / (parsed.height + fringe * 2)
    textureRef.current.png
      .then(png => {
        if (!alive) return
        url = URL.createObjectURL(buildRugGlb(png, size, bodyFraction))
        viewer.src = url
      })
      .catch(() => alive && setStatus('error'))
    return () => {
      alive = false
      if (url) setTimeout(() => URL.revokeObjectURL(url), 5000)
    }
  }, [libReady, parsed, fills, outline, size])

  const cm = `${Math.round(size.widthFt * FT_TO_CM)} × ${Math.round(size.lengthFt * FT_TO_CM)} cm`

  return (
    <div>
      <div className="relative h-[34rem] overflow-hidden rounded-[2.5rem] bg-[radial-gradient(ellipse_at_50%_70%,#efe9dc_0%,#e2d6bf_55%,#cdb994_100%)]">
        <div ref={hostRef} className="absolute inset-0" />
        {status !== 'ready' && (
          <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center gap-3 text-center">
            {status === 'loading' ? (
              <>
                <div className="h-8 w-8 animate-spin rounded-full border-2 border-sage border-t-forest" />
                <p className="font-sans text-xs text-forest/55">Weaving your rug in 3D…</p>
              </>
            ) : (
              <p className="max-w-xs font-sans text-sm text-maroon">The 3D view couldn&rsquo;t load on this device. The other previews still show your design.</p>
            )}
          </div>
        )}
        <p className="pointer-events-none absolute left-5 top-5 rounded-full bg-cream/85 px-3 py-1.5 font-sans text-[11px] font-bold text-forest shadow-sm backdrop-blur">
          {size.widthFt} × {size.lengthFt} ft <span className="font-normal text-forest/55">· {cm}</span>
        </p>
      </div>

      {status === 'ready' && (canAR ? (
        <button
          type="button"
          onClick={() => viewerRef.current?.activateAR()}
          className="mt-4 flex w-full items-center justify-center gap-3 rounded-full bg-maroon px-7 py-4 font-sans text-[11px] font-bold uppercase tracking-[0.18em] text-cream transition-colors hover:bg-forest"
        >
          <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true">
            <path d="M3 8V5a2 2 0 0 1 2-2h3M16 3h3a2 2 0 0 1 2 2v3M21 16v3a2 2 0 0 1-2 2h-3M8 21H5a2 2 0 0 1-2-2v-3" />
            <path d="M12 7.5 16.5 10v5L12 17.5 7.5 15v-5z" />
          </svg>
          View in your room
        </button>
      ) : (
        <p className="mt-4 rounded-2xl border border-forest/10 bg-wool-white px-4 py-3 font-sans text-xs leading-relaxed text-forest/60">
          Drag to turn the rug. To place it on your own floor at true size, open The Grounded Studio on your phone and colour your design there.
        </p>
      ))}
    </div>
  )
}

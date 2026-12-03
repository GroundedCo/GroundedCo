'use client'

import { useEffect, useMemo, useRef, useState, type KeyboardEvent, type PointerEvent } from 'react'

import {
  autoLevel,
  canvasToJpeg,
  curveMidpoint,
  defaultCorners,
  defaultPoints,
  drawPreview,
  flattenRug,
  outlinePolygon,
  readPhoto,
  traceRugPhoto,
  type Corners,
  type FlatRug,
  type PhotoTraceResult,
  type Pt,
  type RugOutline,
  type RugShape,
} from '@/lib/studio/photo'

const CORNER_NAMES = ['Top-left', 'Top-right', 'Bottom-right', 'Bottom-left'] as const
const MIN_POINTS = 3
const MAX_POINTS = 40
const pill = 'inline-flex items-center justify-center gap-2 rounded-full font-sans text-[11px] font-bold uppercase tracking-[0.18em] transition-colors disabled:cursor-not-allowed disabled:opacity-35'
const primaryBtn = `${pill} bg-forest px-7 py-4 text-cream hover:bg-sage hover:text-forest`
const ghostBtn = `${pill} border border-forest/20 px-5 py-3 text-forest hover:border-forest hover:bg-forest hover:text-cream`
const label = 'font-sans text-[10px] font-bold uppercase tracking-[0.2em] text-forest/75'

const SHAPES: { id: RugShape; name: string; icon: React.ReactNode }[] = [
  { id: 'rect', name: 'Rectangle', icon: <rect x="5" y="3" width="14" height="18" rx="1" /> },
  { id: 'round', name: 'Round', icon: <ellipse cx="12" cy="12" rx="8" ry="9" /> },
  { id: 'free', name: 'Freeform', icon: <path d="M6 5 C11 2 19 4 19 10 C19 14 15 13 15 17 C15 21 8 22 6 18 C4 14 9 12 6 9 C5 7.5 5 6 6 5 Z" /> },
]

const HINTS: Record<RugShape, string> = {
  rect: 'Drag the four dots onto the corners of your rug. Everything outside the frame is ignored.',
  round: 'Drag the four dots to the corners of a box around your rug, so the oval sits on its edge. Everything outside the oval is ignored.',
  free: 'Drag the dots onto the edge of your rug. Tap a small dot between two points to add one; double-tap a point, or press Delete, to remove it.',
}

interface Props {
  /** The traced design, and the customer's photo to send with their request. */
  onTraced: (result: PhotoTraceResult, photo: Blob) => void
  onCancel: () => void
}

export default function PhotoTracer({ onTraced, onCancel }: Props) {
  const [photo, setPhoto] = useState<HTMLCanvasElement | null>(null)
  const [photoUrl, setPhotoUrl] = useState('')
  const [shape, setShape] = useState<RugShape>('rect')
  const [corners, setCorners] = useState<Corners | null>(null)
  const [points, setPoints] = useState<Pt[]>([])
  const [rug, setRug] = useState<FlatRug | null>(null)
  const [level, setLevel] = useState<number | null>(null)
  const [auto, setAuto] = useState(128)
  const [busy, setBusy] = useState<'' | 'reading' | 'tracing'>('')
  const [error, setError] = useState('')
  const frameRef = useRef<HTMLDivElement>(null)
  const previewRef = useRef<HTMLCanvasElement>(null)
  const dragging = useRef<number | null>(null)
  const fileRef = useRef<HTMLInputElement>(null)

  const outline = useMemo<RugOutline | null>(
    () => (corners && points.length ? { shape, corners, points } : null),
    [shape, corners, points],
  )
  const free = shape === 'free'
  const handles: Pt[] = free ? points : corners ?? []

  useEffect(() => () => { if (photoUrl) URL.revokeObjectURL(photoUrl) }, [photoUrl])

  // Flatten the rug for the preview shortly after the outline stops moving
  useEffect(() => {
    if (!photo || !outline) return
    const timer = setTimeout(() => {
      try {
        const flat = flattenRug(photo, outline, 360)
        setRug(flat)
        setAuto(autoLevel(flat))
      } catch {
        setRug(null)
      }
    }, 120)
    return () => clearTimeout(timer)
  }, [photo, outline])

  const shownLevel = level ?? auto
  useEffect(() => {
    if (rug && previewRef.current) drawPreview(rug, shownLevel, previewRef.current)
  }, [rug, shownLevel])

  async function choose(file: File | undefined) {
    if (!file) return
    setError('')
    if (!file.type.startsWith('image/')) { setError('Please choose a photo (JPG, PNG or WebP).'); return }
    if (file.size > 25 * 1024 * 1024) { setError('That photo is over 25 MB. Please choose a smaller one.'); return }
    setBusy('reading')
    try {
      const canvas = await readPhoto(file)
      const blob = await canvasToJpeg(canvas, 0.9)
      setPhoto(canvas)
      setPhotoUrl(URL.createObjectURL(blob))
      setCorners(defaultCorners(canvas.width, canvas.height))
      setPoints(defaultPoints(canvas.width, canvas.height))
      setLevel(null)
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not read that photo.')
    } finally {
      setBusy('')
    }
  }

  // ── Handles: drag with a pointer, or nudge with arrow keys ──
  function toPhoto(clientX: number, clientY: number) {
    const box = frameRef.current?.getBoundingClientRect()
    if (!box || !photo) return null
    return {
      x: Math.min(photo.width, Math.max(0, ((clientX - box.left) / box.width) * photo.width)),
      y: Math.min(photo.height, Math.max(0, ((clientY - box.top) / box.height) * photo.height)),
    }
  }
  function move(i: number, pt: Pt | null) {
    if (!pt) return
    if (free) setPoints(ps => ps.map((p, j) => (j === i ? pt : p)))
    else setCorners(c => (c ? (c.map((p, j) => (j === i ? pt : p)) as Corners) : c))
  }
  // The frame holds the pointer, so a point added mid-drag keeps following it
  function grab(i: number, e: PointerEvent<HTMLElement>) {
    e.preventDefault()
    dragging.current = i
    frameRef.current?.setPointerCapture(e.pointerId)
  }
  const onMove = (e: PointerEvent<HTMLDivElement>) => {
    if (dragging.current !== null) move(dragging.current, toPhoto(e.clientX, e.clientY))
  }
  const onUp = () => { dragging.current = null }
  function addAfter(i: number, e: PointerEvent<HTMLButtonElement>) {
    if (points.length >= MAX_POINTS) return
    const mid = curveMidpoint(points, i)
    setPoints(ps => [...ps.slice(0, i + 1), mid, ...ps.slice(i + 1)])
    grab(i + 1, e)
  }
  function remove(i: number) {
    if (!free || points.length <= MIN_POINTS) return
    setPoints(ps => ps.filter((_, j) => j !== i))
  }
  const onKey = (i: number) => (e: KeyboardEvent<HTMLButtonElement>) => {
    if (!photo) return
    if (e.key === 'Delete' || e.key === 'Backspace') { e.preventDefault(); remove(i); return }
    const step = (e.shiftKey ? 0.04 : 0.008) * Math.max(photo.width, photo.height)
    const d = { ArrowLeft: [-step, 0], ArrowRight: [step, 0], ArrowUp: [0, -step], ArrowDown: [0, step] }[e.key]
    if (!d) return
    e.preventDefault()
    move(i, {
      x: Math.min(photo.width, Math.max(0, handles[i].x + d[0])),
      y: Math.min(photo.height, Math.max(0, handles[i].y + d[1])),
    })
  }

  function resetOutline() {
    if (!photo) return
    setCorners(defaultCorners(photo.width, photo.height))
    setPoints(defaultPoints(photo.width, photo.height))
  }

  async function trace() {
    if (!photo || !outline) return
    setError('')
    setBusy('tracing')
    // Let the "Tracing…" state paint before the heavy work starts
    await new Promise(r => setTimeout(r, 30))
    try {
      const result = traceRugPhoto(photo, outline, shownLevel)
      const send = document.createElement('canvas')
      const scale = Math.min(1, 1400 / Math.max(photo.width, photo.height))
      send.width = Math.round(photo.width * scale)
      send.height = Math.round(photo.height * scale)
      send.getContext('2d')?.drawImage(photo, 0, 0, send.width, send.height)
      onTraced(result, await canvasToJpeg(send, 0.8))
    } catch (e) {
      setError(e instanceof Error ? e.message : 'We could not trace this photo. Try moving the outline or the Detail slider.')
    } finally {
      setBusy('')
    }
  }

  const pct = (v: number, of: number) => `${(v / of) * 100}%`
  const drawn = outline ? outlinePolygon(outline).map(p => `${p.x},${p.y}`).join(' ') : ''
  const handleName = (i: number) =>
    free
      ? `Point ${i + 1} of ${points.length} on the rug's edge. Drag, or use arrow keys to move; Delete removes it.`
      : `${CORNER_NAMES[i]} corner of the ${shape === 'round' ? 'box around the rug' : 'rug'}. Drag, or use arrow keys to move.`

  return (
    <div className="grid grid-cols-1 gap-8 lg:grid-cols-[1fr_22rem]">
      <div className="min-w-0">
        {!photo ? (
          <label
            className="flex h-[52vh] min-h-[20rem] cursor-pointer flex-col items-center justify-center gap-4 rounded-[2rem] border-2 border-dashed border-forest/25 bg-wool-white/70 p-8 text-center transition-colors hover:border-forest/50"
            onDragOver={e => e.preventDefault()}
            onDrop={e => { e.preventDefault(); choose(e.dataTransfer.files[0]) }}
          >
            <span className="font-display text-3xl uppercase tracking-tighter text-forest">
              {busy === 'reading' ? 'Opening your photo…' : 'Add a photo of your rug'}
            </span>
            <span className="max-w-sm font-sans text-sm leading-relaxed text-forest/75">
              Take it from above in daylight, with the whole rug in frame. Drop it here or tap to choose.
            </span>
            <span className={ghostBtn}>Choose photo</span>
            <input
              ref={fileRef}
              type="file"
              accept="image/*"
              className="sr-only"
              onChange={e => { choose(e.target.files?.[0]); e.target.value = '' }}
            />
          </label>
        ) : (
          <>
            <fieldset className="mb-4">
              <legend className={`${label} mb-2`}>Shape of your rug</legend>
              <div className="grid grid-cols-3 gap-2">
                {SHAPES.map(s => (
                  <label
                    key={s.id}
                    className={`flex min-h-11 cursor-pointer flex-col items-center justify-center gap-1 rounded-2xl border px-2 py-2 font-sans text-[10px] font-bold uppercase tracking-[0.1em] transition-colors sm:flex-row sm:gap-2 sm:rounded-full sm:text-[11px] sm:tracking-[0.12em] has-[:focus-visible]:outline has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-forest ${
                      shape === s.id ? 'border-forest bg-forest text-cream' : 'border-forest/20 bg-wool-white/70 text-forest hover:border-forest'
                    }`}
                  >
                    <input type="radio" name="rug-shape" value={s.id} checked={shape === s.id} onChange={() => setShape(s.id)} className="sr-only" />
                    <svg viewBox="0 0 24 24" aria-hidden="true" className="h-5 w-5 shrink-0 fill-none stroke-current" strokeWidth={1.8}>{s.icon}</svg>
                    <span>{s.name}</span>
                  </label>
                ))}
              </div>
            </fieldset>
            <div className="flex justify-center rounded-[2rem] border border-forest/10 bg-olive/40 p-4 sm:p-6">
              <div
                ref={frameRef}
                className="relative touch-none select-none"
                style={{ aspectRatio: `${photo.width} / ${photo.height}`, width: `min(100%, calc(62vh * ${photo.width / photo.height}))` }}
                onPointerMove={onMove}
                onPointerUp={onUp}
                onPointerCancel={onUp}
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={photoUrl} alt="Your rug photo" className="block h-full w-full rounded-xl" draggable={false} />
                {outline && (
                  <>
                    <svg viewBox={`0 0 ${photo.width} ${photo.height}`} preserveAspectRatio="none" className="pointer-events-none absolute inset-0 h-full w-full" aria-hidden="true">
                      <defs>
                        <mask id="rug-mask">
                          <rect width="100%" height="100%" fill="white" />
                          <polygon points={drawn} fill="black" />
                        </mask>
                      </defs>
                      <rect width="100%" height="100%" fill="rgba(26,23,20,0.45)" mask="url(#rug-mask)" />
                      {shape === 'round' && corners && (
                        <polygon points={corners.map(p => `${p.x},${p.y}`).join(' ')} fill="none" stroke="#fefae0" strokeOpacity={0.5} strokeDasharray="6 6" strokeWidth={1.5} vectorEffect="non-scaling-stroke" />
                      )}
                      <polygon points={drawn} fill="none" stroke="#fefae0" strokeWidth={2} vectorEffect="non-scaling-stroke" />
                    </svg>
                    {free && points.length < MAX_POINTS && points.map((_, i) => {
                      const m = curveMidpoint(points, i)
                      return (
                        <button
                          key={`add-${i}`}
                          type="button"
                          tabIndex={-1}
                          aria-hidden="true"
                          onPointerDown={e => addAfter(i, e)}
                          className="absolute flex h-9 w-9 -translate-x-1/2 -translate-y-1/2 cursor-copy items-center justify-center rounded-full"
                          style={{ left: pct(m.x, photo.width), top: pct(m.y, photo.height) }}
                        >
                          <span className="h-3 w-3 rounded-full border-2 border-forest bg-cream/90 shadow-[0_1px_4px_rgba(0,0,0,0.4)]" />
                        </button>
                      )
                    })}
                    {handles.map((p, i) => (
                      <button
                        key={free ? `pt-${i}` : CORNER_NAMES[i]}
                        type="button"
                        aria-label={handleName(i)}
                        onPointerDown={e => grab(i, e)}
                        onDoubleClick={() => remove(i)}
                        onKeyDown={onKey(i)}
                        className="absolute flex h-11 w-11 -translate-x-1/2 -translate-y-1/2 cursor-grab items-center justify-center rounded-full active:cursor-grabbing"
                        style={{ left: pct(p.x, photo.width), top: pct(p.y, photo.height) }}
                      >
                        <span className={`${free ? 'h-5 w-5' : 'h-6 w-6'} rounded-full border-[3px] border-cream bg-forest shadow-[0_2px_8px_rgba(0,0,0,0.45)]`} />
                      </button>
                    ))}
                  </>
                )}
              </div>
            </div>
          </>
        )}
        <p className="mt-3 font-sans text-xs leading-relaxed text-forest/75">
          {photo
            ? <>{HINTS[shape]} <button type="button" onClick={resetOutline} className="font-bold text-forest underline underline-offset-2">Reset the outline</button></>
            : 'Your photo stays on this device until you send your design; it is then shared with our studio so we can quote accurately.'}
        </p>
      </div>

      <aside className="flex flex-col gap-6 lg:sticky lg:top-6 lg:self-start">
        <div className="rounded-[2rem] border border-forest/10 bg-wool-white p-5">
          <p className={label}>What we&rsquo;ll trace</p>
          <div className="mt-3 flex justify-center rounded-2xl bg-olive/40 p-3">
            {rug ? (
              <canvas
                ref={previewRef}
                role="img"
                aria-label="Black-and-white preview of the shapes that will be traced"
                className="max-h-64 w-auto max-w-full rounded-md"
              />
            ) : (
              <p className="py-10 text-center font-sans text-xs text-forest/75">Add a photo to see the shapes we&rsquo;ll trace.</p>
            )}
          </div>
          <label htmlFor="photo-level" className={`${label} mt-5 block`}>Detail</label>
          <input
            id="photo-level"
            type="range"
            min={20}
            max={235}
            value={shownLevel}
            disabled={!rug}
            onChange={e => setLevel(Number(e.target.value))}
            className="mt-3 w-full accent-forest"
          />
          <div className="mt-1 flex justify-between font-sans text-[11px] text-forest/75">
            <span>Fewer dark shapes</span>
            <span>More dark shapes</span>
          </div>
          <p className="mt-3 font-sans text-xs leading-relaxed text-forest/75">
            Slide until the motifs look clear. Every shape becomes an area you colour in the next step.
            {level !== null && (
              <> <button type="button" onClick={() => setLevel(null)} className="font-bold text-forest underline underline-offset-2">Reset to auto</button></>
            )}
          </p>
        </div>

        {error && <p role="alert" className="rounded-2xl bg-maroon/10 px-4 py-3 font-sans text-sm text-maroon">{error}</p>}

        <div className="flex flex-col gap-2">
          <button type="button" onClick={trace} disabled={!photo || Boolean(busy)} className={primaryBtn}>
            {busy === 'tracing' ? 'Tracing your rug…' : 'Trace my rug →'}
          </button>
          {photo && (
            <button type="button" onClick={() => fileRef.current?.click()} disabled={Boolean(busy)} className={ghostBtn}>
              Use a different photo
            </button>
          )}
          {photo && (
            <input
              ref={fileRef}
              type="file"
              accept="image/*"
              className="sr-only"
              onChange={e => { choose(e.target.files?.[0]); e.target.value = '' }}
            />
          )}
          <button type="button" onClick={onCancel} className="py-2 font-sans text-[11px] font-bold uppercase tracking-[0.18em] text-forest/75 hover:text-forest">
            ← Back to patterns
          </button>
        </div>
      </aside>
    </div>
  )
}

'use client'

import Link from 'next/link'

import PhotoTracer from '@/components/studio/PhotoTracer'
import RugAR from '@/components/studio/RugAR'
import type { PhotoTraceResult } from '@/lib/studio/photo'
import ThreadStepper from '@/components/ui/thread-stepper'
import { parseSizeFt } from '@/lib/studio/rug-model'
import { memo, useCallback, useEffect, useMemo, useRef, useState, type FormEvent, type MouseEvent } from 'react'

import {
  BLANK_FILL,
  DEFAULT_OUTLINE,
  MATERIALS,
  SIZE_PRESETS,
  isDark,
  type Material,
  type StudioColor,
  type StudioTemplate,
} from '@/lib/studio/shared'
import {
  designMarkup,
  downloadBlob,
  loadTemplate,
  markupToPng,
  serializeTemplate,
  type ParsedTemplate,
} from '@/lib/studio/template'

/** Template id for a design traced from the customer's own photo. */
const PHOTO_ID = 'photo'

type Step = 'choose' | 'colour' | 'preview' | 'request' | 'sent'
type Mode = 'one' | 'mirror' | 'match'
interface Snapshot { fills: Record<string, string>; outline: string }

const STEPS: Array<{ id: Exclude<Step, 'sent'>; title: string; hint: string }> = [
  { id: 'choose', title: 'Choose', hint: 'Pick a pattern' },
  { id: 'colour', title: 'Colour', hint: 'Fill it with our yarns' },
  { id: 'preview', title: 'Preview', hint: 'See it as a rug' },
  { id: 'request', title: 'Request', hint: 'Size, material & send' },
]

const MODES: Array<{ key: Mode; label: string; hint: string }> = [
  { key: 'one', label: 'Single', hint: 'Colour one area at a time' },
  { key: 'mirror', label: 'Mirror', hint: 'Colour mirrored areas together' },
  { key: 'match', label: 'Matching', hint: 'Colour every matching shape' },
]

const storageKey = (id: string) => `grounded-studio:${id}`
const label = 'font-sans text-[10px] font-bold uppercase tracking-[0.2em] text-forest/75'
const pill = 'inline-flex items-center justify-center gap-2 rounded-full font-sans text-[11px] font-bold uppercase tracking-[0.18em] transition-colors disabled:cursor-not-allowed disabled:opacity-35'
const primaryBtn = `${pill} bg-forest px-7 py-4 text-cream hover:bg-sage hover:text-forest`
const ghostBtn = `${pill} border border-forest/20 px-5 py-3 text-forest hover:border-forest hover:bg-forest hover:text-cream`
const field = 'w-full rounded-2xl border border-forest/15 bg-cream px-4 py-3 font-sans text-sm text-deep-obsidian placeholder:text-deep-obsidian/30 focus:border-forest focus:outline-none'

const RegionPath = memo(function RegionPath({ id, d, fill }: { id: string; d: string; fill: string }) {
  return <path data-id={id} d={d} fill={fill} />
})

/** One paint stroke in flight: the new colour spreading from where the area was tapped. */
interface Ripple {
  key: number
  x: number
  y: number
  r: number
  duration: number
  color: string
  /** The painted areas and the colour each had before, shown underneath until the dye reaches it. */
  regions: Array<{ id: string; d: string; prev: string }>
}

/** A disc of the new colour that grows from the tap point, clipped to the painted areas. */
const DyeRipple = memo(function DyeRipple({ ripple, onDone }: { ripple: Ripple; onDone: (key: number) => void }) {
  const ref = useRef<SVGCircleElement>(null)
  useEffect(() => {
    const el = ref.current
    if (!el) return
    const anim = el.animate(
      [{ transform: 'scale(0)', opacity: 0.85 }, { transform: 'scale(1)', opacity: 1 }],
      { duration: ripple.duration, easing: 'cubic-bezier(0.22, 1, 0.36, 1)', fill: 'forwards' },
    )
    anim.onfinish = () => onDone(ripple.key)
    return () => anim.cancel()
  }, [ripple, onDone])

  const clipId = `studio-dye-${ripple.key}`
  return (
    <g clipPath={`url(#${clipId})`} pointerEvents="none">
      <clipPath id={clipId}>
        {ripple.regions.map(r => <path key={r.id} d={r.d} clipRule="evenodd" />)}
      </clipPath>
      <circle
        ref={ref}
        cx={ripple.x}
        cy={ripple.y}
        r={ripple.r}
        fill={ripple.color}
        style={{ transform: 'scale(0)', transformBox: 'view-box', transformOrigin: `${ripple.x}px ${ripple.y}px` }}
      />
    </g>
  )
})

function readSaved(id: string): Snapshot | null {
  try {
    const raw = localStorage.getItem(storageKey(id))
    if (!raw) return null
    const parsed = JSON.parse(raw) as Snapshot
    return parsed && typeof parsed.fills === 'object' && typeof parsed.outline === 'string' ? parsed : null
  } catch {
    return null
  }
}

/** Heading and one line of guidance at the top of each step. */
/** A woven rug becoming its traced outline: what the photo option does, at a glance */
function PhotoToLines() {
  const motif = 'M30 22 L42 40 L30 58 L18 40 Z M30 32 L36 40 L30 48 L24 40 Z'
  return (
    <svg viewBox="0 0 136 80" aria-hidden="true" className="h-20 w-auto sm:h-24">
      <rect x="4" y="4" width="52" height="72" rx="3" fill="#7a1f1f" />
      <rect x="9" y="9" width="42" height="62" rx="1.5" fill="none" stroke="#f3e9d2" strokeWidth="2" strokeDasharray="3 2.5" />
      <path d={motif} fill="#f3e9d2" fillRule="evenodd" />
      <path d="M62 40 H74 M70 36 L74 40 L70 44" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" className="text-forest/50 transition-transform duration-300 group-hover:translate-x-0.5" />
      <g transform="translate(76 0)" fill="#fefae0" stroke="#1a1714" strokeWidth="1.2" strokeLinejoin="round">
        <rect x="4" y="4" width="52" height="72" rx="3" />
        <rect x="9" y="9" width="42" height="62" rx="1.5" fill="none" />
        <path d={motif} fillRule="evenodd" />
      </g>
    </svg>
  )
}

function StepIntro({ id, title, children }: { id: string; title: string; children: React.ReactNode }) {
  return (
    <div className="mb-8 max-w-3xl">
      <h2 id={id} className="font-display text-4xl uppercase leading-[0.9] tracking-tighter text-maroon sm:text-5xl">{title}</h2>
      <p className="mt-3 max-w-xl font-sans text-sm leading-relaxed text-forest/75 sm:text-base">{children}</p>
    </div>
  )
}

function TemplateThumb({ template, onPick }: { template: StudioTemplate; onPick: () => void }) {
  return (
    <button
      type="button"
      onClick={onPick}
      className="group flex flex-col overflow-hidden rounded-[2rem] border border-white/60 bg-wool-white/75 text-left shadow-[0_24px_50px_-30px_rgba(80,55,25,0.55)] backdrop-blur-sm transition-all duration-300 hover:-translate-y-1 hover:border-forest/25 hover:shadow-[0_30px_60px_-28px_rgba(80,55,25,0.7)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-forest"
    >
      <div className="flex aspect-[4/5] items-center justify-center bg-[#efe7d6]/60 p-6">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={template.svg_url} alt="" loading="lazy" className="h-full w-full object-contain drop-shadow-sm transition-transform duration-500 group-hover:scale-[1.03]" />
      </div>
      <div className="flex flex-1 flex-col gap-1 p-5">
        <span className="font-display text-2xl uppercase tracking-tighter text-forest">{template.name}</span>
        {template.description && <span className="font-sans text-sm leading-relaxed text-forest/75">{template.description}</span>}
        <span className="mt-auto pt-3 font-sans text-[10px] font-bold uppercase tracking-[0.2em] text-muted-earth">
          {template.region_count > 300 ? 'Intricate' : template.region_count > 100 ? 'Detailed' : 'Bold & simple'} · Select foundation →
        </span>
      </div>
    </button>
  )
}

export default function StudioClient({ templates, colors }: { templates: StudioTemplate[]; colors: StudioColor[] }) {
  const [step, setStep] = useState<Step>('choose')
  const [template, setTemplate] = useState<StudioTemplate | null>(null)
  const [parsed, setParsed] = useState<ParsedTemplate | null>(null)
  const [loadError, setLoadError] = useState('')
  const [fills, setFills] = useState<Record<string, string>>({})
  const [outline, setOutline] = useState(DEFAULT_OUTLINE)
  const [past, setPast] = useState<Snapshot[]>([])
  const [future, setFuture] = useState<Snapshot[]>([])
  const [active, setActive] = useState<StudioColor>(colors[0])
  const [mode, setMode] = useState<Mode>('mirror')
  const [zoom, setZoom] = useState(1)
  const [restored, setRestored] = useState(false)
  const [ripples, setRipples] = useState<Ripple[]>([])
  const rippleKey = useRef(0)
  const topRef = useRef<HTMLDivElement>(null)

  const endRipple = useCallback((key: number) => setRipples(rs => rs.filter(r => r.key !== key)), [])
  const clearRipples = () => setRipples([])

  // While dye is still spreading, an area keeps showing its previous colour underneath.
  const shownFills = useMemo(() => {
    if (!ripples.length) return fills
    const shown = { ...fills }
    const held = new Set<string>()
    for (const rp of ripples) {
      for (const r of rp.regions) {
        if (held.has(r.id) || fills[r.id] !== rp.color) continue
        held.add(r.id)
        shown[r.id] = r.prev
      }
    }
    return shown
  }, [fills, ripples])

  const scrollTop = () => topRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  const go = (next: Step) => { setStep(next); scrollTop() }

  // ── Template loading ───────────────────────────────────────
  async function pickTemplate(t: StudioTemplate) {
    setTemplate(t)
    setParsed(null)
    setLoadError('')
    setPast([])
    setFuture([])
    clearRipples()
    setZoom(1)
    const saved = readSaved(t.id)
    setFills(saved?.fills ?? {})
    setOutline(saved?.outline ?? DEFAULT_OUTLINE)
    setRestored(Boolean(saved && Object.keys(saved.fills).length))
    setPhotoBlob(null)
    go('colour')
    try {
      setParsed(await loadTemplate(t.svg_url))
    } catch (error) {
      setLoadError(error instanceof Error ? error.message : 'Could not load this pattern.')
    }
  }

  // ── From the customer's own rug photo ──────────────────────
  const [photoMode, setPhotoMode] = useState(false)
  const [photoBlob, setPhotoBlob] = useState<Blob | null>(null)
  const [photoShape, setPhotoShape] = useState<PhotoTraceResult['shape']>('rect')

  function applyPhotoTrace(result: PhotoTraceResult, photo: Blob) {
    setPhotoShape(result.shape)
    setTemplate({ id: PHOTO_ID, name: 'Your rug', description: null, svg_url: '', region_count: result.template.regions.length })
    setParsed(result.template)
    setLoadError('')
    setPast([])
    setFuture([])
    clearRipples()
    setZoom(1)
    setFills(result.fills)
    setOutline(result.outline)
    setRestored(false)
    setPhotoBlob(photo)
    setPhotoMode(false)
    go('colour')
  }

  // Autosave the design in this browser (a traced photo isn't kept: it can't be reloaded)
  useEffect(() => {
    if (!template || !parsed || template.id === PHOTO_ID) return
    try {
      localStorage.setItem(storageKey(template.id), JSON.stringify({ fills, outline }))
    } catch { /* storage unavailable: design simply isn't remembered */ }
  }, [template, parsed, fills, outline])

  const groups = useMemo(() => {
    const sym = new Map<string, string[]>()
    const shape = new Map<string, string[]>()
    for (const r of parsed?.regions ?? []) {
      sym.set(r.sym, [...(sym.get(r.sym) ?? []), r.id])
      shape.set(r.shape, [...(shape.get(r.shape) ?? []), r.id])
    }
    const byId = new Map((parsed?.regions ?? []).map(r => [r.id, r]))
    return { sym, shape, byId }
  }, [parsed])

  // ── Editing ────────────────────────────────────────────────
  const commit = useCallback((next: Snapshot) => {
    setPast(p => [...p.slice(-79), { fills, outline }])
    setFuture([])
    setFills(next.fills)
    setOutline(next.outline)
  }, [fills, outline])

  function paint(id: string, svg: SVGSVGElement, clientX: number, clientY: number) {
    const region = groups.byId.get(id)
    if (!region || !parsed) return
    const ids = (mode === 'mirror' ? groups.sym.get(region.sym) ?? [id]
      : mode === 'match' ? groups.shape.get(region.shape) ?? [id]
      : [id]).filter(i => fills[i] !== active.hex)
    if (!ids.length) return
    const nextFills = { ...fills }
    for (const i of ids) nextFills[i] = active.hex
    commit({ fills: nextFills, outline })

    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const ctm = svg.getScreenCTM()
    if (reduceMotion || !ctm) return

    // Tap point in pattern units, and the reach needed to cover every painted area.
    const pt = new DOMPoint(clientX, clientY).matrixTransform(ctm.inverse())
    let reach = 0
    for (const i of ids) {
      const el = svg.querySelector<SVGPathElement>(`path[data-id="${i}"]`)
      if (!el) continue
      const b = el.getBBox()
      const dx = Math.max(Math.abs(pt.x - b.x), Math.abs(pt.x - (b.x + b.width)))
      const dy = Math.max(Math.abs(pt.y - b.y), Math.abs(pt.y - (b.y + b.height)))
      reach = Math.max(reach, Math.hypot(dx, dy))
    }
    if (!reach) return
    const span = Math.max(parsed.width, parsed.height)
    rippleKey.current += 1
    const ripple: Ripple = {
      key: rippleKey.current,
      x: pt.x,
      y: pt.y,
      r: reach,
      duration: Math.round(380 + 620 * Math.min(1, reach / span)),
      color: active.hex,
      regions: ids.map(i => ({ id: i, d: groups.byId.get(i)?.d ?? '', prev: shownFills[i] ?? BLANK_FILL })),
    }
    setRipples(rs => [...rs.slice(-5), ripple])
  }

  function onCanvasClick(event: MouseEvent<SVGSVGElement>) {
    const id = (event.target as Element).getAttribute?.('data-id')
    if (id) paint(id, event.currentTarget, event.clientX, event.clientY)
  }

  function undo() {
    const prev = past[past.length - 1]
    if (!prev) return
    setPast(p => p.slice(0, -1))
    setFuture(f => [{ fills, outline }, ...f])
    clearRipples()
    setFills(prev.fills)
    setOutline(prev.outline)
  }

  function redo() {
    const next = future[0]
    if (!next) return
    setFuture(f => f.slice(1))
    setPast(p => [...p, { fills, outline }])
    clearRipples()
    setFills(next.fills)
    setOutline(next.outline)
  }

  function reset() {
    if (!Object.keys(fills).length && outline === DEFAULT_OUTLINE) return
    clearRipples()
    commit({ fills: {}, outline: DEFAULT_OUTLINE })
    setRestored(false)
  }

  function surprise() {
    if (!parsed) return
    const pool = [...colors].sort(() => Math.random() - 0.5)
    const picks = pool.slice(0, Math.min(pool.length, 3 + Math.floor(Math.random() * 3)))
    const lines = [...colors].sort((a, b) => (isDark(a.hex) ? 0 : 1) - (isDark(b.hex) ? 0 : 1))[Math.floor(Math.random() * 2)] ?? colors[0]
    const salt = Math.floor(Math.random() * 1000)
    const nextFills: Record<string, string> = {}
    for (const r of parsed.regions) nextFills[r.id] = picks[(Number(r.shape) * 31 + salt) % picks.length].hex
    clearRipples()
    commit({ fills: nextFills, outline: lines.hex })
  }

  useEffect(() => {
    if (step !== 'colour') return
    const onKey = (e: KeyboardEvent) => {
      if (!(e.ctrlKey || e.metaKey) || e.key.toLowerCase() !== 'z') return
      e.preventDefault()
      if (e.shiftKey) redo()
      else undo()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  })

  const coloured = parsed ? parsed.regions.filter(r => fills[r.id]).length : 0
  const usedColors = useMemo(() => {
    const hexes = new Set([outline, ...Object.values(fills)])
    return [...hexes].map(hex => colors.find(c => c.hex.toLowerCase() === hex.toLowerCase()) ?? { id: hex, name: 'Custom', hex, c: 0, m: 0, y: 0, k: 0 })
  }, [fills, outline, colors])

  // ── Preview image ──────────────────────────────────────────
  const showsRug = step === 'preview' || step === 'request'
  const rugUrl = useMemo(
    () => parsed && showsRug
      ? `data:image/svg+xml;charset=utf-8,${encodeURIComponent(designMarkup(parsed, fills, outline, { rug: true }))}`
      : '',
    [parsed, fills, outline, showsRug],
  )

  const [view, setView] = useState<'room' | 'flat' | 'ar'>('room')
  const [busy, setBusy] = useState(false)
  const fileBase = `grounded-studio-${(template?.name ?? 'design').toLowerCase().replace(/[^a-z0-9]+/g, '-')}`

  async function downloadPng() {
    if (!parsed) return
    setBusy(true)
    try {
      downloadBlob(await markupToPng(designMarkup(parsed, fills, outline, { rug: true }), 1600), `${fileBase}.png`)
    } catch (error) {
      alert(error instanceof Error ? error.message : 'Could not download the design.')
    } finally {
      setBusy(false)
    }
  }

  function downloadSvg() {
    if (!parsed) return
    downloadBlob(new Blob([designMarkup(parsed, fills, outline)], { type: 'image/svg+xml' }), `${fileBase}.svg`)
  }

  // ── Enquiry ────────────────────────────────────────────────
  const [sizePreset, setSizePreset] = useState<string>(SIZE_PRESETS[1])
  const [customSize, setCustomSize] = useState('')
  const [material, setMaterial] = useState<Material>('nz_wool')
  // Size typed in the "Other" box, when it reads as feet (e.g. "6 × 9 ft").
  const customFt = useMemo(() => {
    const s = parseSizeFt(customSize)
    return s && s.widthFt >= 1 && s.widthFt <= 33 && s.lengthFt >= 1 && s.lengthFt <= 50 ? s : null
  }, [customSize])
  // Size for the 3D/AR view; anything unreadable falls back to 5 × 8 ft.
  const arSize = useMemo(
    () => (sizePreset === 'custom' ? customFt : parseSizeFt(sizePreset)) ?? { widthFt: 5, lengthFt: 8 },
    [sizePreset, customFt],
  )
  const [formError, setFormError] = useState('')
  const [sending, setSending] = useState(false)

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!parsed || !template) return
    setFormError('')
    const data = new FormData(event.currentTarget)
    let size = sizePreset
    if (sizePreset === 'custom') {
      size = customSize.trim()
      if (!size) {
        setFormError('Please tell us the approximate dimensions, or write "Need guidance for my room".')
        return
      }
    }
    setSending(true)
    try {
      const preview = await markupToPng(designMarkup(parsed, fills, outline, { rug: true }), 1000)
      const body = new FormData()
      body.set('payload', JSON.stringify({
        templateId: template.id,
        fills,
        outline,
        size,
        material,
        notes: data.get('notes'),
        project: data.get('project'),
        name: data.get('name'),
        email: data.get('email'),
        phone: data.get('phone'),
        website: data.get('website'),
      }))
      body.set('preview', preview, 'design.png')
      if (template.id === PHOTO_ID) {
        body.set('template', new Blob([serializeTemplate(parsed)], { type: 'image/svg+xml' }), 'design.svg')
        if (photoBlob) body.set('photo', photoBlob, 'rug-photo.jpg')
        body.set('shape', photoShape)
      }
      const res = await fetch('/api/studio-enquiries', { method: 'POST', body })
      const result = (await res.json().catch(() => ({}))) as { error?: string }
      if (!res.ok) throw new Error(result.error ?? 'We could not send your design. Please try again.')
      go('sent')
    } catch (error) {
      setFormError(error instanceof Error ? error.message : 'We could not send your design. Please try again.')
    } finally {
      setSending(false)
    }
  }

  const stepIndex = STEPS.findIndex(s => s.id === step)

  return (
    <div ref={topRef} className="scroll-mt-6">
      {/* Steps: beads behind the current one can be clicked to go back */}
      {step !== 'sent' && (
        <div className="mb-12 border-y border-forest/10 py-8">
          <ThreadStepper
            steps={STEPS}
            current={stepIndex}
            onChange={i => { if (i !== stepIndex) go(STEPS[i].id) }}
            className="mx-auto max-w-4xl"
          />
        </div>
      )}

      {/* 01 — Choose */}
      {step === 'choose' && photoMode && (
        <section aria-labelledby="studio-photo">
          <StepIntro id="studio-photo" title="Begin with your own rug">
            Photograph a rug you love and we&rsquo;ll trace its pattern into a line drawing you can colour in our yarns.
          </StepIntro>
          <PhotoTracer onTraced={applyPhotoTrace} onCancel={() => setPhotoMode(false)} />
        </section>
      )}

      {step === 'choose' && !photoMode && (
        <section aria-labelledby="studio-choose">
          <StepIntro id="studio-choose" title="Bring your own rug, or begin with ours">
            Trace the pattern of a rug you already love, or start from one of our foundations. Either way, you colour it in our yarns.
          </StepIntro>

          {/* Own rug first: on a phone the pattern grid is long, so this must not sit below it */}
          <button
            type="button"
            onClick={() => setPhotoMode(true)}
            className="group grid w-full grid-cols-1 items-center gap-6 rounded-[2rem] border border-forest/20 bg-wool-white/80 p-6 text-left shadow-[0_24px_50px_-30px_rgba(80,55,25,0.55)] backdrop-blur-sm transition-all duration-300 hover:-translate-y-0.5 hover:border-forest/40 hover:shadow-[0_30px_60px_-28px_rgba(80,55,25,0.7)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-forest sm:grid-cols-[auto_1fr_auto] sm:p-8"
          >
            <PhotoToLines />
            <span>
              <span className="block font-display text-3xl uppercase leading-[0.95] tracking-tighter text-forest sm:text-4xl">Use a photo of your rug</span>
              <span className="mt-2 block max-w-xl font-sans text-sm leading-relaxed text-forest/75 sm:text-base">
                Upload a picture, mark its four corners, and we turn the pattern into shapes you can recolour.
              </span>
            </span>
            <span className={`${primaryBtn} w-full shrink-0 sm:w-auto group-hover:bg-sage group-hover:text-forest group-active:scale-[0.98]`}>Upload a photo</span>
          </button>

          <h3 className="mb-6 mt-14 font-display text-2xl uppercase tracking-tighter text-maroon sm:text-3xl">
            Or pick one of our {templates.length} patterns
          </h3>
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {templates.map(t => <TemplateThumb key={t.id} template={t} onPick={() => pickTemplate(t)} />)}
          </div>
        </section>
      )}

      {/* 02 — Colour */}
      {step === 'colour' && template && (
        <section aria-labelledby="studio-colour">
        <StepIntro id="studio-colour" title="Tune in earth-born yarns">
          Layer natural and dyed tones to see how light and warmth shift across the surface.
        </StepIntro>
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-[1fr_22rem]">
          <div className="min-w-0">
            <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
              <div>
                <p className={label}>Pattern</p>
                <p className="font-display text-3xl uppercase tracking-tighter text-forest">{template.name}</p>
              </div>
              <div className="flex items-center gap-2" role="group" aria-label="Zoom">
                <button type="button" onClick={() => setZoom(z => Math.max(1, z - 0.5))} disabled={zoom <= 1} className={`${ghostBtn} h-10 w-10 !p-0 text-base`} aria-label="Zoom out">−</button>
                <span className="w-12 text-center font-sans text-xs font-bold text-forest/75">{Math.round(zoom * 100)}%</span>
                <button type="button" onClick={() => setZoom(z => Math.min(4, z + 0.5))} disabled={zoom >= 4} className={`${ghostBtn} h-10 w-10 !p-0 text-base`} aria-label="Zoom in">+</button>
              </div>
            </div>

            <div className="relative h-[58vh] min-h-[22rem] overflow-auto rounded-[2rem] border border-forest/10 bg-olive/40 p-4 sm:h-[70vh] sm:p-6">
              {loadError ? (
                <div className="flex h-full flex-col items-center justify-center gap-4 text-center">
                  <p className="font-sans text-sm text-maroon">{loadError}</p>
                  <button type="button" onClick={() => pickTemplate(template)} className={ghostBtn}>Try again</button>
                </div>
              ) : !parsed ? (
                <div className="flex h-full items-center justify-center">
                  <div className="h-8 w-8 animate-spin rounded-full border-2 border-sage border-t-forest" aria-label="Loading pattern" />
                </div>
              ) : (
                <svg
                  viewBox={`0 0 ${parsed.width} ${parsed.height}`}
                  onClick={onCanvasClick}
                  role="img"
                  aria-label={`${template.name} pattern. Tap an area to colour it.`}
                  className="mx-auto block max-w-none drop-shadow-xl [&_path[data-id]]:cursor-pointer [&_path[data-id]]:transition-opacity [&_path[data-id]]:duration-300 [&_path[data-id]:hover]:opacity-75"
                  style={{ height: `${zoom * 100}%`, aspectRatio: `${parsed.width} / ${parsed.height}` }}
                >
                  <path d={parsed.outline} fill={outline} className="transition-[fill] duration-300" />
                  <g fillRule="evenodd">
                    {parsed.regions.map(r => <RegionPath key={r.id} id={r.id} d={r.d} fill={shownFills[r.id] ?? BLANK_FILL} />)}
                  </g>
                  {ripples.map(rp => <DyeRipple key={rp.key} ripple={rp} onDone={endRipple} />)}
                </svg>
              )}
            </div>
            <p className="mt-3 font-sans text-xs text-forest/75">
              {parsed ? `${coloured} of ${parsed.regions.length} areas coloured.` : 'Loading pattern…'}
              {restored && ' Your last design on this pattern was restored.'}
              {' '}Tap an area to fill it.
              {template.id === PHOTO_ID
                ? ' These are the shapes traced from your photo. A traced design isn’t saved, so send it before leaving.'
                : ' Designs are saved in this browser.'}
            </p>
          </div>

          {/* Tools */}
          <aside className="flex flex-col gap-6 lg:sticky lg:top-6 lg:self-start">
            <div className="rounded-[2rem] border border-forest/10 bg-wool-white p-5">
              <div className="mb-4 flex items-center gap-3">
                <span className="h-11 w-11 shrink-0 rounded-full border border-forest/15 shadow-inner" style={{ background: active.hex }} />
                <div className="min-w-0">
                  <p className={label}>Selected colour</p>
                  <p className="truncate font-display text-xl uppercase tracking-tighter text-forest">{active.name}</p>
                  <p className="font-sans text-[11px] tabular-nums text-forest/75">
                    C {active.c} · M {active.m} · Y {active.y} · K {active.k}{active.yarn_code ? ` · ${active.yarn_code}` : ''}
                  </p>
                </div>
              </div>
              <div className="grid grid-cols-7 gap-2" role="radiogroup" aria-label="Palette">
                {colors.map(c => (
                  <button
                    key={c.id}
                    type="button"
                    role="radio"
                    aria-checked={active.id === c.id}
                    aria-label={c.name}
                    title={c.name}
                    onClick={() => setActive(c)}
                    className={`aspect-square rounded-full border transition-transform hover:scale-110 ${
                      active.id === c.id ? 'scale-110 border-transparent ring-2 ring-forest ring-offset-2 ring-offset-wool-white' : 'border-forest/15'
                    }`}
                    style={{ background: c.hex }}
                  />
                ))}
              </div>
              <Link
                href="/consult?from=studio-colours"
                className="group mt-4 flex w-full items-center justify-between gap-3 rounded-2xl border border-dashed border-forest/25 px-4 py-3 font-sans text-xs font-bold text-forest transition-colors hover:border-solid hover:border-forest hover:bg-forest hover:text-cream focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-forest"
              >
                <span>
                  More colours
                  <span className="mt-0.5 block font-normal text-forest/50 transition-colors group-hover:text-cream/70">Ask us for a yarn that isn&rsquo;t shown</span>
                </span>
                <span
                  className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-forest/20 text-base leading-none transition-colors group-hover:border-cream/40"
                  aria-hidden="true"
                >
                  +
                </span>
              </Link>
              <button
                type="button"
                onClick={() => outline !== active.hex && commit({ fills, outline: active.hex })}
                className="mt-2 flex w-full items-center justify-between rounded-2xl border border-forest/10 px-4 py-3 font-sans text-xs font-bold text-forest transition-colors hover:border-forest/30"
              >
                <span>Paint the lines {active.name}</span>
                <span className="h-5 w-5 rounded-full border border-forest/15" style={{ background: outline }} aria-hidden="true" />
              </button>
            </div>

            <div className="rounded-[2rem] border border-forest/10 bg-wool-white p-5">
              <p className={`${label} mb-3`}>Fill mode</p>
              <div className="grid grid-cols-3 gap-1 rounded-full bg-olive p-1" role="radiogroup" aria-label="Fill mode">
                {MODES.map(m => (
                  <button
                    key={m.key}
                    type="button"
                    role="radio"
                    aria-checked={mode === m.key}
                    title={m.hint}
                    onClick={() => setMode(m.key)}
                    className={`rounded-full py-2 font-sans text-[10px] font-bold uppercase tracking-[0.12em] transition-colors ${
                      mode === m.key ? 'bg-forest text-cream' : 'text-forest/60 hover:text-forest'
                    }`}
                  >
                    {m.label}
                  </button>
                ))}
              </div>
              <p className="mt-2 font-sans text-xs text-forest/75">{MODES.find(m => m.key === mode)?.hint}.</p>

              <div className="mt-5 grid grid-cols-2 gap-2">
                <button type="button" onClick={undo} disabled={!past.length} className={ghostBtn}>↶ Undo</button>
                <button type="button" onClick={redo} disabled={!future.length} className={ghostBtn}>Redo ↷</button>
                <button type="button" onClick={surprise} disabled={!parsed} className={ghostBtn}>✦ Surprise</button>
                <button type="button" onClick={reset} disabled={!coloured && outline === DEFAULT_OUTLINE} className={ghostBtn}>Reset palette</button>
              </div>
            </div>

            <div className="flex flex-col gap-2">
              <button type="button" onClick={() => go('preview')} disabled={!parsed || !coloured} className={primaryBtn}>
                Next: Preview study →
              </button>
              <button
                type="button"
                onClick={() => { setPhotoMode(template.id === PHOTO_ID); go('choose') }}
                className="py-2 font-sans text-[11px] font-bold uppercase tracking-[0.18em] text-forest/75 hover:text-forest"
              >
                {template.id === PHOTO_ID ? '← Trace another photo' : '← Choose another foundation'}
              </button>
            </div>
          </aside>
        </div>
        </section>
      )}

      {/* 03 — Preview */}
      {step === 'preview' && template && parsed && (
        <section aria-labelledby="studio-preview">
        <StepIntro id="studio-preview" title="Study the proportion">
          Step back and experience how the pattern and colour palette come together as a finished rug.
        </StepIntro>
        <div className="grid grid-cols-1 gap-10 lg:grid-cols-[1.3fr_1fr]">
          <div>
            <div className="mb-4 flex items-center gap-1 rounded-full bg-olive p-1 sm:w-fit" role="radiogroup" aria-label="Preview style">
              {(['room', 'flat', 'ar'] as const).map(v => (
                <button
                  key={v}
                  type="button"
                  role="radio"
                  aria-checked={view === v}
                  onClick={() => setView(v)}
                  className={`flex-1 whitespace-nowrap rounded-full px-3 py-2 font-sans text-[10px] font-bold uppercase tracking-[0.15em] transition-colors sm:px-6 ${view === v ? 'bg-forest text-cream' : 'text-forest/60'}`}
                >
                  {v === 'room' ? 'In a room' : v === 'flat' ? 'Flat lay' : '3D · Your room'}
                </button>
              ))}
            </div>
            {view === 'ar' ? (
              <div>
                <div className="mb-3 flex flex-wrap gap-2" role="radiogroup" aria-label="Rug size">
                  {(() => {
                    // A typed size gets its own chip unless it matches a standard one.
                    const customLabel = customFt ? `${customFt.widthFt} × ${customFt.lengthFt} ft` : null
                    const presets: string[] = [...SIZE_PRESETS]
                    const chips = customLabel && !presets.includes(customLabel) ? [...presets, 'custom'] : presets
                    return chips.map(s => {
                      const selected = sizePreset === s || (sizePreset === 'custom' && s === customLabel)
                      return (
                        <button
                          key={s}
                          type="button"
                          role="radio"
                          aria-checked={selected}
                          onClick={() => setSizePreset(s)}
                          className={`rounded-full border px-4 py-2 font-sans text-xs font-bold transition-colors ${
                            selected ? 'border-forest bg-forest text-cream' : 'border-forest/15 text-forest hover:border-forest/40'
                          }`}
                        >
                          {s === 'custom' ? customLabel : s}
                        </button>
                      )
                    })
                  })()}
                </div>
                <RugAR parsed={parsed} fills={fills} outline={outline} size={arSize} name={template.name} />
              </div>
            ) : view === 'room' ? (
              <div className="relative flex h-[34rem] items-end justify-center overflow-hidden rounded-[2.5rem] bg-[linear-gradient(180deg,#efe9dc_0%,#efe9dc_38%,#d9c9ac_38%,#b89a72_100%)] pb-6 [perspective:1100px]">
                <div className="absolute inset-x-0 top-[38%] h-px bg-deep-obsidian/10" />
                {rugUrl && (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={rugUrl}
                    alt={`Your ${template.name} rug in a room`}
                    className="relative w-[62%] max-w-[22rem] origin-bottom [filter:drop-shadow(0_3px_2px_rgba(26,23,20,0.4))_drop-shadow(0_34px_30px_rgba(26,23,20,0.32))] [transform:rotateX(58deg)]"
                  />
                )}
                {/* Window light from the upper left, falling across wall, floor and rug */}
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_70%_60%_at_18%_8%,rgba(255,247,232,0.55),transparent_70%),linear-gradient(180deg,transparent_55%,rgba(60,40,20,0.18)_100%)] mix-blend-soft-light"
                />
              </div>
            ) : (
              <div className="flex justify-center rounded-[2.5rem] bg-olive/40 p-8">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                {rugUrl && <img src={rugUrl} alt={`Your ${template.name} rug`} className="max-h-[34rem] w-auto [filter:drop-shadow(0_2px_2px_rgba(26,23,20,0.35))_drop-shadow(0_18px_26px_rgba(26,23,20,0.28))]" />}
              </div>
            )}
            <p className="mt-3 font-sans text-xs leading-relaxed text-forest/75">
              Screen colours vary by display; physical yarn swatches can be shared once your study is sent.
            </p>
          </div>

          <div className="flex flex-col gap-6">
            <div>
              <p className={label}>Your design</p>
              <p className="mt-1 font-display text-4xl uppercase leading-[0.9] tracking-tighter text-forest">{template.name}</p>
            </div>
            <div className="rounded-[2rem] border border-forest/10 bg-wool-white p-5">
              <p className={`${label} mb-3`}>Colours used · {usedColors.length}</p>
              <ul className="space-y-2">
                {usedColors.map(c => (
                  <li key={c.hex} className="flex items-center gap-3 font-sans text-sm text-forest">
                    <span className="h-6 w-6 shrink-0 rounded-full border border-forest/15" style={{ background: c.hex }} />
                    <span className="flex-1 font-bold">{c.name}{c.hex === outline ? ' · lines' : ''}</span>
                    <span className="text-[11px] tabular-nums text-forest/75">C{c.c} M{c.m} Y{c.y} K{c.k}</span>
                  </li>
                ))}
              </ul>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <button type="button" onClick={downloadPng} disabled={busy} className={ghostBtn}>{busy ? 'Preparing…' : '↓ Image'}</button>
              <button type="button" onClick={downloadSvg} className={ghostBtn}>↓ SVG</button>
            </div>
            <button type="button" onClick={() => go('request')} className={primaryBtn}>Continue to request →</button>
            <button type="button" onClick={() => go('colour')} className="font-sans text-[11px] font-bold uppercase tracking-[0.18em] text-forest/75 hover:text-forest">
              ← Keep colouring
            </button>
          </div>
        </div>
        </section>
      )}

      {/* 04 — Request */}
      {step === 'request' && template && parsed && (
        <section aria-labelledby="studio-request" className="grid grid-cols-1 gap-10 lg:grid-cols-[0.8fr_1.2fr]">
          <div className="lg:sticky lg:top-6 lg:self-start">
            <h2 id="studio-request" className="font-display text-4xl uppercase leading-[0.9] tracking-tighter text-maroon sm:text-5xl">Share your study with our studio</h2>
            <p className="mt-4 max-w-sm font-sans text-sm leading-relaxed text-forest/75">
              No commitment yet. Every study is reviewed personally&mdash;never rushed, never mass-made&mdash;to guide sizing, yarn samples, and loom timelines.
            </p>
            <div className="mt-6 flex justify-center rounded-[2rem] bg-olive/40 p-6">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              {rugUrl && <img src={rugUrl} alt="Your design" className="max-h-72 w-auto drop-shadow-xl" />}
            </div>
          </div>

          <form onSubmit={submit} className="space-y-6 border border-forest/10 bg-wool-white p-6 shadow-[0_30px_80px_-50px_rgba(1,71,46,0.45)] sm:p-10" noValidate>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <label className="block sm:col-span-2">
                <span className={`${label} mb-2 block`}>Name *</span>
                <input name="name" required maxLength={120} autoComplete="name" className={field} placeholder="Your name" />
              </label>
              <label className="block">
                <span className={`${label} mb-2 block`}>Email *</span>
                <input name="email" type="email" required maxLength={254} autoComplete="email" className={field} placeholder="Where should we send your studio notes?" />
              </label>
              <label className="block">
                <span className={`${label} mb-2 block`}>Phone / WhatsApp <span className="font-normal normal-case tracking-normal text-forest/40">(optional)</span></span>
                <input name="phone" type="tel" maxLength={20} autoComplete="tel" className={field} placeholder="For quicker coordination if you prefer" />
              </label>
            </div>

            <fieldset>
              <legend className={`${label} mb-3`}>Approximate dimensions *</legend>
              <div className="flex flex-wrap gap-2">
                {[...SIZE_PRESETS, 'custom'].map(s => (
                  <button
                    key={s}
                    type="button"
                    aria-pressed={sizePreset === s}
                    onClick={() => setSizePreset(s)}
                    className={`rounded-full border px-4 py-2 font-sans text-xs font-bold transition-colors ${
                      sizePreset === s ? 'border-forest bg-forest text-cream' : 'border-forest/15 text-forest hover:border-forest/40'
                    }`}
                  >
                    {s === 'custom' ? 'Other / not sure' : s}
                  </button>
                ))}
              </div>
              {sizePreset === 'custom' && (
                <input
                  aria-label="Approximate dimensions"
                  value={customSize}
                  onChange={e => setCustomSize(e.target.value)}
                  maxLength={60}
                  className={`${field} mt-3`}
                  placeholder={'e.g., 6 × 9 ft, 8 × 10 ft, or "Need guidance for my room"'}
                />
              )}
            </fieldset>

            <fieldset>
              <legend className={`${label} mb-3`}>Material *</legend>
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                {(Object.keys(MATERIALS) as Material[]).map(m => (
                  <label
                    key={m}
                    className={`flex cursor-pointer items-center gap-3 rounded-2xl border px-4 py-3 font-sans text-sm transition-colors ${
                      material === m ? 'border-forest bg-forest/5 font-bold text-forest' : 'border-forest/15 text-forest/70 hover:border-forest/40'
                    }`}
                  >
                    <input type="radio" name="material" value={m} checked={material === m} onChange={() => setMaterial(m)} className="h-[18px] w-[18px] shrink-0 cursor-pointer appearance-none rounded-full border-2 border-forest/30 bg-cream transition-[border] checked:border-[6px] checked:border-forest focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-forest" />
                    {MATERIALS[m]}
                  </label>
                ))}
              </div>
            </fieldset>

            <label className="block">
              <span className={`${label} mb-2 block`}>Project context <span className="font-normal normal-case tracking-normal text-forest/40">(optional)</span></span>
              <input name="project" maxLength={200} className={field} placeholder="Home, living room, bedroom, or architect/interior project" />
            </label>

            <label className="block">
              <span className={`${label} mb-2 block`}>Notes for the studio</span>
              <textarea name="notes" rows={4} maxLength={2000} className={field} placeholder="Tell us about your room's light, flooring, timeline, or any questions you have." />
            </label>
            <input name="website" tabIndex={-1} autoComplete="off" aria-hidden="true" className="absolute -left-[9999px] h-0 w-0 opacity-0" />

            {formError && <p role="alert" className="rounded-2xl border border-maroon/20 bg-maroon/5 px-4 py-3 font-sans text-sm text-maroon">{formError}</p>}

            <button type="submit" disabled={sending} className={`${primaryBtn} w-full`}>
              {sending ? 'Sending your study…' : 'Send study to studio'}
            </button>
            <p className="-mt-2 text-center font-sans text-xs leading-relaxed text-forest/75">
              We personally review every submission and reply with thoughts on scale, yarn materiality, and next steps.
            </p>
            <button type="button" onClick={() => go('preview')} className="w-full font-sans text-[11px] font-bold uppercase tracking-[0.18em] text-forest/75 hover:text-forest">
              ← Back to preview
            </button>
          </form>
        </section>
      )}

      {/* Sent */}
      {step === 'sent' && (
        <section className="mx-auto max-w-xl py-16 text-center" aria-live="polite">
          <h2 className="font-display text-5xl uppercase leading-[0.9] tracking-tighter text-maroon sm:text-6xl">Your study has reached the studio.</h2>
          <p className="mt-6 font-sans text-base leading-relaxed text-forest/75">
            We&rsquo;ve saved your pattern, colour choices, and notes. Our team is reviewing your piece now and will reach out shortly to shape the next step strand by strand.
          </p>
          <div className="mt-10 flex flex-col justify-center gap-3 sm:flex-row">
            <button type="button" onClick={() => go('choose')} className={primaryBtn}>Design another</button>
            <Link href="/" className={ghostBtn}>Back home</Link>
          </div>
        </section>
      )}
    </div>
  )
}

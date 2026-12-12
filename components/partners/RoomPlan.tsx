'use client'

import { Minus, Plus } from 'lucide-react'
import Link from 'next/link'
import { useEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from 'react'

import {
  ARMCHAIRS,
  BED,
  DINING_TABLE,
  ROOM_D,
  ROOM_W,
  ROOMS,
  SOFA,
  formatLength,
  formatSize,
  moveRug,
  pullCorner,
  resizeRug,
  roomNote,
  type Box,
  type RoomId,
  type Unit,
} from '@/lib/room-plan'
import type { StudioTemplate } from '@/lib/studio/shared'
import { designMarkup, loadTemplate, markupToPng } from '@/lib/studio/template'

const WALL = 20
const DIM = WALL + 34 // how far outside the room the dimension strings run
const VIEW = { x: -30, y: -30, w: ROOM_W + 30 + DIM + 22, h: ROOM_D + 30 + DIM + 22 }

// Colourways from the Studio's own yarns. The first colour is the field; the last, the outline
const YARNS = [
  { name: 'Maroon', colours: ['#800000', '#b5653f', '#f7f3ec', '#7d5a3c'], outline: '#1a1714' },
  { name: 'Indigo', colours: ['#2f3e5c', '#a3b18a', '#f7f3ec', '#3a3632'], outline: '#1a1714' },
  { name: 'Forest', colours: ['#01472e', '#a3b18a', '#fefae0', '#c99a3c'], outline: '#1a1714' },
  { name: 'Undyed', colours: ['#f7f3ec', '#e9edc9', '#ccd5ae', '#7d5a3c'], outline: '#7d5a3c' },
] as const

const CORNERS = [
  { right: false, bottom: false },
  { right: true, bottom: false },
  { right: false, bottom: true },
  { right: true, bottom: true },
]

// Rendered rugs are kept for the visit, so going back to one is instant
const rendered = new Map<string, Promise<string>>()

function renderRug(template: StudioTemplate, yarn: (typeof YARNS)[number], width: number) {
  const key = `${template.svg_url}|${yarn.name}|${width}`
  let pending = rendered.get(key)
  if (!pending) {
    pending = loadTemplate(template.svg_url).then(async (tpl) => {
      const fills = Object.fromEntries(
        tpl.regions.map((r) => [r.id, yarn.colours[(Number(r.sym) || 0) % yarn.colours.length]]),
      )
      return URL.createObjectURL(await markupToPng(designMarkup(tpl, fills, yarn.outline, { rug: width > 300 }), width))
    })
    pending.catch(() => rendered.delete(key))
    rendered.set(key, pending)
  }
  return pending
}

/** The rug itself, stretched to its box. Patterns are drawn upright, so a wide rug is turned. */
function RugImage({ src, rug, className }: { src: string; rug: Box; className?: string }) {
  const wide = rug.w > rug.h
  return (
    <g className={className}>
      <image
        href={src}
        width={wide ? rug.h : rug.w}
        height={wide ? rug.w : rug.h}
        preserveAspectRatio="none"
        transform={wide ? `translate(${rug.x + rug.w} ${rug.y}) rotate(90)` : `translate(${rug.x} ${rug.y})`}
      />
    </g>
  )
}

/** One running string of dimensions: floor, rug, floor. */
function DimensionString({ from, to, end, unit, vertical = false }: { from: number; to: number; end: number; unit: Unit; vertical?: boolean }) {
  const stops = [0, from, to, end]
  const line = (vertical ? ROOM_W : ROOM_D) + DIM
  const wall = (vertical ? ROOM_W : ROOM_D) + WALL
  const pt = (along: number, across: number) => (vertical ? `${across} ${along}` : `${along} ${across}`)
  return (
    <g>
      <path
        d={[
          `M${pt(0, line)}L${pt(end, line)}`,
          ...stops.map((s) => `M${pt(s, wall + 6)}L${pt(s, line + 7)}`),
          ...stops.map((s) => `M${pt(s - 5, line + (vertical ? -5 : 5))}L${pt(s + 5, line + (vertical ? 5 : -5))}`),
        ].join('')}
        className="fill-none stroke-forest"
        strokeWidth="1"
        vectorEffect="non-scaling-stroke"
      />
      {[0, 1, 2].map((i) => {
        const length = stops[i + 1] - stops[i]
        const isRug = i === 1
        const at = (stops[i] + stops[i + 1]) / 2
        return (
          <text
            key={i}
            transform={vertical ? `translate(${line} ${at}) rotate(-90)` : `translate(${at} ${line})`}
            textAnchor="middle"
            dominantBaseline="central"
            strokeWidth="13"
            strokeLinejoin="round"
            className={`stroke-cream tabular-nums [paint-order:stroke] ${
              isRug ? 'fill-maroon text-[25px] font-bold lg:text-[15px]' : 'fill-forest text-[20px] lg:text-[12.5px]'
            } ${!isRug && length < 84 ? (length < 46 ? 'hidden' : 'max-lg:hidden') : ''}`}
          >
            {formatLength(length, unit)}
          </text>
        )
      })}
    </g>
  )
}

const piece = 'fill-wool-white stroke-forest'
const detail = 'fill-none stroke-forest/60'

function Chair({ x, y, turn }: { x: number; y: number; turn: number }) {
  return (
    <g transform={`translate(${x} ${y}) rotate(${turn})`}>
      <rect x="-23" y="-22" width="46" height="46" rx="8" className={piece} vectorEffect="non-scaling-stroke" />
      <path d="M-23 -13H23" className={detail} vectorEffect="non-scaling-stroke" />
    </g>
  )
}

function Plant({ x, y }: { x: number; y: number }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <circle r="17" className={piece} vectorEffect="non-scaling-stroke" />
      {[0, 45, 90, 135, 180, 225, 270, 315].map((a) => (
        <path key={a} d="M0 0C9 -9 11 -23 0 -32C-11 -23 -9 -9 0 0Z" transform={`rotate(${a})`} className="fill-sage stroke-forest" vectorEffect="non-scaling-stroke" />
      ))}
    </g>
  )
}

function Furniture({ room }: { room: RoomId }) {
  if (room === 'living') {
    const s = SOFA
    return (
      <>
        <rect x={s.x} y={s.y} width={s.w} height={s.h} rx="10" className={piece} vectorEffect="non-scaling-stroke" />
        <path
          d={`M${s.x + 20} ${s.y + s.h}V${s.y + 24}H${s.x + s.w - 20}V${s.y + s.h}M${s.x + 86.7} ${s.y + 24}V${s.y + s.h}M${s.x + 153.3} ${s.y + 24}V${s.y + s.h}`}
          className={detail}
          vectorEffect="non-scaling-stroke"
        />
        {ARMCHAIRS.map((c) => (
          <g key={c.x}>
            <rect x={c.x} y={c.y} width={c.w} height={c.h} rx="12" className={piece} vectorEffect="non-scaling-stroke" />
            <path d={`M${c.x + 15} ${c.y}V${c.y + c.h - 20}H${c.x + c.w - 15}V${c.y}`} className={detail} vectorEffect="non-scaling-stroke" />
          </g>
        ))}
        <rect x="220" y="168" width="120" height="58" rx="3" className={piece} vectorEffect="non-scaling-stroke" />
        <circle cx="432" cy="52" r="23" className={piece} vectorEffect="non-scaling-stroke" />
        <circle cx="432" cy="52" r="11" className={detail} vectorEffect="non-scaling-stroke" />
        <Plant x={516} y={404} />
      </>
    )
  }
  if (room === 'dining') {
    const t = DINING_TABLE
    return (
      <>
        {[0.18, 0.5, 0.82].map((f) => (
          <g key={f}>
            <Chair x={t.x + t.w * f} y={t.y - 8} turn={0} />
            <Chair x={t.x + t.w * f} y={t.y + t.h + 8} turn={180} />
          </g>
        ))}
        <Chair x={t.x - 8} y={t.y + t.h / 2} turn={-90} />
        <Chair x={t.x + t.w + 8} y={t.y + t.h / 2} turn={90} />
        <rect x={t.x} y={t.y} width={t.w} height={t.h} rx="6" className={piece} vectorEffect="non-scaling-stroke" />
        <rect x="190" y="388" width="180" height="42" className={piece} vectorEffect="non-scaling-stroke" />
        <path d="M250 388V430M310 388V430" className={detail} vectorEffect="non-scaling-stroke" />
        <Plant x={512} y={52} />
      </>
    )
  }
  const b = BED
  return (
    <>
      <rect x={b.x} y={b.y} width={b.w} height={b.h} rx="5" className={piece} vectorEffect="non-scaling-stroke" />
      <path d={`M${b.x} ${b.y + 78}H${b.x + b.w}M${b.x} ${b.y + 96}H${b.x + b.w}`} className={detail} vectorEffect="non-scaling-stroke" />
      <rect x={b.x + 12} y={b.y + 14} width="72" height="46" rx="10" className={detail} vectorEffect="non-scaling-stroke" />
      <rect x={b.x + b.w - 84} y={b.y + 14} width="72" height="46" rx="10" className={detail} vectorEffect="non-scaling-stroke" />
      {[b.x - 58, b.x + b.w + 10].map((x) => (
        <g key={x}>
          <rect x={x} y="10" width="48" height="42" className={piece} vectorEffect="non-scaling-stroke" />
          <circle cx={x + 24} cy="31" r="12" className={detail} vectorEffect="non-scaling-stroke" />
        </g>
      ))}
      <rect x="215" y="228" width="130" height="42" rx="4" className={piece} vectorEffect="non-scaling-stroke" />
      <rect x="240" y="372" width="240" height="58" className={piece} vectorEffect="non-scaling-stroke" />
      <path d="M320 372V430M400 372V430M240 401H480" className={detail} vectorEffect="non-scaling-stroke" />
    </>
  )
}

/** Walls, a window in the top or right wall, and a door bottom left. */
function Shell({ room }: { room: RoomId }) {
  const side = room === 'bedroom'
  return (
    <>
      <path
        fillRule="evenodd"
        d={`M${-WALL} ${-WALL}H${ROOM_W + WALL}V${ROOM_D + WALL}H${-WALL}ZM0 0V${ROOM_D}H${ROOM_W}V0Z`}
        className="fill-forest"
      />
      <g transform={side ? `translate(${ROOM_W + WALL} 110)` : `translate(150 ${-WALL})`}>
        <rect width={side ? WALL : 260} height={side ? 180 : WALL} x={side ? -WALL : 0} className="fill-cream stroke-forest" vectorEffect="non-scaling-stroke" />
        <path d={side ? `M${-WALL / 2} 0V180` : `M0 ${WALL / 2}H260`} className="stroke-forest" vectorEffect="non-scaling-stroke" />
      </g>
      <rect x={-WALL} y="322" width={WALL} height="90" className="fill-cream" />
      <path d={`M${-WALL} 322H0M${-WALL} 412H0`} className="stroke-forest" vectorEffect="non-scaling-stroke" />
    </>
  )
}

/** Says what the corner is for, until it has been pulled once. It moves with the corner. */
function PullLabel({ x, y, width, height, gap, className }: { x: number; y: number; width: number; height: number; gap: number; className: string }) {
  const left = Math.min(x - 4, ROOM_W - 8 - width)
  const below = y + gap + height <= ROOM_D - 4
  return (
    <g className={className} transform={`translate(${left} ${below ? y + gap : y - gap - height})`}>
      <rect width={width} height={height} rx={height / 2} className="fill-maroon" />
      <text x={width / 2} y={height / 2} textAnchor="middle" dominantBaseline="central" className="fill-cream font-semibold">
        Pull to resize
      </text>
    </g>
  )
}

const NUDGE = 26 // how far the corner pulls itself out to show that it moves
const NUDGE_MS = 1500

const legend = 'text-base font-semibold'
const choice =
  'inline-flex h-11 cursor-pointer select-none items-center rounded-full border border-forest/45 px-4 text-base whitespace-nowrap transition-colors duration-300 hover:border-forest hover:bg-sage/50 has-checked:border-forest has-checked:bg-forest has-checked:text-cream has-focus-visible:outline-2 has-focus-visible:outline-offset-3 has-focus-visible:outline-forest'

/** A room drawn to scale with a rug in it that can be pulled to size and coloured. */
export default function RoomPlan({ templates }: { templates: StudioTemplate[] }) {
  const svgRef = useRef<SVGSVGElement>(null)
  const dragRef = useRef<{ corner: (typeof CORNERS)[number] | null; from: Box; x: number; y: number } | null>(null)

  const [room, setRoom] = useState<RoomId>('living')
  const [rug, setRug] = useState<Box>(ROOMS.living.rug)
  const [pulled, setPulled] = useState(false)
  const [nudge, setNudge] = useState(0)
  const [unit, setUnit] = useState<Unit>('ft')
  const [pattern, setPattern] = useState(0)
  const [yarn, setYarn] = useState(0)
  // The rug on show, and the one it rolls out over
  const [shown, setShown] = useState<{ now: string | null; before: string | null }>({ now: null, before: null })
  const [thumbs, setThumbs] = useState<Record<string, string>>({})

  const template = templates[pattern]

  useEffect(() => {
    let current = true
    renderRug(template, YARNS[yarn], 900)
      .then((src) => {
        if (current) setShown((s) => (s.now === src ? s : { now: src, before: s.now }))
      })
      .catch((error) => console.warn('Rug pattern could not be drawn:', error))
    return () => {
      current = false
    }
  }, [template, yarn])

  // The small pictures wait for the rug in the room
  const ready = shown.now !== null
  useEffect(() => {
    if (!ready) return
    let current = true
    void (async () => {
      for (const t of templates) {
        try {
          const src = await renderRug(t, YARNS[yarn], 160)
          if (!current) return
          setThumbs((all) => ({ ...all, [t.id]: src }))
        } catch {
          // Its name still stands in for it
        }
      }
    })()
    return () => {
      current = false
    }
  }, [ready, templates, yarn])

  // Once the plan is in view, the corner pulls itself out a little and settles back, one time
  useEffect(() => {
    const svg = svgRef.current
    if (!svg || !ready || pulled || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    let frame = 0
    let timer = 0
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return
        observer.disconnect()
        timer = window.setTimeout(() => {
          const start = performance.now()
          const tick = (now: number) => {
            if (dragRef.current) return setNudge(0)
            const t = Math.min(Math.max((now - start) / NUDGE_MS, 0), 1)
            setNudge(t < 1 ? NUDGE * Math.sin(Math.PI * t) ** 2 : 0)
            if (t < 1) frame = requestAnimationFrame(tick)
          }
          frame = requestAnimationFrame(tick)
        }, 1100)
      },
      { threshold: 0.7 },
    )
    observer.observe(svg)
    return () => {
      observer.disconnect()
      clearTimeout(timer)
      cancelAnimationFrame(frame)
    }
  }, [ready, pulled])

  // Phones do not all honour touch-action inside a drawing, so a finger on a corner is kept from
  // scrolling the page here. React's own touch listeners are passive and cannot do this.
  useEffect(() => {
    const svg = svgRef.current
    if (!svg) return
    const holdPage = (event: TouchEvent) => {
      const onCorner = event.target instanceof Element && event.target.closest('[data-corner]')
      if ((onCorner || dragRef.current) && event.cancelable) event.preventDefault()
    }
    svg.addEventListener('touchstart', holdPage, { passive: false })
    svg.addEventListener('touchmove', holdPage, { passive: false })
    return () => {
      svg.removeEventListener('touchstart', holdPage)
      svg.removeEventListener('touchmove', holdPage)
    }
  }, [])

  function toRoom(event: ReactPointerEvent) {
    const matrix = svgRef.current?.getScreenCTM()
    if (!matrix) return { x: 0, y: 0 }
    const p = new DOMPoint(event.clientX, event.clientY).matrixTransform(matrix.inverse())
    return { x: p.x, y: p.y }
  }

  function startDrag(event: ReactPointerEvent<SVGElement>, corner: (typeof CORNERS)[number] | null) {
    if (event.button !== 0) return
    // A finger on the rug scrolls the page; only its corners take hold
    if (!corner && event.pointerType === 'touch') return
    event.currentTarget.setPointerCapture(event.pointerId)
    dragRef.current = { corner, from: rug, ...toRoom(event) }
    setNudge(0)
    if (corner) setPulled(true)
  }

  function drag(event: ReactPointerEvent) {
    const held = dragRef.current
    if (!held) return
    const { corner, from } = held
    const p = toRoom(event)
    const dx = p.x - held.x
    const dy = p.y - held.y
    // The corner keeps its distance from the pointer, so taking it by its label does not make it jump
    setRug(
      corner
        ? pullCorner(from, corner, from.x + (corner.right ? from.w : 0) + dx, from.y + (corner.bottom ? from.h : 0) + dy, unit)
        : moveRug(from, dx, dy),
    )
  }

  const endDrag = () => {
    dragRef.current = null
  }

  function changeRoom(next: RoomId) {
    setRoom(next)
    setRug(ROOMS[next].rug)
  }

  function step(side: 'w' | 'h', direction: 1 | -1) {
    setRug((r) => resizeRug(r, side, direction, unit))
  }

  // The nudge is only drawn; the sizes and notes below the plan keep to the real rug
  const drawn: Box = {
    ...rug,
    w: rug.w + Math.max(0, Math.min(nudge, ROOM_W - 10 - rug.x - rug.w)),
    h: rug.h + Math.max(0, Math.min(nudge, ROOM_D - 10 - rug.y - rug.h)),
  }
  const note = roomNote(room, rug, unit)
  const area = unit === 'ft' ? `${((rug.w * rug.h) / 929.03).toFixed(0)} sq ft` : `${((rug.w * rug.h) / 10000).toFixed(1)} m²`

  return (
    <div className="lg:col-start-2 lg:row-span-2 lg:row-start-1">
      <svg
        ref={svgRef}
        viewBox={`${VIEW.x} ${VIEW.y} ${VIEW.w} ${VIEW.h}`}
        role="img"
        aria-label={`${ROOMS[room].label} drawn in plan, with a rug ${formatSize(rug, unit)}. ${note}`}
        className="block w-full select-none max-lg:-mr-3"
      >
        <defs>
          <pattern id="plan-floor" width="40" height="40" patternUnits="userSpaceOnUse">
            <path d="M40 0H0V40" className="fill-none stroke-forest/15" strokeWidth="0.8" />
          </pattern>
        </defs>
        <rect width={ROOM_W} height={ROOM_D} className="fill-wool-white" />
        <rect width={ROOM_W} height={ROOM_D} fill="url(#plan-floor)" />

        <g
          className="touch-pan-y [@media(hover:hover)]:cursor-move"
          onPointerDown={(e) => startDrag(e, null)}
          onPointerMove={drag}
          onPointerUp={endDrag}
          onPointerCancel={endDrag}
        >
          <rect x={drawn.x} y={drawn.y} width={drawn.w} height={drawn.h} fill={YARNS[yarn].colours[0]} />
          {shown.before && <RugImage src={shown.before} rug={drawn} />}
          {shown.now && <RugImage key={shown.now} src={shown.now} rug={drawn} className="photo-unroll [transform-box:fill-box]" />}
          <rect x={drawn.x} y={drawn.y} width={drawn.w} height={drawn.h} className="fill-none stroke-forest" vectorEffect="non-scaling-stroke" />
        </g>

        <g className="pointer-events-none">
          <Furniture room={room} />
          <Shell room={room} />
          <path d="M0 322H90A90 90 0 0 1 0 412" className="fill-none stroke-forest" strokeDasharray="5 4" vectorEffect="non-scaling-stroke" />
          <DimensionString from={drawn.x} to={drawn.x + drawn.w} end={ROOM_W} unit={unit} />
          <DimensionString from={drawn.y} to={drawn.y + drawn.h} end={ROOM_D} unit={unit} vertical />
        </g>

        {CORNERS.map((corner) => {
          const cx = corner.right ? drawn.x + drawn.w : drawn.x
          const cy = corner.bottom ? drawn.y + drawn.h : drawn.y
          return (
            <g
              key={`${corner.right}${corner.bottom}`}
              data-corner=""
              className={`group touch-none ${corner.right === corner.bottom ? 'cursor-nwse-resize' : 'cursor-nesw-resize'}`}
              onPointerDown={(e) => startDrag(e, corner)}
              onPointerMove={drag}
              onPointerUp={endDrag}
              onPointerCancel={endDrag}
            >
              <circle cx={cx} cy={cy} r="48" className="touch-none fill-transparent lg:[r:22px]" />
              <circle
                cx={cx}
                cy={cy}
                r="12"
                className="touch-none fill-maroon stroke-cream transition-[fill] duration-200 group-hover:fill-forest lg:[r:8px]"
                strokeWidth="2"
                vectorEffect="non-scaling-stroke"
              />
              {/* Faded rather than removed: a finger may still be on it */}
              {corner.right && corner.bottom && (
                <g className={`touch-none transition-opacity duration-300 ${pulled ? 'pointer-events-none opacity-0' : ''}`}>
                  <PullLabel x={cx} y={cy} width={158} height={34} gap={15} className="text-[21px] lg:hidden" />
                  <PullLabel x={cx} y={cy} width={104} height={25} gap={12} className="text-[13px] max-lg:hidden" />
                </g>
              )}
            </g>
          )
        })}
      </svg>

      <p aria-live="polite" className="mt-3 min-h-12 text-base leading-normal text-forest/80 lg:min-h-0">
        <span className="font-semibold text-forest">{area}.</span> {note}
      </p>

      <div className="mt-5 grid gap-x-10 gap-y-6 border-t border-forest/20 pt-5 sm:grid-cols-2">
        <fieldset>
          <legend className={legend}>Room</legend>
          <div className="mt-2.5 flex flex-wrap gap-2">
            {(Object.keys(ROOMS) as RoomId[]).map((id) => (
              <label key={id} className={choice}>
                <input type="radio" name="plan-room" checked={room === id} onChange={() => changeRoom(id)} className="sr-only" />
                {ROOMS[id].label.replace(' room', '')}
              </label>
            ))}
          </div>
        </fieldset>

        <div>
          <div className="flex items-baseline justify-between">
            <p className={legend}>Size</p>
            <div className="-my-2.5 flex" role="radiogroup" aria-label="Units">
              {(['ft', 'mm'] as const).map((u) => (
                <label
                  key={u}
                  className="flex min-h-11 min-w-11 cursor-pointer items-center justify-center text-base text-forest/75 underline-offset-4 hover:text-forest has-checked:font-semibold has-checked:text-forest has-checked:underline has-focus-visible:outline-2"
                >
                  <input type="radio" name="plan-unit" checked={unit === u} onChange={() => setUnit(u)} className="sr-only" />
                  {u}
                </label>
              ))}
            </div>
          </div>
          <div className="mt-2.5 grid grid-cols-2 gap-2">
            {(['w', 'h'] as const).map((side) => {
              const name = side === 'w' ? 'Across' : 'Deep'
              return (
                <div key={side} role="group" aria-label={name} className="flex h-11 items-center rounded-full border border-forest/45">
                  <button type="button" aria-label={`Less ${name.toLowerCase()}`} onClick={() => step(side, -1)} className="flex size-11 shrink-0 items-center justify-center rounded-full transition-colors duration-300 hover:bg-sage">
                    <Minus className="size-4" aria-hidden="true" />
                  </button>
                  <span className="flex-1 text-center text-base whitespace-nowrap tabular-nums">{formatLength(rug[side], unit)}</span>
                  <button type="button" aria-label={`More ${name.toLowerCase()}`} onClick={() => step(side, 1)} className="flex size-11 shrink-0 items-center justify-center rounded-full transition-colors duration-300 hover:bg-sage">
                    <Plus className="size-4" aria-hidden="true" />
                  </button>
                </div>
              )
            })}
          </div>
        </div>

        <fieldset>
          <legend className={legend}>Pattern</legend>
          <div className="mt-2.5 flex gap-3">
            {templates.map((t, i) => (
              <label
                key={t.id}
                title={t.name}
                className="relative block h-21 w-14 cursor-pointer overflow-hidden bg-sage outline-offset-3 outline-forest transition-[outline-color] hover:outline-1 has-checked:outline-2 has-focus-visible:outline-3"
              >
                <input
                  type="radio"
                  name="plan-pattern"
                  aria-label={t.name}
                  checked={pattern === i}
                  onChange={() => {
                    setPattern(i)
                  }}
                  className="sr-only"
                />
                {thumbs[t.id] && (
                  // eslint-disable-next-line @next/next/no-img-element -- drawn in the browser
                  <img src={thumbs[t.id]} alt="" className="size-full" />
                )}
              </label>
            ))}
          </div>
        </fieldset>

        <fieldset>
          <legend className={legend}>Yarns</legend>
          <div className="mt-2.5 grid grid-cols-2 gap-x-4">
            {YARNS.map((y, i) => (
              <label key={y.name} className="group flex min-h-11 cursor-pointer items-center gap-3 text-base text-forest/80 underline-offset-4 hover:text-forest has-checked:font-semibold has-checked:text-forest has-checked:underline has-focus-visible:outline-2">
                <input
                  type="radio"
                  name="plan-yarn"
                  checked={yarn === i}
                  onChange={() => {
                    setYarn(i)
                  }}
                  className="sr-only"
                />
                <span aria-hidden="true" className="flex h-6 w-13 shrink-0 overflow-hidden border border-forest/30">
                  {y.colours.map((c, n) => (
                    <span key={c} className={n === 0 ? 'flex-[2]' : 'flex-1'} style={{ backgroundColor: c }} />
                  ))}
                </span>
                {y.name}
              </label>
            ))}
          </div>
        </fieldset>
      </div>

      <p className="mt-6 text-base leading-normal text-forest/80">
        These are starting points. To colour a pattern yourself or trace your own drawing,{' '}
        <Link href="/studio" className="font-semibold text-forest underline decoration-forest/50 underline-offset-4 hover:decoration-forest">
          open the Studio
        </Link>
        .
      </p>
    </div>
  )
}

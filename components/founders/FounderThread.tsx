'use client'

import { useEffect, useRef, useState } from 'react'

type Point = [x: number, y: number]
interface Box { left: number; right: number; top: number; bottom: number; width: number; height: number }
interface Stop { at: number; color: string }
interface Shape { width: number; height: number; d: string; stops: Stop[] }

const ON_DARK = 'var(--color-sage)'
const ON_LIGHT = 'var(--color-maroon)'
const BEHIND = 'transparent'

const WAIT_MS = 900 // the first portrait is let to unroll first
const TOP_SPEED = 2600 // px of thread a second, so a loop is seen being made
const SAMPLE = 10 // px of thread between the places its height is known

/** A smooth line through every point, however unevenly they are spaced. */
function through(points: Point[]) {
  const n = (v: number) => v.toFixed(1)
  const heading = points.map((_, i): Point => {
    const from = points[Math.max(0, i - 1)]
    const to = points[Math.min(points.length - 1, i + 1)]
    const far = Math.hypot(to[0] - from[0], to[1] - from[1]) || 1
    return [(to[0] - from[0]) / far, (to[1] - from[1]) / far]
  })
  let d = `M${n(points[0][0])} ${n(points[0][1])}`
  for (let i = 1; i < points.length; i++) {
    const [a, b, from, to] = [points[i - 1], points[i], heading[i - 1], heading[i]]
    const lean = Math.hypot(b[0] - a[0], b[1] - a[1]) * 0.36
    d += `C${n(a[0] + from[0] * lean)} ${n(a[1] + from[1] * lean)} ${n(b[0] - to[0] * lean)} ${n(b[1] - to[1] * lean)} ${n(b[0])} ${n(b[1])}`
  }
  return d
}

/** One loop in a thread on its way down. `reach` is how far it swings out: right, or left when negative. */
const loop = (x: number, y: number, reach: number): Point[] =>
  Array.from({ length: 9 }, (_, i) => {
    const t = (i / 8) * Math.PI * 2
    const r = Math.abs(reach) / 2
    return [x + (reach / 2) * (1 - Math.cos(t)), y + r * 0.55 * (t - Math.PI) + r * 1.5 * Math.sin(t)]
  })

/** Works out where the thread runs, from where everything on the page has ended up. */
function plan(root: HTMLElement): Shape | null {
  const origin = root.getBoundingClientRect()
  const boxes = (part: string): Box[] =>
    [...root.querySelectorAll(`[data-part="${part}"]`)].map((el) => {
      const r = el.getBoundingClientRect()
      const left = r.left - origin.left
      const top = r.top - origin.top
      return { left, top, width: r.width, height: r.height, right: left + r.width, bottom: top + r.height }
    })
  const [one, two] = boxes('words')
  const [photoOne, photoTwo] = boxes('photo')
  const [around] = boxes('around')
  const [quote] = boxes('quote')
  const [button] = boxes('button')
  if (!one || !two || !photoOne || !photoTwo || !button) return null

  const sideBySide = photoOne.top < one.bottom - 1 && photoOne.bottom > one.top + 1
  const points: Point[] = []
  const end: Point = [sideBySide ? button.left + button.width / 2 : button.left + Math.min(56, button.width / 3), button.top]

  if (sideBySide) {
    // Down the gap beside the first founder's words, through the corner where the portraits meet, and down beside the second's
    const seam = two.right
    const gap = parseFloat(getComputedStyle(root.querySelector('[data-part="words"]')!).paddingLeft)
    const near = gap * 0.32
    const reach = gap * 0.42
    points.push([seam + near, one.top - 4], [seam + near + 3, one.top + one.height * 0.16])
    points.push(...loop(seam + near, one.top + one.height * 0.34, reach))
    points.push([seam + near + 4, one.top + one.height * 0.62], [seam + near + 2, one.bottom - 90])
    points.push([seam, one.bottom])
    points.push([seam - near - 2, two.top + 90], [seam - near - 4, two.top + two.height * 0.34])
    points.push(...loop(seam - near, two.top + two.height * 0.6, -reach))
    points.push([seam - near - 3, two.bottom - 60])

    if (around && quote) {
      const { top, bottom } = around
      const middle = (top + bottom) / 2
      const room = quote.left - around.left
      const out = Math.min(room * 0.5, 56)
      points.push([seam - near - 40, top + 22], [seam - near - 110, top + 32])
      points.push([quote.left + 40, top + 34], [quote.left - out * 0.7, top + 62], [quote.left - out, middle], [quote.left - out * 0.7, bottom - 58])
      points.push([quote.left + 40, bottom - 30], [(quote.left + quote.right) / 2, bottom - 26])
      if (room >= 110) {
        // Up the other side, over, and away
        const up = quote.right + 24
        const over = Math.min(around.right - 24, up + 72)
        points.push([quote.right - 50, bottom - 32], [up - 4, bottom - 64], [up, middle], [(up + over) / 2, top + 34], [over, middle - 14], [(over + end[0]) / 2, bottom - 40])
      } else {
        points.push([end[0] - 50, bottom - 24])
      }
    }
    points.push([end[0], end[1] - 26], end)
  } else {
    // On a phone, down the edge of the screen, passing behind the photographs
    const edge = Math.min(12, one.left + 12)
    const wander = (from: number, to: number) => {
      const turns = Math.max(1, Math.round((to - from) / 120))
      for (let i = 0; i < turns; i++) points.push([edge + (i % 2 ? 3 : -3), from + ((to - from) * (i + 0.5)) / turns])
    }
    wander(one.top - 20, two.bottom)
    if (around) {
      wander(around.top, around.bottom - 60)
      points.push([edge + 6, around.bottom - 34], [edge + 50, around.bottom - 16], [edge + 72, around.bottom - 32], [edge + 50, around.bottom - 42], [edge + 28, around.bottom - 22])
      wander(around.bottom + 6, end[1] - 44)
    }
    points.push([edge + 4, end[1] - 24], [(edge + end[0]) / 2, end[1] - 16], [end[0] - 6, end[1] - 11], end)
  }

  // Its colour changes with what is behind it
  const bands: [from: number, to: number, color: string][] = [
    [one.top, one.bottom, ON_DARK],
    [two.top, two.bottom, ON_LIGHT],
    ...(around ? [[around.top, around.bottom, ON_DARK] as [number, number, string]] : []),
    [around?.bottom ?? two.bottom, origin.height, ON_LIGHT],
  ]
  if (!sideBySide) bands.push([photoOne.top, photoOne.bottom, BEHIND], [photoTwo.top, photoTwo.bottom, BEHIND])
  bands.sort((a, b) => a[0] - b[0])

  return {
    width: origin.width,
    height: origin.height,
    d: through(points),
    stops: bands.flatMap(([from, to, color]) => [from, to].map((y) => ({ at: Math.min(1, Math.max(0, y / origin.height)), color }))),
  }
}

/**
 * One strand of yarn joining the two founders, their quote and the button at the end.
 * It is let out as the page is scrolled and wound back in on the way up. Fills the nearest
 * positioned parent, and finds its way by the [data-part]s inside it.
 */
export default function FounderThread() {
  const svg = useRef<SVGSVGElement>(null)
  const path = useRef<SVGPathElement>(null)
  /** How much is out, kept when the page changes shape */
  const share = useRef(0)
  const [shape, setShape] = useState<Shape | null>(null)

  useEffect(() => {
    const root = svg.current?.parentElement
    if (!root) return
    const observer = new ResizeObserver(() => setShape(plan(root)))
    observer.observe(root)
    // The words and button change size by themselves when the typeface arrives
    root.querySelectorAll('[data-part]').forEach((part) => observer.observe(part))
    return () => observer.disconnect()
  }, [])

  useEffect(() => {
    const line = path.current
    const root = svg.current?.parentElement
    if (!shape || !line || !root) return

    const total = line.getTotalLength()
    // The lowest the thread has been by each place along it
    const lowest: number[] = []
    for (let i = 0; i * SAMPLE <= total; i++) lowest.push(Math.max(lowest[i - 1] ?? -Infinity, line.getPointAtLength(i * SAMPLE).y))

    /** How much thread it takes to get this far down the page */
    const reaching = (y: number) => {
      let from = 0
      let to = lowest.length
      while (from < to) {
        const mid = (from + to) >> 1
        if (lowest[mid] <= y) from = mid + 1
        else to = mid
      }
      return from === lowest.length ? total : Math.max(0, from - 1) * SAMPLE
    }

    const show = (length: number) => {
      share.current = length / total
      line.style.strokeDasharray = `${total} ${total}`
      line.style.strokeDashoffset = `${total - length}`
      line.style.visibility = length > 1 ? 'visible' : 'hidden'
      root.toggleAttribute('data-tied', length >= total - 1)
    }

    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)')
    let out = share.current * total
    let raf = 0
    let last = 0
    let waiting = share.current === 0

    const step = (now: number) => {
      raf = 0
      const passed = last ? Math.min((now - last) / 1000, 0.05) : 1 / 60
      last = now

      const screen = window.innerHeight
      const above = -root.getBoundingClientRect().top
      const most = document.documentElement.scrollHeight - screen
      const scrolled = most > 0 ? Math.min(1, Math.max(0, window.scrollY / most)) : 1
      // Lower down the screen as the page runs out, so it always gets to the button
      const goal = reaching(above + screen * (0.62 + 0.38 * scrolled))

      const pull = (goal - out) * (1 - Math.exp(-passed * 5))
      out += Math.max(-TOP_SPEED * passed, Math.min(TOP_SPEED * passed, pull))
      // Nothing off screen is waited for
      out = Math.min(Math.max(out, Math.min(goal, reaching(above))), Math.max(goal, reaching(above + screen)))
      if (Math.abs(goal - out) < 0.5) out = goal
      show(out)
      if (out !== goal) raf = requestAnimationFrame(step)
      else last = 0
    }
    const wake = () => {
      if (reduced.matches) show(total)
      else if (!raf && !waiting) raf = requestAnimationFrame(step)
    }

    show(out)
    const timer = window.setTimeout(() => {
      waiting = false
      wake()
    }, waiting ? WAIT_MS : 0)
    if (reduced.matches) show(total)
    window.addEventListener('scroll', wake, { passive: true })
    reduced.addEventListener('change', wake)
    return () => {
      window.clearTimeout(timer)
      cancelAnimationFrame(raf)
      window.removeEventListener('scroll', wake)
      reduced.removeEventListener('change', wake)
    }
  }, [shape])

  return (
    <svg ref={svg} aria-hidden="true" className="pointer-events-none absolute inset-0 size-full" fill="none">
      {shape && (
        <>
          <linearGradient id="founder-thread" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="0" y2={shape.height}>
            {shape.stops.map((stop, i) => <stop key={i} offset={stop.at} style={{ stopColor: stop.color }} />)}
          </linearGradient>
          <path ref={path} d={shape.d} stroke="url(#founder-thread)" strokeWidth={shape.width < 768 ? 2.5 : 3} strokeLinecap="round" style={{ visibility: 'hidden' }} />
        </>
      )}
    </svg>
  )
}

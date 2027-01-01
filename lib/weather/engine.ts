import { findLedges, letterShape, LETTERS } from '../snow/ledges.ts'
import { COLUMN, makePile } from '../snow/pile.ts'
import { fireflies } from './fireflies.ts'
import { mist } from './mist.ts'
import { palms } from './palms.ts'
import { rain } from './rain.ts'
import type { Kind } from './settings.ts'
import type { Effect, Stage, Thing } from './stage.ts'
import { wool } from './wool.ts'

const SCAN_MS = 600

const EFFECTS: Record<Exclude<Kind, 'sunny' | 'snow'>, () => Effect> = {
  cloudy: wool,
  rain: () => rain(false),
  storm: () => rain(true),
  mist,
  night: fireflies,
}

function outline(el: HTMLElement, box: DOMRect) {
  if (el.matches(LETTERS)) {
    const { top, bottom } = letterShape(el, box)
    return { over: top, under: bottom }
  }
  const radius = Math.min(parseFloat(getComputedStyle(el).borderTopLeftRadius) || 0, box.height / 2, box.width / 2)
  const { drop } = makePile(box.width, radius, 0)
  return { over: drop, under: drop.map((d) => box.height - d) }
}

/** Keeps a canvas the size it is shown, and calls `draw` every frame with it cleared. */
function run(canvas: HTMLCanvasElement, c: CanvasRenderingContext2D, sharpness: () => number, draw: (stage: Pick<Stage, 'c' | 'width' | 'height' | 'time'>, dt: number, now: number) => void) {
  let scale = 1
  let width = 0
  let height = 0
  let time = 0
  let last = performance.now()
  let frame = 0
  const resize = () => {
    scale = sharpness()
    width = canvas.clientWidth
    height = canvas.clientHeight
    canvas.width = Math.round(width * scale)
    canvas.height = Math.round(height * scale)
  }
  const step = (now: number) => {
    frame = requestAnimationFrame(step)
    const dt = Math.min(0.05, Math.max(0, (now - last) / 1000)) // after time in a background tab, carry on from where it was
    last = now
    if (!width || !height) return
    time += dt
    c.setTransform(scale, 0, 0, scale, 0, 0)
    c.clearRect(0, 0, width, height)
    draw({ c, width, height, time }, dt, now)
  }
  const watcher = new ResizeObserver(resize)
  watcher.observe(canvas)
  resize()
  frame = requestAnimationFrame(step)
  return () => {
    cancelAnimationFrame(frame)
    watcher.disconnect()
    c.setTransform(1, 0, 0, 1, 0, 0)
    c.clearRect(0, 0, canvas.width, canvas.height)
  }
}

/** Weather over the whole window, touching the buttons and letters in it. */
export function startWeather(canvas: HTMLCanvasElement, kind: Exclude<Kind, 'sunny' | 'snow'>): () => void {
  const c = canvas.getContext('2d')
  if (!c) return () => {}
  const effect = EFFECTS[kind]()
  let things: Thing[] = []
  let lastScan = -Infinity
  let pointer: Stage['pointer'] = null

  const scan = (width: number, height: number) => {
    things = findLedges(document, { left: 0, top: 0, width, height }).map(({ el, box }) => {
      const known = things.find((t) => t.el === el)
      if (known && Math.abs(known.w - box.width) < COLUMN && Math.abs(known.h - box.height) < COLUMN) return known
      return { el, letter: el.matches(LETTERS), x: box.left, y: box.top, w: box.width, h: box.height, ...outline(el, box) }
    })
  }

  const onMove = (e: PointerEvent) => {
    if (e.pointerType !== 'mouse') return
    pointer = { x: e.clientX, y: e.clientY, dx: (pointer?.moved ? pointer.dx : 0) + (pointer ? e.clientX - pointer.x : 0), moved: true }
  }
  window.addEventListener('pointermove', onMove, { passive: true })

  const stop = run(canvas, c, () => Math.min(window.devicePixelRatio || 1, 2), (stage, dt, now) => {
    if (now - lastScan > SCAN_MS) {
      lastScan = now
      scan(stage.width, stage.height)
    }
    for (const t of things) {
      const box = t.el.getBoundingClientRect()
      t.x = box.left
      t.y = box.top
    }
    effect({ ...stage, things, pointer }, dt)
    if (pointer) pointer = { ...pointer, dx: 0, moved: false }
  })
  return () => {
    stop()
    window.removeEventListener('pointermove', onMove)
  }
}

/** Palm shade over the home page's photograph, or nothing on pages without it. */
export function startSun(): () => void {
  const scene = document.querySelector('.hero-scene')
  const canvas = document.createElement('canvas')
  const c = canvas.getContext('2d')
  if (!scene || !c) return () => {}
  canvas.className = 'hero-shade'
  canvas.setAttribute('aria-hidden', 'true')
  scene.append(canvas)
  const effect = palms()
  const stop = run(canvas, c, () => 0.33, (stage, dt) => { // small, as it is blurred anyway
    if (window.scrollY < scene.clientHeight) effect({ ...stage, things: [], pointer: null }, dt)
  })
  return () => {
    stop()
    canvas.remove()
  }
}

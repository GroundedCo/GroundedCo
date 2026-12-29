import { BARE, breakUp, COLUMN, deepest, land, makePile, pileOnShape, settle, type Clump, type Pile } from './pile.ts'
import type { Amount, Speed } from './settings.ts'

/**
 * Draws the snow on one canvas laid over the page. Flakes drift down; those that meet the top of
 * a button stay there and build up; touching the page shakes them off. The buttons themselves are
 * only ever measured, never changed.
 */

const FLAKES: Record<Amount, number> = { light: 45, medium: 80, heavy: 150 } // on a 1440 × 900 window
const FALL: Record<Speed, number> = { slow: 26, normal: 42, fast: 72 } // px a second
const GRAVITY = 1100
const MAX_LEDGES = 24
const SCAN_MS = 600
/** How much snow a flake adds, against its own size: a real flake would take an hour to cover a button */
const GENEROUS = 10
const SHADE = 'rgba(1, 71, 46, 0.34)' // keeps white readable on cream

/** Big letters that hold snow along their own outline */
const LETTERS = '[data-snow-word] .font-display'
const CANDIDATES = LETTERS + ', a[href], button, [role="button"], [data-snow-ledge]'

interface Flake { x: number; y: number; r: number; fall: number; sway: number; phase: number; alpha: number; lands: boolean }
interface Ledge { el: HTMLElement; x: number; y: number; w: number; h: number; pile: Pile; bareUntil: number }
interface Falling extends Clump { ledge: Ledge; wait: number; x: number; y: number; vx: number; vy: number; turn: number; spin: number; age: number; size: number }
interface Grain { x: number; y: number; vx: number; vy: number; r: number; age: number; life: number }

export interface SnowOptions {
  amount: Amount
  speed: Speed
  /** Where to look for buttons and listen for touches. The whole page unless given. */
  root?: Document | HTMLElement
  /** Begin with some snow already on the buttons, 0 to 1 */
  settled?: number
}

/** How solid a computed colour is, from 0 to 1. */
function solidity(colour: string) {
  if (colour === 'transparent') return 0
  const alpha = colour.match(/\/\s*([\d.]+)(%?)\s*\)$/) ?? colour.match(/^rgba\([^,]+,[^,]+,[^,]+,\s*([\d.]+)(%?)\)$/)
  return alpha ? Number(alpha[1]) / (alpha[2] ? 100 : 1) : 1
}

/** A button by its looks: filled or outlined, and button-sized. Text links, icons and photo cards are not. */
function looksLikeButton(el: HTMLElement, box: DOMRect) {
  if (box.width < 72 || box.width > 760 || box.height < 26 || box.height > 100) return false
  if (el.hasAttribute('data-snow-ledge')) return true
  if (el.closest('[data-site-dock]')) return false // the menu's pill holds the snow, not each item in it
  const style = getComputedStyle(el)
  if (solidity(style.backgroundColor) > 0.35) return true
  return parseFloat(style.borderTopWidth) > 0 && parseFloat(style.borderLeftWidth) > 0 && solidity(style.borderTopColor) > 0.2
}

/** How far down the top of a letter is, column by column, read from the letter as it is really drawn. */
function letterTop(el: HTMLElement, box: DOMRect) {
  const SCALE = 2
  const drawn = document.createElement('canvas')
  drawn.width = Math.ceil(box.width * SCALE)
  drawn.height = Math.ceil(box.height * SCALE)
  const c = drawn.getContext('2d', { willReadFrequently: true })!
  const { fontWeight, fontSize, fontFamily } = getComputedStyle(el)
  c.scale(SCALE, SCALE)
  c.font = `${fontWeight} ${fontSize} ${fontFamily}`
  const letter = el.textContent?.trim()[0] ?? ''
  const { fontBoundingBoxAscent: up, fontBoundingBoxDescent: down } = c.measureText(letter)
  c.fillText(letter, 0, (box.height - up - down) / 2 + up)
  const { data, width, height } = c.getImageData(0, 0, drawn.width, drawn.height)
  return Array.from({ length: Math.ceil(box.width / COLUMN) }, (_, i) => {
    const x = Math.min(width - 1, Math.round((i + 0.5) * COLUMN * SCALE))
    for (let y = 0; y < height; y++) if (data[(y * width + x) * 4 + 3] > 127) return y / SCALE
    return Infinity
  })
}

function flakePicture() {
  const picture = document.createElement('canvas')
  picture.width = picture.height = 32
  const c = picture.getContext('2d')!
  const soft = c.createRadialGradient(16, 16, 7, 16, 16, 16)
  soft.addColorStop(0, 'rgba(1, 71, 46, 0.26)')
  soft.addColorStop(1, 'rgba(1, 71, 46, 0)')
  c.fillStyle = soft
  c.fillRect(0, 0, 32, 32)
  const white = c.createRadialGradient(16, 16, 0, 16, 16, 12)
  white.addColorStop(0.7, '#fff')
  white.addColorStop(1, 'rgba(255, 255, 255, 0)')
  c.fillStyle = white
  c.fillRect(0, 0, 32, 32)
  return picture
}

export function startSnow(canvas: HTMLCanvasElement, { amount, speed, root = document, settled = 0 }: SnowOptions): () => void {
  const c = canvas.getContext('2d')
  if (!c) return () => {}

  const picture = flakePicture()
  const rand = Math.random
  let width = 0
  let height = 0
  let dpr = 1
  let left = 0
  let top = 0
  const flakes: Flake[] = []
  let falling: Falling[] = []
  let grains: Grain[] = []
  let ledges: Ledge[] = []
  let lastScan = -Infinity
  let last = performance.now()
  let frame = 0
  let time = 0

  const newFlake = (y: number): Flake => {
    const r = 1.1 + rand() * rand() * 2.6
    return {
      x: rand() * width, y, r,
      fall: FALL[speed] * (0.55 + r / 3.2) * (0.85 + rand() * 0.3),
      sway: 6 + rand() * 12, phase: rand() * 6.3, alpha: 0.6 + rand() * 0.35,
      lands: rand() < 0.8, // the rest pass in front
    }
  }

  const resize = () => {
    const w = canvas.clientWidth
    const h = canvas.clientHeight
    if (!w || !h) return
    dpr = Math.min(window.devicePixelRatio || 1, 2)
    canvas.width = Math.round(w * dpr)
    canvas.height = Math.round(h * dpr)
    if (width) flakes.forEach((f) => { f.x *= w / width })
    width = w
    height = h
    const wanted = Math.round(FLAKES[amount] * Math.min(1.8, Math.pow((w * h) / (1440 * 900), 0.75)))
    while (flakes.length < wanted) flakes.push(newFlake(rand() * h))
    flakes.length = wanted
  }

  /* ─── Buttons ─────────────────────────────────────── */

  const measure = (ledge: Ledge, box: DOMRect) => {
    ledge.x = box.left - left
    ledge.y = box.top - top
    ledge.w = box.width
    ledge.h = box.height
  }

  const pileFor = (el: HTMLElement, box: DOMRect) => {
    if (el.matches(LETTERS)) return pileOnShape(letterTop(el, box), Math.min(13, Math.max(5, box.height * 0.034)))
    const radius = Math.min(parseFloat(getComputedStyle(el).borderTopLeftRadius) || 0, box.height / 2, box.width / 2)
    return makePile(box.width, radius, Math.min(9, Math.max(5, box.height * 0.16)))
  }

  /** Buttons on screen that nothing is covering. */
  const scan = () => {
    const found: Ledge[] = []
    for (const el of root.querySelectorAll<HTMLElement>(CANDIDATES)) {
      if (found.length >= MAX_LEDGES) break
      const box = el.getBoundingClientRect()
      const x = box.left - left
      const y = box.top - top
      if (y < 4 || y > height || x + box.width < 0 || x > width) continue
      if (el.matches(LETTERS) ? !box.width || document.fonts.status !== 'loaded' : !looksLikeButton(el, box)) continue
      if (el.checkVisibility && !el.checkVisibility({ opacityProperty: true, visibilityProperty: true })) continue
      const over = document.elementFromPoint(box.left + box.width / 2, box.top + Math.min(8, box.height / 2))
      if (!over || !(el.contains(over) || over.contains(el))) continue

      const known = ledges.find((l) => l.el === el)
      if (known && Math.abs(known.pile.width - box.width) < COLUMN) {
        found.push(known)
        continue
      }
      const ledge: Ledge = { el, x, y, w: box.width, h: box.height, pile: pileFor(el, box), bareUntil: 0 }
      if (!known && settled) ledge.pile.height = ledge.pile.limit.map((h) => h * settled)
      ledge.pile.target = [...ledge.pile.height]
      found.push(ledge)
    }
    // A button that has gone, or changed size, loses its snow
    ledges.filter((l) => !found.includes(l)).forEach((l) => shed(l, 0))
    ledges = found
  }

  /* ─── Falling off ─────────────────────────────────── */

  /** Everything on a button slips off, starting from `from` (page x) or one end of it. */
  const shed = (ledge: Ledge, wait: number, from?: number) => {
    ledge.bareUntil = time + wait + 0.8
    if (deepest(ledge.pile) < 0.4) return
    const start = from === undefined ? (rand() < 0.5 ? 0 : ledge.w) : from - left - ledge.x
    for (const clump of breakUp(ledge.pile)) {
      const middle = (clump.from + clump.height.length / 2) * COLUMN
      const outward = (middle - ledge.w / 2) / (ledge.w / 2)
      falling.push({
        ...clump, ledge,
        wait: wait + Math.abs(middle - start) / 900 + rand() * 0.09,
        x: 0, y: 0,
        vx: outward * 28 + (rand() - 0.5) * 34,
        vy: 8 + rand() * 30,
        turn: 0, spin: outward * 1.6 + (rand() - 0.5) * 3,
        age: 0, size: 1,
      })
    }
  }

  const shake = (from?: { el: Element | null; x: number }) => {
    for (const ledge of ledges) {
      if (from?.el && ledge.el.contains(from.el)) shed(ledge, 0, from.x)
      else shed(ledge, rand() * 0.22)
    }
  }

  const powder = (x: number, y: number, count: number, push: number) => {
    for (let i = 0; i < count && grains.length < 350; i++) {
      grains.push({
        x: x + (rand() - 0.5) * 12, y: y + (rand() - 0.5) * 4,
        vx: push + (rand() - 0.5) * 46, vy: rand() * 40 - 14,
        r: 0.6 + rand() * 1.3, age: 0, life: 0.5 + rand() * 0.7,
      })
    }
  }

  /* ─── Drawing ─────────────────────────────────────── */

  /** The outline of some snow: along the button's curve underneath, softly rounded on top. */
  const trace = (heights: number[], drops: number[], x: number, y: number) => {
    const n = heights.length
    const px = (i: number) => x + (i + 0.5) * COLUMN
    c.beginPath()
    c.moveTo(px(0) - COLUMN / 2, y + drops[0] + 1)
    for (let i = 0; i < n; i++) {
      const up = y + drops[i] - heights[i]
      if (i === n - 1) c.lineTo(px(i), up)
      else c.quadraticCurveTo(px(i), up, px(i) + COLUMN / 2, (up + y + drops[i + 1] - heights[i + 1]) / 2)
    }
    c.lineTo(px(n - 1) + COLUMN / 2, y + drops[n - 1] + 1)
    // The underside droops over the edge a little where the snow is deep
    for (let i = n - 1; i >= 0; i--) c.lineTo(px(i), y + drops[i] + Math.min(2.2, heights[i] * 0.3))
    c.closePath()
    c.fill()
  }

  /** One flake. Its white part is 12 of the picture's 16 px radius. */
  const dot = (x: number, y: number, r: number) => {
    const half = r * (16 / 12)
    c.drawImage(picture, x - half, y - half, half * 2, half * 2)
  }

  const shaded = (draw: () => void) => {
    c.shadowColor = SHADE
    c.shadowBlur = 3 * dpr
    c.shadowOffsetY = dpr
    c.fillStyle = '#fff'
    draw()
    c.shadowColor = 'transparent'
  }

  const drawPile = ({ pile, x, y }: Ledge) => {
    let from = -1
    for (let i = 0; i <= pile.height.length; i++) {
      const covered = i < pile.height.length && pile.height[i] > BARE
      if (covered && from < 0) from = i
      if (!covered && from >= 0) {
        trace(pile.height.slice(from, i), pile.drop.slice(from, i), x + from * COLUMN, y)
        from = -1
      }
    }
  }

  /** Snow about to slip still lies in one piece: only what has already gone leaves a gap. */
  const drawWaiting = () => {
    const waiting = falling.filter((f) => f.wait > 0)
    for (let i = 0; i < waiting.length;) {
      const { ledge, from } = waiting[i]
      const heights: number[] = []
      const drops: number[] = []
      while (i < waiting.length && waiting[i].ledge === ledge && waiting[i].from === from + heights.length) {
        heights.push(...waiting[i].height)
        drops.push(...waiting[i].drop)
        i++
      }
      trace(heights, drops, ledge.x + from * COLUMN, ledge.y)
    }
  }

  const drawFalling = (f: Falling) => {
    const half = (f.height.length * COLUMN) / 2
    const middle = f.drop[f.drop.length >> 1]
    c.save()
    c.globalAlpha = Math.min(1, Math.max(0, (1.25 - f.age) * 3))
    c.translate(f.x, f.y)
    c.rotate(f.turn)
    c.scale(f.size, f.size)
    trace(f.height, f.drop, -half, -middle)
    c.restore()
  }

  /* ─── Every frame ─────────────────────────────────── */

  const step = (now: number) => {
    frame = requestAnimationFrame(step)
    // After time in a background tab, carry on from where it was
    const dt = Math.min(0.05, Math.max(0, (now - last) / 1000))
    last = now
    if (!width) return resize()
    time += dt

    const origin = canvas.getBoundingClientRect()
    left = origin.left
    top = origin.top
    if (now - lastScan > SCAN_MS) {
      lastScan = now
      scan()
    }
    for (const ledge of ledges) {
      measure(ledge, ledge.el.getBoundingClientRect())
      settle(ledge.pile, dt)
    }

    c.setTransform(dpr, 0, 0, dpr, 0, 0)
    c.clearRect(0, 0, width, height)

    for (const f of flakes) {
      const before = f.y
      f.y += f.fall * dt
      f.x += Math.sin(time * 0.8 + f.phase) * f.sway * dt
      if (f.lands) {
        const ledge = ledges.find((l) => {
          if (f.x < l.x || f.x > l.x + l.w || time < l.bareUntil) return false
          const i = Math.min(l.pile.drop.length - 1, Math.floor((f.x - l.x) / COLUMN))
          if (!l.pile.limit[i]) return false // too steep to hold: it falls past
          const surface = l.y + l.pile.drop[i] - l.pile.height[i]
          return before <= surface + 2 && f.y >= surface
        })
        if (ledge) {
          land(ledge.pile, f.x - ledge.x, Math.PI * f.r * f.r * GENEROUS)
          Object.assign(f, newFlake(-6))
        }
      }
      if (f.y > height + 6) Object.assign(f, newFlake(-6))
      if (f.x < -8) f.x = width + 6
      if (f.x > width + 8) f.x = -6
      c.globalAlpha = f.alpha
      dot(f.x, f.y, f.r)
    }
    c.globalAlpha = 1

    for (const f of falling) {
      if (f.wait > 0) {
        f.wait -= dt
        if (f.wait <= 0) {
          f.x = f.ledge.x + (f.from + f.height.length / 2) * COLUMN
          f.y = f.ledge.y + f.drop[f.drop.length >> 1]
          powder(f.x, f.y - 3, 3, f.vx)
          // Torn loose, it rounds off into a lump
          const n = f.height.length
          const round = f.height.map((_, i) => Math.sqrt(Math.sin(((i + 0.5) / n) * Math.PI)))
          f.height = f.height.map((h, i) => h * round[i] * 1.15)
          f.drop = f.drop.map((d, i) => d - (1 - round[i]) * 2.5)
        }
        continue
      }
      f.age += dt
      f.vy += GRAVITY * dt
      f.x += f.vx * dt
      f.y += f.vy * dt
      f.turn += f.spin * dt
      f.size *= Math.exp(-dt * 0.9) // crumbling as it goes
      if (rand() < dt * 16) powder(f.x, f.y, 1, f.vx * 0.6)
    }
    falling = falling.filter((f) => f.age < 1.25 && f.y < height + 40)
    shaded(() => {
      ledges.forEach(drawPile)
      drawWaiting()
      falling.filter((f) => f.wait <= 0).forEach(drawFalling)
    })

    for (const g of grains) {
      g.age += dt
      g.vy += (190 - g.vy) * Math.min(1, dt * 3) // light enough for the air to hold it back
      g.vx *= Math.exp(-dt * 1.8)
      g.x += g.vx * dt
      g.y += g.vy * dt
      c.globalAlpha = Math.max(0, 1 - g.age / g.life)
      dot(g.x, g.y, g.r)
    }
    c.globalAlpha = 1
    grains = grains.filter((g) => g.age < g.life && g.y < height + 6)
  }

  /* ─── Touching the page ───────────────────────────── */

  const onPress = (e: Event) => shake({ el: e.target as Element, x: (e as PointerEvent).clientX })
  const onPoint = (e: Event) => {
    const { pointerType, target, clientX } = e as PointerEvent
    if (pointerType !== 'mouse') return
    const ledge = ledges.find((l) => l.el.contains(target as Node))
    if (ledge) shed(ledge, 0, clientX)
  }
  const onMove = () => shake()
  let scrolled = window.scrollY
  const onScroll = () => {
    if (Math.abs(window.scrollY - scrolled) < 3) return
    scrolled = window.scrollY
    shake()
  }

  const listening = new AbortController()
  const quiet = { passive: true, signal: listening.signal }
  root.addEventListener('pointerdown', onPress, quiet)
  root.addEventListener('pointerover', onPoint, quiet)
  root.addEventListener('keydown', onMove, quiet)
  root.addEventListener('wheel', onMove, quiet) // also covers windows that scroll inside the page
  root.addEventListener('touchmove', onMove, quiet)
  window.addEventListener('scroll', onScroll, quiet)
  const watcher = new ResizeObserver(resize)
  watcher.observe(canvas)

  resize()
  frame = requestAnimationFrame(step)
  return () => {
    cancelAnimationFrame(frame)
    watcher.disconnect()
    listening.abort()
    c.setTransform(1, 0, 0, 1, 0, 0)
    c.clearRect(0, 0, canvas.width, canvas.height)
  }
}

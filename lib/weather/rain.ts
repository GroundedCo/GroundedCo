import { COLUMN } from '../snow/pile.ts'
import { picture, pick, rand, type Effect, type Thing } from './stage.ts'

/** Rain and storm: drops splash where they meet a button or letter, and water drips from underneath. */

interface Drop { x: number; y: number; speed: number; lands: boolean }
interface Speck { x: number; y: number; vx: number; vy: number; r: number; age: number; life: number }
interface Drip { thing: Thing; dx: number; dy: number; r: number; full: number; speed: number; fallen: number }

// Each drop is light with a dark edge, to show on both cream and forest
const light = (alpha: number) => `rgba(232, 242, 240, ${alpha})`
const dark = (alpha: number) => `rgba(1, 50, 40, ${alpha})`

/** A bead of water: dark at the top and light at the bottom, as a real one turns the view over. */
const beadPicture = () => picture(48, 48, (c) => {
  c.beginPath()
  c.arc(24, 24, 20, 0, 7)
  c.clip()
  const body = c.createLinearGradient(0, 4, 0, 44)
  body.addColorStop(0, 'rgba(1, 45, 34, .62)')
  body.addColorStop(0.45, 'rgba(40, 86, 72, .2)')
  body.addColorStop(0.75, 'rgba(240, 246, 236, .42)')
  body.addColorStop(1, 'rgba(255, 255, 250, .85)')
  c.fillStyle = body
  c.fillRect(0, 0, 48, 48)
  const rim = c.createRadialGradient(24, 24, 14, 24, 24, 20.5)
  rim.addColorStop(0, 'rgba(1, 45, 34, 0)')
  rim.addColorStop(1, 'rgba(1, 45, 34, .42)')
  c.fillStyle = rim
  c.fillRect(0, 0, 48, 48)
  c.fillStyle = 'rgba(255, 255, 255, .92)'
  c.beginPath()
  c.ellipse(17, 13.5, 4.5, 2.5, -0.6, 0, 7)
  c.fill()
})

/** How far down a drop at x meets something, moving from one height to another. */
function meets(things: Thing[], x: number, from: number, to: number) {
  for (const t of things) {
    if (x < t.x || x >= t.x + t.w) continue
    const top = t.y + (t.over[Math.floor((x - t.x) / COLUMN)] ?? Infinity)
    if (from <= top && to >= top) return top
  }
  return null
}

export function rain(storm: boolean): Effect {
  const slant = storm ? 0.3 : 0.06
  const bead = beadPicture()
  const drops: Drop[] = []
  let specks: Speck[] = []
  let drips: Drip[] = []
  const lightning = storm ? makeLightning() : null

  const streak = (c: CanvasRenderingContext2D, d: Drop, off: number, length: number) => {
    c.beginPath()
    c.moveTo(d.x + off, d.y)
    c.lineTo(d.x + off - length * slant, d.y - length)
    c.stroke()
  }

  return (stage, dt) => {
    const { c, width, height, things } = stage
    const wanted = Math.round((storm ? 420 : 260) * Math.min(1.5, Math.max(0.35, width / 1200)))
    while (drops.length < wanted) drops.push({ x: rand(-0.3, 1.05) * width, y: rand(-1, 1) * height, speed: rand(780, 1250) * (storm ? 1.25 : 1), lands: Math.random() < 0.42 })
    drops.length = wanted

    c.lineCap = 'round'
    for (const d of drops) {
      const before = d.y
      d.y += d.speed * dt
      d.x += d.speed * slant * dt
      const top = d.lands ? meets(things, d.x, before, d.y) : null
      if (top !== null) {
        for (let i = 0; i < 4; i++) {
          const angle = rand(-2.7, -0.44)
          const push = rand(40, 150)
          specks.push({ x: d.x, y: top, vx: Math.cos(angle) * push, vy: Math.sin(angle) * push, r: rand(0.6, 1.5), age: 0, life: rand(0.18, 0.5) })
        }
      }
      if (top !== null || d.y > height + 30) {
        d.y = rand(-200, -20)
        d.x = rand(-0.3, 1.05) * width
        continue
      }
      const length = d.speed * 0.024
      const alpha = d.lands ? 0.55 : 0.3
      c.lineWidth = d.lands ? 1.5 : 1
      c.strokeStyle = dark(alpha * 0.5)
      streak(c, d, 1, length)
      c.strokeStyle = light(alpha)
      streak(c, d, 0, length)
    }

    // Water gathers underneath, then lets go a bead at a time
    if (drips.length < things.length * 2 && Math.random() < dt * 9) {
      const thing = pick(things)
      const column = thing ? Math.floor(rand(0.08, 0.92) * thing.under.length) : 0
      if (thing && Number.isFinite(thing.under[column])) drips.push({ thing, dx: (column + 0.5) * COLUMN, dy: thing.under[column], r: 0, full: rand(2, 4), speed: 0, fallen: 0 })
    }
    for (const d of drips) {
      if (d.r < d.full) d.r += dt * 2.6
      else {
        d.speed += 900 * dt
        d.fallen += d.speed * dt
      }
      const tall = d.r * (1 + Math.min(0.9, d.speed / 500))
      c.drawImage(bead, d.thing.x + d.dx - d.r, d.thing.y + d.dy + d.fallen + d.r * 0.5 - tall, d.r * 2, tall * 2)
    }
    drips = drips.filter((d) => things.includes(d.thing) && d.fallen < height * 0.5)

    for (const s of specks) {
      s.age += dt
      s.vy += 620 * dt
      s.x += s.vx * dt
      s.y += s.vy * dt
      const left = Math.max(0, 1 - s.age / s.life)
      c.fillStyle = dark(0.3 * left)
      c.beginPath()
      c.arc(s.x, s.y + 0.8, s.r, 0, 7)
      c.fill()
      c.fillStyle = light(0.85 * left)
      c.beginPath()
      c.arc(s.x, s.y, s.r, 0, 7)
      c.fill()
    }
    specks = specks.filter((s) => s.age < s.life)

    lightning?.(stage, dt)
  }
}

/** One soft flash every 6 to 10 seconds, far below any rate that could trouble someone, with a bolt like a length of yarn. */
function makeLightning(): Effect {
  let next = 2.5
  let struck = -Infinity
  let bolt: [number, number][] = []
  return ({ c, width, height, time }) => {
    if (time > next) {
      struck = time
      next = time + rand(6, 10)
      const x = rand(0.2, 0.8) * width
      const end = height * rand(0.42, 0.6)
      bolt = Array.from({ length: 12 }, (_, i) => [x + (i % 11 ? rand(-38, 38) : 0) + i * 7, (end * i) / 11])
    }
    const since = time - struck
    if (since > 1.2) return
    c.fillStyle = `rgba(226, 236, 232, ${0.2 * (since < 0.07 ? since / 0.07 : Math.exp(-(since - 0.07) * 4.2))})`
    c.fillRect(0, 0, width, height)

    c.save()
    c.globalAlpha = Math.exp(-since * 4)
    c.lineJoin = 'round'
    for (const [colour, thick] of [['rgba(1, 71, 46, .5)', 8], ['#fefae0', 5]] as const) {
      c.strokeStyle = colour
      c.lineWidth = thick
      c.beginPath()
      for (const [x, y] of bolt) c.lineTo(x, y)
      c.stroke()
    }
    c.strokeStyle = '#b9bd92' // the twist of the yarn
    c.lineWidth = 1.2
    c.beginPath()
    for (let i = 1; i < bolt.length; i++) {
      const [x0, y0] = bolt[i - 1]
      const length = Math.hypot(bolt[i][0] - x0, bolt[i][1] - y0)
      const ux = (bolt[i][0] - x0) / length
      const uy = (bolt[i][1] - y0) / length
      for (let d = 0; d < length; d += 6) {
        const x = x0 + ux * d
        const y = y0 + uy * d
        c.moveTo(x - uy * 2.4, y + ux * 2.4)
        c.lineTo(x + uy * 2.4 + ux * 4, y - ux * 2.4 + uy * 4)
      }
    }
    c.stroke()
    c.restore()
  }
}

import { COLUMN } from '../snow/pile.ts'
import { picture, pick, rand, type Effect, type Thing } from './stage.ts'

/** Night: fireflies wander, and settle on letters and buttons for a while. */

interface Fly { x: number; y: number; heading: number; phase: number; until: number; on: { thing: Thing; dx: number; dy: number } | null }

const glowPicture = () => picture(64, 64, (c) => {
  const glow = c.createRadialGradient(32, 32, 0, 32, 32, 32)
  glow.addColorStop(0, 'rgba(255, 252, 214, 1)')
  glow.addColorStop(0.12, 'rgba(244, 236, 130, .95)')
  glow.addColorStop(0.2, 'rgba(196, 196, 60, .55)')
  glow.addColorStop(0.45, 'rgba(190, 196, 70, .2)')
  glow.addColorStop(1, 'rgba(180, 190, 70, 0)')
  c.fillStyle = glow
  c.fillRect(0, 0, 64, 64)
})

function perch(things: Thing[]): Fly['on'] {
  const letters = things.filter((t) => t.letter)
  const thing = pick(letters.length && Math.random() < 0.7 ? letters : things)
  if (!thing) return null
  const column = Math.floor(rand(0.08, 0.92) * thing.over.length)
  return Number.isFinite(thing.over[column]) ? { thing, dx: (column + 0.5) * COLUMN, dy: thing.over[column] } : null
}

export function fireflies(): Effect {
  const glow = glowPicture()
  const flies: Fly[] = []
  return ({ c, width, height, time, things, pointer }, dt) => {
    const count = width < 700 ? 16 : 34
    while (flies.length < count) flies.push({ x: rand(0, width), y: rand(0, height), heading: rand(0, 6.28), phase: rand(0, 6.28), until: time + rand(2, 9), on: null })
    flies.length = count
    for (const f of flies) {
      if (f.on && !things.includes(f.on.thing)) f.on = null // it has scrolled away
      if (time > f.until) {
        f.on = f.on ? null : perch(things)
        f.until = time + (f.on ? rand(5, 11) : rand(4, 10))
      }
      if (f.on && pointer?.moved && Math.hypot(f.x - pointer.x, f.y - pointer.y) < 70) {
        f.on = null
        f.until = time + rand(4, 8)
      }
      if (f.on) {
        const near = 1 - Math.exp(-dt * 1.5)
        f.x += (f.on.thing.x + f.on.dx - f.x) * near
        f.y += (f.on.thing.y + f.on.dy - 2 - f.y) * near
      } else {
        f.heading += rand(-3, 3) * dt
        f.x += Math.cos(f.heading) * 24 * dt
        f.y += Math.sin(f.heading) * 18 * dt
        if (f.x < 0 || f.x > width || f.y < 0 || f.y > height) f.heading = Math.atan2(height / 2 - f.y, width / 2 - f.x)
      }
      const bright = 0.25 + 0.75 * Math.pow(0.5 + 0.5 * Math.sin(time * 1.5 + f.phase), 2)
      const r = 15 * (0.7 + bright * 0.5)
      c.globalAlpha = bright
      c.drawImage(glow, f.x - r, f.y - r, r * 2, r * 2)
      c.globalAlpha = 1
      c.fillStyle = 'rgba(60, 66, 20, .8)' // the fly itself, so it still shows on cream
      c.beginPath()
      c.arc(f.x, f.y, 1.1, 0, 7)
      c.fill()
    }
  }
}

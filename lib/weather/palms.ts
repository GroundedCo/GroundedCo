import type { Effect } from './stage.ts'

/** Sunny: the shade of palm leaves, swaying. Drawn solid, then blurred and multiplied over the photograph. */

const SHADE = '#5a6650'
const LEAVES = 34

function frond(c: CanvasRenderingContext2D, time: number, x: number, y: number, angle: number, length: number, sway: number, seed: number) {
  const step = length / LEAVES
  const half = length * 0.0115
  for (let i = 1; i <= LEAVES; i++) {
    const along = i / LEAVES
    angle += 0.018 + 0.012 * Math.sin(seed) + sway * along * 0.02
    const cos = Math.cos(angle)
    const sin = Math.sin(angle)
    c.lineWidth = length * 0.011 * (1.1 - along)
    c.beginPath()
    c.moveTo(x, y)
    x += cos * step
    y += sin * step
    c.lineTo(x, y)
    c.stroke()
    const leaf = length * 0.34 * Math.pow(Math.sin(Math.PI * (0.1 + along * 0.86)), 0.7)
    for (const side of [-1, 1]) {
      const a = angle + side * (1.05 - along * 0.55) + Math.sin(i * 2.3 + seed * 5 + side) * 0.06 + sway * 0.12 * Math.sin(time * 1.3 + i * 0.4)
      const midX = x + Math.cos(a - side * 0.14) * leaf * 0.5
      const midY = y + Math.sin(a - side * 0.14) * leaf * 0.5
      c.beginPath()
      c.moveTo(x - cos * half, y - sin * half)
      c.quadraticCurveTo(midX, midY, x + Math.cos(a) * leaf, y + Math.sin(a) * leaf)
      c.quadraticCurveTo(midX + cos * half, midY + sin * half, x + cos * half, y + sin * half)
      c.fill()
    }
  }
}

export const palms = (): Effect => ({ c, width: w, height: h, time }) => {
  const size = Math.max(w, h * 1.1)
  const sway = Math.sin(time * 0.55) + 0.5 * Math.sin(time * 0.93 + 1)
  c.fillStyle = c.strokeStyle = SHADE
  frond(c, time, -size * 0.05, h * 0.1, 0.1, size * 0.5, sway * 0.7, 1)
  frond(c, time, w * 0.1, -size * 0.07, 0.95, size * 0.46, sway * 0.8 + 0.2, 2.2)
  frond(c, time, w * 1.04, -size * 0.02, 2.2, size * 0.48, -sway * 0.8, 3.1)
  frond(c, time, w * 1.05, h * 0.62, 2.95, size * 0.34, -sway, 4.4)
}

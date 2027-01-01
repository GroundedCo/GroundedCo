import { picture, rand, type Effect } from './stage.ts'

/** Cloudy: small clouds of curled wool drifting by. The pointer nudges them along. */

interface Cloud { look: number; x: number; y: number; size: number; speed: number; push: number; phase: number }

const PUFFS = [[0.5, 0.4, 0.27], [0.33, 0.5, 0.23], [0.67, 0.5, 0.22], [0.2, 0.64, 0.17], [0.81, 0.64, 0.17], [0.42, 0.66, 0.2], [0.6, 0.67, 0.2]]
const SHADED = [150, 150, 118]
const LIT = [255, 253, 238]

const woolPicture = () => picture(640, 360, (c) => {
  c.lineCap = 'round'
  for (const [px, py, pr] of PUFFS) {
    const x = (px + rand(-0.025, 0.025)) * 640
    const y = py * 360
    const r = pr * 360 * rand(0.92, 1.08)
    c.fillStyle = '#cfcdb4'
    c.beginPath()
    c.arc(x, y, r * 0.93, 0, 7)
    c.fill()
    for (let i = 0; i < r * 7; i++) {
      const angle = rand(0, 6.28)
      const out = Math.sqrt(Math.random())
      const dx = Math.cos(angle) * out
      const dy = Math.sin(angle) * out
      const lit = Math.min(1, Math.max(0, 0.62 - dy * 0.42 - dx * 0.18 - out * out * 0.16 + rand(-0.15, 0.15)))
      const curl = rand(5, 14)
      const start = rand(0, 6.28)
      const end = start + rand(2.6, 5.2)
      c.strokeStyle = 'rgba(92, 98, 70, .16)'
      c.lineWidth = 5
      c.beginPath()
      c.arc(x + dx * r + 1, y + dy * r + 2, curl, start, end)
      c.stroke()
      c.strokeStyle = `rgb(${SHADED.map((s, k) => Math.round(s + (LIT[k] - s) * lit)).join()})`
      c.lineWidth = 3.4
      c.beginPath()
      c.arc(x + dx * r, y + dy * r, curl, start, end)
      c.stroke()
    }
  }
})

/** The cloud's own outline, soft, for the shade it casts. */
const shadeOf = (cloud: HTMLCanvasElement) => picture(160, 90, (c) => {
  c.filter = 'blur(3px)' // where a browser lacks this the shade is only a little crisper
  c.drawImage(cloud, 8, 4.5, 144, 81)
  c.filter = 'none'
  c.globalCompositeOperation = 'source-in'
  c.fillStyle = 'rgba(1, 50, 34, .3)'
  c.fillRect(0, 0, 160, 90)
})

export function wool(): Effect {
  const looks = [0, 1, 2].map(() => {
    const cloud = woolPicture()
    return { cloud, shade: shadeOf(cloud) }
  })
  const clouds: Cloud[] = []
  return ({ c, width, height, time, pointer }, dt) => {
    const count = width < 700 ? 3 : 5
    while (clouds.length < count) {
      const i = clouds.length
      clouds.push({ look: i % 3, x: ((i + rand(0.1, 0.7)) / count) * (width + 300) - 150, y: [0.13, 0.5, 0.24, 0.62, 0.36][i], size: rand(0.75, 1.2), speed: rand(9, 17), push: 0, phase: rand(0, 6) })
    }
    clouds.length = count
    const base = Math.min(250, Math.max(110, width * 0.17))
    const placed = clouds.map((cloud) => {
      const w = base * cloud.size
      const h = w * 0.5625
      const y = cloud.y * height + Math.sin(time * 0.4 + cloud.phase) * 7
      if (pointer?.moved && Math.hypot(cloud.x + w / 2 - pointer.x, y + h / 2 - pointer.y) < w * 0.6) cloud.push += pointer.dx * 1.6
      cloud.push *= Math.exp(-dt * 1.4)
      cloud.x += (cloud.speed + cloud.push) * dt
      if (cloud.x > width + 60) cloud.x = -w - 40
      if (cloud.x < -w - 60) cloud.x = width + 30
      return { ...looks[cloud.look], x: cloud.x, y, w, h }
    })
    for (const { shade, x, y, w, h } of placed) c.drawImage(shade, x + w * 0.22, y + h * 0.62, w, h)
    for (const { cloud, x, y, w, h } of placed) c.drawImage(cloud, x, y, w, h)
  }
}

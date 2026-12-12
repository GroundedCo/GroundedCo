'use client'

import { useEffect, useRef } from 'react'

const GAP = 26 // px between threads
const STRING_MS = 1100 // how long one thread takes to drop on load
const STAGGER_MS = 14

interface Thread {
  x: number
  /** Where along its height it was plucked */
  y: number
  /** Sideways pull in px; 0 when at rest */
  amp: number
  at: number
}

/**
 * The loom's warp: vertical threads filling the nearest positioned parent.
 * They drop into place on load, and sway when a pointer or finger crosses them.
 * Draws only while something is moving.
 */
export default function WarpThreads({ className }: { className?: string }) {
  const ref = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const canvas = ref.current
    const host = canvas?.parentElement
    const ctx = canvas?.getContext('2d')
    if (!canvas || !host || !ctx) return

    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const start = performance.now()
    let threads: Thread[] = []
    let width = 0
    let height = 0
    let raf = 0
    let lastX: number | null = null

    const draw = (now: number) => {
      raf = 0
      let moving = false
      ctx.clearRect(0, 0, width, height)
      ctx.lineWidth = 1
      threads.forEach((t, i) => {
        const p = still ? 1 : Math.min(Math.max((now - start - i * STAGGER_MS) / STRING_MS, 0), 1)
        if (p < 1) moving = true
        const end = height * (1 - (1 - p) ** 4)

        let sway = 0
        if (t.amp) {
          const age = (now - t.at) / 1000
          const left = Math.exp(-age * 2.6)
          if (left < 0.02) t.amp = 0
          else {
            sway = t.amp * left * Math.cos(age * 26)
            moving = true
          }
        }

        // Every fifth thread is a brighter one, as on a marked loom
        ctx.strokeStyle = i % 5 === 0 ? 'rgba(204,213,174,0.42)' : 'rgba(204,213,174,0.17)'
        ctx.beginPath()
        ctx.moveTo(t.x, 0)
        if (sway) ctx.quadraticCurveTo(t.x + sway * 2, Math.min(t.y, end), t.x, end)
        else ctx.lineTo(t.x, end)
        ctx.stroke()
      })
      if (moving) raf = requestAnimationFrame(draw)
    }
    const wake = () => {
      if (!raf) raf = requestAnimationFrame(draw)
    }

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2)
      width = host.clientWidth
      height = host.clientHeight
      canvas.width = width * dpr
      canvas.height = height * dpr
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      const count = Math.ceil(width / GAP)
      const inset = (width - (count - 1) * GAP) / 2
      threads = Array.from({ length: count }, (_, i) => ({
        x: Math.round(inset + i * GAP) + 0.5,
        y: 0,
        amp: 0,
        at: 0,
      }))
      wake()
    }

    const onMove = (e: PointerEvent) => {
      const box = host.getBoundingClientRect()
      const x = e.clientX - box.left
      if (lastX !== null && x !== lastX) {
        const from = Math.min(lastX, x)
        const to = Math.max(lastX, x)
        const pull = Math.max(-16, Math.min(16, (x - lastX) * 0.9))
        for (const t of threads) {
          if (t.x < from || t.x > to) continue
          t.y = e.clientY - box.top
          t.amp = Math.abs(pull) < 5 ? Math.sign(pull) * 5 : pull
          t.at = performance.now()
        }
        wake()
      }
      lastX = x
    }
    const onLeave = () => {
      lastX = null
    }

    const observer = new ResizeObserver(resize)
    observer.observe(host)
    if (!still) {
      host.addEventListener('pointermove', onMove, { passive: true })
      host.addEventListener('pointerleave', onLeave)
    }
    return () => {
      cancelAnimationFrame(raf)
      observer.disconnect()
      host.removeEventListener('pointermove', onMove)
      host.removeEventListener('pointerleave', onLeave)
    }
  }, [])

  return <canvas ref={ref} aria-hidden="true" className={`pointer-events-none absolute inset-0 h-full w-full ${className ?? ''}`} />
}

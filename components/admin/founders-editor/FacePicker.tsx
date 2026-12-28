'use client'

import type { KeyboardEvent, MouseEvent } from 'react'

import { pointInPhoto, type Focus } from '@/lib/founders-doc'

const ARROWS: Record<string, [number, number]> = { ArrowLeft: [-2, 0], ArrowRight: [2, 0], ArrowUp: [0, -2], ArrowDown: [0, 2] }
const within = (n: number) => Math.min(100, Math.max(0, n))

/** Laid over a photograph: click the face, or use the arrow keys, and every size of it keeps the face in view. */
export default function FacePicker({ name, focus, zoom, onPick }: { name: string; focus: Focus; zoom: number; onPick: (focus: Focus) => void }) {
  const pick = (e: MouseEvent<HTMLButtonElement>) => {
    const img = e.currentTarget.parentElement?.querySelector('img')
    if (!e.detail || !img?.naturalWidth) return // a key press has no place to click
    const box = e.currentTarget.getBoundingClientRect()
    const cover = Math.max(box.width / img.naturalWidth, box.height / img.naturalHeight)
    const x = pointInPhoto((e.clientX - box.left) / box.width, focus.x / 100, zoom, box.width, img.naturalWidth * cover)
    const y = pointInPhoto((e.clientY - box.top) / box.height, focus.y / 100, zoom, box.height, img.naturalHeight * cover)
    onPick({ x: Math.round(x * 100), y: Math.round(y * 100) })
  }
  const nudge = (e: KeyboardEvent) => {
    const by = ARROWS[e.key]
    if (!by) return
    e.preventDefault()
    onPick({ x: within(focus.x + by[0]), y: within(focus.y + by[1]) })
  }
  return (
    <button type="button" onClick={pick} onKeyDown={nudge} aria-label={`${name}: click the face to keep it in view, or use the arrow keys`} className="group absolute inset-0 cursor-crosshair">
      <span className="absolute left-4 top-4 rounded-full bg-cream px-4 py-2 font-sans text-sm font-semibold text-forest opacity-90 group-hover:bg-sage">Click the face to centre it</span>
    </button>
  )
}

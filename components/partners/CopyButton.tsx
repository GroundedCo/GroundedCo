'use client'

import { useEffect, useRef, useState } from 'react'

export default function CopyButton({ value, label }: { value: string; label: string }) {
  const [said, setSaid] = useState('')
  const timer = useRef(0)
  useEffect(() => () => window.clearTimeout(timer.current), [])

  const copy = async () => {
    const done = await navigator.clipboard?.writeText(value).then(() => true, () => false)
    setSaid(done ? 'Copied' : 'Not copied')
    window.clearTimeout(timer.current)
    timer.current = window.setTimeout(() => setSaid(''), 1600)
  }

  return (
    <button type="button" onClick={copy} aria-label={said ? undefined : `Copy ${label.toLowerCase()}`} className="min-h-11 min-w-12 text-right text-[15px] font-semibold underline decoration-1 underline-offset-[5px] hover:text-sage focus-visible:outline-cream">
      <span aria-live="polite">{said || 'Copy'}</span>
    </button>
  )
}

'use client'

import { useEffect, useRef, useState } from 'react'
import { Pause, Play } from 'lucide-react'

/** A silent video that plays while it is on screen, unless less motion is asked for or it is paused. */
export default function LoopVideo({ src, poster, label }: { src: string; poster?: string; label: string }) {
  const ref = useRef<HTMLVideoElement>(null)
  const stopped = useRef(false)
  const [playing, setPlaying] = useState(false)

  useEffect(() => {
    const video = ref.current
    if (!video) return
    stopped.current = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const io = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) video.pause()
      else if (!stopped.current) video.play().catch(() => {}) // some phones refuse while saving battery; the button still works
    }, { threshold: 0.25 })
    io.observe(video)
    return () => io.disconnect()
  }, [src])

  const toggle = () => {
    const video = ref.current
    if (!video) return
    stopped.current = !video.paused
    if (video.paused) video.play().catch(() => {})
    else video.pause()
  }

  return (
    <>
      <video
        ref={ref}
        src={src}
        poster={poster || undefined}
        preload={poster ? 'none' : 'metadata'}
        aria-label={label}
        muted
        loop
        playsInline
        onPlay={() => setPlaying(true)}
        onPause={() => setPlaying(false)}
        className="absolute inset-0 size-full object-cover"
      />
      <button
        type="button"
        onClick={toggle}
        aria-label={playing ? 'Pause the video' : 'Play the video'}
        className="absolute bottom-3 right-3 flex size-11 items-center justify-center rounded-full bg-cream text-forest transition-colors hover:bg-sage"
      >
        {playing ? <Pause className="size-4" strokeWidth={1.75} aria-hidden="true" /> : <Play className="size-4" strokeWidth={1.75} aria-hidden="true" />}
      </button>
    </>
  )
}

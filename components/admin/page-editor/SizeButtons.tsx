import { Minus, Plus, RotateCcw } from 'lucide-react'

import { kindOf, SIZE_LIMITS, SIZE_STEP } from '@/lib/founders-doc'

/** Smaller, bigger, and back to how it was designed. */
export default function SizeButtons({ name, id, size, onSize, dark = false }: { name: string; id: string; size: number; onSize: (id: string, size: number) => void; dark?: boolean }) {
  const [least, most] = SIZE_LIMITS[kindOf(id)]
  const button = `inline-flex size-11 items-center justify-center rounded-full transition-colors disabled:cursor-not-allowed disabled:opacity-35 lg:size-9 ${dark ? 'enabled:hover:bg-cream/15' : 'enabled:hover:bg-sage'}`
  return (
    <div
      role="group"
      aria-label={name}
      // Keeps the cursor in the words being resized
      onMouseDown={(e) => e.preventDefault()}
      className={`flex w-fit max-w-full flex-wrap items-center rounded-full pl-4 font-sans text-sm font-semibold normal-case tracking-normal ${dark ? 'text-cream' : 'border border-forest/25 bg-cream text-forest'}`}
    >
      <span className="mr-1">{name}</span>
      <button type="button" aria-label={`${name}: smaller`} disabled={size <= least} onClick={() => onSize(id, size - SIZE_STEP)} className={button}>
        <Minus className="size-4" strokeWidth={2} aria-hidden="true" />
      </button>
      <span aria-live="polite" className="min-w-11 text-center tabular-nums">{size}%</span>
      <button type="button" aria-label={`${name}: bigger`} disabled={size >= most} onClick={() => onSize(id, size + SIZE_STEP)} className={button}>
        <Plus className="size-4" strokeWidth={2} aria-hidden="true" />
      </button>
      {size !== 100 && (
        <button type="button" aria-label={`${name}: back to 100%`} title="Back to 100%" onClick={() => onSize(id, 100)} className={button}>
          <RotateCcw className="size-4" strokeWidth={1.75} aria-hidden="true" />
        </button>
      )}
    </div>
  )
}

'use client'

import { useEffect, useRef, type CSSProperties, type ReactNode } from 'react'
import { RefreshCw, Search, X } from 'lucide-react'

import { inputClass, rugButtonClass, panelClass, headingClass } from './classes'
import { Cloth, DYE, RUGS, rugInk, type Section } from './cloth'

export {
  inputClass, labelClass, hintClass, buttonClass, primaryClass, dangerClass, rugPrimaryClass, rugButtonClass, panelClass, thClass, tdClass, rowClass, headingClass, linkClass,
} from './classes'

/* ─── Page heading ────────────────────────────────── */

/** The end of the section's rug, laid across the top of the page with its fringe hanging loose. */
export function PageHead({ section, title, children, actions }: { section: Section; title: ReactNode; children?: ReactNode; actions?: ReactNode }) {
  const rug = RUGS[section]
  return (
    <header className="-mx-4 mb-6 sm:-mx-6 lg:-mx-8 lg:mb-8">
      <div className="relative overflow-hidden" style={{ background: rug.ground, color: rugInk(section) }}>
        <div className="cloth-arrive absolute inset-y-0 right-0 hidden w-[38%] md:block">
          <Cloth motif={rug.motif} dyes={rug.dyes} knot={5} />
        </div>
        <div className="cloth-weft absolute inset-0" aria-hidden="true" />
        <div className="relative flex min-h-36 flex-wrap items-end justify-between gap-x-6 gap-y-4 px-4 pb-6 pt-8 sm:px-6 md:min-h-40 md:pr-[calc(38%+1.5rem)] lg:pl-8">
          <div className="min-w-0">
            <h1 className="font-display text-[2.75rem] uppercase leading-none tracking-tight text-balance lg:text-[3.5rem]">{title}</h1>
            {children && <p className="mt-2.5 max-w-[46ch] font-sans text-[15px] leading-snug text-pretty">{children}</p>}
          </div>
          {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
        </div>
        <div className="relative h-4" style={{ background: rug.dyes[0] }}>
          <Cloth motif="seeds" dyes={[rug.ground, rug.ground, rug.dyes[2] === rug.dyes[0] ? rug.dyes[1] : rug.dyes[2]]} knot={2} />
        </div>
      </div>
      <div className="cloth-fringe" aria-hidden="true" />
    </header>
  )
}

export function RefreshButton({ onClick, busy = false, className = rugButtonClass }: { onClick: () => void; busy?: boolean; className?: string }) {
  return (
    <button type="button" onClick={onClick} disabled={busy} className={className}>
      <RefreshCw className={`size-4 ${busy ? 'animate-spin' : ''}`} strokeWidth={1.75} aria-hidden="true" />
      Refresh
    </button>
  )
}

/* ─── Tabs ────────────────────────────────────────── */

export function Tabs<T extends string>({ label, tabs, value, onChange }: { label: string; tabs: readonly { key: T; label: string }[]; value: T; onChange: (key: T) => void }) {
  return (
    <div role="tablist" aria-label={label} className="flex gap-1 overflow-x-auto border-b border-forest/20 [scrollbar-width:none]">
      {tabs.map((t) => (
        <button
          key={t.key}
          type="button"
          role="tab"
          aria-selected={value === t.key}
          onClick={() => onChange(t.key)}
          className={`relative min-h-12 shrink-0 px-4 font-display text-xl uppercase tracking-tight transition-colors -outline-offset-2 ${
            value === t.key ? 'text-forest' : 'text-forest/65 hover:text-forest'
          }`}
        >
          {t.label}
          {value === t.key && <span className="tab-thread absolute inset-x-3 bottom-0 h-1" aria-hidden="true" />}
        </button>
      ))}
    </div>
  )
}

/* ─── Statuses ────────────────────────────────────── */

/** One dye per kind of news, the same on every screen. */
export type Tone = 'waiting' | 'talking' | 'warm' | 'able' | 'done' | 'lost' | 'quiet'

const TONE_DYE: Record<Tone, string> = {
  waiting: DYE.ochre,
  talking: DYE.indigo,
  warm: DYE.terracotta,
  able: DYE.moss,
  done: DYE.forest,
  lost: DYE.maroon,
  quiet: DYE.walnut,
}
const TONE_TAG: Record<Tone, string> = {
  waiting: 'bg-[#c99a3c]/30 text-[#5c420c]',
  talking: 'bg-[#2f3e5c]/14 text-[#2f3e5c]',
  warm: 'bg-[#b5653f]/22 text-[#6f3519]',
  able: 'bg-moss/45 text-forest',
  done: 'bg-forest text-cream',
  lost: 'bg-maroon/12 text-maroon',
  quiet: 'bg-muted-earth/15 text-[#5d4029]',
}

export function StatusTag({ tone, children }: { tone: Tone; children: ReactNode }) {
  return <span className={`inline-flex items-center whitespace-nowrap rounded-full px-3 py-1 font-sans text-[13px] font-semibold ${TONE_TAG[tone]}`}>{children}</span>
}

/**
 * How everything in the list is spread across its statuses: one length of cloth, each status
 * a band as wide as its share. The names underneath filter the list.
 */
export function StatusStrip<T extends string>({ label, options, value, onChange }: {
  label: string
  options: { key: T; label: string; tone: Tone; count: number }[]
  value: T | 'all'
  onChange: (value: T | 'all') => void
}) {
  const total = options.reduce((sum, o) => sum + o.count, 0)
  return (
    <div>
      <div className="flex h-7 gap-0.5 overflow-hidden rounded-sm bg-forest/10" aria-hidden="true">
        {options.filter((o) => o.count > 0).map((o) => (
          <span
            key={o.key}
            title={`${o.label}: ${o.count} of ${total}`}
            className="cloth-band min-w-2 transition-[flex-grow,opacity] duration-500 ease-out"
            style={{ flexGrow: o.count, flexBasis: 0, backgroundColor: TONE_DYE[o.tone], opacity: value === 'all' || value === o.key ? 1 : 0.3 }}
          />
        ))}
      </div>
      <div role="group" aria-label={label} className="mt-3 flex flex-wrap gap-1.5">
        {[{ key: 'all' as const, label: 'All', count: total, tone: null }, ...options].map((o) => {
          const on = value === o.key
          return (
            <button
              key={o.key}
              type="button"
              aria-pressed={on}
              onClick={() => onChange(on ? 'all' : o.key)}
              className={`inline-flex min-h-11 items-center gap-2 rounded-full px-3.5 font-sans text-sm font-semibold transition-colors lg:min-h-10 ${
                on ? 'bg-forest text-cream' : 'text-forest hover:bg-forest/10'
              }`}
            >
              {o.tone && <span className={`size-3 rounded-[2px] ${on ? 'ring-1 ring-cream/70' : ''}`} style={{ background: TONE_DYE[o.tone] }} aria-hidden="true" />}
              {o.label}
              <span className={`tabular-nums ${on ? 'text-sage' : 'font-normal text-forest/75'}`}>{o.count}</span>
            </button>
          )
        })}
      </div>
    </div>
  )
}

/* ─── Lists ───────────────────────────────────────── */

export function SearchField({ value, onChange, placeholder }: { value: string; onChange: (value: string) => void; placeholder: string }) {
  return (
    <label className="relative block flex-1">
      <span className="sr-only">Search</span>
      <Search className="pointer-events-none absolute left-4 top-1/2 size-[18px] -translate-y-1/2 text-forest/75" strokeWidth={1.75} aria-hidden="true" />
      <input type="search" value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder} className={`${inputClass} !bg-cream pl-11`} />
    </label>
  )
}

/** Rows still on the loom. */
export function LoadingRows({ rows = 5, label = 'Loading' }: { rows?: number; label?: string }) {
  return (
    <div role="status" className={`${panelClass} overflow-hidden`}>
      <span className="sr-only">{label}</span>
      {Array.from({ length: rows }, (_, i) => (
        <div key={i} className="flex items-center gap-4 border-t border-forest/10 px-5 py-4 first:border-t-0" aria-hidden="true">
          <span className="cloth-loading size-9 shrink-0" style={{ '--turn': i } as CSSProperties} />
          <span className="cloth-loading h-3.5 rounded-sm" style={{ '--turn': i, width: `${34 - ((i * 7) % 15)}%` } as CSSProperties} />
          <span className="cloth-loading ml-auto h-3.5 w-20 rounded-sm" style={{ '--turn': i } as CSSProperties} />
        </div>
      ))}
    </div>
  )
}

/** A loom warped up and waiting, for lists with nothing in them. */
export function EmptyLoom({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <div className={`${panelClass} overflow-hidden`}>
      <div className="empty-loom relative h-28" aria-hidden="true">
        <svg className="absolute left-[12%] top-[3.1rem] w-20" viewBox="0 0 96 20" fill="none">
          <path d="M0 10C16 1 30 0 48 0s32 1 48 10c-16 9-30 10-48 10S16 19 0 10Z" fill={DYE.walnut} />
          <rect x="28" y="6" width="40" height="8" rx="4" fill={DYE.cream} />
          <path d="M34 6v8m5-8v8m5-8v8m5-8v8m5-8v8m5-8v8" stroke={DYE.maroon} strokeWidth="2.5" />
        </svg>
      </div>
      <div className="px-6 pb-9 pt-6 text-center">
        <p className={headingClass}>{title}</p>
        {children && <p className="mx-auto mt-2 max-w-[48ch] font-sans text-[15px] leading-relaxed text-forest/80 text-pretty">{children}</p>}
      </div>
    </div>
  )
}

export function Notice({ children }: { children: ReactNode }) {
  if (!children) return null
  return (
    <p role="alert" className="rounded-xl border border-maroon/30 bg-cream px-4 py-3 font-sans text-[15px] font-semibold text-maroon">
      {children}
    </p>
  )
}

/* ─── Drawer ──────────────────────────────────────── */

/** Details of one item, sliding in from the right. The browser's own dialog keeps focus inside and closes on Escape. */
export function Drawer({ section, title, sub, onClose, footer, children }: {
  section: Section
  title: ReactNode
  sub?: ReactNode
  onClose: () => void
  footer?: ReactNode
  children: ReactNode
}) {
  const ref = useRef<HTMLDialogElement>(null)
  const rug = RUGS[section]

  useEffect(() => {
    const dialog = ref.current
    if (!dialog) return
    if (!dialog.open) dialog.showModal()
    const previous = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.body.style.overflow = previous
      dialog.close()
    }
  }, [])

  return (
    <dialog
      ref={ref}
      aria-labelledby="drawer-title"
      onCancel={(e) => { e.preventDefault(); onClose() }}
      onClose={() => { if (!ref.current?.open) onClose() }}
      onMouseDown={(e) => { if (e.target === e.currentTarget) onClose() }}
      className="admin-drawer fixed inset-y-0 left-auto right-0 m-0 h-dvh max-h-none w-full max-w-xl bg-wool-white p-0 text-forest shadow-2xl"
    >
      <div className="flex h-full flex-col">
        <div className="relative shrink-0 overflow-hidden" style={{ background: rug.ground, color: rugInk(section) }}>
          <div className="absolute inset-y-0 right-0 hidden w-40 sm:block">
            <Cloth motif={rug.motif} dyes={rug.dyes} knot={5} />
          </div>
          <div className="cloth-weft absolute inset-0" aria-hidden="true" />
          <div className="relative flex min-h-28 flex-col justify-end px-5 pb-5 pr-16 pt-6 sm:px-7 sm:pr-48">
            <h2 id="drawer-title" className="break-words font-display text-[2rem] uppercase leading-none tracking-tight">{title}</h2>
            {sub && <p className="mt-2 font-sans text-[15px] leading-snug">{sub}</p>}
          </div>
          <button type="button" onClick={onClose} aria-label="Close" className="absolute right-3 top-3 flex size-11 items-center justify-center rounded-full bg-cream text-forest transition-colors hover:bg-sage">
            <X className="size-5" strokeWidth={1.75} aria-hidden="true" />
          </button>
        </div>
        <div className="min-h-0 flex-1 divide-y divide-forest/15 overflow-y-auto overscroll-contain px-5 sm:px-7">{children}</div>
        {footer && <div className="shrink-0 border-t border-forest/15 px-5 py-4 sm:px-7">{footer}</div>}
      </div>
    </dialog>
  )
}

/** One titled part of a drawer. */
export function Part({ title, children }: { title?: ReactNode; children: ReactNode }) {
  return (
    <section className="py-5 font-sans text-[15px] leading-relaxed text-forest">
      {title && <h3 className="mb-1.5 text-sm font-semibold text-forest/75">{title}</h3>}
      {children}
    </section>
  )
}


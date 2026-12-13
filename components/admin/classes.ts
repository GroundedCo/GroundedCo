/**
 * Shared class names. Kept out of ui.tsx because that file is 'use client': a server component
 * (the dashboard) importing a string from it gets a reference, not the string, and loses the style.
 */

export const inputClass =
  'block min-h-11 w-full rounded-xl border border-forest/35 bg-transparent px-4 py-2.5 font-sans text-[15px] text-forest caret-forest placeholder:text-forest/65 transition-colors hover:border-forest/60 focus:border-forest disabled:opacity-50'
export const labelClass = 'mb-1.5 block font-sans text-sm font-semibold text-forest'
export const hintClass = 'font-sans text-[13px] leading-relaxed text-forest/75'

const button =
  'inline-flex min-h-11 items-center justify-center gap-2 whitespace-nowrap rounded-full px-5 font-sans text-sm font-semibold transition-colors duration-200 disabled:cursor-not-allowed disabled:opacity-45 lg:min-h-10'
export const buttonClass = `${button} border border-forest/25 text-forest enabled:hover:border-forest enabled:hover:bg-forest enabled:hover:text-cream [a&]:hover:border-forest [a&]:hover:bg-forest [a&]:hover:text-cream`
export const primaryClass = `${button} bg-forest text-cream enabled:hover:bg-sage enabled:hover:text-forest [a&]:hover:bg-sage [a&]:hover:text-forest`
export const dangerClass = `${button} border border-maroon/30 text-maroon enabled:hover:border-maroon enabled:hover:bg-maroon/10`
/** For buttons lying on a section's rug. */
export const rugPrimaryClass = `${button} bg-cream text-forest enabled:hover:bg-sage`
export const rugButtonClass = `${button} border border-current/45 enabled:hover:border-cream enabled:hover:bg-cream enabled:hover:text-forest`

export const panelClass = 'rounded-2xl bg-cream'
export const thClass = 'whitespace-nowrap px-4 py-3 text-left font-sans text-[13px] font-semibold text-forest/75 sm:px-5'
export const tdClass = 'px-4 py-3.5 align-middle font-sans text-sm text-forest sm:px-5'
export const rowClass = 'border-t border-forest/10 transition-colors hover:bg-olive/45'
export const headingClass = 'font-display text-2xl uppercase leading-none tracking-tight text-forest'
export const linkClass = 'font-semibold text-forest underline decoration-forest/35 underline-offset-4 transition-colors hover:decoration-forest'

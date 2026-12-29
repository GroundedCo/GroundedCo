/** Snow over the website, run from /admin/snowfall and kept as JSON in site_pages (slug SNOW_SLUG). */

export const SNOW_SLUG = 'snowfall'

export const AMOUNTS = ['light', 'medium', 'heavy'] as const
export const SPEEDS = ['slow', 'normal', 'fast'] as const
export type Amount = (typeof AMOUNTS)[number]
export type Speed = (typeof SPEEDS)[number]

export interface SnowSettings {
  enabled: boolean
  amount: Amount
  speed: Speed
  /** First and last day, as YYYY-MM-DD in India. Empty for no limit. */
  start: string
  end: string
}

export const DEFAULT_SNOW: SnowSettings = { enabled: false, amount: 'light', speed: 'normal', start: '', end: '' }

const oneOf = <T extends string>(options: readonly T[], value: unknown, or: T) => options.find((o) => o === value) ?? or
const day = (value: unknown) => (typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value) ? value : '')

/** What was saved. Anything missing or damaged falls back to the default, which is off. */
export function readSnow(content: string | null | undefined): SnowSettings {
  try {
    const saved = JSON.parse(content || '{}') ?? {}
    return {
      enabled: saved.enabled === true,
      amount: oneOf(AMOUNTS, saved.amount, DEFAULT_SNOW.amount),
      speed: oneOf(SPEEDS, saved.speed, DEFAULT_SNOW.speed),
      start: day(saved.start),
      end: day(saved.end),
    }
  } catch {
    return DEFAULT_SNOW
  }
}

const indianDay = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata', year: 'numeric', month: '2-digit', day: '2-digit' })
export const todayInIndia = (now = new Date()) => indianDay.format(now)

/** Whether visitors see snow now: switched on, and between the two days, both included. */
export function isSnowing({ enabled, start, end }: SnowSettings, now = new Date()) {
  const today = todayInIndia(now)
  return enabled && (!start || today >= start) && (!end || today <= end)
}

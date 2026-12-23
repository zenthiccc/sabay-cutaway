// Calendar-date helpers. Dates are plain "YYYY-MM-DD" strings so that a due
// date or countdown target never shifts with the device's time zone.

const DAY_MS = 86_400_000

const pad = (n: number) => String(n).padStart(2, '0')

function utcMs(iso: string): number {
  const [y, m, d] = iso.split('-').map(Number)
  return Date.UTC(y, m - 1, d)
}

/** The device's local calendar date. */
export function toISODate(date: Date): string {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`
}

export function todayISO(): string {
  return toISODate(new Date())
}

/** The date `days` after `iso` (before it when negative). */
export function addDays(iso: string, days: number): string {
  const date = new Date(utcMs(iso) + days * DAY_MS)
  return `${date.getUTCFullYear()}-${pad(date.getUTCMonth() + 1)}-${pad(date.getUTCDate())}`
}

/** Whole calendar days from `fromISO` to `targetISO`; negative when past. */
export function daysUntil(targetISO: string, fromISO: string): number {
  return Math.round((utcMs(targetISO) - utcMs(fromISO)) / DAY_MS)
}

export function daysLeftLabel(days: number): string {
  if (days === 0) return 'Today'
  const n = Math.abs(days)
  const unit = n === 1 ? 'day' : 'days'
  return days > 0 ? `${n} ${unit} left` : `${n} ${unit} ago`
}

/** "Nov 24", or "Nov 24, 2027" when the year differs from today's. */
export function formatDate(iso: string, todayIso: string): string {
  const sameYear = iso.slice(0, 4) === todayIso.slice(0, 4)
  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    year: sameYear ? undefined : 'numeric',
    timeZone: 'UTC',
  }).format(new Date(utcMs(iso)))
}

export function formatLongDate(iso: string): string {
  return new Intl.DateTimeFormat('en-US', {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(new Date(utcMs(iso)))
}

export type DueStatus = 'overdue' | 'today' | 'soon' | 'later'

/** `soon` means within the next seven days. */
export function dueStatus(dueISO: string, todayIso: string): DueStatus {
  const days = daysUntil(dueISO, todayIso)
  if (days < 0) return 'overdue'
  if (days === 0) return 'today'
  return days <= 7 ? 'soon' : 'later'
}

/** Counted from the rows themselves, so done can never exceed total. */
export function completion(items: readonly { done: boolean }[]): {
  done: number
  total: number
} {
  return { done: items.filter((item) => item.done).length, total: items.length }
}

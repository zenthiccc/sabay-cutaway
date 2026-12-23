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

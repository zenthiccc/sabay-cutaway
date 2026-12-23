import { addDays, daysUntil, formatDate, toISODate } from '../../lib/dates'
import type { Currency, Reminder, Repeat } from '../../lib/types'

type Repeating = Exclude<Repeat, 'once'>

const pad = (n: number) => String(n).padStart(2, '0')
const iso = (year: number, month: number, day: number) => `${year}-${pad(month)}-${pad(day)}`
const daysInMonth = (year: number, month: number) => new Date(Date.UTC(year, month, 0)).getUTCDate()

/** The k-th occurrence of a schedule that starts on `anchor` (k = 0 is the anchor). */
function occurrence(anchor: string, repeat: Repeating, k: number): string {
  const [year, month, day] = anchor.split('-').map(Number)
  if (repeat === 'weekly') {
    const date = new Date(Date.UTC(year, month - 1, day + 7 * k))
    return iso(date.getUTCFullYear(), date.getUTCMonth() + 1, date.getUTCDate())
  }
  const monthIndex = month - 1 + (repeat === 'monthly' ? k : 12 * k)
  const y = year + Math.floor(monthIndex / 12)
  const m = (monthIndex % 12) + 1
  // A day the month does not have (the 31st, 29 February) falls on its last day.
  return iso(y, m, Math.min(day, daysInMonth(y, m)))
}

/** The first occurrence strictly after `after`. */
export function nextOccurrence(anchor: string, repeat: Repeating, after: string): string {
  if (after < anchor) return anchor

  let k: number
  if (repeat === 'weekly') {
    k = Math.floor(daysUntil(after, anchor) / 7)
  } else {
    const months =
      (Number(after.slice(0, 4)) - Number(anchor.slice(0, 4))) * 12 +
      (Number(after.slice(5, 7)) - Number(anchor.slice(5, 7)))
    k = Math.max(0, Math.floor(months / (repeat === 'monthly' ? 1 : 12)) - 1)
  }
  while (occurrence(anchor, repeat, k) <= after) k++
  return occurrence(anchor, repeat, k)
}

/** Every occurrence from `from` to `to`, both included. */
export function occurrencesBetween(
  anchor: string,
  repeat: Repeating,
  from: string,
  to: string,
): string[] {
  const dates: string[] = []
  let date = nextOccurrence(anchor, repeat, addDays(from, -1))
  while (date <= to) {
    dates.push(date)
    date = nextOccurrence(anchor, repeat, date)
  }
  return dates
}

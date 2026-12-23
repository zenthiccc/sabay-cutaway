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

/**
 * Ticking a reminder off. A one-time reminder is done. A repeating one moves
 * to its next occurrence after today, so ticking a long-overdue reminder
 * catches it up instead of leaving the missed occurrences overdue. A repeating
 * one with no date starts its schedule on the day it is first ticked.
 */
export function tickOff(reminder: Reminder, today: string, now: string): Partial<Reminder> {
  if (reminder.repeat === 'once') return { done_at: now }
  if (reminder.due_date === null) {
    return {
      anchor_date: today,
      due_date: nextOccurrence(today, reminder.repeat, today),
      last_due: null,
      last_done_at: now,
    }
  }
  const after = reminder.due_date > today ? reminder.due_date : today
  return {
    due_date: nextOccurrence(reminder.anchor_date ?? reminder.due_date, reminder.repeat, after),
    last_due: reminder.due_date,
    last_done_at: now,
  }
}

/** Reverses `tickOff`. */
export function undoTick(reminder: Reminder): Partial<Reminder> {
  if (reminder.repeat === 'once') return { done_at: null }
  if (reminder.last_due) return { due_date: reminder.last_due, last_due: null, last_done_at: null }
  // Ticked while it had no date: the tick gave it one, so undoing takes it away.
  if (reminder.last_done_at) return { anchor_date: null, due_date: null, last_done_at: null }
  return {}
}

/**
 * Whether the reminder shows as ticked. A one-time reminder stays ticked. A
 * repeating one shows as ticked for the rest of the day it was ticked on, then
 * comes back as waiting for its next occurrence.
 */
export function isTicked(reminder: Reminder, today: string): boolean {
  if (reminder.repeat === 'once') return reminder.done_at !== null
  return reminder.last_done_at !== null && toISODate(new Date(reminder.last_done_at)) === today
}

/**
 * Sorts soonest first, then by title, with reminders that have no date after
 * the dated ones. One ticked today keeps the place it had before the tick, so
 * the row does not jump away from the pointer and the tick is easy to undo.
 */
export function byDue(today: string): (a: Reminder, b: Reminder) => number {
  const place = (reminder: Reminder) =>
    reminder.repeat !== 'once' && isTicked(reminder, today) ? reminder.last_due : reminder.due_date
  return (a, b) => {
    const [dateA, dateB] = [place(a), place(b)]
    if (dateA === null || dateB === null) {
      if (dateA !== dateB) return dateA === null ? 1 : -1
      return a.title.localeCompare(b.title)
    }
    return dateA.localeCompare(dateB) || a.title.localeCompare(b.title)
  }
}

export const REPEAT_OPTIONS: { value: Repeat; label: string; short: string }[] = [
  { value: 'once', label: 'Does not repeat', short: 'Once' },
  { value: 'weekly', label: 'Every week', short: 'Weekly' },
  { value: 'monthly', label: 'Every month', short: 'Monthly' },
  { value: 'yearly', label: 'Every year', short: 'Yearly' },
]

export const CURRENCY_OPTIONS: { value: Currency; label: string }[] = [
  { value: 'PHP', label: '₱ PHP' },
  { value: 'USD', label: '$ USD' },
]

/** "₱355", "$20", "₱99.50". */
export function formatAmount(amount: number, currency: Currency): string {
  return new Intl.NumberFormat('en-PH', {
    style: 'currency',
    currency,
    currencyDisplay: 'narrowSymbol',
    minimumFractionDigits: Number.isInteger(amount) ? 0 : 2,
    maximumFractionDigits: 2,
  }).format(amount)
}

/** When a waiting reminder falls due, in words. */
export function dueText(due: string, today: string): string {
  const days = daysUntil(due, today)
  const date = formatDate(due, today)
  if (days < 0) return `Due ${date}`
  if (days === 0) return 'Due today'
  if (days === 1) return 'Tomorrow'
  return days <= 30 ? `${date}, in ${days} days` : date
}

// Clock-time helpers. Times are "HH:MM" strings in 24-hour form; the database
// returns "HH:MM:SS", which `toHM` trims.

const DAY_MINUTES = 24 * 60

export const WEEKDAYS = [
  'Sunday',
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday',
] as const

/** Weekday numbers in display order: the week starts on Monday. */
export const WEEK_ORDER = [1, 2, 3, 4, 5, 6, 0] as const

export const toHM = (time: string) => time.slice(0, 5)

/** "HH:MM" for a number of minutes after midnight; 1440 wraps to "00:00". */
export function hmOf(minutes: number): string {
  const inDay = ((minutes % DAY_MINUTES) + DAY_MINUTES) % DAY_MINUTES
  return `${String(Math.floor(inDay / 60)).padStart(2, '0')}:${String(inDay % 60).padStart(2, '0')}`
}

export function minutesOf(time: string): number {
  const [hours, minutes] = time.split(':').map(Number)
  return hours * 60 + minutes
}

function clock(time: string): { text: string; meridiem: 'AM' | 'PM' } {
  const total = minutesOf(time)
  const hours = Math.floor(total / 60)
  const minutes = total % 60
  return {
    text: `${hours % 12 === 0 ? 12 : hours % 12}:${String(minutes).padStart(2, '0')}`,
    meridiem: hours < 12 ? 'AM' : 'PM',
  }
}

/** "4:00 PM". */
export function formatTime(time: string): string {
  const { text, meridiem } = clock(time)
  return `${text} ${meridiem}`
}

/** As short as it can be said: "3 PM", "7:30 PM". */
export function formatTimeShort(time: string): string {
  const { text, meridiem } = clock(time)
  return `${text.endsWith(':00') ? text.slice(0, -3) : text} ${meridiem}`
}

/** "4:00–5:00 PM", "11:30 AM–5:00 PM", or just the start when there is no end. */
export function formatTimeRange(start: string, end: string | null): string {
  if (!end) return formatTime(start)
  const from = clock(start)
  const to = clock(end)
  return from.meridiem === to.meridiem
    ? `${from.text}–${to.text} ${to.meridiem}`
    : `${from.text} ${from.meridiem}–${to.text} ${to.meridiem}`
}

/** Length in minutes. An end earlier than the start means it runs past midnight. */
export function durationMinutes(start: string, end: string): number {
  const length = minutesOf(end) - minutesOf(start)
  return length >= 0 ? length : length + DAY_MINUTES
}

/** "30 min", "1 hr", "5.5 hrs". */
export function formatDuration(minutes: number): string {
  if (minutes < 60) return `${minutes} min`
  const hours = Math.round((minutes / 60) * 100) / 100
  return `${hours} ${hours === 1 ? 'hr' : 'hrs'}`
}

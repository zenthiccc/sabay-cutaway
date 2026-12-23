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

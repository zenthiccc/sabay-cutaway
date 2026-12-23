// Month maths for the calendar. A month is a "YYYY-MM" string.

const pad = (n: number) => String(n).padStart(2, '0')
const iso = (date: Date) =>
  `${date.getUTCFullYear()}-${pad(date.getUTCMonth() + 1)}-${pad(date.getUTCDate())}`

export const monthOf = (date: string) => date.slice(0, 7)

export function addMonths(month: string, count: number): string {
  const [year, number] = month.split('-').map(Number)
  const index = year * 12 + (number - 1) + count
  return `${Math.floor(index / 12)}-${pad((index % 12) + 1)}`
}

/** "November 2026". */
export function monthLabel(month: string): string {
  const [year, number] = month.split('-').map(Number)
  return new Intl.DateTimeFormat('en-US', {
    month: 'long',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(new Date(Date.UTC(year, number - 1, 1)))
}

export interface GridDay {
  date: string
  /** False for the days of the neighbouring months that fill out the first and last week. */
  inMonth: boolean
}

/** The month as whole weeks starting on Sunday. */
export function monthGrid(month: string): GridDay[] {
  const [year, number] = month.split('-').map(Number)
  const leading = new Date(Date.UTC(year, number - 1, 1)).getUTCDay()
  const daysInMonth = new Date(Date.UTC(year, number, 0)).getUTCDate()
  const cells = Math.ceil((leading + daysInMonth) / 7) * 7

  return Array.from({ length: cells }, (_, index) => {
    const date = iso(new Date(Date.UTC(year, number - 1, 1 - leading + index)))
    return { date, inMonth: monthOf(date) === month }
  })
}

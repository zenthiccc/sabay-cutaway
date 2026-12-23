import { minutesOf } from '../../lib/time'
import type { ScheduleBlock } from '../../lib/types'

const DAY_MINUTES = 24 * 60

/**
 * One stretch of a day, in minutes after midnight.
 * - `block`: something planned on this day.
 * - `carried`: the tail of yesterday's block that ran past midnight.
 * - `free`: nothing planned.
 */
export interface Segment {
  kind: 'block' | 'carried' | 'free'
  start: number
  end: number
  block?: ScheduleBlock
}

/**
 * A weekday laid out from midnight to midnight: its blocks in order with the
 * free time between them. Empty when nothing at all is planned for the day.
 */
export function dayTimeline(blocks: readonly ScheduleBlock[], day: number): Segment[] {
  const planned: Segment[] = []

  const yesterday = (day + 6) % 7
  for (const block of blocks) {
    const start = minutesOf(block.start_time)
    const end = block.end_time === null ? null : minutesOf(block.end_time)
    const pastMidnight = end !== null && end < start

    if (block.day_of_week === yesterday && pastMidnight) {
      planned.push({ kind: 'carried', start: 0, end, block })
    }
    if (block.day_of_week === day) {
      // A moment has no length; a block running past midnight stops at midnight here.
      planned.push({ kind: 'block', start, end: end === null ? start : pastMidnight ? DAY_MINUTES : end, block })
    }
  }
  if (planned.length === 0) return []

  planned.sort((a, b) => a.start - b.start || a.end - b.end)

  const timeline: Segment[] = []
  let cursor = 0
  for (const segment of planned) {
    if (segment.start > cursor) timeline.push({ kind: 'free', start: cursor, end: segment.start })
    timeline.push(segment)
    cursor = Math.max(cursor, segment.end)
  }
  if (cursor < DAY_MINUTES) timeline.push({ kind: 'free', start: cursor, end: DAY_MINUTES })
  return timeline
}

/** Total minutes of the day with nothing planned. */
export function freeMinutes(timeline: readonly Segment[]): number {
  return timeline
    .filter((segment) => segment.kind === 'free')
    .reduce((total, segment) => total + segment.end - segment.start, 0)
}

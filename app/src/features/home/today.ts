import { addDays } from '../../lib/dates'
import { formatTimeRange, minutesOf, toHM } from '../../lib/time'
import type { BlockKind, Reminder, ScheduleBlock, Todo, TodoList } from '../../lib/types'
import { byDue, isTicked } from '../reminders/recurrence'
import { dayTimeline, type Segment } from '../schedule/timeline'
import { sortOpen } from '../todos/sort'

/** How far ahead "due soon" looks. */
export const SOON_DAYS = 14

/** One timetable block on a person's day. */
export interface AgendaItem {
  key: string
  title: string
  /** Minutes since midnight. */
  start: number
  end: number | null
  /** "4:00–5:00 PM". */
  time: string
  /** A room or place, when there is one. */
  place: string | null
  kind: BlockKind
}

/** A person's timetable blocks for one weekday, in order of start time. */
export function todayBlocks(
  blocks: readonly ScheduleBlock[],
  ownerId: string,
  weekday: number,
): AgendaItem[] {
  return blocks
    .filter(
      (block) =>
        block.owner_id === ownerId && block.kind !== 'routine' && block.day_of_week === weekday,
    )
    .map((block) => ({
      key: block.id,
      title: block.title,
      start: minutesOf(block.start_time),
      end: block.end_time ? minutesOf(block.end_time) : null,
      time: formatTimeRange(toHM(block.start_time), block.end_time && toHM(block.end_time)),
      place: block.location,
      kind: block.kind,
    }))
    .sort((a, b) => a.start - b.start || a.title.localeCompare(b.title))
}

/** Whether an agenda item is over, happening, or still to come at `minutes` past midnight. */
export function agendaStatus(item: AgendaItem, minutes: number): 'past' | 'now' | 'ahead' {
  // An end before the start means it runs past midnight, so it is not over today.
  const end = item.end === null ? item.start : item.end < item.start ? 24 * 60 : item.end
  if (minutes >= end && minutes > item.start) return 'past'
  return minutes >= item.start ? 'now' : 'ahead'
}

/**
 * Where a person is in their daily routine: the whole day laid out, the stretch
 * they are in now (which may be free time), and the planned blocks still to
 * come today. Empty without a routine for that day.
 */
export function routineNow(
  blocks: readonly ScheduleBlock[],
  ownerId: string,
  weekday: number,
  minutes: number,
): { timeline: Segment[]; current: Segment | null; upcoming: Segment[] } {
  const routine = blocks.filter((block) => block.owner_id === ownerId && block.kind === 'routine')
  const timeline = dayTimeline(routine, weekday)
  return {
    timeline,
    current: timeline.find((segment) => segment.start <= minutes && minutes < segment.end) ?? null,
    upcoming: timeline.filter((segment) => segment.kind === 'block' && segment.start > minutes),
  }
}

/** A person's open to-dos that are overdue or due soon, soonest first. */
export function todosDueSoon(
  todos: readonly Todo[],
  lists: readonly TodoList[],
  ownerId: string,
  today: string,
): Todo[] {
  const listIds = new Set(lists.filter((list) => list.owner_id === ownerId).map((list) => list.id))
  const limit = addDays(today, SOON_DAYS)
  return sortOpen(
    todos.filter(
      (todo) => !todo.done && todo.due_date !== null && todo.due_date <= limit && listIds.has(todo.list_id),
    ),
  )
}

/**
 * A person's reminders that are overdue or due soon, soonest first. One ticked
 * today stays in the list so the tick can be undone. One with no date is never
 * due, so it is left to the To-dos screen.
 */
export function remindersDueSoon(
  reminders: readonly Reminder[],
  ownerId: string,
  today: string,
): Reminder[] {
  const limit = addDays(today, SOON_DAYS)
  return reminders
    .filter((reminder) => {
      if (reminder.owner_id !== ownerId) return false
      const due = reminder.due_date !== null && reminder.due_date <= limit
      if (reminder.repeat === 'once') return reminder.done_at === null && due
      return due || isTicked(reminder, today)
    })
    .sort(byDue(today))
}

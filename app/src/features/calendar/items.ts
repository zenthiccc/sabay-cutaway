import { formatTimeRange, formatTimeShort, minutesOf, toHM } from '../../lib/time'
import type { CalendarEvent, Countdown, Reminder, Todo, TodoList } from '../../lib/types'
import { formatAmount, occurrencesBetween } from '../reminders/recurrence'

export type DayItemKind = 'event' | 'reminder' | 'todo' | 'countdown'

/** One thing shown on a calendar day, whatever table it comes from. */
export interface DayItem {
  key: string
  kind: DayItemKind
  title: string
  /** Null for countdowns, which belong to both people. */
  ownerId: string | null
  done: boolean
  /** A time range for events, an amount for reminders. */
  detail: string | null
  /** The start time said briefly ("3 PM"), for items that have one. */
  time: string | null
  /** Set for events, which are edited from the calendar. */
  event?: CalendarEvent
}

/** What each kind of item is called on screen. */
export const KIND_LABEL: Record<DayItemKind, string> = {
  event: 'Event',
  reminder: 'Reminder',
  todo: 'To-do',
  countdown: 'Countdown',
}

const KIND_ORDER: Record<DayItemKind, number> = { event: 0, reminder: 1, todo: 2, countdown: 3 }

/**
 * Everything that falls between `from` and `to` for the people in `ownerIds`,
 * grouped by date: events, reminder occurrences, to-do due dates and
 * countdown targets.
 */
export function buildDayItems({
  from,
  to,
  ownerIds,
  events,
  reminders,
  todos,
  lists,
  countdowns,
}: {
  from: string
  to: string
  ownerIds: readonly string[]
  events: readonly CalendarEvent[]
  reminders: readonly Reminder[]
  todos: readonly Todo[]
  lists: readonly TodoList[]
  countdowns: readonly Countdown[]
}): Map<string, DayItem[]> {
  const days = new Map<string, DayItem[]>()
  const inRange = (date: string) => date >= from && date <= to
  const add = (date: string, item: DayItem) => {
    const items = days.get(date)
    if (items) items.push(item)
    else days.set(date, [item])
  }

  for (const event of events) {
    if (!ownerIds.includes(event.owner_id) || !inRange(event.date)) continue
    add(event.date, {
      key: `event:${event.id}`,
      kind: 'event',
      title: event.title,
      ownerId: event.owner_id,
      done: false,
      detail: event.start_time
        ? formatTimeRange(toHM(event.start_time), event.end_time && toHM(event.end_time))
        : null,
      time: event.start_time ? formatTimeShort(event.start_time) : null,
      event,
    })
  }

  for (const reminder of reminders) {
    if (!ownerIds.includes(reminder.owner_id)) continue
    const base = {
      kind: 'reminder' as const,
      title: reminder.title,
      ownerId: reminder.owner_id,
      detail:
        reminder.amount !== null && reminder.currency
          ? formatAmount(reminder.amount, reminder.currency)
          : null,
      time: null,
    }
    if (reminder.repeat === 'once') {
      if (reminder.due_date && inRange(reminder.due_date)) {
        add(reminder.due_date, {
          ...base,
          key: `reminder:${reminder.id}`,
          done: reminder.done_at !== null,
        })
      }
      continue
    }
    // The occurrence that was last ticked off, then the ones still to come.
    if (reminder.last_due && inRange(reminder.last_due)) {
      add(reminder.last_due, { ...base, key: `reminder:${reminder.id}:${reminder.last_due}`, done: true })
    }
    // One with no date has no occurrences to show yet.
    if (!reminder.due_date) continue
    const start = reminder.due_date > from ? reminder.due_date : from
    const anchor = reminder.anchor_date ?? reminder.due_date
    for (const date of occurrencesBetween(anchor, reminder.repeat, start, to)) {
      add(date, { ...base, key: `reminder:${reminder.id}:${date}`, done: false })
    }
  }

  const listOwner = new Map(lists.map((list) => [list.id, list.owner_id]))
  for (const todo of todos) {
    const ownerId = listOwner.get(todo.list_id)
    if (!todo.due_date || !ownerId || !ownerIds.includes(ownerId) || !inRange(todo.due_date)) continue
    add(todo.due_date, {
      key: `todo:${todo.id}`,
      kind: 'todo',
      title: todo.title,
      ownerId,
      done: todo.done,
      detail: null,
      time: null,
    })
  }

  for (const countdown of countdowns) {
    if (!inRange(countdown.target_date)) continue
    add(countdown.target_date, {
      key: `countdown:${countdown.id}`,
      kind: 'countdown',
      title: countdown.title,
      ownerId: null,
      done: false,
      detail: null,
      time: null,
    })
  }

  // Events first (all-day, then by start time), then reminders, to-dos, countdowns.
  const startOf = (item: DayItem) =>
    item.event?.start_time ? minutesOf(item.event.start_time) : -1
  for (const items of days.values()) {
    items.sort(
      (a, b) =>
        KIND_ORDER[a.kind] - KIND_ORDER[b.kind] ||
        startOf(a) - startOf(b) ||
        a.title.localeCompare(b.title),
    )
  }
  return days
}

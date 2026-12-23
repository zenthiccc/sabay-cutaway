import { describe, expect, it } from 'vitest'
import type { CalendarEvent, Countdown, Reminder, Todo, TodoList } from '../../lib/types'
import { buildDayItems } from './items'
import { addMonths, monthGrid, monthLabel, monthOf } from './month'

describe('month maths', () => {
  it('steps months across year ends', () => {
    expect(addMonths('2026-11', 1)).toBe('2026-12')
    expect(addMonths('2026-12', 1)).toBe('2027-01')
    expect(addMonths('2027-01', -1)).toBe('2026-12')
    expect(addMonths('2026-11', -14)).toBe('2025-09')
  })

  it('labels a month and reads the month of a date', () => {
    expect(monthLabel('2026-11')).toBe('November 2026')
    expect(monthOf('2026-11-24')).toBe('2026-11')
  })

  it('lays a month out in whole weeks from Sunday', () => {
    // November 2026 starts on a Sunday and has 30 days: five full weeks.
    const november = monthGrid('2026-11')
    expect(november).toHaveLength(35)
    expect(november[0]).toEqual({ date: '2026-11-01', inMonth: true })
    expect(november[29]).toEqual({ date: '2026-11-30', inMonth: true })
    expect(november[34]).toEqual({ date: '2026-12-05', inMonth: false })

    // October 2026 starts on a Thursday.
    const october = monthGrid('2026-10')
    expect(october[0]).toEqual({ date: '2026-09-27', inMonth: false })
    expect(october[4]).toEqual({ date: '2026-10-01', inMonth: true })
    expect(october).toHaveLength(35)
  })
})

const stamps = { created_at: '2026-11-01T00:00:00Z', updated_at: '2026-11-01T00:00:00Z' }

const event = (id: string, date: string, fields: Partial<CalendarEvent> = {}): CalendarEvent => ({
  id,
  owner_id: 'a',
  title: id,
  date,
  start_time: null,
  end_time: null,
  notes: null,
  ...stamps,
  ...fields,
})

const reminder = (id: string, fields: Partial<Reminder>): Reminder => ({
  id,
  owner_id: 'a',
  title: id,
  repeat: 'monthly',
  anchor_date: '2026-11-09',
  due_date: '2026-11-09',
  amount: null,
  currency: null,
  notes: null,
  url: null,
  done_at: null,
  last_due: null,
  last_done_at: null,
  ...stamps,
  ...fields,
})

const lists: TodoList[] = [
  { id: 'list-a', owner_id: 'a', name: 'A', sort_order: 0, created_at: stamps.created_at },
  { id: 'list-b', owner_id: 'b', name: 'B', sort_order: 0, created_at: stamps.created_at },
]

const todo = (id: string, list_id: string, due_date: string | null, done = false): Todo => ({
  id,
  list_id,
  title: id,
  notes: null,
  subject: null,
  due_date,
  done,
  done_at: null,
  links: [],
  sort_order: 0,
  ...stamps,
})

const countdowns: Countdown[] = [
  { id: 'c', title: 'Trip', target_date: '2026-11-24', created_at: stamps.created_at },
]

const november = { from: '2026-11-01', to: '2026-11-30' }
const none = { events: [], reminders: [], todos: [], lists, countdowns: [] }
const titles = (items: { title: string }[] | undefined) => items?.map((item) => item.title)

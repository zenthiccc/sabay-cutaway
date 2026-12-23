import { describe, expect, it } from 'vitest'
import type { Reminder, ScheduleBlock, Todo, TodoList } from '../../lib/types'
import { agendaStatus, remindersDueSoon, routineNow, todayBlocks, todosDueSoon } from './today'

const stamps = { created_at: '2026-11-01T00:00:00Z', updated_at: '2026-11-01T00:00:00Z' }
let nextId = 0
const id = () => String(nextId++)

const block = (fields: Partial<ScheduleBlock>): ScheduleBlock => ({
  id: id(),
  owner_id: 'a',
  kind: 'class',
  day_of_week: 1,
  start_time: '09:00:00',
  end_time: '10:00:00',
  title: 'Block',
  location: null,
  note: null,
  ...stamps,
  ...fields,
})

describe('todayBlocks', () => {
  it('lists the weekday\'s timetable blocks in order of start time', () => {
    const agenda = todayBlocks(
      [
        block({ title: 'Evening', start_time: '19:00:00', end_time: '21:00:00' }),
        block({ title: 'Maths', start_time: '11:00:00', end_time: '13:00:00', location: '310' }),
      ],
      'a',
      1,
    )
    expect(agenda.map((item) => [item.title, item.time, item.place])).toEqual([
      ['Maths', '11:00 AM–1:00 PM', '310'],
      ['Evening', '7:00–9:00 PM', null],
    ])
  })

  it('leaves out routine blocks, other days and other people', () => {
    const agenda = todayBlocks(
      [block({ kind: 'routine' }), block({ day_of_week: 2 }), block({ owner_id: 'b' })],
      'a',
      1,
    )
    expect(agenda).toEqual([])
  })
})

describe('agendaStatus', () => {
  const item = (start: number, end: number | null) => ({
    key: 'k',
    title: 't',
    start,
    end,
    time: '',
    place: null,
    kind: 'class' as const,
  })

  it('tells past, now and ahead apart', () => {
    expect(agendaStatus(item(540, 600), 500)).toBe('ahead')
    expect(agendaStatus(item(540, 600), 540)).toBe('now')
    expect(agendaStatus(item(540, 600), 599)).toBe('now')
    expect(agendaStatus(item(540, 600), 600)).toBe('past')
  })

  it('treats a moment as past once it has gone', () => {
    expect(agendaStatus(item(540, null), 540)).toBe('now')
    expect(agendaStatus(item(540, null), 541)).toBe('past')
  })

  it('keeps a block that runs past midnight going until midnight', () => {
    expect(agendaStatus(item(1380, 60), 1430)).toBe('now')
  })
})

describe('routineNow', () => {
  const routine = [
    block({ kind: 'routine', title: 'Study', start_time: '09:00:00', end_time: '12:00:00' }),
    block({ kind: 'routine', title: 'Lunch', start_time: '13:00:00', end_time: '14:00:00' }),
  ]

  it('names the block in progress and the ones still to come', () => {
    const { current, upcoming } = routineNow(routine, 'a', 1, 600)
    expect([current?.kind, current?.block?.title]).toEqual(['block', 'Study'])
    expect(upcoming.map((segment) => segment.block?.title)).toEqual(['Lunch'])
  })

  it('reports free time between blocks, and nothing to come after the last block', () => {
    expect(routineNow(routine, 'a', 1, 750).current?.kind).toBe('free')
    expect(routineNow(routine, 'a', 1, 750).upcoming).toHaveLength(1)
    expect(routineNow(routine, 'a', 1, 900).upcoming).toEqual([])
  })

  it('is empty for a day or a person with no routine', () => {
    expect(routineNow(routine, 'a', 3, 600)).toEqual({ timeline: [], current: null, upcoming: [] })
    expect(routineNow(routine, 'b', 1, 600)).toEqual({ timeline: [], current: null, upcoming: [] })
  })
})

const lists: TodoList[] = [
  { id: 'la', owner_id: 'a', name: 'A', sort_order: 0, created_at: stamps.created_at },
  { id: 'lb', owner_id: 'b', name: 'B', sort_order: 0, created_at: stamps.created_at },
]
const todo = (title: string, fields: Partial<Todo>): Todo => ({
  id: id(),
  list_id: 'la',
  title,
  notes: null,
  subject: null,
  due_date: null,
  done: false,
  done_at: null,
  links: [],
  sort_order: 0,
  ...stamps,
  ...fields,
})

describe('todosDueSoon', () => {
  it('keeps open to-dos that are overdue or due within two weeks, soonest first', () => {
    const due = todosDueSoon(
      [
        todo('Next week', { due_date: '2026-11-22' }),
        todo('Overdue', { due_date: '2026-11-01' }),
        todo('Last day', { due_date: '2026-11-29' }),
        todo('Too far', { due_date: '2026-11-30' }),
        todo('Done', { due_date: '2026-11-16', done: true }),
        todo('Undated', {}),
        todo('Theirs', { due_date: '2026-11-16', list_id: 'lb' }),
      ],
      lists,
      'a',
      '2026-11-15',
    )
    expect(due.map((item) => item.title)).toEqual(['Overdue', 'Next week', 'Last day'])
  })
})

const reminder = (title: string, fields: Partial<Reminder>): Reminder => ({
  id: id(),
  owner_id: 'a',
  title,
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

describe('remindersDueSoon', () => {
  it('keeps overdue and upcoming reminders and one ticked today, in place', () => {
    const tickedAt = new Date(2026, 10, 15, 12).toISOString()
    const due = remindersDueSoon(
      [
        reminder('Upcoming', { due_date: '2026-11-20' }),
        reminder('Overdue', { due_date: '2026-11-09' }),
        reminder('Far', { due_date: '2026-12-25' }),
        reminder('Ticked today', { due_date: '2026-12-09', last_due: '2026-11-09', last_done_at: tickedAt }),
        reminder('Done once', { repeat: 'once', due_date: '2026-11-10', done_at: tickedAt }),
        reminder('Theirs', { owner_id: 'b' }),
        reminder('Undated', { anchor_date: null, due_date: null }),
        reminder('Undated once', { repeat: 'once', anchor_date: null, due_date: null }),
      ],
      'a',
      '2026-11-15',
    )
    // The one ticked today sits where it was before the tick (it was due on the 9th).
    expect(due.map((item) => item.title)).toEqual(['Overdue', 'Ticked today', 'Upcoming'])
  })
})

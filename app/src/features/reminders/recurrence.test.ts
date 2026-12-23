import { describe, expect, it } from 'vitest'
import type { Reminder } from '../../lib/types'
import {
  byDue,
  dueText,
  formatAmount,
  isTicked,
  nextOccurrence,
  occurrencesBetween,
  tickOff,
  undoTick,
} from './recurrence'

function reminder(fields: Partial<Reminder> = {}): Reminder {
  return {
    id: 'r',
    owner_id: 'a',
    title: 'Reminder',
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
    created_at: '2026-11-01T00:00:00Z',
    updated_at: '2026-11-01T00:00:00Z',
    ...fields,
  }
}

describe('nextOccurrence', () => {
  it('steps weekly from the anchor', () => {
    expect(nextOccurrence('2026-11-09', 'weekly', '2026-11-09')).toBe('2026-11-16')
    expect(nextOccurrence('2026-11-09', 'weekly', '2026-11-15')).toBe('2026-11-16')
    expect(nextOccurrence('2026-11-09', 'weekly', '2026-12-31')).toBe('2027-01-04')
  })

  it('steps monthly and across a year end', () => {
    expect(nextOccurrence('2026-11-09', 'monthly', '2026-11-15')).toBe('2026-12-09')
    expect(nextOccurrence('2026-11-09', 'monthly', '2026-12-09')).toBe('2027-01-09')
  })

  it('keeps the 31st after a short month pulls it back', () => {
    expect(nextOccurrence('2027-01-31', 'monthly', '2027-01-31')).toBe('2027-02-28')
    expect(nextOccurrence('2027-01-31', 'monthly', '2027-02-28')).toBe('2027-03-31')
    expect(nextOccurrence('2027-01-31', 'monthly', '2027-03-31')).toBe('2027-04-30')
  })

  it('steps yearly, and 29 February falls on the 28th outside leap years', () => {
    expect(nextOccurrence('2026-07-18', 'yearly', '2026-11-15')).toBe('2027-07-18')
    expect(nextOccurrence('2028-02-29', 'yearly', '2028-02-29')).toBe('2029-02-28')
    expect(nextOccurrence('2028-02-29', 'yearly', '2031-03-01')).toBe('2032-02-29')
  })

  it('returns the anchor itself when it is still ahead', () => {
    expect(nextOccurrence('2026-12-01', 'monthly', '2026-11-15')).toBe('2026-12-01')
  })
})

describe('occurrencesBetween', () => {
  it('lists every occurrence in a month, ends included', () => {
    expect(occurrencesBetween('2026-11-02', 'weekly', '2026-11-01', '2026-11-30')).toEqual([
      '2026-11-02',
      '2026-11-09',
      '2026-11-16',
      '2026-11-23',
      '2026-11-30',
    ])
    expect(occurrencesBetween('2026-01-31', 'monthly', '2026-02-01', '2026-02-28')).toEqual([
      '2026-02-28',
    ])
  })

  it('is empty before the schedule starts or when nothing falls in range', () => {
    expect(occurrencesBetween('2026-12-09', 'monthly', '2026-11-01', '2026-11-30')).toEqual([])
    expect(occurrencesBetween('2026-07-18', 'yearly', '2026-11-01', '2026-11-30')).toEqual([])
  })
})

describe('tickOff and undoTick', () => {
  const now = '2026-11-15T04:00:00Z'

  it('moves an overdue repeating reminder to its next occurrence after today', () => {
    const overdue = reminder({ due_date: '2026-11-09' })
    expect(tickOff(overdue, '2026-11-15', now)).toEqual({
      due_date: '2026-12-09',
      last_due: '2026-11-09',
      last_done_at: now,
    })
  })

  it('catches up a reminder that missed several occurrences', () => {
    const stale = reminder({ anchor_date: '2026-08-09', due_date: '2026-09-09' })
    expect(tickOff(stale, '2026-11-15', now).due_date).toBe('2026-12-09')
  })

  it('moves a reminder ticked early past the occurrence it was ticked for', () => {
    const early = reminder({ due_date: '2026-11-20', anchor_date: '2026-11-20' })
    expect(tickOff(early, '2026-11-15', now).due_date).toBe('2026-12-20')
  })

  it('undoes a tick exactly', () => {
    const before = reminder({ due_date: '2026-11-09' })
    const ticked = { ...before, ...tickOff(before, '2026-11-15', now) }
    expect({ ...ticked, ...undoTick(ticked) }).toEqual(before)
  })

  it('marks a one-time reminder done and back', () => {
    const once = reminder({ repeat: 'once' })
    expect(tickOff(once, '2026-11-15', now)).toEqual({ done_at: now })
    expect(undoTick({ ...once, done_at: now })).toEqual({ done_at: null })
  })

  it('marks a one-time reminder with no date done and back', () => {
    const once = reminder({ repeat: 'once', anchor_date: null, due_date: null })
    expect(tickOff(once, '2026-11-15', now)).toEqual({ done_at: now })
    expect(undoTick({ ...once, done_at: now })).toEqual({ done_at: null })
  })

  it('starts a repeating reminder with no date on the day it is first ticked', () => {
    const undated = reminder({ anchor_date: null, due_date: null })
    expect(tickOff(undated, '2026-11-15', now)).toEqual({
      anchor_date: '2026-11-15',
      due_date: '2026-12-15',
      last_due: null,
      last_done_at: now,
    })
  })

  it('undoes the first tick of a reminder with no date back to no date', () => {
    const before = reminder({ repeat: 'weekly', anchor_date: null, due_date: null })
    const ticked = { ...before, ...tickOff(before, '2026-11-15', now) }
    expect(ticked.due_date).toBe('2026-11-22')
    expect({ ...ticked, ...undoTick(ticked) }).toEqual(before)
  })
})

describe('byDue', () => {
  it('sorts by date, then title, with undated reminders last', () => {
    const sorted = [
      reminder({ title: 'B undated', anchor_date: null, due_date: null }),
      reminder({ title: 'Later', due_date: '2026-12-01' }),
      reminder({ title: 'A undated', anchor_date: null, due_date: null }),
      reminder({ title: 'Sooner', due_date: '2026-11-09' }),
    ].sort(byDue('2026-11-15'))
    expect(sorted.map((item) => item.title)).toEqual(['Sooner', 'Later', 'A undated', 'B undated'])
  })

  it('keeps a reminder ticked today where it was before the tick', () => {
    const tickedAt = new Date(2026, 10, 15, 12).toISOString()
    const reminders = [
      reminder({ title: 'First', due_date: '2026-11-19' }),
      // Was due on the 20th; the tick moved it to December.
      reminder({ title: 'Ticked', due_date: '2026-12-20', last_due: '2026-11-20', last_done_at: tickedAt }),
      reminder({ title: 'Last', due_date: '2026-11-22' }),
      // Had no date before its first tick, so it stays with the undated ones.
      reminder({ title: 'Started', anchor_date: '2026-11-15', due_date: '2026-12-15', last_done_at: tickedAt }),
    ]
    const titles = (today: string) => [...reminders].sort(byDue(today)).map((item) => item.title)
    expect(titles('2026-11-15')).toEqual(['First', 'Ticked', 'Last', 'Started'])
    // The day after, it takes its new place.
    expect(titles('2026-11-16')).toEqual(['First', 'Last', 'Started', 'Ticked'])
  })
})

describe('isTicked', () => {
  it('shows a repeating reminder as ticked only on the day it was ticked', () => {
    // Midday local time, so the local calendar date is the same in any zone.
    const tickedAt = new Date(2026, 10, 15, 12).toISOString()
    const ticked = reminder({ due_date: '2026-12-09', last_due: '2026-11-09', last_done_at: tickedAt })
    expect(isTicked(ticked, '2026-11-15')).toBe(true)
    expect(isTicked(ticked, '2026-11-16')).toBe(false)
    expect(isTicked(reminder(), '2026-11-15')).toBe(false)
  })

  it('shows a reminder that had no date as ticked on the day of its first tick', () => {
    const tickedAt = new Date(2026, 10, 15, 12).toISOString()
    const started = reminder({ anchor_date: '2026-11-15', due_date: '2026-12-15', last_done_at: tickedAt })
    expect(isTicked(started, '2026-11-15')).toBe(true)
    expect(isTicked(started, '2026-11-16')).toBe(false)
  })

  it('keeps a one-time reminder ticked', () => {
    const once = reminder({ repeat: 'once', done_at: '2026-11-01T00:00:00Z' })
    expect(isTicked(once, '2026-12-25')).toBe(true)
  })
})

describe('formatting', () => {
  it('formats amounts without needless decimals', () => {
    expect(formatAmount(355, 'PHP')).toBe('₱355')
    expect(formatAmount(20, 'USD')).toBe('$20')
    expect(formatAmount(99.5, 'PHP')).toBe('₱99.50')
    expect(formatAmount(1250, 'PHP')).toBe('₱1,250')
  })

  it('describes when a reminder is due', () => {
    expect(dueText('2026-11-09', '2026-11-15')).toBe('Due Nov 9')
    expect(dueText('2026-11-15', '2026-11-15')).toBe('Due today')
    expect(dueText('2026-11-16', '2026-11-15')).toBe('Tomorrow')
    expect(dueText('2026-11-19', '2026-11-15')).toBe('Nov 19, in 4 days')
    expect(dueText('2027-07-18', '2026-11-15')).toBe('Jul 18, 2027')
  })
})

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

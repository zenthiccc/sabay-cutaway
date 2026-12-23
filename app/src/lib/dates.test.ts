import { describe, expect, it } from 'vitest'
import {
  addDays,
  completion,
  daysLeftLabel,
  daysUntil,
  dueStatus,
  formatDate,
  toISODate,
} from './dates'

describe('daysUntil', () => {
  it('counts whole calendar days', () => {
    expect(daysUntil('2026-11-24', '2026-11-15')).toBe(9)
    expect(daysUntil('2027-05-15', '2026-11-15')).toBe(181)
    expect(daysUntil('2030-07-18', '2026-11-15')).toBe(1341)
  })

  it('is zero today and negative in the past', () => {
    expect(daysUntil('2026-11-15', '2026-11-15')).toBe(0)
    expect(daysUntil('2026-11-10', '2026-11-15')).toBe(-5)
  })

  it('handles leap days and year boundaries', () => {
    expect(daysUntil('2028-03-01', '2028-02-28')).toBe(2)
    expect(daysUntil('2027-01-01', '2026-12-31')).toBe(1)
  })
})

describe('addDays', () => {
  it('moves across month and year ends in both directions', () => {
    expect(addDays('2026-11-30', 1)).toBe('2026-12-01')
    expect(addDays('2027-01-01', -1)).toBe('2026-12-31')
    expect(addDays('2028-02-28', 2)).toBe('2028-03-01')
  })
})

describe('daysLeftLabel', () => {
  it('pluralises and handles today and the past', () => {
    expect(daysLeftLabel(9)).toBe('9 days left')
    expect(daysLeftLabel(1)).toBe('1 day left')
    expect(daysLeftLabel(0)).toBe('Today')
    expect(daysLeftLabel(-1)).toBe('1 day ago')
    expect(daysLeftLabel(-12)).toBe('12 days ago')
  })
})

describe('toISODate', () => {
  it('uses the local calendar date', () => {
    expect(toISODate(new Date(2026, 10, 5, 23, 59))).toBe('2026-11-05')
    expect(toISODate(new Date(2026, 0, 1, 0, 0))).toBe('2026-01-01')
  })
})

describe('formatDate', () => {
  it('omits the year only when it matches today', () => {
    expect(formatDate('2026-11-24', '2026-11-15')).toBe('Nov 24')
    expect(formatDate('2027-05-15', '2026-11-15')).toBe('May 15, 2027')
  })
})

describe('dueStatus', () => {
  it('classifies relative to today', () => {
    expect(dueStatus('2026-11-14', '2026-11-15')).toBe('overdue')
    expect(dueStatus('2026-11-15', '2026-11-15')).toBe('today')
    expect(dueStatus('2026-11-22', '2026-11-15')).toBe('soon')
    expect(dueStatus('2026-11-23', '2026-11-15')).toBe('later')
  })
})

describe('completion', () => {
  it('counts from the rows, so done never exceeds total', () => {
    const rows = [{ done: true }, { done: false }, { done: true }]
    expect(completion(rows)).toEqual({ done: 2, total: 3 })
    expect(completion([])).toEqual({ done: 0, total: 0 })
  })
})

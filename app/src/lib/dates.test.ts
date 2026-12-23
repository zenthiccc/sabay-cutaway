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

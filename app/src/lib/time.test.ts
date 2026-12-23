import { describe, expect, it } from 'vitest'
import {
  durationMinutes,
  formatDuration,
  formatTime,
  formatTimeRange,
  formatTimeShort,
  hmOf,
  minutesOf,
  toHM,
} from './time'

describe('time', () => {
  it('trims database times and converts to minutes', () => {
    expect(toHM('16:00:00')).toBe('16:00')
    expect(minutesOf('16:30')).toBe(990)
    expect(minutesOf('00:05:00')).toBe(5)
  })

  it('turns minutes after midnight back into a time', () => {
    expect(hmOf(0)).toBe('00:00')
    expect(hmOf(570)).toBe('09:30')
    expect(hmOf(1440)).toBe('00:00')
  })

  it('formats a time as briefly as possible', () => {
    expect(formatTimeShort('15:00')).toBe('3 PM')
    expect(formatTimeShort('19:30:00')).toBe('7:30 PM')
    expect(formatTimeShort('00:00')).toBe('12 AM')
  })

  it('formats a clock time in 12-hour form', () => {
    expect(formatTime('00:00')).toBe('12:00 AM')
    expect(formatTime('05:00')).toBe('5:00 AM')
    expect(formatTime('12:00')).toBe('12:00 PM')
    expect(formatTime('23:30:00')).toBe('11:30 PM')
  })

  it('formats a range, naming the half of the day once when it is shared', () => {
    expect(formatTimeRange('16:00', '17:00')).toBe('4:00–5:00 PM')
    expect(formatTimeRange('11:30', '17:00')).toBe('11:30 AM–5:00 PM')
    expect(formatTimeRange('23:00', '01:00')).toBe('11:00 PM–1:00 AM')
    expect(formatTimeRange('05:00', null)).toBe('5:00 AM')
  })

  it('measures length, including past midnight', () => {
    expect(durationMinutes('11:30', '17:00')).toBe(330)
    expect(durationMinutes('23:00', '01:00')).toBe(120)
    expect(durationMinutes('09:00', '09:00')).toBe(0)
  })

  it('formats a length', () => {
    expect(formatDuration(30)).toBe('30 min')
    expect(formatDuration(60)).toBe('1 hr')
    expect(formatDuration(330)).toBe('5.5 hrs')
    expect(formatDuration(180)).toBe('3 hrs')
  })
})

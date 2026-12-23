// @ts-check
import { describe, expect, it } from 'vitest'
import { buildMessage, formatTime, isSendTime, localNow } from './digest.js'

describe('localNow', () => {
  it('gives the date and hour in the device time zone', () => {
    const now = new Date('2026-11-16T00:30:00Z')
    expect(localNow('Asia/Manila', now)).toEqual({ date: '2026-11-16', hour: 8 })
    expect(localNow('America/New_York', now)).toEqual({ date: '2026-11-15', hour: 19 })
  })

  it('reads an unknown time zone as UTC', () => {
    expect(localNow('Not/AZone', new Date('2026-11-16T09:00:00Z'))).toEqual({ date: '2026-11-16', hour: 9 })
  })
})

describe('isSendTime', () => {
  it('sends from 8 AM until 11 AM, once a day', () => {
    expect(isSendTime({ date: '2026-11-16', hour: 7 }, null)).toBe(false)
    expect(isSendTime({ date: '2026-11-16', hour: 8 }, null)).toBe(true)
    expect(isSendTime({ date: '2026-11-16', hour: 11 }, '2026-11-15')).toBe(true)
    expect(isSendTime({ date: '2026-11-16', hour: 12 }, '2026-11-15')).toBe(false)
  })

  it('does not send twice on the same day', () => {
    expect(isSendTime({ date: '2026-11-16', hour: 9 }, '2026-11-16')).toBe(false)
  })
})

describe('formatTime', () => {
  it('uses 12-hour times', () => {
    expect(formatTime('00:05:00')).toBe('12:05 AM')
    expect(formatTime('09:30')).toBe('9:30 AM')
    expect(formatTime('12:00:00')).toBe('12:00 PM')
    expect(formatTime('14:15:00')).toBe('2:15 PM')
  })
})

describe('buildMessage', () => {
  const date = '2026-11-16'

  it('is null when nothing is due', () => {
    expect(buildMessage([], date)).toBeNull()
  })

  it('names one thing and opens its screen', () => {
    expect(buildMessage([{ kind: 'todo', title: 'Task A' }], date)).toEqual({
      title: 'Task A',
      body: 'To-do due today',
      tag: 'due-2026-11-16',
      url: '/todos',
    })
    expect(buildMessage([{ kind: 'event', title: 'Event A', time: '14:00:00' }], date)).toMatchObject({
      body: 'Event today at 2:00 PM',
      url: '/calendar?date=2026-11-16',
    })
    expect(buildMessage([{ kind: 'countdown', title: 'Day A' }], date)).toMatchObject({
      body: 'Countdown: today is the day',
      url: '/countdowns',
    })
  })

  it('lists several things, events first in time order, and opens Home', () => {
    const message = buildMessage(
      [
        { kind: 'todo', title: 'Task A' },
        { kind: 'event', title: 'Late event', time: '18:00:00' },
        { kind: 'reminder', title: 'Reminder A' },
        { kind: 'event', title: 'Early event', time: '09:00:00' },
      ],
      date,
    )
    expect(message).toEqual({
      title: '4 things today',
      body: '9:00 AM Early event\n6:00 PM Late event\nReminder A\nTask A',
      tag: 'due-2026-11-16',
      url: '/',
    })
  })

  it('names four and counts the rest', () => {
    const items = ['A', 'B', 'C', 'D', 'E', 'F'].map((title) => ({ kind: /** @type {const} */ ('todo'), title }))
    expect(buildMessage(items, date)?.body).toBe('A\nB\nC\nD\nand 2 more')
  })
})

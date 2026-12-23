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

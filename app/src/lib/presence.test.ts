import { describe, expect, it } from 'vitest'
import { presenceOf } from './presence'

describe('presenceOf', () => {
  it('is empty when nobody is on the channel', () => {
    expect(presenceOf({})).toEqual({})
  })

  it('is active while the tracker is on screen on any of their devices', () => {
    expect(presenceOf({ a: [{ active: false }, { active: true }] })).toEqual({ a: 'active' })
  })

  it('is away while the tracker is open only in the background', () => {
    expect(presenceOf({ a: [{ active: false }, { active: false }] })).toEqual({ a: 'away' })
  })

  it('leaves out a person whose last device has gone', () => {
    expect(presenceOf({ a: [{ active: true }], b: [] })).toEqual({ a: 'active' })
  })
})

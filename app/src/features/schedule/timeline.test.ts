import { describe, expect, it } from 'vitest'
import type { ScheduleBlock } from '../../lib/types'
import { dayTimeline, freeMinutes } from './timeline'

let nextId = 0
const block = (day: number, start: string, end: string | null, title = 'Block'): ScheduleBlock => ({
  id: String(nextId++),
  owner_id: 'a',
  kind: 'routine',
  day_of_week: day,
  start_time: start,
  end_time: end,
  title,
  location: null,
  note: null,
  created_at: '2026-11-01T00:00:00Z',
  updated_at: '2026-11-01T00:00:00Z',
})

const shape = (blocks: ScheduleBlock[], day: number) =>
  dayTimeline(blocks, day).map((segment) => [segment.kind, segment.start, segment.end])

describe('dayTimeline', () => {
  it('fills the whole day, with free time before, between and after blocks', () => {
    expect(shape([block(1, '09:00', '10:00'), block(1, '13:00:00', '14:30:00')], 1)).toEqual([
      ['free', 0, 540],
      ['block', 540, 600],
      ['free', 600, 780],
      ['block', 780, 870],
      ['free', 870, 1440],
    ])
  })

  it('has no gap between blocks that touch', () => {
    expect(shape([block(1, '00:00', '12:00'), block(1, '12:00', '00:00')], 1)).toEqual([
      ['block', 0, 720],
      ['block', 720, 1440],
    ])
  })

  it('stops a block that runs past midnight at midnight, and carries its tail to the next day', () => {
    const blocks = [block(1, '23:00', '01:00', 'Late'), block(2, '01:00', '06:00', 'Sleep')]
    expect(shape(blocks, 1)).toEqual([
      ['free', 0, 1380],
      ['block', 1380, 1440],
    ])
    expect(shape(blocks, 2)).toEqual([
      ['carried', 0, 60],
      ['block', 60, 360],
      ['free', 360, 1440],
    ])
  })

  it('carries from Saturday into Sunday', () => {
    expect(shape([block(6, '22:00', '02:00')], 0)).toEqual([
      ['carried', 0, 120],
      ['free', 120, 1440],
    ])
  })

  it('lists a moment in order without it taking up time', () => {
    expect(shape([block(1, '05:00', null, 'Wake up'), block(1, '05:00', '10:30')], 1)).toEqual([
      ['free', 0, 300],
      ['block', 300, 300],
      ['block', 300, 630],
      ['free', 630, 1440],
    ])
  })

  it('does not count overlapping blocks as free time', () => {
    expect(shape([block(1, '09:00', '12:00'), block(1, '10:00', '11:00')], 1)).toEqual([
      ['free', 0, 540],
      ['block', 540, 720],
      ['block', 600, 660],
      ['free', 720, 1440],
    ])
  })

  it('is empty when nothing is planned', () => {
    expect(dayTimeline([block(1, '09:00', '10:00')], 3)).toEqual([])
  })
})

describe('freeMinutes', () => {
  it('adds up the free stretches', () => {
    const timeline = dayTimeline([block(1, '09:00', '10:00'), block(1, '13:00', '14:30')], 1)
    expect(freeMinutes(timeline)).toBe(1440 - 60 - 90)
  })
})

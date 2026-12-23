import { describe, expect, it } from 'vitest'
import type { Todo } from '../../lib/types'
import { formatLinks, linkLabel, parseLinks } from './links'
import { sortDone, sortOpen } from './sort'

function todo(id: string, fields: Partial<Todo> = {}): Todo {
  return {
    id,
    list_id: 'list',
    title: id,
    notes: null,
    subject: null,
    due_date: null,
    done: false,
    done_at: null,
    links: [],
    sort_order: 0,
    created_at: '2026-11-01T00:00:00Z',
    updated_at: '2026-11-01T00:00:00Z',
    ...fields,
  }
}

const ids = (todos: Todo[]) => todos.map((item) => item.id)

describe('sortOpen', () => {
  it('puts the earliest due date first and undated tasks last', () => {
    const sorted = sortOpen([
      todo('undated'),
      todo('later', { due_date: '2026-12-01' }),
      todo('sooner', { due_date: '2026-11-20' }),
    ])
    expect(ids(sorted)).toEqual(['sooner', 'later', 'undated'])
  })

  it('lists undated tasks newest first, across timestamp formats', () => {
    const sorted = sortOpen([
      todo('old', { created_at: '2026-11-01T08:00:00.123456+00:00' }),
      todo('new', { created_at: '2026-11-02T08:00:00.000Z' }),
    ])
    expect(ids(sorted)).toEqual(['new', 'old'])
  })
})

describe('sortDone', () => {
  it('puts the most recently completed first, then the latest due date', () => {
    const sorted = sortDone([
      todo('imported-early', { done: true, due_date: '2026-07-13' }),
      todo('imported-late', { done: true, due_date: '2026-10-21' }),
      todo('just-done', { done: true, done_at: '2026-11-15T09:00:00Z' }),
    ])
    expect(ids(sorted)).toEqual(['just-done', 'imported-late', 'imported-early'])
  })
})

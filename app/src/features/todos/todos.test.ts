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

describe('links', () => {
  it('reads one link per line with an optional label', () => {
    const { links, invalid } = parseLinks(
      'Call link https://call.example/j/1\n\nhttps://docs.example/a\nexample.com/page',
    )
    expect(invalid).toEqual([])
    expect(links).toEqual([
      { url: 'https://call.example/j/1', label: 'Call link' },
      { url: 'https://docs.example/a' },
      { url: 'https://example.com/page' },
    ])
  })

  it('rejects lines that are not web addresses', () => {
    const { links, invalid } = parseLinks('javascript:alert(1)\njust some words\nhttps://ok.example')
    expect(links).toEqual([{ url: 'https://ok.example' }])
    expect(invalid).toEqual(['javascript:alert(1)', 'just some words'])
  })

  it('round-trips through the editor text', () => {
    const links = [{ url: 'https://a.example/x', label: 'Survey' }, { url: 'https://b.example' }]
    expect(parseLinks(formatLinks(links)).links).toEqual(links)
  })

  it('labels a link by its site name when it has no label', () => {
    expect(linkLabel({ url: 'https://www.docs.example/d/1' })).toBe('docs.example')
    expect(linkLabel({ url: 'https://x.example', label: 'Notes' })).toBe('Notes')
  })
})

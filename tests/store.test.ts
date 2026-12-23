import { describe, expect, it } from 'vitest'
import { partFromHash } from '../src/page/store'

describe('the address of a part', () => {
  it('names a part, also when it is encoded', () => {
    expect(partFromHash('#/part/ListCard')).toBe('ListCard')
    expect(partFromHash('#/part/sql%3Ais_member')).toBe('sql:is_member')
  })
  it('is nothing when it is unknown, missing or cannot be read', () => {
    for (const hash of ['', '#/part/', '#/part/NoSuchPart', '#/part/%', '#/part/%E0%A4%A']) expect(partFromHash(hash), hash).toBeNull()
  })
})

import { describe, expect, it } from 'vitest'
import { partFromHash } from '../src/page/store'

describe('the address of a part', () => {
  it('names a part, also when it is encoded', () => {
    expect(partFromHash('#/part/ListCard')).toBe('ListCard')
    expect(partFromHash('#/part/sql%3Ais_member')).toBe('sql:is_member')
  })
})

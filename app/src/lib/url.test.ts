import { describe, expect, it } from 'vitest'
import { shortUrl, splitLinks, toHttpUrl } from './url'

describe('splitLinks', () => {
  it('finds addresses among plain text, in order', () => {
    expect(splitLinks('Based on https://docs.example.com/d/1 for now')).toEqual([
      { text: 'Based on ' },
      { text: 'https://docs.example.com/d/1', url: 'https://docs.example.com/d/1' },
      { text: ' for now' },
    ])
  })

  it('leaves sentence punctuation outside the address', () => {
    expect(splitLinks('See https://a.example/x?y=1. Then (https://b.example).')).toEqual([
      { text: 'See ' },
      { text: 'https://a.example/x?y=1', url: 'https://a.example/x?y=1' },
      { text: '. Then (' },
      { text: 'https://b.example', url: 'https://b.example' },
      { text: ').' },
    ])
  })

  it('returns plain text unchanged and keeps line breaks', () => {
    expect(splitLinks('no links\nhere')).toEqual([{ text: 'no links\nhere' }])
    expect(splitLinks('')).toEqual([])
  })
})

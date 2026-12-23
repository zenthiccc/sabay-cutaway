import { existsSync, readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { componentsReaching, partOf, parts, stats, tables } from '../src/page/atlas'
import { CABLES, NODES, NOTES, PLAIN, STEPS } from '../src/page/content'

const PRIVATE = 'archive/private-names.txt'
const source = (id: string) => { const p = partOf(id)!; return readFileSync(p.file, 'utf8').split('\n').slice(p.start - 1, p.end).join('\n') }

describe('what the cutaway says is true of the code', () => {
  it('explains only parts that exist', () => { expect(Object.keys(PLAIN).filter((id) => !partOf(id))).toEqual([]) })
  it('pins every note to a line that is there', () => {
    for (const [id, notes] of Object.entries(NOTES)) for (const n of notes) expect(source(id).split('\n').some((l) => l.includes(n.at)), `${id}: ${n.at}`).toBe(true)
  })
  it('sends every step and service somewhere real', () => {
    for (const s of STEPS) expect(partOf(s.part), s.part).toBeDefined()
    for (const n of NODES) expect(partOf(n.part), n.key).toBeDefined()
    const ends = new Set([...NODES.map((n) => n.key), 'mika', 'theo'])
    for (const c of CABLES) expect(ends.has(c.from) && ends.has(c.to)).toBe(true)
  })
  it('counts tables and policies as claimed', () => {
    expect(Object.keys(tables)).toHaveLength(9)
    for (const [name, t] of Object.entries(tables)) { expect(t.policies.length, name).toBe(1); expect(t.policies[0].sql).toContain('is_member()') }
  })
  it('knows real connections', () => {
    expect(partOf('ListCard')!.uses).toEqual(expect.arrayContaining(['TodoRow', 'useRowMutations', 'table:todos']))
    expect(partOf('sql:hourly_call')!.uses).toEqual(['send-notifications'])
    expect(componentsReaching('table:countdowns')).toContain('CountdownsPage')
    expect(stats.links).toBe(parts.reduce((n, p) => n + p.uses.length, 0))
  })
  // The names themselves are kept out of the repository too.
  it.skipIf(!existsSync(PRIVATE))('keeps private names out', () => {
    const all = JSON.stringify(parts) + parts.map((p) => source(p.id)).join()
    expect(all).not.toMatch(new RegExp(readFileSync(PRIVATE, 'utf8').trim(), 'i'))
  })
})

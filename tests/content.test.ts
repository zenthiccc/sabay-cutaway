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
})

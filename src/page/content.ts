// The words. Each thing is explained twice: in plain words, and for people who
// build software. Claims here are checked against the code by tests/content.test.ts.
import type { Kind } from './atlas'

export type Words = 'plain' | 'technical'
export interface Said { plain: string; technical: string }

export type StepKey = 'tap' | 'handled' | 'optimistic' | 'request' | 'access' | 'write' | 'announce' | 'refetch' | 'settled'
export interface Step {
  key: StepKey
  /** The layer this happens in. */
  layer: Said
  title: Said
  text: Said
  /** The part of the code behind it. */
  part: string
}

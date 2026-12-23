import { create } from 'zustand'
import type { Server } from '../backend/server'
import type { Person } from '../backend/trace'
import type { Phone } from '../phone/bridge'
import { partOf } from './atlas'
import type { Words } from './content'
import type { Scene } from './timeline'

interface State {
  words: Words
  server: Server | null
  failed: string | null
  phones: Partial<Record<Person, Phone>>
  act: Scene['act']
  step: number
  /** The section behind the top bar is dark. */
  dark: boolean
  /** Mika's phone has no signal. */
  offline: boolean
  /** Which phone is in front on a small screen. */
  front: Person
  /** The part that is open in the last chapter. */
  part: string
}

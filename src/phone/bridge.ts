import type { QueryClient } from '@tanstack/react-query'
import type { Server } from '../backend/server'
import type { Person } from '../backend/trace'
import type { Box } from './inspect'

/** A press on a to-do: what it was, where, and the components on screen at that moment. */
export interface Tapped {
  title: string
  /** Components around the circle, innermost first. */
  chain: string[]
  boxes: Box[]
  /** The pressed row and what it sits in, as positions in `boxes`, innermost first. */
  path: number[]
  at: { x: number; y: number }
}

/** What a phone lets the cutaway around it see and do. */
export interface Phone {
  person: Person
  queryClient: QueryClient
  inspect: (known: ReadonlySet<string>) => Box[]
  /** Someone has pressed or typed on this phone since the week was last put back. */
  touched: () => boolean
  /** Shows the to-dos as they first were: same person, no filter, nothing open. The data stays as it is. */
  tidy: () => void
  /** Forgets changes that are still waiting for a signal, so they are never sent. */
  dropWaiting: () => void
  /** Resolves once every change that was sent has been saved or refused, and shown. */
  settled: () => Promise<void>
  /** Reads everything again and starts from the first screen. */
  restart: () => Promise<void>
  /** Middle of the to-do circle that would be pressed next, and of the last thing that was pressed. */
  nextCircle: () => { x: number; y: number } | null
  lastPress: () => { x: number; y: number }
  /** Brings the first list to the top, for when only part of the phone can be seen. */
  showList: () => void
  setOnline: (online: boolean) => void
  /** Presses the first open to-do on screen. */
  tickOne: (known: ReadonlySet<string>) => Tapped | null
}

export interface Host {
  server: Promise<Server>
  register: (phone: Phone) => void
}

declare global {
  interface Window { sabay?: Host }
}

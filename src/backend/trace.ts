// What really happens between a tap and the other phone, reported step by step
// so the cutaway can show it. Every event comes from the running code.

export type Person = 'mika' | 'theo'
export type Caller = Person | 'stranger' | 'service'

export type StepName =
  | 'tap' // a control on a phone was pressed
  | 'optimistic' // the phone changed its own copy before asking anyone
  | 'request' // a write left the phone
  | 'access' // the database asked is_member()
  | 'write' // the row was changed
  | 'refused' // the write failed
  | 'rollback' // the phone put its old copy back
  | 'announce' // the live channel said which table changed
  | 'refetch' // a phone asked for a fresh copy
  | 'settled' // that phone is showing the fresh copy

export interface TraceEvent {
  id: number
  at: number
  step: StepName
  person: Caller
  table?: string
  title?: string
  detail?: string
  body?: Record<string, unknown>
  ms?: number
}

type Listener = (event: TraceEvent) => void
type Gate = (step: StepName, event: TraceEvent) => Promise<void> | void

let nextId = 1
const listeners = new Set<Listener>()
const gates = new Set<Gate>()

export function onTrace(listener: Listener): () => void {
  listeners.add(listener)
  return () => void listeners.delete(listener)
}

/** Lets the page hold a step until the visitor has seen it. Returns how to stop. */
export function addGate(gate: Gate): () => void {
  gates.add(gate)
  return () => void gates.delete(gate)
}

export async function trace(event: Omit<TraceEvent, 'id' | 'at'>): Promise<void> {
  const full: TraceEvent = { ...event, id: nextId++, at: Date.now() }
  for (const listener of listeners) listener(full)
  for (const gate of [...gates]) await gate(full.step, full)
}

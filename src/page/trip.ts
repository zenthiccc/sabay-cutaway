// One real tick, played by the scroll bar. The press is a real click on Mika's
// phone. Each stage of the save that follows is held until the visitor has
// scrolled to it, then let go.
import { create } from 'zustand'
import { addGate, onTrace, type StepName, type TraceEvent } from '../backend/trace'
import type { Tapped } from '../phone/bridge'
import { componentNames } from './atlas'
import { STEPS, type StepKey } from './content'
import { useStore } from './store'

interface Trip {
  /** The to-do that was pressed, and what was on screen when it was. */
  tapped: Tapped | null
  /** What each stage really carried. */
  facts: Partial<Record<StepKey, TraceEvent>>
}
export const useTrip = create<Trip>(() => ({ tapped: null, facts: {} }))

const HELD: StepName[] = ['request', 'access', 'write', 'announce']
const waiting = new Map<string, () => void>()
const passed = new Set<StepKey>()
let state: 'ready' | 'running' | 'over' | 'resetting' = 'ready'
let wanted = -1
/** The map ticked something, outside the story. */
let extra = false
let stopTrace: (() => void) | null = null
let openGate: (() => void) | null = null

const hold = (key: StepKey) => (passed.has(key) || state !== 'running' ? undefined : new Promise<void>((resolve) => waiting.set(key, resolve)))
function release(key: StepKey) {
  passed.add(key)
  waiting.get(key)?.()
  waiting.delete(key)
}

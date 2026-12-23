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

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

/** The week is no longer as it was made up: someone used a phone, or the map ticked something. */
const used = () => { const { mika, theo } = useStore.getState().phones; return extra || !!mika?.touched() || !!theo?.touched() }

function begin(): boolean {
  const { phones: { mika, theo }, server } = useStore.getState()
  if (!mika || !theo || !server) return false
  state = 'running'
  passed.clear()
  useTrip.setState({ tapped: null, facts: {} })
  openGate = addGate((step, event) => (event.person === 'mika' && HELD.includes(step) ? hold(step as StepKey) : undefined))
  server.beforeRead = (req) => (req.as === 'theo' && req.table === 'todos' && passed.has('announce') ? hold('refetch') : undefined)
  stopTrace = onTrace((e) => {
    if (e.person === 'mika') useTrip.setState((s) => ({ facts: { ...s.facts, [e.step]: s.facts[e.step as StepKey] ?? e } }))
  })
  // There is always one to press, because a used week is put back first. It may take a moment to be on screen.
  const press = () => {
    if (state !== 'running') return
    const tapped = mika.tickOne(componentNames)
    if (tapped) useTrip.setState({ tapped })
    else setTimeout(press, 100)
  }
  setTimeout(press, 140)
  return true
}

function finish() {
  for (const { key } of STEPS) release(key)
  openGate?.()
  stopTrace?.()
  stopTrace = null
  const { server } = useStore.getState()
  if (server) server.beforeRead = null
  state = 'over'
}

/** Puts the week and both phones back, so the tick can be followed again. */
export async function startOver() {
  if (state === 'running') finish()
  const { server, phones } = useStore.getState()
  if (!server || state === 'resetting') return
  state = 'resetting'
  const both = [phones.mika, phones.theo].filter((p) => p !== undefined)
  // What never left a phone is forgotten before the signal returns, or it would be saved after the reset.
  for (const p of both) p.dropWaiting()
  if (server.isOffline('mika')) { server.setOffline('mika', false); phones.mika?.setOnline(true) }
  // What is on its way has to land before the rows are replaced.
  await Promise.all(both.map((p) => p.settled()))
  await server.reset()
  await Promise.all(both.map((p) => p.restart()))
  extra = false
  state = 'ready'
  useTrip.setState({ tapped: null, facts: {} })
  if (wanted >= 0 && wanted < STEPS.length) reach(wanted)
}

/** One more tick, for the map. When nothing is left to tick, the week is put back first. */
export async function tickAgain() {
  const { mika, theo } = useStore.getState().phones
  mika?.tidy()
  theo?.tidy()
  for (let i = 0; mika && i < 24; i++) {
    if (i === 8) await startOver()
    if (mika.tickOne(componentNames)) { extra = true; return }
    await new Promise((r) => setTimeout(r, 100))
  }
}

/** Called with the step the page is scrolled to: -1 before the tap, 9 once past the end. */
export function reach(step: number) {
  wanted = step
  if (state === 'resetting') return
  if (step < 0) { if (state !== 'ready' || used()) void startOver(); return }
  if (state === 'over') return
  if (state === 'ready') {
    // Someone who jumps straight past the story has not pressed anything.
    if (step >= STEPS.length) return
    // The phones may have been used after such a jump. This comes back here once they are as they were.
    if (used()) { void startOver(); return }
    if (!begin()) return
  }
  STEPS.slice(0, step).forEach((s) => release(s.key))
  if (step >= STEPS.length && useTrip.getState().tapped) finish()
}
// The page can be scrolled before the phones have started, or before the press has landed.
useStore.subscribe(() => { if (state === 'ready' && wanted >= 0) reach(wanted) })
useTrip.subscribe((now, before) => { if (now.tapped && !before.tapped && state === 'running') reach(wanted) })

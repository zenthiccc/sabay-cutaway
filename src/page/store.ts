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

/** The part that is open when the address does not name one. */
export const FIRST_PART = 'TodoRow'
/** The part an address names, or null when there is none, it is unknown or it cannot be read. */
export function partFromHash(hash: string): string | null {
  const name = /^#\/part\/(.+)$/.exec(hash)?.[1]
  if (!name) return null
  try {
    const id = decodeURIComponent(name)
    return partOf(id) ? id : null
  } catch { return null }
}
export const useStore = create<State>(() => ({
  words: 'plain', server: null, failed: null, phones: {}, act: 'hero', step: -1, dark: false, front: 'mika', offline: false,
  part: (typeof location === 'undefined' ? null : partFromHash(location.hash)) ?? FIRST_PART,
}))
/** Only tells listeners when something is different, so it is safe to call on every frame. */
export function patch(next: Partial<State>) {
  const now = useStore.getState()
  if ((Object.keys(next) as (keyof State)[]).some((k) => now[k] !== next[k])) useStore.setState(next)
}
export function openPart(id: string) {
  patch({ part: id })
  const hash = `#/part/${encodeURIComponent(id)}`
  if (hash !== location.hash) history.pushState(null, '', hash)
}

/** How dark the room is, from 0 to 1, so the bar can match it. */
export function setRoom(v: number) {
  document.querySelector<HTMLElement>('.bar')?.style.setProperty('--room', v.toFixed(3))
  if (useStore.getState().dark !== v > 0.5) patch({ dark: v > 0.5 })
}

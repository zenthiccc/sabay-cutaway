// The story as numbers: when each scene is on, and where every layer stands.
// Pure functions, so tests can check them without a browser.
import { clamp, ease, glide, mix } from './math.ts'

export const LAST = 8
/** Times are in screens of scrolling. */
export const T = {
  tap: 1.1, tapEnd: 1.75,
  stack: 2.7, stackEnd: 3.4,
  first: 4.15, every: 1.16, dwell: 0.5,
  turn: 0, turnEnd: 0, system: 0, end: 0, out: 0,
}
export const stepAt = (k: number) => (k === 0 ? T.tap : T.first + (k - 1) * T.every)
T.turn = stepAt(LAST) + T.dwell + 1
T.turnEnd = T.turn + 1.1
T.system = T.turnEnd + 0.95
T.end = T.system + 1.3
T.out = T.end + 0.9

export interface Scene {
  /** Position among the layers. Whole numbers face the visitor. */
  c: number
  /** How far the light is between two layers, 0 to 1, and which one it left. */
  fall: number
  from: number
  hero: number
  /** The phone coming apart, and its layers taking their places for the fall. */
  split: number
  join: number
  stack: number
  /** Layers are out of the phone. */
  open: number
  turn: number
  system: number
  /** The story is over and the light goes out of the room. */
  out: number
  /** 0 outside the app, 1 inside it. */
  dark: number
  /** The step of the save that is due, -1 before the tap and 9 once it is over. */
  step: number
  act: 'hero' | 'tap' | 'stack' | 'layers' | 'turn' | 'system'
}

/** Where the drawing rests when the visitor prefers less motion. */
export function restOf(u: number): number {
  if (u > T.end + 0.45) return T.out
  const rests = [0, T.tap + 0.2, T.stack + 0.2, ...Array.from({ length: LAST }, (_, i) => stepAt(i + 1) + 0.2), T.turn + 0.2, T.end]
  return rests.reduce((best, r) => (Math.abs(r - u) < Math.abs(best - u) ? r : best))
}

export function sceneAt(u: number): Scene {
  let c = 0, fall = 0, from = 0
  if (u > T.stackEnd - 0.3) {
    const t = Math.max(0, u - T.first)
    const k = Math.min(LAST - 1, Math.floor(t / T.every))
    from = Math.min(LAST, 1 + k)
    fall = from === LAST ? 0 : clamp((t - k * T.every - T.dwell) / (T.every - T.dwell))
    c = Math.min(LAST, from + glide(fall, 0, 1))
  }
  const turn = ease(u, T.turn - 0.95, T.turn)
  const system = ease(u, T.turnEnd, T.system)
  const out = ease(u, T.end + 0.1, T.out - 0.08)
  // A step starts a little before its layer has fully arrived.
  let step = -1
  for (let k = 0; k <= LAST; k++) if (u >= stepAt(k) - 0.12) step = k
  if (turn > 0.5) step = LAST + 1
  const split = clamp((u - T.tapEnd) / (T.stack - T.tapEnd)), join = clamp((u - T.stackEnd) / (T.first - T.stackEnd))
  return {
    c, fall, from, turn, system, out, step, split, join,
    hero: 1 - ease(u, 0.12, T.tap - 0.12),
    stack: ease(split, 0, 1) * (1 - ease(join, 0, 1)),
    open: ease(u, T.tapEnd, T.tapEnd + 0.12),
    dark: Math.max(out, ease(u, T.tapEnd - 0.05, T.tapEnd + 0.45) * (1 - ease(u, stepAt(LAST) - 0.42, stepAt(LAST) - 0.02))),
    act: system > 0.5 ? 'system' : turn > 0.5 ? 'turn' : u < T.tap - 0.3 ? 'hero' : u < T.tapEnd ? 'tap' : u < T.first - 0.35 ? 'stack' : 'layers',
  }
}

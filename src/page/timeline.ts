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

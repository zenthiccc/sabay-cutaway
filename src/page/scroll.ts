// Scroll position as a clock. Sections register a function that is called with
// how far they have been scrolled, and write their own styles from it. Nothing
// here changes how the page scrolls; the drawing only eases towards it.
import { useEffect, useRef, type RefObject } from 'react'
import { beginLight, endLight } from './light'
import { clamp } from './math.ts'
import { screenSize } from './screen'

export { clamp, ease, glide, mix } from './math.ts'

export interface Reading {
  /** 0 at the top of the section, 1 when its pinned stage lets go. */
  p: number
  /** Screens scrolled since the stage let go. */
  past: number
  /** The same distance counted in screens. */
  u: number
  w: number
  h: number
  /** The visitor asked for less motion: show resting positions only. */
  still: boolean
  /** The section is the one behind the top bar. */
  here: boolean
}
interface Sub { el: HTMLElement; run: (r: Reading) => void; mode: 'pin' | 'enter'; top: number; size: number; seen: boolean }

const subs = new Set<Sub>()
const calm = typeof matchMedia === 'undefined' ? null : matchMedia('(prefers-reduced-motion: reduce)')
let y = 0, raf = 0, last = 0, w = 0, h = 0, full = 0

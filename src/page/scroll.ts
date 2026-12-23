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
interface Sub { el: HTMLElement; run: (r: Reading) => void; mode: 'pin' | 'enter'; top: number; size: number; side: number }

const subs = new Set<Sub>()
const calm = typeof matchMedia === 'undefined' ? null : matchMedia('(prefers-reduced-motion: reduce)')
let y = 0, raf = 0, last = 0, w = 0, h = 0, full = 0

function measure() {
  ({ w, h, full } = screenSize())
  for (const s of subs) {
    const r = s.el.getBoundingClientRect()
    s.top = r.top + scrollY
    s.size = r.height
  }
}
function draw() {
  const still = calm?.matches ?? false
  beginLight()
  for (const s of subs) {
    // One last call after leaving, or after a jump right past it, so a section always ends exactly at its end.
    const side = y <= s.top - h * 1.2 ? -1 : y >= s.top + s.size + h * 0.2 ? 1 : 0
    if (side && side === s.side) continue
    s.side = side
    const px = s.mode === 'pin' ? y - s.top : y + h - s.top
    const span = s.mode === 'pin' ? s.size - full : h * 0.9
    s.run({ past: Math.max(0, px - span) / h, p: clamp(px / Math.max(1, span)), u: Math.max(0, Math.min(px, span)) / h, w, h, still, here: y + 40 >= s.top && y + 40 < s.top + s.size })
  }
  endLight()
}
function frame(now: number) {
  const dt = last ? Math.min(64, now - last) : 16
  last = now
  const gap = scrollY - y
  y = calm?.matches || Math.abs(gap) < 0.4 || Math.abs(gap) > h * 6 ? scrollY : y + gap * (1 - Math.exp(-dt / 75))
  draw()
  if (y !== scrollY) raf = requestAnimationFrame(frame)
  else raf = last = 0
}
const kick = () => { raf ||= requestAnimationFrame(frame) }
const remeasure = () => { measure(); for (const s of subs) s.side = 0; kick() }

let started = false
function start() {
  if (started) return
  started = true
  y = scrollY
  addEventListener('scroll', kick, { passive: true })
  addEventListener('resize', remeasure)
  calm?.addEventListener('change', remeasure)
  new ResizeObserver(remeasure).observe(document.body)
}

/** `pin` follows a tall section with a pinned stage. `enter` follows something coming into view. */
export function useScrub(ref: RefObject<HTMLElement | null>, run: (r: Reading) => void, mode: Sub['mode'] = 'pin') {
  const latest = useRef(run)
  latest.current = run
  useEffect(() => {
    if (!ref.current) return
    start()
    const sub: Sub = { el: ref.current, run: (r) => latest.current(r), mode, top: 0, size: 0, side: 0 }
    subs.add(sub)
    remeasure()
    return () => void subs.delete(sub)
  }, [ref, mode])
}
/** Draw again without a scroll, after something the drawing depends on has changed. */
export const redraw = remeasure

export function scrollToId(id: string) {
  document.getElementById(id)?.scrollIntoView({ behavior: calm?.matches ? 'auto' : 'smooth', block: 'start' })
}

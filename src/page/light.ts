// The tick, as a light. Sections say where it is for the current scroll
// position; it eases there, stretches when it falls and leaves a short trail.
// Actions that happen by themselves, like a save, can fly it along a path.
import { screenSize } from './screen'

export interface Point { x: number; y: number }
export interface Shine extends Point {
  /** 0 is gone, 1 is fully lit. */
  a?: number
  /** Radius in pixels. */
  r?: number
  /** 0 is a dot, 1 is a long falling streak. */
  fall?: number
  /** Progress of a ring spreading from it, 0 to 1. */
  ring?: number
  bad?: boolean
}
type Full = Required<Shine>

const calm = typeof matchMedia === 'undefined' ? null : matchMedia('(prefers-reduced-motion: reduce)')
const OFF: Full = { x: 0, y: 0, a: 0, r: 7, fall: 0, ring: 0, bad: false }
let canvas: HTMLCanvasElement | null = null
let pen: CanvasRenderingContext2D | null = null
let glow: HTMLCanvasElement, badGlow: HTMLCanvasElement, hot: HTMLCanvasElement, badCore: HTMLCanvasElement
let asked: Full | null = null, goal: Full = OFF, now: Full = { ...OFF }
let flight: { at: (t: number) => Point; from: number; ms: number; bad: boolean; done: () => void } | null = null
let trail: (Point & { t: number })[] = []
let raf = 0, last = 0, w = 0, h = 0, drift = 0

const HALO = [[0, 0.75], [0.25, 0.32], [0.6, 0.08], [1, 0]], CORE = [[0, 1], [0.7, 1], [1, 0]]
function sprite(colour: string, stops = HALO, heart = colour) {
  const c = document.createElement('canvas')
  c.width = c.height = 128
  const p = c.getContext('2d')!, g = p.createRadialGradient(64, 64, 0, 64, 64, 64)
  stops.forEach(([at, a], i) => g.addColorStop(at, `rgb(${i ? colour : heart} / ${a})`))
  p.fillStyle = g
  p.fillRect(0, 0, 128, 128)
  return c
}
function fit() {
  if (!canvas) return
  const d = Math.min(2, devicePixelRatio)
  const screen = screenSize()
  w = screen.w; h = screen.full
  const across = Math.round(w * d), down = Math.round(h * d)
  // Setting a size wipes the canvas, and a toolbar that hides reports a resize that changes nothing here.
  if (canvas.width === across && canvas.height === down) return
  canvas.width = across; canvas.height = down
  pen!.setTransform(d, 0, 0, d, 0, 0)
}
export function mountLight(el: HTMLCanvasElement) {
  canvas = el
  pen = el.getContext('2d')
  glow ??= sprite('255 178 64'); badGlow ??= sprite('226 74 60')
  hot ??= sprite('255 172 48', CORE, '255 232 184'); badCore ??= sprite('226 74 60', CORE, '255 200 190')
  fit()
  addEventListener('resize', fit)
  return () => { removeEventListener('resize', fit); canvas = pen = null }
}

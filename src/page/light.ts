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

/** Fixed places for the streaks that rush past in a fall. */
const RUSH = Array.from({ length: 26 }, (_, i) => ({ x: ((i * 0.618) % 1) * 2 - 1, y: (i * 0.377) % 1, k: 0.5 + ((i * 0.271) % 1) }))

function draw(t: number) {
  raf = 0
  if (!pen) return
  const dt = last ? Math.min(50, t - last) : 16
  last = t
  let to = goal
  if (flight) {
    const k = Math.min(1, (t - flight.from) / flight.ms), e = k < 0.5 ? 2 * k * k : 1 - (2 - 2 * k) ** 2 / 2
    const at = flight.at(e)
    now = { ...now, ...at, a: 1, r: 8, fall: 0, ring: 0, bad: flight.bad }
    to = now
    if (k === 1) { const { done } = flight; flight = null; done(); goal = { ...now, a: 0 } }
  } else {
    // Far away and dark, it simply starts where it is needed.
    const far = now.a < 0.02
    const near = 1 - Math.exp(-dt / 32)
    const go = (a: number, b: number) => a + (b - a) * near
    now = { x: far ? to.x : go(now.x, to.x), y: far ? to.y : go(now.y, to.y), a: go(now.a, to.a), r: go(now.r, to.r), fall: go(now.fall, to.fall), ring: to.ring, bad: to.bad }
  }
  const tail = trail.at(-1)
  if (now.a > 0.05 && (!tail || Math.hypot(tail.x - now.x, tail.y - now.y) > 1.5)) trail.push({ x: now.x, y: now.y, t })
  trail = trail.filter((p) => t - p.t < 240)

  pen.clearRect(0, 0, w, h)
  const rgb = now.bad ? '226 74 60' : '255 178 64'
  if (now.fall > 0.02) {
    drift += now.fall * dt * 0.0016
    pen.lineCap = 'round'
    for (const s of RUSH) {
      const y = (((s.y - drift * s.k) % 1) + 1) % 1
      pen.strokeStyle = `rgb(${rgb} / ${(now.fall * 0.34 * Math.sin(y * Math.PI) * s.k).toFixed(3)})`
      pen.lineWidth = s.k
      pen.beginPath(); pen.moveTo(now.x + s.x * w * 0.17, y * h); pen.lineTo(now.x + s.x * w * 0.17, y * h - 26 - now.fall * 130 * s.k); pen.stroke()
    }
  }
  for (let i = 1; i < trail.length; i++) {
    const a = trail[i - 1], b = trail[i], k = 1 - (t - b.t) / 240
    if (Math.hypot(a.x - b.x, a.y - b.y) > h * 0.5) continue
    // Short pieces, so the tail narrows and fades evenly however far it jumped.
    const k0 = Math.max(0, 1 - (t - a.t) / 240), n = Math.ceil(Math.hypot(a.x - b.x, a.y - b.y) / 7), run = i / (trail.length - 1), run0 = (i - 1) / (trail.length - 1)
    pen.lineCap = 'butt'
    for (let j = 0; j < n; j++) {
      const f = j / n, g = (j + 1) / n, m = (k0 + (k - k0) * g) * (run0 + (run - run0) * g)
      pen.strokeStyle = `rgb(${rgb} / ${(m * m * 0.7 * now.a).toFixed(3)})`
      pen.lineWidth = Math.max(0.4, now.r * 1.7 * m)
      pen.beginPath(); pen.moveTo(a.x + (b.x - a.x) * f, a.y + (b.y - a.y) * f); pen.lineTo(a.x + (b.x - a.x) * g, a.y + (b.y - a.y) * g); pen.stroke()
    }
  }
  if (now.a > 0.01) {
    const size = now.r * 11, long = 1 + now.fall * 5.5, thin = 1 - now.fall * 0.45
    pen.save()
    pen.translate(now.x, now.y)
    pen.globalAlpha = Math.min(1, now.a)
    pen.scale(thin, long)
    pen.drawImage(now.bad ? badGlow : glow, -size / 2, -size / 2, size, size)
    const core = now.r * 2.5
    pen.drawImage(now.bad ? badCore : hot, -core / 2, -core / 2, core, core)
    pen.restore()
  }
  if (goal.ring > 0 && goal.ring < 1 && !flight) {
    pen.strokeStyle = `rgb(${rgb} / ${((1 - goal.ring) * 0.85).toFixed(3)})`
    pen.lineWidth = 3 * (1 - goal.ring) + 0.5
    pen.beginPath(); pen.arc(goal.x, goal.y, 8 + goal.ring * 62, 0, 7); pen.stroke()
  }
  const moving = flight || trail.length || Math.abs(now.x - goal.x) + Math.abs(now.y - goal.y) > 0.4 || Math.abs(now.a - goal.a) > 0.01 || Math.abs(now.fall - goal.fall) > 0.01 || now.fall > 0.05
  if (moving) raf = requestAnimationFrame(draw)
  else last = 0
}
const wake = () => { if (!calm?.matches) raf ||= requestAnimationFrame(draw) }

/** Called around each drawing of the page. A light nobody asks for goes out. */
export function beginLight() { asked = null }
export function endLight() { goal = asked ?? { ...goal, a: 0, ring: 0, fall: 0 }; wake() }
export function shine(s: Shine) { asked = { ...OFF, a: 1, ...s } }

/** Flies along points on its own clock. Resolves on arrival, at once when motion is unwanted. */
export function fly(points: Point[], ms: number, bad = false): Promise<void> {
  if (calm?.matches || document.hidden || !pen || points.length < 2) return Promise.resolve()
  flight?.done()
  return new Promise((done) => {
    const at = (t: number) => { const f = t * (points.length - 1), i = Math.min(points.length - 2, Math.floor(f)), k = f - i; return { x: points[i].x + (points[i + 1].x - points[i].x) * k, y: points[i].y + (points[i + 1].y - points[i].y) * k } }
    if (now.a < 0.05) trail = []
    flight = { at, from: performance.now(), ms, bad, done }
    wake()
  })
}
/** A bend between two points, lifted by `lift` pixels in the middle. */
export function arc(a: Point, b: Point, lift: number, t: number): Point {
  const cx = (a.x + b.x) / 2, cy = (a.y + b.y) / 2 - lift * 2, m = 1 - t
  return { x: m * m * a.x + 2 * m * t * cx + t * t * b.x, y: m * m * a.y + 2 * m * t * cy + t * t * b.y }
}
export const bend = (a: Point, b: Point, lift: number) => Array.from({ length: 25 }, (_, i) => arc(a, b, lift, i / 24))
/** The middle of an element, or just before its first letter. */
export function middle(el: Element, before = 0): Point {
  const r = el.getBoundingClientRect()
  return { x: before ? r.left - before : r.left + r.width / 2, y: r.top + r.height / 2 }
}

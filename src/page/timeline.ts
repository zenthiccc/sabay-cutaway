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

export interface Pose { x: number; y: number; z: number; rx: number; ry: number; rz: number; s: number; o: number }
/** Turning can run ahead of moving, so `turn` may differ from `t`. */
const blend = (a: Pose, b: Pose, t: number, turn = t): Pose => ({
  x: mix(a.x, b.x, t), y: mix(a.y, b.y, t), z: mix(a.z, b.z, t), rx: mix(a.rx, b.rx, turn), ry: mix(a.ry, b.ry, turn), rz: mix(a.rz, b.rz, turn), s: mix(a.s, b.s, t), o: mix(a.o, b.o, t),
})
export const isSmall = (w: number) => w < 860
/** Where the eye is in front of the screen, as shares of it. The same as the perspective in the stylesheet. */
export const EYE = { x: 0.62, y: 0.46 }
/** Facing the visitor with the eye in front of it, so none of its sides can be seen. Further out, they can. */
export const headOn = (p: Pose, size: { w: number; h: number }, w: number, h: number) =>
  Math.abs(p.rx) + Math.abs(p.ry) + Math.abs(p.rz) < 0.05 && Math.abs(p.x - w * EYE.x) < (size.w * p.s) / 2 && Math.abs(p.y - h * EYE.y) < (size.h * p.s) / 2
/** Layers 0 and 8 are the phones, 1 is the same shape as a phone, the rest are plates. */
export const tall = (i: number) => i < 2 || i === LAST
/** The phone's body, and where the app sits on it: inside the bezel and below the status bar. */
export const PHONE = { w: 432, h: 891 }
export const APP = { x: 19.5, y: 78.5, w: 393, h: 793 }
export const plateSize = (w: number) => (isSmall(w) ? { w: Math.min(348, w - 28), h: 372 } : { w: 640, h: 440 })
export const sizeOf = (i: number, w: number) => (tall(i) ? PHONE : plateSize(w))

const LYING = { rx: 60, ry: 0, rz: -36 }
const FLAT = { rx: 0, ry: 0, rz: 0 }

/** A layer facing the visitor. */
export function faceOf(i: number, w: number, h: number): Pose {
  const small = isSmall(w)
  const s = tall(i) ? Math.min(1, ((small ? 0.52 : 0.84) * h) / PHONE.h) : small ? 1 : Math.min(1.08, (w * 0.5) / 640, (h * 0.62) / 440)
  return { x: small ? w * 0.5 : w * 0.67, y: small ? h * 0.35 : h * 0.53, z: 0, ...FLAT, s, o: 1 }
}
/** Where a point on a facing layer is on the screen. */
export function onFace(i: number, at: { x: number; y: number }, w: number, h: number) {
  const f = faceOf(i, w, h), size = sizeOf(i, w)
  return { x: f.x + (at.x - size.w / 2) * f.s, y: f.y + (at.y - size.h / 2) * f.s }
}

export function poseOf(i: number, sc: Scene, w: number, h: number, front: 'mika' | 'theo' = 'mika'): Pose {
  const small = isSmall(w)
  const face = faceOf(i, w, h)
  const { x: cx, y: cy } = face

  // Falling through the layers: what is next waits below, what is done sweeps past overhead.
  // A phone leaves by moving out of view, because fading would flatten its body.
  const d = i - sc.c, phone = i === 0 || i === LAST
  const lyingS = (tall(i) ? 0.58 : 0.6) * (small ? 0.62 : Math.min(1, h / 900))
  const away: Pose = d >= 0
    ? { x: cx, y: cy + h * (0.34 + 0.13 * d + (small && phone ? 0.22 * clamp(d - 1) : 0)), z: -80 - 40 * d, ...LYING, s: lyingS, o: phone ? 1 : 1 - clamp((d - 2.2) / 1) }
    : { x: cx, y: cy - h * (0.4 - (phone ? 0.75 : 0.34) * d), z: 260, rx: 76, ry: 0, rz: -14, s: face.s * 0.92, o: phone ? 1 : 1 - clamp((-d - 0.72) / 0.26) }
  const near = clamp(1 - Math.abs(d))
  let pose = blend(away, face, ease(near, 0, 1), d >= 0 ? ease(near, 0, 0.78) : ease(near, 0.3, 1))

  if (sc.stack > 0 || (sc.split > 0 && sc.split < 1)) {
    const s = (small ? 0.29 : 0.39 * Math.min(1, h / 900)) * (tall(i) ? 1 : small ? 1.15 : 0.92)
    const top = small ? 0.19 : 0.18, bottom = small ? 0.6 : 0.83
    const layer: Pose = { x: small ? w * 0.28 : w * 0.64, y: h * mix(top, bottom, i / LAST), z: 0, ...LYING, s, o: 1 }
    if (sc.join === 0) {
      // They start inside the phone, and peel out of it from the top down.
      const shell = faceOf(0, w, h)
      const inside: Pose = { ...shell, z: -6 * i, s: tall(i) ? shell.s * (i ? 0.9 : 1) : (shell.s * PHONE.w * 0.8) / plateSize(w).w }
      const t = sc.split * 1.32 - i * 0.04
      pose = blend(inside, layer, glide(t, 0, 1), ease(t, 0, 0.8))
    } else {
      const t = sc.join * 1.24 - i * 0.03
      pose = blend(layer, pose, glide(t, 0, 1), ease(t, 0, 0.9))
    }
  }
  if (i !== 0 && i !== LAST) return { ...pose, o: pose.o * sc.open * (1 - ease(sc.turn, 0, 0.3)) * (1 - sc.system) }

  const mika = i === 0
  const swing = (t: number, by: number) => Math.sin(clamp(t) * Math.PI) * by
  if (sc.hero > 0) {
    const s = small ? Math.min(0.55, (h * 0.5) / PHONE.h) : Math.min(0.95, (h * 0.86) / PHONE.h, (w * 0.285) / PHONE.w)
    const hero: Pose = small
      ? { x: w * (mika ? 0.33 : 0.79), y: Math.max(h * 0.73, 385 + PHONE.h * s * 0.5) + (mika ? 0 : h * 0.04), z: mika ? 0 : -60, rx: 4, ry: mika ? 14 : -14, rz: 0, s, o: 1 }
      : { x: w * (mika ? 0.6 : 0.835), y: h * (mika ? 0.55 : 0.6), z: mika ? 0 : -140, rx: 5, ry: -20, rz: 2, s, o: 1 }
    if (mika) return blend(pose, hero, sc.hero)
    // Theo's phone drops out of sight, to wait at the bottom of the stack.
    return blend({ x: cx + w * 0.06, y: h * 1.5, z: -200, ...LYING, s: s * 0.8, o: 1 }, hero, sc.hero, ease(sc.hero, 0.25, 1))
  }
  if (!mika && sc.open === 0) return { ...pose, o: 0 }
  if (sc.join === 1 && sc.turn === 0 && Math.abs(d) > (mika ? 0.99 : 4)) return { ...pose, o: 0 }

  if (sc.turn > 0) {
    const s = small ? Math.min(0.78, (w * 0.86) / PHONE.w) : Math.min(0.92, (h * 0.84) / PHONE.h, (w * 0.262) / PHONE.w)
    const first = mika === (front === 'mika')
    const place: Pose = small
      ? { x: first ? w * 0.47 : w * 1.3, y: 64 + PHONE.h * s * 0.5, z: 0, ...FLAT, s, o: 1 }
      : { x: w * (mika ? 0.565 : 0.84), y: h * 0.53, z: 0, ...FLAT, s, o: 1 }
    // Mika's phone slides out from behind Theo's.
    pose = blend(mika ? { ...faceOf(0, w, h), z: -70, o: 1 } : pose, place, sc.turn)
    pose.ry += swing(sc.turn, mika ? 26 : -26)
    pose.o = mika ? ease(sc.turn, 0, 0.06) : 1
  }
  if (sc.system > 0) {
    const sys: Pose = small
      ? { x: w * (mika ? 0.2 : 0.8), y: Math.max(h * 0.41, 290), z: 0, ...FLAT, s: Math.min(0.24, (h * 0.215) / PHONE.h), o: 1 }
      : { x: w * (mika ? 0.115 : 0.885), y: h * 0.62, z: 0, ...FLAT, s: Math.min(0.44, (h * 0.44) / PHONE.h), o: 1 }
    pose = blend(pose, sys, glide(sc.system, 0, 1))
    pose.ry += swing(sc.system, mika ? 30 : -30)
    pose.z -= swing(sc.system, 160)
  }
  if (sc.out > 0) pose = { ...pose, y: pose.y + h * 0.1 * sc.out, z: -260 * sc.out, rx: 24 * sc.out, o: 1 - ease(sc.out, 0.25, 0.9) }
  return pose
}

/** Where a service stands on the map, from its position in per cent. */
export function nodeAt(x: number, y: number, w: number, h: number) {
  const small = isSmall(w)
  return small
    ? { x: w * mix(0.17, 0.83, (x - 22) / 56), y: h * mix(0.62, 0.9, (y - 13) / 65) }
    : { x: w * mix(0.31, 0.69, (x - 22) / 56), y: h * mix(0.4, 0.86, (y - 13) / 65) }
}

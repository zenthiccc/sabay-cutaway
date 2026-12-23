import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { EYE, headOn, LAST, poseOf, restOf, sceneAt, sizeOf, stepAt, T } from '../src/page/timeline'

const SIZES = [[1440, 900], [1280, 680], [1920, 1080], [390, 844], [390, 664], [768, 1024]] as const
const all = (u: number, w: number, h: number) => Array.from({ length: LAST + 1 }, (_, i) => poseOf(i, sceneAt(u), w, h))

describe('the story', () => {
  it('goes through every step once, in order', () => {
    const seen: number[] = []
    for (let u = 0; u <= T.end; u += 0.01) { const { step } = sceneAt(u); if (seen.at(-1) !== step) seen.push(step) }
    expect(seen).toEqual([-1, 0, 1, 2, 3, 4, 5, 6, 7, 8, 9])
  })
  it('never makes a layer jump', () => {
    for (const [w, h] of SIZES) for (let u = 0; u < T.end; u += 0.01) {
      const a = all(u, w, h), b = all(u + 0.01, w, h)
      a.forEach((p, i) => { if (Math.max(p.o, b[i].o) > 0.02 && Math.min(p.o, b[i].o) > 0) expect(Math.hypot(p.x - b[i].x, p.y - b[i].y), `layer ${i} at ${u.toFixed(2)}, ${w}x${h}`).toBeLessThan(h * 0.09) })
    }
  })
  it('turns the layer being talked about to face you, inside the screen', () => {
    for (const [w, h] of SIZES) for (let k = 1; k <= LAST; k++) {
      const p = poseOf(k, sceneAt(stepAt(k) + 0.2), w, h), size = sizeOf(k, w)
      expect([p.rx, p.ry, p.rz, p.o]).toEqual([0, 0, 0, 1])
      expect(p.x + (size.w * p.s) / 2).toBeLessThanOrEqual(w)
      expect(p.y - (size.h * p.s) / 2).toBeGreaterThan(40)
    }
  })
  it('is light outside the app and dark inside', () => {
    expect([0, T.tap, stepAt(LAST) + 0.2, T.turn, T.end].map((u) => sceneAt(u).dark)).toEqual([0, 0, 1 - 1, 0, 0])
    expect([T.stack, stepAt(1), stepAt(4), stepAt(7)].map((u) => sceneAt(u).dark)).toEqual([1, 1, 1, 1])
  })
  it('only stops at resting places when motion is unwanted', () => {
    for (let u = 0; u < T.end; u += 0.05) { const sc = sceneAt(restOf(u)); expect(sc.c % 1).toBeCloseTo(0, 5); expect([0, 1]).toContain(Math.round(sc.turn * 1000) / 1000) }
  })
})
describe('the sides of the phones', () => {
  const seen = (i: number, u: number, w: number, h: number) => !headOn(poseOf(i, sceneAt(u), w, h), sizeOf(i, w), w, h)
  it('are out of sight only when a phone is met head-on', () => {
    for (const [w, h] of SIZES.filter(([w]) => w >= 860)) expect([seen(LAST, stepAt(LAST) + 0.2, w, h), seen(0, T.end, w, h), seen(LAST, T.end, w, h)], `${w}x${h}`).toEqual([false, true, true])
  })
  it('uses the perspective of the stylesheet', () => {
    expect(readFileSync('src/page/styles.css', 'utf8')).toContain(`perspective-origin: ${EYE.x * 100}% ${EYE.y * 100}%`)
  })
})

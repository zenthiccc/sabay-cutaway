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
})

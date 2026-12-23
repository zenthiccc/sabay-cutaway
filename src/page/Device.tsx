// The phone. Sizes are in points of an iPhone 14 Pro: a 393 by 852 screen with
// 55 point corners, in a body of 71.5 by 147.5 by 7.85 mm.
import { useEffect, useState, type CSSProperties, type ReactNode } from 'react'

const W = 432, H = 891, DEEP = 47
/** The sides, as narrow strips that follow the outline clockwise. The corners must match the ones in the stylesheet. */
const WALLS: CSSProperties[] = (() => {
  const smooth = typeof CSS !== 'undefined' && CSS.supports('corner-shape', 'superellipse(1.35)')
  const r = smooth ? 86 : 74, power = 2 / (smooth ? 2 ** 1.35 : 2), cuts = 7
  const corner = (cx: number, cy: number, from: number) => Array.from({ length: cuts + 1 }, (_, i) => {
    const t = from + (i / cuts) * (Math.PI / 2), c = Math.cos(t), n = Math.sin(t)
    return [cx + r * Math.sign(c) * Math.abs(c) ** power, cy + r * Math.sign(n) * Math.abs(n) ** power]
  })
  const line = [...corner(W - r, r, -Math.PI / 2), ...corner(W - r, H - r, 0), ...corner(r, H - r, Math.PI / 2), ...corner(r, r, Math.PI)]
  return line.map(([x, y], i) => {
    const [x2, y2] = line[(i + 1) % line.length], turn = Math.atan2(y2 - y, x2 - x), long = Math.hypot(x2 - x, y2 - y) + 1
    // Brushed steel: lit from the upper left, with a second soft light from the right.
    const light = 33 + 17 * Math.max(0, Math.sin(turn - 0.5)) + 9 * Math.max(0, Math.cos(turn - 1.3))
    return { width: long, height: DEEP, left: (x + x2 - long) / 2, top: (y + y2 - DEEP) / 2, '--shade': `${light.toFixed(1)}%`, transform: `translateZ(${-DEEP / 2}px) rotateZ(${turn.toFixed(4)}rad) rotateX(90deg)` } as CSSProperties
  })
})()

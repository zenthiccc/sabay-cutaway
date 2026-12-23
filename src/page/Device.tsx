// The phone. Sizes are in points of an iPhone 14 Pro: a 393 by 852 screen with
// 55 point corners, in a body of 71.5 by 147.5 by 7.85 mm. The finish is Space Black.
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
    // Polished black steel: nearly all dark, with a soft light from the upper left and a fainter one from the right.
    const light = 9 + 8 * Math.max(0, Math.sin(turn - 0.5)) + 5 * Math.max(0, Math.cos(turn - 1.3))
    return { width: long, height: DEEP, left: (x + x2 - long) / 2, top: (y + y2 - DEEP) / 2, '--shade': `${light.toFixed(1)}%`, transform: `translateZ(${-DEEP / 2}px) rotateZ(${turn.toFixed(4)}rad) rotateX(90deg)` } as CSSProperties
  })
})()

function useClock() {
  const [time, setTime] = useState(() => new Date())
  useEffect(() => { const t = setInterval(() => setTime(new Date()), 10_000); return () => clearInterval(t) }, [])
  return `${time.getHours() % 12 || 12}:${String(time.getMinutes()).padStart(2, '0')}`
}

function StatusBar({ signal, clock }: { signal: boolean; clock: boolean }) {
  const time = useClock()
  return (
    <div className="status" aria-hidden="true">
      <span>{clock && time}</span>
      <span>
        <svg width="18" height="12" viewBox="0 0 18 12" data-off={!signal || undefined}>{[4, 6, 8.5, 12].map((h, i) => <rect key={h} x={i * 5} y={12 - h} width="3" height={h} rx="1" />)}</svg>
        {signal && <svg width="17" height="12" viewBox="0 0 17 12"><path d="M8.500 2.400c2.300 0 4.400.900 6 2.400l1.100-1.200A10.400 10.400 0 0 0 8.500.700C5.800.700 3.300 1.800 1.400 3.600l1.100 1.200a8.700 8.700 0 0 1 6-2.400Zm0 3.700c1.300 0 2.500.500 3.400 1.300l1.200-1.200a6.700 6.700 0 0 0-9.200 0l1.200 1.200c.900-.800 2.100-1.300 3.400-1.300Zm2.100 2.700a3.100 3.100 0 0 0-4.200 0l2.100 2.200 2.100-2.200Z" /></svg>}
        <svg width="27" height="13" viewBox="0 0 27 13"><rect x=".5" y=".5" width="23" height="12" rx="3.800" fill="none" stroke="currentColor" opacity=".4" /><rect x="2" y="2" width="17" height="9" rx="2.500" /><path d="M25 4.500v4c.800-.300 1.400-1.100 1.400-2s-.600-1.700-1.400-2Z" opacity=".5" /></svg>
      </span>
    </div>
  )
}

export function Device({ children, light = false, signal = true, clock = true }: { children: ReactNode; light?: boolean; signal?: boolean; clock?: boolean }) {
  return (
    <div className="device" data-light={light || undefined}>
      <i className="back" />
      {WALLS.map((style, i) => <i key={i} className="wall-side" style={style} />)}
      {['mute', 'up', 'down', 'power'].map((b) => <i key={b} className={`key ${b}`} />)}
      <div className="body">
        <div className="screen">
          {children}
          <StatusBar signal={signal} clock={clock} />
          <i className="island" />
          <i className="home" />
        </div>
      </div>
    </div>
  )
}

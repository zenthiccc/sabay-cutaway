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

/** The status bar of iOS 27.3 on this phone, in points, measured from its simulator. One drawing, so the parts cannot drift apart. */
function StatusBar({ signal, clock }: { signal: boolean; clock: boolean }) {
  const time = useClock()
  return (
    <svg className="status" width="393" height="59" viewBox="0 0 393 59" aria-hidden="true">
      {clock && <text x="71.7" y="35.33" textAnchor="middle">{time}</text>}
      {/* Without a signal the bars are dots, Wi-Fi is gone and the rest closes up around the same middle. */}
      <g className="bars-of-signal" transform={signal ? undefined : 'translate(12)'} opacity={signal ? 1 : 0.25}>
        {[29, 27, 24.67, 22.33].map((top, i) => { const y = signal ? top : 32; return <rect key={top} x={281.67 + i * 5.33} y={y} width="3.33" height={35.33 - y} rx={signal ? 1.4 : 1.67} /> })}
      </g>
      {signal && (
        <g className="wifi">
          <path d="M308.75 26.55A12.2 12.2 0 0 1 324.25 26.55M311.95 29.95A7.6 7.6 0 0 1 321.05 29.95" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" />
          <path d="M316.5 35.67c-.35 0-.62-.13-.87-.38l-1.4-1.35c-.45-.45-.4-1.05.1-1.4.6-.43 1.35-.67 2.17-.67s1.57.24 2.17.67c.5.35.55.95.1 1.4l-1.4 1.35c-.25.25-.52.38-.87.38Z" />
        </g>
      )}
      <g className="battery" transform={signal ? undefined : 'translate(-12.33)'}>
        <rect x="332.67" y="23" width="25" height="13" rx="4.2" />
        <path d="M358.33 27c1.2.3 2 1.3 2 2.5s-.8 2.2-2 2.5Z" />
      </g>
    </svg>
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

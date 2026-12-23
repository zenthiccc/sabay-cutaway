// The chapters after the story: what is real, one piece of code, one morning.
import { useMemo, useRef, useState } from 'react'
import { isSendTime } from '../../app/server/digest.js'
import { todayISO } from '../../app/src/lib/dates'
import { partOf, parts } from './atlas'
import { useSource } from './code'
import { HONEST } from './content'
import { Device } from './Device'
import { arc, middle, shine, type Point } from './light'
import { clamp, ease, glide, mix, useScrub } from './scroll'
import { setRoom, useStore } from './store'
import { isSmall } from './timeline'
import { useMessage } from './useMessage'

/** Where each chapter left the light for the next one. */
const left: Record<'statement' | 'reading', Point> = { statement: { x: 0, y: 0 }, reading: { x: 0, y: 0 } }

/** One statement whose words light up as they are read. */
export function Statement() {
  const ref = useRef<HTMLElement>(null)
  const words = useStore((s) => s.words)
  const text = words === 'plain'
    ? 'Nothing you just saw was a recording. The planner, its database and the rules that guard it are running in this browser tab, and the tick you followed was really saved.'
    : 'Nothing above is a mock-up. The app’s own source is running against a Postgres in this tab, built by its own migrations and guarded by its own access policies. Your scroll position held a real mutation open.'
  const list = useMemo(() => text.split(' '), [text])
  useScrub(ref, ({ p, past, h, still, here }) => {
    if (here) setRoom(1)
    const el = ref.current!, spans = el.querySelectorAll<HTMLElement>('.lights span')
    const at = still ? list.length : clamp((p - 0.03) / 0.85) * (list.length + 3)
    spans.forEach((s, i) => { s.style.opacity = mix(0.14, 1, clamp((at - i) / 3)).toFixed(2) })
    el.style.setProperty('--seen', (still ? 1 : 1 - ease(past, 0.05, 0.55)).toFixed(3))
    el.style.setProperty('--e', (still ? 1 : ease(1 - el.getBoundingClientRect().top / h, 0.6, 0.95)).toFixed(3))
    if (still || p <= 0) return
    // The light reads along: it sits under the word that is coming on.
    const f = clamp(at - 1, 0, spans.length - 1), i = Math.floor(f), a = spans[i].getBoundingClientRect(), b = spans[Math.min(spans.length - 1, i + 1)].getBoundingClientRect()
    const same = Math.abs(a.top - b.top) < 4
    const spot = { x: same ? mix(a.left, b.left, f - i) : a.left + a.width * (f - i), y: a.bottom + 2 }
    if (past === 0) left.statement = spot
    if (past < 0.15) shine({ ...spot, r: 5 })
  })
  return (
    <section ref={ref} className="statement" aria-label="What you are looking at">
      <div className="pin fade"><p className="lights" aria-label={text}>{list.map((w, i) => <span key={`${i}${w}`} aria-hidden="true">{w} </span>)}</p></div>
    </section>
  )
}

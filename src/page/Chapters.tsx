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

const PART = 'useRowMutations'
const LINE = 27
/** The source behind the instant tick, read one idea at a time. */
export function Reading() {
  const ref = useRef<HTMLElement>(null)
  const source = useRef<HTMLDivElement>(null)
  const words = useStore((s) => s.words)
  const lines = useSource(partOf(PART), false)
  const marks = useMemo(() => (lines ?? []).flatMap((l, i) => (l.note ? [{ i, note: l.note }] : [])), [lines])
  const [now, setNow] = useState(-1)
  const n = marks.length || 4
  useScrub(ref, ({ p: whole, u, past, w, h, still, here }) => {
    if (here) setRoom(1)
    const el = ref.current!
    // The first screen of this chapter is shared with the end of the one before.
    const lead = 1 / (((n + 1.6) * 0.8 + 1) - 1)
    const p = clamp((whole - lead) / (1 - lead))
    el.style.setProperty('--e', (still ? 1 : clamp((u - 0.5) / 0.5)).toFixed(3))
    el.style.setProperty('--seen', (still ? 1 : 1 - ease(past, 0.05, 0.6)).toFixed(3))
    // An overview first, then a stop at each note.
    const t = clamp(p * (n + 0.75) - 0.6, -0.6, n - 1)
    const at = Math.floor(t + 0.3)
    setNow(t < -0.3 ? -1 : Math.min(n - 1, at))
    if (!marks.length || !source.current) return
    const k = clamp(Math.floor(t), 0, n - 1), next = Math.min(n - 1, k + 1)
    const line = t < 0 ? mix(marks[0].i, 8, ease(-t, 0.3, 0.6)) : mix(marks[k].i, marks[next].i, still ? 0 : ease(t - k, 0.45, 1))
    const room = isSmall(w) ? h * 0.24 : h * 0.44
    source.current.style.transform = `translateY(${(room - line * LINE).toFixed(1)}px)`
    if (still || u < 0.12) return
    // The light holds its place on the page while the code moves past it.
    const box = source.current.parentElement!.getBoundingClientRect(), spot = { x: box.left + 2, y: box.top + room + LINE / 2 }
    const moving = t < 0 ? 0 : Math.sin(clamp((t - k - 0.45) / 0.55) * Math.PI)
    if (past === 0) left.reading = spot
    if (past < 0.1) shine({ ...arc(left.statement, spot, 60, ease(u, 0.15, 0.95)), r: 5, fall: next > k ? moving * 0.45 : 0 })
  })
  const lit = (i: number) => now < 0 || (marks[now] && i >= marks[now].i - 1 && i <= marks[now].i + 2)
  return (
    <section ref={ref} className="reading" style={{ height: `calc(${(n + 1.6) * 80}svh + 100lvh)` }} aria-label="The code behind the instant tick">
      <span id="code" className="anchor" style={{ top: '102svh' }} />
      <div className="pin fade">
        <div className="says">
          <h2>{words === 'plain' ? 'The part that makes it feel instant' : 'Optimistic writes with rollback'}</h2>
          <p className="lead" data-on={now < 0 || undefined}>{words === 'plain' ? 'Every change in the app goes through this one piece of code. It shows the change first, saves it second, and knows how to undo it.' : 'One hook handles insert, update and delete for every table the screens edit, so none of them can forget the rollback.'}</p>
          {marks.map((m, i) => <p key={m.i} className="aside" data-on={now === i || undefined}>{m.note}</p>)}
        </div>
        <div className="window" role="region" aria-label={`Source of ${PART}`}>
          <div ref={source} className="source" style={{ lineHeight: `${LINE}px` }}>
            {lines?.map((l, i) => <div key={l.n} className="line" data-lit={lit(i) || undefined} data-mark={(now >= 0 && marks[now]?.i === i) || undefined}><span className="n" aria-hidden="true">{l.n}</span><code dangerouslySetInnerHTML={{ __html: l.html }} /></div>)}
          </div>
        </div>
      </div>
    </section>
  )
}

const FROM = 5, UNTIL = 9
/** Scrolling is the clock: from five in the morning until the message arrives. */
export function Morning() {
  const ref = useRef<HTMLElement>(null)
  const words = useStore((s) => s.words)
  const message = useMessage('mika')
  const [hour, setHour] = useState(FROM)
  const sent = isSendTime({ date: todayISO(), hour }, null)
  useScrub(ref, ({ p: whole, u, w, h, still, here }) => {
    const el = ref.current!
    const lead = 1 / 3.4, p = clamp((whole - lead) / (1 - lead))
    el.style.setProperty('--e', (still ? 1 : clamp((u - 0.5) / 0.5)).toFixed(3))
    const t = still ? (p < 0.5 ? FROM : 8.2) : mix(FROM, UNTIL, clamp(p * 1.12 - 0.04))
    const minutes = Math.round((t % 1) * 60)
    const shown = Math.floor(t) + (minutes === 60 ? 1 : 0)
    setHour(shown)
    el.querySelector('.clock')!.textContent = `${shown}:${String(minutes % 60).padStart(2, '0')}`
    const day = ease(t, 6.95, 7.75)
    el.style.setProperty('--day', day.toFixed(3))
    el.style.setProperty('--sun', ease(t, 5.6, 8.6).toFixed(3))
    el.style.setProperty('--glow', (ease(t, 5.7, 7.3) * (1 - ease(t, 7.7, 8.7))).toFixed(3))
    el.style.setProperty('--before', (1 - ease(t, 6.7, 7)).toFixed(3))
    el.style.setProperty('--after', ease(t, 7.5, 7.85).toFixed(3))
    el.style.setProperty('--arrive', glide(t, 8.02, 8.3).toFixed(3))
    if (here) setRoom(1 - day)
    if (still) return
    const sun = middle(el.querySelector('.sun')!)
    if (u > 0.08 && u < 1.02) shine({ ...arc(left.reading, { x: sun.x, y: Math.min(sun.y, h + 20) }, -h * 0.08, ease(u, 0.12, 0.98)), r: mix(5, 11, ease(u, 0.4, 1)) })
    // At eight a piece of the sun becomes the message.
    if (t > 7.55 && whole <= 1) {
      const icon = middle(el.querySelector('.push img')!), k = glide(t, 7.62, 8.06)
      if (whole < 1 || icon.y > 0) shine({ ...arc(sun, icon, isSmall(w) ? 20 : h * 0.08, k), r: mix(12, 8, k), a: ease(t, 7.55, 7.66) * (1 - ease(t, 8.06, 8.2)), ring: clamp((t - 8.05) / 0.3) })
    }
  })
  return (
    <section ref={ref} id="morning" className="morning" aria-label="The morning message">
      <div className="pin">
        <div className="glow" aria-hidden="true" />
        <div className="sun" aria-hidden="true" />
        <div className="says">
          <div className="before">
            <h2>{words === 'plain' ? 'It also works while you sleep' : 'An hourly job that checks local time'}</h2>
            <p>{words === 'plain' ? 'Once an hour, a timer in the database asks the same question: is it morning yet where this phone is? For now the answer is no, so nothing is sent.' : 'pg_cron calls a serverless function every hour. isSendTime() checks each subscription’s own time zone and what it was last sent.'}</p>
          </div>
          <div className="after">
            <h2>{words === 'plain' ? 'At eight, the day arrives in one message' : 'One digest, built from live rows'}</h2>
            <p>{words === 'plain' ? 'The app’s own server code wrote this just now, from what is in the database. If you ticked something off earlier, it is already gone from the list.' : 'dueItems() and buildMessage() ran against the Postgres in this tab. Only the hour is pretend.'}</p>
          </div>
        </div>
        <div className="lock" data-sent={sent || undefined}><Device light clock={false}>
          <div className="wall">
          <p className="date">{new Date().toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' })}</p>
          <p className="clock">5:00</p>
          <div className="push" aria-hidden={!sent}>
            <img src="/sabay-icon.svg" alt="" width="36" height="36" />
            <div><b>{message?.title ?? 'Nothing due today'}</b>{(message?.body ?? '').split('\n').map((l) => <span key={l}>{l}</span>)}</div>
          </div>
          </div>
        </Device></div>
      </div>
    </section>
  )
}

export function Closing() {
  const words = useStore((s) => s.words)
  return (
    <footer className="closing">
      <h2>{words === 'plain' ? 'What is real, and what is standing in' : 'What runs, and what is stubbed'}</h2>
      <table>
        <thead><tr><th>Real</th><th>Standing in</th></tr></thead>
        <tbody>{HONEST.map((r) => <tr key={r.real.plain}><td>{r.real[words]}</td><td>{r.standIn[words]}</td></tr>)}</tbody>
      </table>
      <p>The app behind this is private and used every day by two people. Mika, Theo and their week are made up. The map of its {parts.length} parts is generated from the source, so it cannot drift from the code.</p>
      <p className="by">Designed and built by <a href="https://josephduronjr.vercel.app" target="_blank" rel="noreferrer">Joseph Duron Jr.</a></p>
    </footer>
  )
}

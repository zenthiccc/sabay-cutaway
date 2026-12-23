// The story: one pinned stage, drawn from the scroll position. The phones and
// the layers between them are the same objects from the first line to the map.
import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react'
import { addGate, onTrace, type Person } from '../backend/trace'
import { useBoxes } from './hooks'
import { CABLES, NODES, STEPS } from './content'
import { Device } from './Device'
import { arc, bend, fly, middle, shine, type Point } from './light'
import { PLATES, WHO } from './plates'
import { screenSize } from './screen'
import { clamp, ease, glide, mix, redraw, scrollToId, useScrub } from './scroll'
import { openPart, patch, setRoom, useStore } from './store'
import { APP, headOn, isSmall, LAST, nodeAt, onFace, PHONE, plateSize, poseOf, restOf, sceneAt, sizeOf, stepAt, T, tall } from './timeline'
import { reach, startOver, tickAgain, useTrip } from './trip'

const PEOPLE = ['mika', 'theo'] as const

/** Rings the list on a phone at the moment it changes. */
function Ring({ person }: { person: Person }) {
  const on = useStore((s) => s.step === (person === 'mika' ? 0 : LAST))
  const pressed = useTrip((s) => s.tapped !== null)
  const card = useBoxes(person, on).find((b) => b.name === 'ListCard')
  return on && pressed && card ? <div className="ring" style={{ left: card.x - 5, top: APP.y - 19.5 + card.y - 5, width: card.w + 10, height: 102 }} /> : null
}

function PhoneFrame({ person }: { person: Person }) {
  const ready = useStore((s) => s.server !== null || s.failed !== null)
  const usable = useStore((s) => s.act === 'turn')
  const offline = useStore((s) => s.offline && person === 'mika')
  return (
    <Device signal={!offline}>
      <div className="app" inert={!usable}>
        {ready
          ? <iframe title={`${WHO[person]}’s phone, running the app`} src={`/phone.html?as=${person}`} width={APP.w} height={APP.h} />
          : <p role="status">Starting a database in this tab</p>}
      </div>
      <Ring person={person} />
    </Device>
  )
}

/** Where a point inside the app is on the screen, while the phones stand side by side. */
function onPhone(person: Person, at: Point): Point {
  const { w, h } = screenSize()
  const p = poseOf(person === 'mika' ? 0 : LAST, sceneAt(T.turn + 0.1), w, h, useStore.getState().front)
  return { x: p.x + (APP.x + at.x - PHONE.w / 2) * p.s, y: p.y + (APP.y + at.y - PHONE.h / 2) * p.s }
}
/** The line a save takes across the map, from one phone to the other. */
function route(part = [0, 1]): Point[] {
  const cables = [...document.querySelectorAll<SVGPathElement>('.map path[data-route]')]
  return Array.from({ length: 33 }, (_, i) => alongRoute(cables, mix(part[0], part[1], i / 32)))
}
function alongRoute(cables: SVGPathElement[], t: number): Point {
  const f = clamp(t) * cables.length, i = Math.min(cables.length - 1, Math.floor(f))
  const p = cables[i].getPointAtLength(cables[i].getTotalLength() * (f - i))
  return { x: p.x, y: p.y }
}

/** While the visitor is in charge, a save is slowed just enough for the light to fly with it. */
function useFlights(act: string) {
  useEffect(() => {
    if (act !== 'turn' && act !== 'system') return
    let from: Point = { x: 0, y: 0 }, top = from
    return addGate(async (step, e) => {
      if (e.person !== 'mika' && e.person !== 'theo') return
      const phones = useStore.getState().phones, other = e.person === 'mika' ? 'theo' : 'mika'
      if (act === 'system') {
        const back = e.person === 'theo'
        if (step === 'request') await fly(back ? route([1, 0.5]) : route([0, 0.5]), 620)
        if (step === 'announce') await fly(back ? route([0.5, 0]) : route([0.5, 1]), 620)
        return
      }
      const press = phones[e.person]?.lastPress() ?? { x: 196, y: 400 }
      if (step === 'request') {
        from = onPhone(e.person, press)
        const end = onPhone(other, press)
        top = { x: isSmall(innerWidth) ? innerWidth * 0.5 : (from.x + end.x) / 2, y: 84 }
        await fly(bend(from, top, 40), 460)
      }
      if (step === 'refused') await fly(bend(top, from, 40), 460, true)
      if (step === 'announce') await fly(bend(top, onPhone(other, press), 40), 460)
    })
  }, [act])
}

/** Words that stay put while the scene behind them moves, fading at both ends. */
function Caption({ from, to, name, children }: { from: number; to: number; name: string; children: ReactNode }) {
  return <div className="caption" data-from={from} data-to={to} data-name={name}>{children}</div>
}

interface Line { id: number; who: Person | null; text: string }
/** What the two phones and the database are doing, in order. */
function useNews(): Line[] {
  const server = useStore((s) => s.server)
  const on = useStore((s) => s.act === 'turn' || s.act === 'system')
  const [lines, setLines] = useState<Line[]>([])
  useEffect(() => {
    if (!server || !on) return
    let id = 0, told = false
    const say = (who: Person | null, text: string) => setLines((now) => [{ id: Date.now() + id++, who, text }, ...now].slice(0, 5))
    const stopTrace = onTrace((e) => {
      if (e.person !== 'mika' && e.person !== 'theo') return
      if (e.step === 'request') say(e.person, `${WHO[e.person]}’s phone sent a change.`)
      if (e.step === 'write') say(null, `The database saved it in ${Math.max(1, Math.round(e.ms ?? 0))} ms.`)
      if (e.step === 'refused') say(e.person, `The save failed, so ${WHO[e.person]}’s phone took the change back.`)
      if (e.step === 'announce') { told = true; say(null, 'Both phones were told to look again.') }
    })
    let seen = server.log[0]?.id ?? 0
    const stopLog = server.subscribeLog(() => {
      const newest = server.log[0]
      if (newest.id === seen) return
      seen = newest.id
      if (told && newest.method === 'GET' && newest.as !== 'service' && newest.as !== 'stranger') { say(newest.as, `${WHO[newest.as]}’s phone has the new version.`); if (newest.as === 'theo') told = false }
    })
    return () => { stopTrace(); stopLog() }
  }, [server, on])
  return lines
}

function YourTurn() {
  const words = useStore((s) => s.words)
  const server = useStore((s) => s.server)
  const mika = useStore((s) => s.phones.mika)
  const front = useStore((s) => s.front)
  const act = useStore((s) => s.act)
  const news = useNews()
  useFlights(act)
  const [fails, setFails] = useState(false)
  const [offline, setOffline] = useState(false)
  useEffect(() => onTrace((e) => { if (e.step === 'refused') setFails(false) }), [])
  const signal = (off: boolean) => { setOffline(off); patch({ offline: off }); server?.setOffline('mika', off); mika?.setOnline(!off) }
  // A small screen only has room for the top of the phone, so bring the list there.
  const theo = useStore((s) => s.phones.theo)
  const showLists = () => { if (isSmall(innerWidth)) { mika?.showList(); theo?.showList() } }
  useEffect(() => { if (act === 'turn') showLists() }, [act, mika, theo])
  // Faults stay in this chapter. Scrolling on lets anything that was waiting go through.
  const here = act === 'turn'
  useEffect(() => {
    if (here || !server) return
    setFails(false); setOffline(false); patch({ offline: false })
    server.failNextWrite = false
    if (server.isOffline('mika')) { server.setOffline('mika', false); mika?.setOnline(true) }
  }, [here, server, mika])
  return (
    <>
      <h2>{words === 'plain' ? 'Now try to break it' : 'Now inject a fault'}</h2>
      <p>{words === 'plain' ? 'Both phones are yours. Tick something, add something, then make the next save fail and see what the app does about it. Saves are slowed a little so you can follow them.' : 'Both clients are live. Refuse the next write or cut the network, then watch the rollback and the paused mutation. Requests are delayed about a second so you can follow them.'}</p>
      <div className="switches">
        <label><input type="checkbox" role="switch" checked={fails} disabled={!server} onChange={(e) => { setFails(e.target.checked); server!.failNextWrite = e.target.checked }} /><i />{words === 'plain' ? 'Make the next save fail' : 'Refuse the next write'}</label>
        <label><input type="checkbox" role="switch" checked={offline} disabled={!mika} onChange={(e) => signal(e.target.checked)} /><i />{words === 'plain' ? 'Cut Mika’s signal' : 'Take client A offline'}</label>
      </div>
      <div className="acts">
        <button type="button" className="which" onClick={() => { patch({ front: front === 'mika' ? 'theo' : 'mika' }); redraw() }}>Show {front === 'mika' ? 'Theo' : 'Mika'}’s phone</button>
        <button type="button" disabled={!server} onClick={() => { setFails(false); setOffline(false); patch({ offline: false }); void startOver().then(showLists) }}>Start over</button>
      </div>
      <ol className="news" aria-live="polite" aria-label="What just happened">
        {news.length === 0 && <li><i />Waiting for you to change something.</li>}
        {news.map((l) => <li key={l.id}><i data-who={l.who ?? undefined} />{l.text}</li>)}
      </ol>
    </>
  )
}

function SystemMap({ size }: { size: { w: number; h: number } }) {
  const words = useStore((s) => s.words)
  const { w, h } = size
  const at = (key: string) => {
    const n = NODES.find((x) => x.key === key)
    if (n) return nodeAt(n.x, n.y, w, h)
    // Cables meet a phone at its edge, not on its screen.
    const p = poseOf(key === 'mika' ? 0 : LAST, sceneAt(T.end), w, h)
    const side = key === 'mika' ? 1 : -1
    return isSmall(w) ? { x: p.x, y: p.y + PHONE.h * p.s * 0.5 + 6 } : { x: p.x + side * (PHONE.w * p.s * 0.5 + 8), y: p.y }
  }
  return (
    <div className="map">
      <svg width={w} height={h} aria-hidden="true">
        {CABLES.map((c, i) => {
          const a = at(c.from), b = at(c.to), m = (a.x + b.x) / 2
          const d = Math.abs(a.x - b.x) < 40 ? `M${a.x} ${a.y}L${b.x} ${b.y}` : `M${a.x} ${a.y}C${m} ${a.y} ${m} ${b.y} ${b.x} ${b.y}`
          return <path key={`${c.from}-${c.to}`} d={d} pathLength={1} data-route={c.when ? i : undefined} style={{ '--i': i } as CSSProperties} />
        })}
      </svg>
      {NODES.map((n) => {
        const p = nodeAt(n.x, n.y, w, h)
        return <button key={n.key} type="button" className="node" data-key={n.key} style={{ left: p.x, top: p.y }} onClick={() => { openPart(n.part); scrollToId('part') }}><b>{n.name[words]}</b><span>{n.text[words]}</span></button>
      })}
    </div>
  )
}

const sceneCentre = (w: number) => w * (isSmall(w) ? 0.5 : 0.67)

export function Stage() {
  const root = useRef<HTMLElement>(null)
  const words = useStore((s) => s.words)
  const act = useStore((s) => s.act)
  const front = useStore((s) => s.front)
  const failed = useStore((s) => s.failed)
  const mika = useStore((s) => s.phones.mika)
  const [size, setSize] = useState(screenSize)
  const plate = plateSize(size.w)

  const circle = useRef<Point | null>(null)
  useScrub(root, ({ u: raw, p: done, w, h, still, here }) => {
    const el = root.current!
    if (w !== size.w || h !== size.h) setSize(screenSize())
    const u = still ? restOf(raw) : raw
    const sc = sceneAt(u)
    if (sc.act === 'hero') circle.current = mika?.nextCircle() ?? circle.current
    patch({ act: sc.act, step: sc.step })
    if (here) setRoom(sc.dark)
    reach(sc.step)
    el.style.setProperty('--dark', sc.dark.toFixed(3))
    el.style.setProperty('--beam', u < T.turn ? sc.dark.toFixed(3) : '0')
    el.style.setProperty('--map', ease(u, T.system - 0.5, T.system + 0.3).toFixed(3))
    el.style.setProperty('--gone', ease(sc.out, 0, 0.7).toFixed(3))
    el.style.setProperty('--stack', sc.stack.toFixed(3))
    // Something lit on a layer comes on as the light reaches it.
    const hit = (i: number) => (i === 0 ? 1 : i === 1 ? ease(u, T.first - 0.1, T.first + 0.06) : i <= sc.from ? 1 : i === sc.from + 1 ? ease(sc.fall, 0.86, 1) : 0)
    for (const slab of el.querySelectorAll<HTMLElement>('.slab')) {
      const i = Number(slab.dataset.i)
      const p = poseOf(i, sc, w, h, front)
      const size = sizeOf(i, w)
      slab.style.visibility = p.o < 0.01 ? 'hidden' : 'visible'
      const tag = el.querySelector<HTMLElement>(`.tag[data-i="${i}"]`)!
      const named = still ? sc.stack : ease(sc.split * 1.5 - i * 0.055, 0.55, 0.95) * (1 - ease(sc.join * 1.3 - (LAST - i) * 0.02, 0, 0.28))
      tag.style.opacity = named.toFixed(3)
      if (p.o < 0.01) continue
      slab.style.opacity = p.o.toFixed(3)
      slab.style.zIndex = String(sc.turn > 0 ? (i === (isSmall(w) && front === 'mika' ? 0 : LAST) ? 20 : 19) : 10 - i)
      // A phone's depth has to shrink with the rest of it, or a small one looks like a brick.
      const deep = i === 0 || i === LAST ? p.s : 1
      slab.style.transform = `translate3d(${(p.x - size.w / 2).toFixed(2)}px,${(p.y - size.h / 2).toFixed(2)}px,${p.z.toFixed(1)}px) rotateX(${p.rx.toFixed(2)}deg) rotateY(${p.ry.toFixed(2)}deg) rotateZ(${p.rz.toFixed(2)}deg) scale3d(${p.s.toFixed(4)},${p.s.toFixed(4)},${deep.toFixed(4)})`
      slab.toggleAttribute('data-ghost', p.o < 0.995)
      slab.toggleAttribute('data-flat', headOn(p, size, w, h))
      if (PLATES[i]) {
        slab.style.setProperty('--hit', hit(i).toFixed(3))
        slab.style.setProperty('--in', (sc.stack > 0.02 && sc.join === 0 ? 1 : ease(1 - (i - sc.c), 0.35, 1.02)).toFixed(3))
        if (i === 1) slab.style.setProperty('--lift-z', `${mix(9 + Math.min(1, Math.abs(p.rx) / 60) * 9, 3, Math.max(sc.stack, 1 - sc.split)).toFixed(1)}px`)
      }
      const half = isSmall(w) ? 0.335 * w : 0.17 * w
      tag.style.transform = `translate(${(p.x + half + mix(34, 0, named)).toFixed(1)}px,${p.y.toFixed(1)}px)`
    }
    for (const c of el.querySelectorAll<HTMLElement>('.caption')) {
      const from = Number(c.dataset.from), to = from <= 0 && isSmall(w) ? 0.16 : Number(c.dataset.to)
      const enter = from <= 0 ? 1 : still ? Number(u >= from - 0.1) : clamp((u - from + 0.3) / 0.42), exit = still ? Number(u > to) : clamp((u - to) / 0.3)
      c.style.visibility = enter <= 0 || exit >= 1 ? 'hidden' : 'visible'
      c.style.setProperty('--e', enter.toFixed(3))
      c.style.setProperty('--x', (exit * exit).toFixed(3))
    }
    // The services come out of the database, then the light runs the route between them.
    const db = NODES.find((n) => n.key === 'database')!, hub = nodeAt(db.x, db.y, w, h)
    const run = glide(u, T.system + 0.05, T.end - 0.12)
    for (const n of el.querySelectorAll<HTMLElement>('.node')) {
      const i = NODES.findIndex((x) => x.key === n.dataset.key), at = nodeAt(NODES[i].x, NODES[i].y, w, h)
      const t = glide(u, T.system - 0.62 + i * 0.03, T.system - 0.08 + i * 0.03) * (1 - ease(sc.out, i * 0.03, 0.55 + i * 0.03))
      n.style.opacity = ease(t, 0.3, 0.9).toFixed(3)
      n.style.transform = `translate(${((1 - t) * (hub.x - at.x)).toFixed(1)}px,${((1 - t) * (hub.y - at.y)).toFixed(1)}px) scale(${mix(0.6, 1, t).toFixed(3)})`
      const stop = ['door', 'database', 'live'].indexOf(n.dataset.key!)
      n.toggleAttribute('data-on', stop >= 0 && sc.out === 0 && run > (stop + 1) / 4 - 0.02 && run < (stop + 1) / 4 + 0.2)
    }

    // Where the light is.
    const mark = (i: number): Point => {
      if (i === 1) { const t = useTrip.getState().tapped?.at ?? { x: 43, y: 640 }; return onFace(1, { x: APP.x + t.x, y: APP.y + t.y }, w, h) }
      if (i === LAST) return onFace(LAST, { x: APP.x + 120, y: APP.y + 368 }, w, h)
      const slab = el.querySelector(`.slab[data-i="${i}"]`)!, m = slab.querySelector<HTMLElement>('[data-mark]')
      if (!m) return onFace(i, { x: plateSize(w).w / 2, y: plateSize(w).h / 2 }, w, h)
      let x = 0, y = 0
      for (let n: HTMLElement | null = m; n && n !== slab; n = n.offsetParent as HTMLElement | null) { x += n.offsetLeft; y += n.offsetTop }
      return onFace(i, { x: m.dataset.mark === 'before' ? x - 14 : m.tagName === 'LI' ? x + 10 : x + m.offsetWidth / 2, y: y + (m.tagName === 'PRE' ? 28 : m.offsetHeight / 2) }, w, h)
    }
    if (done >= 1 || still) return
    if (u < T.tapEnd) {
      const cue = el.querySelector('.cue i'), at = circle.current ?? { x: 43, y: 640 }
      if (!cue || !mika) return
      const to = onFace(0, { x: APP.x + at.x, y: APP.y + at.y }, w, h), t = ease(u, 0.08, T.tap - 0.14)
      shine({ ...arc(middle(cue), to, isSmall(w) ? -30 : h * 0.12, t), r: mix(6, 8, t), a: 1 - ease(u, T.tap - 0.08, T.tap + 0.1), ring: clamp((u - T.tap + 0.14) / 0.4) })
    } else if (u < T.first) {
      // It sinks through the phone and waits in the first layer.
      const top = poseOf(0, sc, w, h), next = poseOf(1, sc, w, h), t = glide(u, T.stack - 0.15, T.stackEnd + 0.1), land = ease(u, T.first - 0.5, T.first - 0.08), m = mark(1)
      shine({ x: mix(mix(top.x, next.x, t), m.x, land), y: mix(mix(top.y, next.y, t), m.y, land), a: ease(u, T.tapEnd + 0.35, T.tapEnd + 0.7), r: 7, fall: Math.sin(t * Math.PI) * 0.35 + Math.sin(land * Math.PI) * 0.5, ring: clamp((u - T.first + 0.1) / 0.3) })
    } else if (u < stepAt(LAST) + T.dwell) {
      const t = sc.fall, a = mark(sc.from), since = u - stepAt(sc.from)
      if (t === 0) { shine({ ...a, a: 1 - ease(since, -0.02, 0.14), ring: clamp((since + 0.09) / 0.32) }); return }
      const b = mark(sc.from + 1), beam = { x: sceneCentre(w), y: h * (isSmall(w) ? 0.35 : 0.53) }
      const out = ease(t, 0.08, 0.42), into = ease(t, 0.55, 0.88)
      shine({ x: mix(mix(a.x, beam.x, out), b.x, into), y: mix(mix(a.y, beam.y, out), b.y, into), a: ease(t, 0, 0.1), r: 8, fall: Math.sin(clamp((t - 0.12) / 0.72) * Math.PI) ** 1.5, ring: t < 0.5 ? clamp(t / 0.35) : clamp((t - 0.88) / 0.6) })
    } else if (u < T.turn + 0.3) {
      const knob = el.querySelector('.switches i'), t = ease(u, stepAt(LAST) + T.dwell + 0.1, T.turn - 0.02)
      if (knob) shine({ ...arc(mark(LAST), middle(knob), h * 0.16, t), a: ease(u, stepAt(LAST) + T.dwell, stepAt(LAST) + T.dwell + 0.1) * (1 - ease(u, T.turn, T.turn + 0.15)), ring: clamp((u - T.turn + 0.02) / 0.3) })
    } else if (u > T.system - 0.05) {
      const cables = [...el.querySelectorAll<SVGPathElement>('.map path[data-route]')]
      const lights = document.querySelector<HTMLElement>('.lights')
      const end = alongRoute(cables, 1), start = { x: lights?.getBoundingClientRect().left ?? 80, y: h / 2 - (lights?.offsetHeight ?? 200) / 2 + 30 }
      if (sc.out > 0) shine({ ...arc(end, start, -h * 0.1, sc.out) })
      else shine({ ...alongRoute(cables, run), a: ease(u, T.system - 0.05, T.system + 0.05) * (1 - ease(u, T.end - 0.1, T.end)), ring: clamp((u - T.end + 0.14) / 0.3) })
    }
  })

  return (
    <section ref={root} id="story" className="story" style={{ height: `calc(${T.out * 100}svh + 100lvh)` }} aria-label="One tick, followed through the app">
      {STEPS.map((s, k) => <span key={s.key} id={`step-${s.key}`} className="anchor" style={{ top: `${(stepAt(k) + 0.2) * 100}svh` }} />)}
      <span id="break" className="anchor" style={{ top: `${(T.turn + 0.25) * 100}svh` }} />
      <span id="system" className="anchor" style={{ top: `${(T.end - 0.02) * 100}svh` }} />
      <div className="stage" data-act={act}>
        <div className="beam" aria-hidden="true" />
        <SystemMap size={size} />
        <div className="world">
          {STEPS.map((s, i) => {
            const Plate = PLATES[i]
            const size = tall(i) ? PHONE : plate
            return (
              <div key={s.key} className={`slab ${Plate ? (tall(i) ? 'sheet' : 'plate') : 'phone'}`} data-i={i} data-step={s.key} style={{ width: size.w, height: size.h, visibility: 'hidden' }}>
                {Plate ? <Plate /> : <PhoneFrame person={PEOPLE[i === 0 ? 0 : 1]} />}
              </div>
            )
          })}
        </div>
        {STEPS.map((s, i) => <span key={s.key} className="tag" data-i={i} aria-hidden="true">{s.layer[words]}</span>)}

        <Caption name="hero" from={0} to={0.35}>
          <h1>Follow one tick through a working app</h1>
          <p>{words === 'plain'
            ? 'Sabay is a planner two people share. Keep scrolling and a real task gets ticked on Mika’s phone. You go with it, through every layer, until it shows up on Theo’s.'
            : 'Two live React clients on one Postgres database, all in this tab. Your scroll position holds a real mutation at each stage, from the click to the second client’s re-render.'}</p>
          <p className="cue"><i />{mika ? 'Scroll to press it' : failed ? '' : 'Starting the database'}</p>
        </Caption>
        <Caption name="stack" from={T.stack - 0.35} to={T.stackEnd - 0.05}>
          <h2 className="wide">Nine layers</h2>
          <p>{words === 'plain' ? 'This is everything between one phone and the other. The tick goes straight down through the middle.' : 'UI, component tree, cache, API, policy, table, channel, cache, UI. The write goes down through all of them.'}</p>
        </Caption>
        {STEPS.map((s, k) => (
          <Caption key={s.key} name={s.key} from={k === 0 ? T.tap - 0.1 : stepAt(k)} to={k === 0 ? T.tapEnd - 0.15 : stepAt(k) + T.dwell}>
            <p className="layer">{s.layer[words]}</p>
            <h2>{s.title[words]}</h2>
            <p>{s.text[words]}</p>
          </Caption>
        ))}
        <Caption name="turn" from={T.turn - 0.15} to={T.turnEnd}><YourTurn /></Caption>
        <Caption name="system" from={T.system - 0.05} to={T.end + 0.12}>
          <h2>{words === 'plain' ? 'Step back, and this is all of it' : 'The whole system'}</h2>
          <p>{words === 'plain' ? 'Seven services keep two phones in step.' : 'Seven services, two clients.'} <button type="button" className="link" onClick={() => void tickAgain()}>Tick another to-do</button> and watch the route it takes.</p>
        </Caption>
        {failed && <p className="trouble" role="alert">The database could not start in this browser. Try a current version of Chrome, Safari, Edge or Firefox. ({failed})</p>}
      </div>
    </section>
  )
}

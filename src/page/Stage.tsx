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

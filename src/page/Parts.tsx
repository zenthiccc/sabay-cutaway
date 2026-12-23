// Every part of the app on one line, with the connections between them drawn
// as arcs. Opening one shows what it does, what it touches and its source.
import { useEffect, useMemo, useRef, useState, type CSSProperties } from 'react'
import { partOf, parts, stats, type Kind, type Part } from './atlas'
import { useSource } from './code'
import { KIND, plainFor, titleOf } from './content'
import { arc, shine } from './light'
import { ease, redraw, useScrub } from './scroll'
import { openPart, patch, useStore } from './store'

const ORDER: Kind[] = ['component', 'hook', 'client', 'helper', 'server', 'endpoint', 'rule', 'table']
const MANY: Record<Kind, [plain: string, technical: string]> = {
  component: ['Screen parts', 'Components'], hook: ['Behaviours', 'Hooks'], client: ['', ''], helper: ['Small tools', 'Helpers'],
  server: ['Server', 'Server'], endpoint: ['', ''], rule: ['', ''], table: ['Tables', 'Tables'],
}
const W = 1200, BASE = 330, H = 460, GAP = 14
const { bars, groups, arcs } = (() => {
  const sorted = ORDER.map((k) => parts.filter((p) => p.kind === k).sort((a, b) => b.end - b.start - (a.end - a.start)))
  const step = (W - GAP * (ORDER.length - 1)) / parts.length
  const bars = new Map<string, { part: Part; x: number; w: number; h: number }>()
  const groups: { kind: Kind; x: number }[] = []
  let x = 0
  for (const [i, list] of sorted.entries()) {
    groups.push({ kind: ORDER[i], x })
    for (const part of list) { bars.set(part.id, { part, x: x + step / 2, w: step * 0.62, h: 6 + Math.sqrt(part.end - part.start + 1) * 6.2 }); x += step }
    x += GAP
  }
  const arcs = parts.flatMap((p) => p.uses.map((to) => {
    const a = bars.get(p.id)!.x, b = bars.get(to)!.x
    const r = Math.abs(a - b) / 2
    return { from: p.id, to, d: `M${a.toFixed(1)} ${BASE}A${r.toFixed(1)} ${Math.min(r, 316).toFixed(1)} 0 0 ${a < b ? 1 : 0} ${b.toFixed(1)} ${BASE}` }
  }))
  return { bars, groups, arcs }
})()

function Field() {
  const ref = useRef<HTMLDivElement>(null)
  const words = useStore((s) => s.words)
  const open = useStore((s) => s.part)
  const [over, setOver] = useState<string | null>(null)
  const chosen = bars.get(open)!
  useScrub(ref, ({ p, w, h, still }) => {
    const el = ref.current!
    el.style.setProperty('--grow', still ? '1' : ease(p, 0.2, 0.86).toFixed(3))
    if (still) return
    // The light lands on the open part, and the rest of the app grows out from there.
    const r = el.querySelector('svg')!.getBoundingClientRect()
    if (p > 0.04 && r.bottom > 60) {
      const icon = document.querySelector('.push img')?.getBoundingClientRect(), from = { x: icon ? icon.left + icon.width / 2 : w * 0.62, y: Math.max(70, icon?.top ?? h * 0.2) }
      const spot = { x: r.left + (chosen.x / W) * r.width, y: r.top + (BASE / H) * r.height }
      shine({ ...arc(from, spot, 50, ease(p, 0.04, 0.34)), r: w < 860 ? 4 : 6, a: ease(p, 0.04, 0.14), ring: Math.min(1, Math.max(0, (p - 0.32) / 0.22)) })
    }
  }, 'enter')
  useEffect(() => { redraw() }, [open])
  const shown = over ?? open
  const near = useMemo(() => { const p = partOf(shown)!; return new Set([...p.uses, ...p.usedBy]) }, [shown])
  const nearest = (e: React.PointerEvent | React.MouseEvent) => {
    const r = e.currentTarget.getBoundingClientRect()
    const x = ((e.clientX - r.left) / r.width) * W
    let best: string | null = null, gap = 14
    for (const [id, b] of bars) if (Math.abs(b.x - x) < gap) { gap = Math.abs(b.x - x); best = id }
    return best
  }
  const label = bars.get(shown)!
  return (
    <div ref={ref} className="field">
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`${parts.length} parts and ${stats.links} connections. Use the search box to open one by name.`}
        onPointerMove={(e) => e.pointerType === 'mouse' && setOver(nearest(e))} onPointerLeave={() => setOver(null)} onClick={(e) => { const id = nearest(e); if (id) openPart(id) }}>
        <g className="arcs">{arcs.map((a) => <path key={`${a.from}>${a.to}`} d={a.d} pathLength={1} style={{ '--d': (Math.min(Math.abs(bars.get(a.from)!.x - chosen.x), Math.abs(bars.get(a.to)!.x - chosen.x)) / W).toFixed(2) } as CSSProperties} data-on={a.from === shown ? 'out' : a.to === shown ? 'in' : undefined} />)}</g>
        <g className="bars">{[...bars.values()].map((b) => <rect key={b.part.id} x={b.x - b.w / 2} y={BASE + 4} width={b.w} height={b.h} rx={1} style={{ '--d': (Math.abs(b.x - chosen.x) / W).toFixed(2) } as CSSProperties} data-on={b.part.id === shown ? 'here' : near.has(b.part.id) ? 'near' : undefined} />)}</g>
        <g className="groups">{groups.filter((g) => MANY[g.kind][0]).map((g) => <text key={g.kind} x={g.x} y={H - 6}>{MANY[g.kind][words === 'plain' ? 0 : 1]}</text>)}</g>
      </svg>
      <p className="over" style={{ left: `${Math.min(86, Math.max(8, (label.x / W) * 100))}%` }}>{titleOf(shown, label.part.name, words)}</p>
    </div>
  )
}

function Links({ ids, title, none }: { ids: string[]; title: string; none: string }) {
  const words = useStore((s) => s.words)
  const [all, setAll] = useState(false)
  const shown = all ? ids : ids.slice(0, 8)
  return (
    <div className="links">
      <h4>{title}</h4>
      {ids.length === 0 ? <p>{none}</p> : (
        <ul>
          {shown.map((id) => <li key={id}><button type="button" onClick={() => openPart(id)}>{titleOf(id, partOf(id)!.name, words)}</button></li>)}
          {ids.length > 8 && <li><button type="button" className="more" onClick={() => setAll(!all)}>{all ? 'Show fewer' : `${ids.length - 8} more`}</button></li>}
        </ul>
      )}
    </div>
  )
}

function Finder() {
  const words = useStore((s) => s.words)
  const [text, setText] = useState('')
  const [pick, setPick] = useState(0)
  const q = text.trim().toLowerCase()
  const score = (n: string) => (n === q ? 0 : n.startsWith(q) ? 1 : n.includes(q) ? 2 : 9)
  const found = q ? parts.map((p) => ({ p, at: Math.min(score(p.name.toLowerCase()), score(titleOf(p.id, p.name, 'plain').toLowerCase())) })).filter((f) => f.at < 9).sort((a, b) => a.at - b.at).slice(0, 7).map((f) => f.p) : []
  const choose = (id: string) => { openPart(id); setText('') }
  return (
    <div className="finder">
      <input type="search" role="combobox" aria-expanded={found.length > 0} aria-controls="found" aria-label="Find a part by name" placeholder="Find a part by name" value={text}
        onChange={(e) => { setText(e.target.value); setPick(0) }}
        onKeyDown={(e) => {
          if (e.key === 'ArrowDown') { e.preventDefault(); setPick((n) => Math.min(found.length - 1, n + 1)) }
          if (e.key === 'ArrowUp') { e.preventDefault(); setPick((n) => Math.max(0, n - 1)) }
          if (e.key === 'Enter' && found[pick]) choose(found[pick].id)
          if (e.key === 'Escape') setText('')
        }} />
      {q && <ul id="found" role="listbox">{found.length === 0 ? <li className="none">No part has that name.</li> : found.map((p, i) => <li key={p.id} role="option" aria-selected={i === pick}><button type="button" tabIndex={-1} onClick={() => choose(p.id)}><b>{titleOf(p.id, p.name, words)}</b><span>{KIND[p.kind][words]}</span></button></li>)}</ul>}
    </div>
  )
}

const START = ['TodoRow', 'useRowMutations', 'sql:is_member', 'send-notifications', 'table:todos', 'Timetable']

export function Parts() {
  const ref = useRef<HTMLElement>(null)
  const pane = useRef<HTMLDivElement>(null)
  const words = useStore((s) => s.words)
  const id = useStore((s) => s.part)
  const part = partOf(id)!
  const lines = useSource(part)
  // From here down the page is light, and the bar changes as the edge passes under it.
  useScrub(ref, ({ here, past }) => patch({ dark: !here && past === 0 }))
  useEffect(() => { pane.current?.scrollTo(0, 0) }, [id])
  const plain = words === 'plain'
  return (
    <section ref={ref} id="parts" className="parts" aria-label="Every part of the app">
      <header>
        <h2>{plain ? 'Every part is open' : 'The dependency graph, and all of the source'}</h2>
        <p>{plain
          ? `The app is ${parts.length} parts with ${stats.links} connections between them. Longer bars are longer pieces of code. Pick one to see what it does, what it touches and how it is written.`
          : `${parts.length} symbols, ${stats.links} edges, ${stats.lines.toLocaleString('en-US')} lines, parsed from the source at build time. Bar length follows lines of code.`}</p>
        <Finder />
      </header>
      <Field />
      <div className="starts" role="group" aria-label="Good places to start">{START.map((s) => <button key={s} type="button" aria-pressed={s === id} onClick={() => openPart(s)}>{titleOf(s, partOf(s)!.name, words)}</button>)}</div>
      <article id="part" className="detail">
        <div className="about" key={`${id}${words}`}>
          <h3>{titleOf(id, part.name, words)}</h3>
          <p>{plainFor(id, part.kind)}</p>
          {!plain && part.doc && <p className="quiet">{part.doc}</p>}
          <p className="quiet">{plain ? `${KIND[part.kind].plain}. In the code it is called ` : `${KIND[part.kind].technical}, `}<code>{plain ? part.name : `${part.file.replace(/^app\//, '')}:${part.start}`}</code></p>
          <Links key={`out${id}`} ids={part.uses} title={plain ? 'Relies on' : 'Uses'} none="Nothing else. It stands on its own." />
          <Links key={`in${id}`} ids={part.usedBy} title={plain ? 'Relied on by' : 'Used by'} none={part.kind === 'endpoint' || part.kind === 'component' ? 'Nothing. It is started from outside.' : 'Nothing else in the app.'} />
        </div>
        <div ref={pane} className="pane" tabIndex={0} role="region" aria-label={`Source of ${part.name}`}
          onClick={(e) => { const next = (e.target as HTMLElement).closest<HTMLElement>('[data-part]')?.dataset.part; if (next) openPart(next) }}>
          {lines?.map((l) => (
            <div key={l.n} className="line" data-mark={l.note ? true : undefined}>
              <span className="n" aria-hidden="true">{l.n}</span><code dangerouslySetInnerHTML={{ __html: l.html }} />
              {l.note && <p className="note">{l.note}</p>}
            </div>
          ))}
        </div>
      </article>
    </section>
  )
}

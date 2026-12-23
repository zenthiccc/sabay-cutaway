// Every part of the app on one line, with the connections between them drawn
// as arcs. Opening one shows what it does, what it touches and its source.
import { useEffect, useMemo, useRef, useState, type CSSProperties } from 'react'
import { partOf, parts, stats, type Kind, type Part } from './atlas'
import { useSource } from './code'
import { KIND, plainFor, titleOf } from './content'
import { arc, shine } from './light'
import { ease, redraw, useScrub } from './scroll'
import { openPart, setRoom, useStore } from './store'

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

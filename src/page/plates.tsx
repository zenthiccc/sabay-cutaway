// What is on each layer between the two phones. All of it is read from the
// running app and database; the lit part is where the tick is.
import { useEffect, useState } from 'react'
import type { LogEntry } from '../backend/server'
import type { Person } from '../backend/trace'
import { componentId, tables } from './atlas'
import { STEPS, TABLE_WORDS, titleOf } from './content'
import { useBoxes, useLog, useRowsOf } from './hooks'
import { useStore } from './store'
import { APP } from './timeline'
import { useTrip } from './trip'

export const WHO = { mika: 'Mika', theo: 'Theo', stranger: 'A stranger', service: 'The server' } as const
interface Todo { id: string; list_id: string; title: string; done: boolean }

const useWords = () => useStore((s) => s.words)
const useStep = () => useStore((s) => s.step)
/** The row being followed, once it has been pressed. */
const useTitle = () => useTrip((s) => s.tapped?.title ?? null)

/** The screen as parts inside parts, each raised by how deep it sits. */
export function Pieces() {
  const words = useWords()
  const tapped = useTrip((s) => s.tapped)
  const live = useBoxes('mika', !tapped)
  const boxes = tapped?.boxes ?? live
  const lit = tapped?.path ?? []
  return (
    <div className="pieces" style={{ left: APP.x, top: APP.y }}>
      {boxes.map((b, i) => {
        if (b.y > 696 || b.y + b.h < 0 || b.x > APP.w - 5 || (b.h > 770 && b.depth > 1)) return null
        const at = lit.indexOf(i)
        const named = at === 0 || (at > 0 && boxes[i].name !== boxes[lit[at - 1]].name && b.h < 700)
        return (
          <div key={i} className="piece" data-lit={at >= 0 ? (at === 0 ? 'here' : 'around') : undefined}
            style={{ left: b.x, top: b.y, width: Math.min(b.w, APP.w - b.x), height: Math.min(b.h, APP.h - b.y), transform: `translateZ(calc(${Math.min(b.depth, 9)} * var(--lift-z, 9px)))` }}>
            {named && <span>{titleOf(componentId(b.name) ?? '', b.name, words)}</span>}
          </div>
        )
      })}
    </div>
  )
}

import { useEffect, useState, useSyncExternalStore } from 'react'
import type { Person } from '../backend/trace'
import type { Box } from '../phone/inspect'
import { componentNames } from './atlas'
import { useStore } from './store'

const same = (a: Box[], b: Box[]) =>
  a.length === b.length && a.every((box, i) => box.name === b[i].name && Math.abs(box.x - b[i].x) < 1 && Math.abs(box.y - b[i].y) < 1 && Math.abs(box.h - b[i].h) < 1)

/** The components on a phone right now. Looks again a few times a second while it matters. */
export function useBoxes(person: Person, on: boolean): Box[] {
  const phone = useStore((s) => s.phones[person])
  const [boxes, setBoxes] = useState<Box[]>([])
  useEffect(() => {
    if (!on || !phone) return
    const look = () => {
      if (document.hidden) return
      const next = phone.inspect(componentNames)
      setBoxes((now) => (same(now, next) ? now : next))
    }
    look()
    const timer = setInterval(look, 220)
    return () => clearInterval(timer)
  }, [phone, on])
  return boxes
}

const none = () => () => {}
export function useLog() {
  const server = useStore((s) => s.server)
  return useSyncExternalStore(server ? (run) => server.subscribeLog(run) : none, () => server?.log ?? EMPTY)
}
const EMPTY: never[] = []

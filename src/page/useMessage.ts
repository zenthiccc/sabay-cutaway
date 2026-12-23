// The morning message, written by the app's own server code (app/server/digest.js)
// from what is in the database right now.
import { useEffect, useState } from 'react'
import { buildMessage, dueItems } from '../../app/server/digest.js'
import { todayISO } from '../../app/src/lib/dates'
import { createDemoClient } from '../backend/client'
import { PEOPLE } from '../backend/seed'
import type { Person } from '../backend/trace'
import { useStore } from './store'

export function useMessage(person: Person) {
  const server = useStore((s) => s.server)
  const [message, setMessage] = useState<{ title: string; body: string } | null>(null)
  useEffect(() => {
    if (!server) return
    let live = true
    const today = todayISO()
    const write = async () => {
      const items = await dueItems(createDemoClient(async () => server, 'service') as never, PEOPLE[person], today)
      if (live) setMessage(buildMessage(items, today))
    }
    void write()
    const stop = server.onChange(() => void write())
    return () => { live = false; stop() }
  }, [server, person])
  return message
}

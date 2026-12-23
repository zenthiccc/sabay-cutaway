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

interface CacheRow { table: string; count: number; busy: boolean; stale: boolean }
/** What a phone holds in its query cache at this moment. */
export function useCache(person: Person): { rows: CacheRow[]; todos: Todo[] } {
  const phone = useStore((s) => s.phones[person])
  const [cache, setCache] = useState<{ rows: CacheRow[]; todos: Todo[] }>({ rows: [], todos: [] })
  useEffect(() => {
    if (!phone) return
    const read = () => setCache({
      rows: phone.queryClient.getQueryCache().getAll().filter((q) => Array.isArray(q.state.data))
        .map((q) => ({ table: String(q.queryKey[0]), count: (q.state.data as unknown[]).length, busy: q.state.fetchStatus === 'fetching', stale: q.state.isInvalidated })),
      todos: phone.queryClient.getQueryData<Todo[]>(['todos']) ?? [],
    })
    read()
    let queued = false
    // The cache reports several changes at a time; one look afterwards is enough.
    const stop = phone.queryClient.getQueryCache().subscribe(() => {
      if (queued) return
      queued = true
      setTimeout(() => { queued = false; read() }, 30)
    })
    return () => stop()
  }, [phone])
  return cache
}

const Tick = ({ on }: { on: boolean }) => <svg className="tick" data-on={on || undefined} viewBox="0 0 20 20" role="img" aria-label={on ? 'done' : 'not done'}><circle cx="10" cy="10" r="8.500" /><path pathLength="1" d="m6.200 10.300 2.600 2.600 5-5.300" /></svg>

/** Rows around the one being followed, so it is always in view. */
function around<T extends { title: string }>(rows: T[], title: string | null, n: number): T[] {
  const i = Math.max(0, rows.findIndex((r) => r.title === title))
  const from = Math.max(0, Math.min(i - 1, rows.length - n))
  return rows.slice(from, from + n)
}

export function Memory({ person }: { person: Person }) {
  const words = useWords()
  const title = useTitle()
  const { rows, todos } = useCache(person)
  const state = rows.find((r) => r.table === 'todos')
  const mine = person === 'mika'
  const kept = mine ? todos.find((t) => t.title === title) : undefined
  return (
    <div className="plate-in split">
      <div>
        <h3>{words === 'plain' ? 'To-dos on this phone' : "getQueryData(['todos'])"}</h3>
        <ul className="rows">{around(todos, title, 6).map((t) => <li key={t.id} data-lit={t.title === title || undefined} data-mark={t.title === title && person === 'mika' ? 'middle' : undefined}><Tick on={t.done} />{t.title}</li>)}</ul>
      </div>
      <div>
        {mine ? (
          <>
            <h3>{words === 'plain' ? 'Kept in case it fails' : 'context.previous'}</h3>
            {kept ? <ul className="rows ghost"><li><Tick on={false} />{kept.title}</li></ul> : <p className="quiet">{words === 'plain' ? 'Nothing to keep yet.' : 'undefined'}</p>}
          </>
        ) : (
          <>
            <h3>{words === 'plain' ? 'Is it up to date?' : 'Query state'}</h3>
            <ul className="states">{rows.slice(0, 6).map((r) => {
              const old = r.busy || r.stale
              return <li key={r.table} data-lit={(r.table === 'todos' && old) || undefined} data-mark={r.table === 'todos' ? 'before' : undefined}><span>{words === 'plain' ? (TABLE_WORDS[r.table] ?? r.table) : r.table}</span><em>{old ? (words === 'plain' ? 'Asking again' : 'fetching') : words === 'plain' ? 'Yes' : 'fresh'}</em></li>
            })}</ul>
          </>
        )}
        {mine && <p className="quiet">{words === 'plain' ? `${rows.length} kinds of items are already on the phone, so this screen opens at once.` : `${rows.length} queries cached, status ${state?.busy ? 'fetching' : 'idle'}.`}</p>}
      </div>
    </div>
  )
}

const VERB: Record<LogEntry['method'], string> = { GET: 'asked for', PATCH: 'changed', POST: 'added to', DELETE: 'removed from' }
export function Request() {
  const words = useWords()
  const title = useTitle()
  const sent = useTrip((s) => s.facts.request)
  const log = useLog().filter((e) => e.as === 'mika' || e.as === 'theo')
  const body = sent?.body
  return (
    <div className="plate-in">
      {words === 'plain' ? (
        <>
          <h3>From Mika’s phone</h3>
          <dl className="letter" data-lit={sent ? true : undefined}>
            <div><dt>Which to-do</dt><dd>{sent ? title : 'Nothing sent yet'}</dd></div>
            <div><dt>What changed</dt><dd data-mark="before">{sent ? 'It is done now' : ' '}</dd></div>
          </dl>
          <h3>Other requests, a moment ago</h3>
          <ul className="log">{log.slice(0, 3).map((e) => <li key={e.id}><span>{WHO[e.as]}’s phone {VERB[e.method]} {(TABLE_WORDS[e.table] ?? e.table).toLowerCase()}</span><em>{e.ms < 1 ? 'under 1' : Math.round(e.ms)} ms</em></li>)}</ul>
        </>
      ) : (
        <>
          <pre className="wire" data-mark="before" data-lit={sent ? true : undefined}>{sent ? `${sent.detail!.replace('?', '\n  ?')}\nauthorization: Bearer <mika>\n\n${JSON.stringify(body, null, 2)}` : 'No write yet.'}</pre>
          <h3>Before it</h3>
          <ul className="log">{log.slice(0, 3).map((e) => <li key={e.id}><code>{e.method} /{e.table}</code><em>{e.status}, {e.rows} rows, {e.ms.toFixed(1)} ms</em></li>)}</ul>
        </>
      )}
    </div>
  )
}

interface Verdict { member: boolean; rows: number; refused: string | null }
/** Asks the database itself, once as Mika and once as someone it has never heard of. */
export function Access() {
  const words = useWords()
  const server = useStore((s) => s.server)
  const due = useStep() >= 3
  const [says, setSays] = useState<Partial<Record<'mika' | 'stranger', Verdict>>>({})
  useEffect(() => {
    if (!server || !due) return
    let live = true
    void (async () => {
      for (const who of ['mika', 'stranger'] as const) {
        const member = await server.isMember(who)
        const read = await server.request({ as: who, method: 'GET', table: 'todos' })
        // Only the stranger tries to write, and is refused, so nothing is changed.
        const write = who === 'stranger' ? await server.request({ as: who, method: 'POST', table: 'countdowns', body: { title: 'Let me in', target_date: '2030-01-01' } }) : null
        if (live) setSays((s) => ({ ...s, [who]: { member, rows: read.data?.length ?? 0, refused: write?.error?.message ?? null } }))
      }
    })()
    return () => { live = false }
  }, [server, due])
  return (
    <div className="plate-in">
      <div className="split even">
        {(['mika', 'stranger'] as const).map((who) => {
          const v = says[who]
          return (
            <div key={who} className="verdict" data-who={who} data-lit={(who === 'mika' && v) || undefined}>
              <h3>{WHO[who]}</h3>
              <strong data-mark={who === 'mika' ? 'before' : undefined}>{!v ? 'Asking' : words === 'plain' ? (v.member ? 'Allowed' : 'Refused') : `is_member() = ${v.member}`}</strong>
              {v && <p>{words === 'plain' ? (v.member ? `Can see ${v.rows} to-dos and change them.` : `Sees ${v.rows} to-dos. Tried to add something and was turned away.`) : `select: ${v.rows} rows`}</p>}
              {v?.refused && words === 'technical' && <p>insert: {v.refused}</p>}
            </div>
          )
        })}
      </div>
      <h3>{words === 'plain' ? 'The whole rule, as written in the database' : 'The policy on todos'}</h3>
      <pre className="wire">{tables.todos.policies[0].sql}</pre>
    </div>
  )
}

export function Table() {
  const words = useWords()
  const title = useTitle()
  const step = useStep()
  const rows = useRowsOf<Todo & { at: string }>(`select id, list_id, title, done, updated_at as at from public.todos order by created_at, id`, step)
  const plain = words === 'plain'
  return (
    <div className="plate-in">
      <table>
        <thead><tr><th>{plain ? 'To-do' : 'title'}</th><th>{plain ? 'Done' : 'done'}</th><th>{plain ? 'Last changed' : 'updated_at'}</th></tr></thead>
        <tbody>{around(rows ?? [], title, 7).map((r) => (
          <tr key={r.id} data-lit={(r.title === title && step >= 4) || undefined}><td>{r.title}</td><td data-mark={r.title === title ? 'before' : undefined}>{r.title === title && r.done && step >= 4 ? <span className="flip" data-was={plain ? 'No' : 'false'}><b>{plain ? 'Yes' : 'true'}</b></span> : plain ? (r.done ? 'Yes' : 'No') : String(r.done)}</td><td>{new Date(r.at).toLocaleTimeString('en-GB')}</td></tr>
        ))}</tbody>
      </table>
    </div>
  )
}

export function Broadcast() {
  const words = useWords()
  const called = useTrip((s) => s.facts.announce)
  return (
    <div className="plate-in broadcast" data-lit={called ? true : undefined}>
      <svg viewBox="0 0 600 150" preserveAspectRatio="none" aria-hidden="true"><path d="M300 150V96C300 60 90 74 90 0M300 96C300 60 510 74 510 0" /><path className="lit" pathLength="1" d="M300 150V96C300 60 90 74 90 0" /><path className="lit" pathLength="1" d="M300 150V96C300 60 510 74 510 0" /></svg><u data-mark="middle" aria-hidden="true" />
      <p className="ends"><span>{words === 'plain' ? 'Mika’s phone' : 'client A'}</span><span>{words === 'plain' ? 'Theo’s phone' : 'client B'}</span></p>
      <h3>{words === 'plain' ? 'What the phones take from it' : 'postgres_changes'}</h3>
      {words === 'plain' ? <strong>{called ? '“To-dos changed.”' : 'Quiet for now.'}</strong> : <pre className="wire">{called ? `{ schema: 'public', table: '${called.table}', eventType: 'UPDATE' }` : 'No events yet.'}</pre>}
    </div>
  )
}

export const PLATES = [null, Pieces, () => <Memory person="mika" />, Request, Access, Table, Broadcast, () => <Memory person="theo" />, null]
if (PLATES.length !== STEPS.length) throw new Error('Every step needs a layer')

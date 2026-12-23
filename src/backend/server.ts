// Stands in for the hosted parts of Supabase: the data API, the live channel
// and presence. Requests go to the in-browser Postgres as the person who sent
// them, so the database's own access rules decide what they get.
import type { PGlite, Transaction } from '@electric-sql/pglite'
import { fill, openDatabase } from './db'
import { PEOPLE } from './seed'
import { trace, type Caller, type Person } from './trace'

export interface Filter { column: string; op: 'eq' | 'in'; value: unknown }
export interface ApiRequest {
  as: Caller
  method: 'GET' | 'POST' | 'PATCH' | 'DELETE'
  table: string
  columns?: string
  filters?: Filter[]
  order?: string[]
  range?: [number, number]
  body?: Record<string, unknown>
}
export interface ApiError { message: string; code?: string }
export interface ApiResult { data: unknown[] | null; error: ApiError | null }

export interface LogEntry {
  id: number
  at: number
  as: Caller
  method: ApiRequest['method']
  path: string
  table: string
  sql: string
  status: number
  rows: number
  ms: number
}

const NAME = /^[a-z_]+$/
function ident(name: string) {
  if (!NAME.test(name)) throw new Error(`Bad name: ${name}`)
  return `"${name}"`
}

/** The address supabase-js would call for this request. */
export function pathOf(req: ApiRequest): string {
  const query = [
    req.columns && req.method === 'GET' ? `select=${req.columns.replace(/\s/g, '')}` : '',
    ...(req.filters ?? []).map((f) => `${f.column}=${f.op}.${f.op === 'in' ? `(${(f.value as unknown[]).join(',')})` : String(f.value)}`),
    req.order?.length ? `order=${req.order.join(',')}` : '',
  ].filter(Boolean)
  return `/rest/v1/${req.table}${query.length ? `?${query.join('&')}` : ''}`
}

/** Builds the statement for a request. Values are always parameters. */
export function toSql(req: ApiRequest): { sql: string; params: unknown[] } {
  const params: unknown[] = []
  const param = (value: unknown) => {
    params.push(value !== null && typeof value === 'object' ? JSON.stringify(value) : value)
    return `$${params.length}`
  }
  const table = `public.${ident(req.table)}`
  const where = () => {
    const parts = (req.filters ?? []).map((f) => {
      if (f.op === 'eq') return `${ident(f.column)} = ${param(f.value)}`
      const values = f.value as unknown[]
      return values.length ? `${ident(f.column)} in (${values.map(param).join(', ')})` : 'false'
    })
    return parts.length ? ` where ${parts.join(' and ')}` : ''
  }

  if (req.method === 'GET') {
    const columns = !req.columns || req.columns === '*' ? '*' : req.columns.split(',').map((c) => ident(c.trim())).join(', ')
    let sql = `select ${columns} from ${table}${where()}`
    if (req.order?.length) sql += ` order by ${req.order.map(ident).join(', ')}`
    if (req.range) sql += ` limit ${Number(req.range[1] - req.range[0] + 1)} offset ${Number(req.range[0])}`
    return { sql, params }
  }
  if (req.method === 'POST') {
    const names = Object.keys(req.body!)
    return { sql: `insert into ${table} (${names.map(ident).join(', ')}) values (${names.map((n) => param(req.body![n])).join(', ')})`, params }
  }
  if (req.method === 'PATCH') {
    const set = Object.entries(req.body!).map(([n, v]) => `${ident(n)} = ${param(v)}`).join(', ')
    return { sql: `update ${table} set ${set}${where()}`, params }
  }
  // An unfiltered delete is refused, as Supabase does.
  if (!req.filters?.length) throw new Error('DELETE requires a WHERE clause')
  return { sql: `delete from ${table}${where()}`, params }
}

export type Presence = Record<string, { active: boolean }[]>
type ChangeListener = (change: { table: string; eventType: string }) => void

export class Server {
  private changeListeners = new Set<ChangeListener>()
  private presence: Presence = {}
  private presenceListeners = new Set<() => void>()
  private offline = new Set<Caller>()
  private nextLog = 1
  log: LogEntry[] = []
  /** The next write is refused, once, as if the database could not save it. */
  failNextWrite = false
  /** Lets the guided walk hold a read until its step is on screen. */
  beforeRead: ((req: ApiRequest) => Promise<void> | void) | null = null
  private onLog = new Set<() => void>()

  readonly db: PGlite
  private constructor(db: PGlite) {
    this.db = db
  }

  static async start(db?: PGlite): Promise<Server> {
    const server = new Server(db ?? (await openDatabase()))
    await server.db.listen('changes', (payload) => server.announce(JSON.parse(payload)))
    return server
  }

  private pendingChanges: { table: string; eventType: string }[] = []
  private holding = 0
  private announce(change: { table: string; eventType: string }) {
    // While a write is being walked through, its announcement waits its turn.
    if (this.holding > 0) this.pendingChanges.push(change)
    else this.deliver(change)
  }
  private deliver(change: { table: string; eventType: string }) {
    for (const listener of [...this.changeListeners]) listener(change)
  }

  onChange(listener: ChangeListener) {
    this.changeListeners.add(listener)
    return () => void this.changeListeners.delete(listener)
  }
  subscribeLog(listener: () => void) {
    this.onLog.add(listener)
    return () => void this.onLog.delete(listener)
  }

  setOffline(person: Person, offline: boolean) {
    if (offline) this.offline.add(person)
    else this.offline.delete(person)
  }
  isOffline(person: Caller) {
    return this.offline.has(person)
  }

  // Presence: who has the app open. Kept in memory only, as in the real app.
  track(key: string, state: { active: boolean } | null) {
    if (state) this.presence = { ...this.presence, [key]: [state] }
    else {
      const { [key]: _gone, ...rest } = this.presence
      this.presence = rest
    }
    for (const listener of this.presenceListeners) listener()
  }
  presenceState() {
    return this.presence
  }
  onPresence(listener: () => void) {
    this.presenceListeners.add(listener)
    return () => void this.presenceListeners.delete(listener)
  }

  private async actAs(tx: Transaction, as: Caller) {
    if (as === 'service') {
      await tx.exec('set local role service_role')
      return
    }
    await tx.query(`select set_config('request.jwt.claims', $1, true)`, [JSON.stringify({ sub: PEOPLE[as], role: 'authenticated' })])
    await tx.exec('set local role authenticated')
  }

  /** Asks the database's own function whether this caller is on the list. */
  async isMember(as: Exclude<Caller, 'service'>): Promise<boolean> {
    return this.db.transaction(async (tx) => {
      await this.actAs(tx, as)
      const { rows } = await tx.query<{ ok: boolean }>('select public.is_member() as ok')
      return rows[0].ok
    })
  }

  async request(req: ApiRequest): Promise<ApiResult> {
    if (this.offline.has(req.as)) return { data: null, error: { message: 'Failed to fetch' } }
    const write = req.method !== 'GET'
    const title = typeof req.body?.title === 'string' ? req.body.title : undefined
    if (write) {
      await trace({ step: 'request', person: req.as, table: req.table, title, detail: `${req.method} ${pathOf(req)}`, body: req.body })
      this.holding += 1
    }
    if (!write) await this.beforeRead?.(req)
    const started = performance.now()
    let sql = ''
    let member = false
    let result: ApiResult
    let rows = 0
    let status = 200
    try {
      const built = toSql(req)
      sql = built.sql
      const out = await this.db.transaction(async (tx) => {
        await this.actAs(tx, req.as)
        if (req.as === 'service') member = true
        else member = (await tx.query<{ ok: boolean }>('select public.is_member() as ok')).rows[0].ok
        if (write && this.failNextWrite) {
          this.failNextWrite = false
          throw new Error('The database could not save the row')
        }
        if (!write) {
          // The rows as JSON text built by Postgres, which is what the real API returns.
          const res = await tx.query<{ body: unknown[] }>(`select coalesce(json_agg(t), '[]'::json) as body from (${sql}) t`, built.params)
          return { data: res.rows[0].body, count: res.rows[0].body.length }
        }
        const res = await tx.query(sql, built.params)
        return { data: null, count: res.affectedRows ?? 0 }
      })
      rows = out.count
      status = write ? (req.method === 'POST' ? 201 : 204) : 200
      result = { data: out.data, error: null }
    } catch (error) {
      const e = error as { message: string; code?: string }
      status = e.code === '42501' ? 403 : 500
      result = { data: null, error: { message: e.message, code: e.code } }
    }
    const ms = performance.now() - started
    this.log = [
      { id: this.nextLog++, at: Date.now(), as: req.as, method: req.method, path: pathOf(req), table: req.table, sql, status, rows, ms },
      ...this.log,
    ].slice(0, 60)
    for (const listener of this.onLog) listener()

    if (write) {
      try {
        await trace({ step: 'access', person: req.as, table: req.table, detail: member ? 'is_member() returned true' : 'is_member() returned false', ms })
        if (result.error) await trace({ step: 'refused', person: req.as, table: req.table, detail: result.error.message })
        else await trace({ step: 'write', person: req.as, table: req.table, title, detail: sql, ms })
        if (!result.error && rows > 0) await trace({ step: 'announce', person: req.as, table: req.table, detail: `postgres_changes on ${req.table}` })
      } finally {
        this.holding -= 1
        if (this.holding === 0) for (const change of this.pendingChanges.splice(0)) this.deliver(change)
      }
    }
    return result
  }

  /** Reads for the cutaway itself, outside the app's own traffic. */
  async peek<T>(sql: string, params: unknown[] = []): Promise<T[]> {
    return (await this.db.query<T>(sql, params)).rows
  }

  /** Puts the made-up week back. */
  async reset() {
    await this.db.transaction(async (tx) => {
      await tx.exec('truncate public.profiles, public.countdowns cascade')
      await fill(tx as unknown as PGlite)
    })
    this.failNextWrite = false
  }
}

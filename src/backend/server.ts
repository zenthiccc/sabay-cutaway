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

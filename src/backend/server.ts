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

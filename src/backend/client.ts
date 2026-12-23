// Takes the place of app/src/lib/supabase.ts inside the two phones. It offers
// the part of supabase-js the app uses and hands every call to the in-browser
// server. This is the only file of the app that is swapped.
import type { ApiRequest, ApiResult, Filter, Server } from './server'
import { PEOPLE } from './seed'
import type { Caller, Person } from './trace'

export class Query implements PromiseLike<ApiResult> {
  private req: ApiRequest
  private getServer: () => Promise<Server>
  constructor(getServer: () => Promise<Server>, as: Caller, table: string) {
    this.getServer = getServer
    this.req = { as, method: 'GET', table, columns: '*', filters: [] }
  }
  select(columns = '*') { this.req.columns = columns; return this }
  insert(body: object) { this.req.method = 'POST'; this.req.body = { ...body }; return this }
  update(body: object) { this.req.method = 'PATCH'; this.req.body = { ...body }; return this }
  delete() { this.req.method = 'DELETE'; return this }
  eq(column: string, value: unknown) { return this.filter({ column, op: 'eq', value }) }
  in(column: string, value: unknown[]) { return this.filter({ column, op: 'in', value }) }
  order(column: string) { this.req.order = [...(this.req.order ?? []), column]; return this }
  range(from: number, to: number) { this.req.range = [from, to]; return this }
  private filter(f: Filter) { this.req.filters!.push(f); return this }
  then<A = ApiResult, B = never>(ok?: ((value: ApiResult) => A | PromiseLike<A>) | null, bad?: ((reason: unknown) => B | PromiseLike<B>) | null) {
    return this.getServer().then((server) => server.request(this.req)).then(ok, bad)
  }
}

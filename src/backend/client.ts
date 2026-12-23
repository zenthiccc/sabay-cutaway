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

type Handler = (payload: never) => void

class Channel {
  private stops: (() => void)[] = []
  private changes: Handler[] = []
  private syncs: Handler[] = []
  private server: Server | null = null
  private closed = false
  private getServer: () => Promise<Server>
  private key?: string
  constructor(getServer: () => Promise<Server>, key?: string) {
    this.getServer = getServer
    this.key = key
  }
  on(kind: string, _filter: object, handler: Handler) {
    if (kind === 'presence') this.syncs.push(handler)
    else this.changes.push(handler)
    return this
  }
  subscribe(callback?: (status: string) => void) {
    void this.getServer().then((server) => {
      if (this.closed) return
      this.server = server
      if (this.changes.length) this.stops.push(server.onChange((change) => this.changes.forEach((run) => run(change as never))))
      if (this.syncs.length) this.stops.push(server.onPresence(() => this.syncs.forEach((run) => run(undefined as never))))
      callback?.('SUBSCRIBED')
    })
    return this
  }
  async track(state: { active: boolean }) { if (this.key) this.server?.track(this.key, state) }
  presenceState() { return this.server?.presenceState() ?? {} }
  close() {
    this.closed = true
    this.stops.forEach((stop) => stop())
    if (this.key) this.server?.track(this.key, null)
  }
}

export function createDemoClient(getServer: () => Promise<Server>, as: Person | 'service') {
  const session = as === 'service' ? null : { user: { id: PEOPLE[as], email: `${as}@example.com` }, access_token: 'demo' }
  return {
    from: (table: string) => new Query(getServer, as, table),
    channel: (_name: string, options?: { config?: { presence?: { key?: string } } }) =>
      new Channel(getServer, options?.config?.presence?.key),
    removeChannel: async (channel: Channel) => channel.close(),
    auth: {
      onAuthStateChange(callback: (event: string, session: unknown) => void) {
        let live = true
        void getServer().then(() => live && callback('INITIAL_SESSION', session))
        return { data: { subscription: { unsubscribe: () => { live = false } } } }
      },
      getSession: async () => ({ data: { session } }),
      // There is no login in the demo, so there is nothing to sign out of.
      signOut: async () => ({ error: null }),
      signInWithOAuth: async () => ({ error: null }),
      signInWithPassword: async () => ({ error: null }),
    },
  }
}

import { beforeAll, describe, expect, it } from 'vitest'
import { Server, toSql } from '../src/backend/server'
import { createDemoClient } from '../src/backend/client'
import { onTrace, type StepName } from '../src/backend/trace'
import { dueItems, buildMessage } from '../app/server/digest.js'
import { MIKA } from '../src/backend/seed'
import { todayISO } from '../app/src/lib/dates'

let server: Server
beforeAll(async () => { server = await Server.start() }, 60_000)

describe('the in-browser database', () => {
  it('runs the app migrations and lets members read', async () => {
    const mika = await server.request({ as: 'mika', method: 'GET', table: 'todos' })
    expect(mika.error).toBeNull()
    expect(mika.data!.length).toBe(13)
    expect((mika.data![0] as { links: unknown }).links).toEqual([])
    expect((mika.data![0] as { due_date: string }).due_date).toBe(todayISO())
  })
  it('shows a stranger nothing and refuses their writes', async () => {
    expect(await server.isMember('mika')).toBe(true)
    expect(await server.isMember('stranger')).toBe(false)
    const read = await server.request({ as: 'stranger', method: 'GET', table: 'todos' })
    expect(read.data).toEqual([])
    const write = await server.request({ as: 'stranger', method: 'POST', table: 'countdowns', body: { title: 'x', target_date: '2030-01-01' } })
    expect(write.error?.message).toMatch(/row-level security/)
  })
  it('does not let a member rewrite the members list', async () => {
    const res = await server.request({ as: 'mika', method: 'PATCH', table: 'profiles', body: { display_name: 'x' }, filters: [{ column: 'id', op: 'eq', value: MIKA }] })
    expect(res.error?.message).toMatch(/permission denied/)
  })
  it('announces a change after the write, in order', async () => {
    const steps: StepName[] = []
    const heard: string[] = []
    const stopTrace = onTrace((e) => steps.push(e.step))
    const stop = server.onChange((c) => heard.push(c.table))
    const id = ((await server.request({ as: 'mika', method: 'GET', table: 'todos' })).data![0] as { id: string }).id
    const db = createDemoClient(async () => server, 'mika')
    const { error } = await db.from('todos').update({ done: true }).eq('id', id)
    expect(error).toBeNull()
    expect(steps).toEqual(['request', 'access', 'write', 'announce'])
    expect(heard).toEqual(['todos'])
    stop(); stopTrace()
  })
  it('refuses one write when asked to and changes nothing', async () => {
    server.failNextWrite = true
    const before = await server.peek('select count(*)::int as n from countdowns')
    const res = await server.request({ as: 'theo', method: 'POST', table: 'countdowns', body: { title: 'x', target_date: '2030-01-01' } })
    expect(res.error).not.toBeNull()
    expect(await server.peek('select count(*)::int as n from countdowns')).toEqual(before)
    expect(server.failNextWrite).toBe(false)
  })
  it("feeds the app's own morning message", async () => {
    await server.reset()
    const today = todayISO()
    const items = await dueItems(createDemoClient(async () => server, 'service') as never, MIKA, today)
    const message = buildMessage(items, today)!
    expect(message.title).toBe('4 things today')
    expect(message.body).toContain('10:00 AM Coffee with Ana')
  })
  it('refuses names that are not plain identifiers', () => {
    expect(() => toSql({ as: 'mika', method: 'GET', table: 'todos; drop table x' })).toThrow()
  })
})

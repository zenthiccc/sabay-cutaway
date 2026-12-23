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
})

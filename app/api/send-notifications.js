// @ts-check
// POST /api/send-notifications, called every hour by the database
// (migration 0008). Sends each device its morning notification once its local
// time reaches 8:00 AM: everything of its owner's due that day, plus shared
// countdowns. Answers with counts only, never with what was sent.
import { buildMessage, dueItems, isSendTime, localNow } from '../server/digest.js'
import { send, setUp } from '../server/push.js'

/** @param {Request} request */
export async function POST(request) {
  const secret = process.env.CRON_SECRET
  if (!secret || request.headers.get('authorization') !== `Bearer ${secret}`) {
    return new Response('Unauthorized', { status: 401 })
  }

  const setup = setUp(new URL(request.url).origin)
  if ('missing' in setup) {
    return Response.json({ error: 'Missing settings', missing: setup.missing }, { status: 500 })
  }
  const { db } = setup

  const devices = await db.from('push_subscriptions').select('*')
  if (devices.error) return Response.json({ error: devices.error.message }, { status: 500 })

  const now = new Date()
  const counts = { sent: 0, nothingDue: 0, removed: 0, failed: 0, notYet: 0 }

  for (const device of /** @type {import('../server/push.js').Device[]} */ (devices.data)) {
    const local = localNow(device.time_zone, now)
    if (!isSendTime(local, device.last_sent_on)) {
      counts.notYet += 1
      continue
    }

    const message = buildMessage(await dueItems(db, device.profile_id, local.date), local.date)
    if (message) {
      const outcome = await send(db, device, message)
      counts[outcome] += 1
      // A failure is tried again next hour, while it is still morning.
      if (outcome !== 'sent') continue
    } else {
      counts.nothingDue += 1
    }
    await db
      .from('push_subscriptions')
      .update({ last_sent_on: local.date })
      .eq('endpoint', device.endpoint)
  }

  return Response.json(counts)
}

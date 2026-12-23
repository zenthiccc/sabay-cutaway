// @ts-check
// POST /api/test-notification, from the "Send a test" button under the bell.
// Sends a test notification to the device that asked, so a person can check
// notifications reach it without waiting for the morning. The caller must be
// signed in as a member, and the device must be one of their own.
import { send, setUp } from '../server/push.js'

/** @param {Request} request */
export async function POST(request) {
  const setup = setUp(new URL(request.url).origin)
  if ('missing' in setup) {
    return Response.json({ error: 'Missing settings', missing: setup.missing }, { status: 500 })
  }
  const { db } = setup

  const token = request.headers.get('authorization')?.replace(/^Bearer /, '')
  const { data: auth } = token ? await db.auth.getUser(token) : { data: { user: null } }
  if (!auth.user) return new Response('Unauthorized', { status: 401 })

  const body = /** @type {{ endpoint?: unknown }} */ (await request.json().catch(() => ({})))
  if (typeof body.endpoint !== 'string') return new Response('Missing endpoint', { status: 400 })

  const device = await db
    .from('push_subscriptions')
    .select('*')
    .eq('endpoint', body.endpoint)
    .eq('profile_id', auth.user.id)
    .maybeSingle()
  if (device.error) return Response.json({ error: device.error.message }, { status: 500 })
  if (!device.data) return new Response('Not your device', { status: 404 })

  const outcome = await send(db, device.data, {
    title: 'Notifications are on',
    body: 'Anything due on a day arrives here at 8:00 AM.',
    tag: 'test',
    url: '/',
  })
  return Response.json({ outcome }, { status: outcome === 'sent' ? 200 : 502 })
}

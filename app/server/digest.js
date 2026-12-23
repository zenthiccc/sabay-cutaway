// @ts-check
// What a device's morning notification says, and when it is due. Used by the
// functions in api/. Plain JavaScript (checked by TypeScript through
// `// @ts-check`) because Vercel compiles TypeScript functions with the
// project's TypeScript, and TypeScript 7 does not offer what it needs. Kept
// out of api/ so Vercel does not make a function of it.

/** Local hours at which a device's morning notification may go out. Later
 * hours are a retry window in case an hourly run is missed. */
export const SEND_FROM_HOUR = 8
export const SEND_UNTIL_HOUR = 11

/**
 * @typedef {'event' | 'reminder' | 'todo' | 'countdown'} Kind
 * @typedef {{ kind: Kind, title: string, time?: string | null }} DueItem
 * @typedef {{ title: string, body: string, tag: string, url: string }} Message
 */

/**
 * The date (YYYY-MM-DD) and hour (0 to 23) at `now` in a time zone. An
 * unknown time zone is read as UTC rather than failing the whole run.
 * @param {string} timeZone
 * @param {Date} now
 * @returns {{ date: string, hour: number }}
 */
export function localNow(timeZone, now) {
  let format
  try {
    format = new Intl.DateTimeFormat('en-CA', {
      timeZone,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      hourCycle: 'h23',
    })
  } catch {
    return localNow('UTC', now)
  }
  /** @type {Record<string, string>} */
  const parts = {}
  for (const part of format.formatToParts(now)) parts[part.type] = part.value
  return { date: `${parts.year}-${parts.month}-${parts.day}`, hour: Number(parts.hour) }
}

/**
 * Whether a device should be handled in this run: its local morning, and not
 * yet handled today.
 * @param {{ date: string, hour: number }} local
 * @param {string | null} lastSentOn
 */
export function isSendTime(local, lastSentOn) {
  if (local.hour < SEND_FROM_HOUR || local.hour > SEND_UNTIL_HOUR) return false
  return lastSentOn === null || lastSentOn < local.date
}

/** @param {string} time HH:MM or HH:MM:SS */
export function formatTime(time) {
  const [hours, minutes] = time.split(':').map(Number)
  const suffix = hours < 12 ? 'AM' : 'PM'
  return `${hours % 12 || 12}:${String(minutes).padStart(2, '0')} ${suffix}`
}

/** @type {Record<Kind, number>} */
const ORDER = { event: 0, reminder: 1, todo: 2, countdown: 3 }

/** @type {Record<Kind, string>} */
const SINGLE_BODY = {
  event: 'Event today',
  reminder: 'Reminder due today',
  todo: 'To-do due today',
  countdown: 'Countdown: today is the day',
}

/** Where pressing a notification about one thing opens.
 * @type {Record<Kind, (date: string) => string>} */
const SCREEN = {
  event: (date) => `/calendar?date=${date}`,
  reminder: () => '/todos',
  todo: () => '/todos',
  countdown: () => '/countdowns',
}

/** How many things a notification names before "and N more". */
const LISTED = 4

/**
 * The notification for what is due on `date`, or null when nothing is.
 * Events come first in time order, then reminders, to-dos and countdowns.
 * @param {DueItem[]} items
 * @param {string} date
 * @returns {Message | null}
 */
export function buildMessage(items, date) {
  if (items.length === 0) return null
  const sorted = [...items].sort(
    (a, b) =>
      ORDER[a.kind] - ORDER[b.kind] ||
      (a.time ?? '99').localeCompare(b.time ?? '99') ||
      a.title.localeCompare(b.title),
  )
  const tag = `due-${date}`

  if (sorted.length === 1) {
    const [item] = sorted
    const body =
      item.kind === 'event' && item.time ? `Event today at ${formatTime(item.time)}` : SINGLE_BODY[item.kind]
    return { title: item.title, body, tag, url: SCREEN[item.kind](date) }
  }

  const lines = sorted
    .slice(0, LISTED)
    .map((item) => (item.time ? `${formatTime(item.time)} ${item.title}` : item.title))
  const more = sorted.length - LISTED
  if (more > 0) lines.push(`and ${more} more`)
  return { title: `${sorted.length} things today`, body: lines.join('\n'), tag, url: '/' }
}

/**
 * Everything of one person's that is due on `date`, plus the shared
 * countdowns that land on it. Only what is still open: done to-dos and ticked
 * one-time reminders are left out (ticking a repeating reminder moves its due
 * date on).
 * @param {import('@supabase/supabase-js').SupabaseClient} db
 * @param {string} profileId
 * @param {string} date
 * @returns {Promise<DueItem[]>}
 */
export async function dueItems(db, profileId, date) {
  const [lists, reminders, events, countdowns] = await Promise.all([
    db.from('lists').select('id').eq('owner_id', profileId),
    db.from('reminders').select('title, repeat, done_at').eq('owner_id', profileId).eq('due_date', date),
    db.from('events').select('title, start_time').eq('owner_id', profileId).eq('date', date),
    db.from('countdowns').select('title').eq('target_date', date),
  ])
  for (const result of [lists, reminders, events, countdowns]) if (result.error) throw result.error

  const listIds = (lists.data ?? []).map((list) => list.id)
  const todos = listIds.length
    ? await db.from('todos').select('title').in('list_id', listIds).eq('due_date', date).eq('done', false)
    : { data: [], error: null }
  if (todos.error) throw todos.error

  return [
    ...(events.data ?? []).map((row) => ({ kind: /** @type {const} */ ('event'), title: row.title, time: row.start_time })),
    ...(reminders.data ?? [])
      .filter((row) => row.repeat !== 'once' || row.done_at === null)
      .map((row) => ({ kind: /** @type {const} */ ('reminder'), title: row.title })),
    ...(todos.data ?? []).map((row) => ({ kind: /** @type {const} */ ('todo'), title: row.title })),
    ...(countdowns.data ?? []).map((row) => ({ kind: /** @type {const} */ ('countdown'), title: row.title })),
  ]
}

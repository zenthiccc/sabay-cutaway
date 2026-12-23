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

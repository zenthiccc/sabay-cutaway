import { useEffect, useState } from 'react'
import { supabase } from './supabase'

/**
 * Whether someone has the tracker open: `active` while it is on screen on at
 * least one of their devices, `away` while it is open only in a background tab
 * or window. Someone with it closed everywhere is not listed.
 */
export type Presence = 'active' | 'away'

/** What the channel reports: for each person's id, one entry per device they have open. */
type PresenceState = Record<string, { active?: unknown }[]>

/** Each person on the channel, counted once however many devices they have open. */
export function presenceOf(state: PresenceState): Record<string, Presence> {
  const result: Record<string, Presence> = {}
  for (const [id, devices] of Object.entries(state)) {
    if (devices.length === 0) continue
    result[id] = devices.some((device) => device.active === true) ? 'active' : 'away'
  }
  return result
}

const same = (a: Record<string, Presence>, b: Record<string, Presence>) => {
  const keys = Object.keys(a)
  return keys.length === Object.keys(b).length && keys.every((id) => a[id] === b[id])
}

/**
 * Who has the tracker open right now, by profile id, the signed-in person's
 * own included.
 *
 * Nothing is stored: each device announces itself on a members-only Realtime
 * channel (migration 0006) while the tracker is open, saying whether its page
 * is on screen, and drops off when the page is closed. While this device has
 * no connection nobody is listed, since it cannot know.
 */
export function usePresence(myId: string): Record<string, Presence> {
  const [people, setPeople] = useState<Record<string, Presence>>({})

  useEffect(() => {
    const channel = supabase.channel('online', {
      config: { private: true, presence: { key: myId } },
    })
    let joined = false

    // Tracking again replaces what this device said before.
    const announce = () => {
      if (joined) void channel.track({ active: document.visibilityState === 'visible' })
    }

    channel
      .on('presence', { event: 'sync' }, () => {
        const next = presenceOf(channel.presenceState())
        setPeople((current) => (same(current, next) ? current : next))
      })
      // Runs again on every reconnect, which is when this device has to
      // announce itself again.
      .subscribe((status) => {
        joined = status === 'SUBSCRIBED'
        if (joined) announce()
        else setPeople((current) => (Object.keys(current).length === 0 ? current : {}))
      })

    document.addEventListener('visibilitychange', announce)
    return () => {
      document.removeEventListener('visibilitychange', announce)
      void supabase.removeChannel(channel)
    }
  }, [myId])

  return people
}

import { useCallback, useEffect, useState } from 'react'
import { supabase } from './supabase'

const PUBLIC_KEY = import.meta.env.VITE_VAPID_PUBLIC_KEY as string | undefined

/**
 * Notifications on this device:
 * - `checking` while it is being read,
 * - `on` / `off`,
 * - `install` on an iPhone or iPad outside the Home Screen app, where Safari
 *   offers no push,
 * - `blocked` when notifications for the site are refused in the browser or
 *   phone settings,
 * - `unsupported` in a browser without push, or in development, where there is
 *   no service worker.
 */
export type PushStatus = 'checking' | 'on' | 'off' | 'install' | 'blocked' | 'unsupported'

const isAppleMobile = () =>
  /iPhone|iPad|iPod/.test(navigator.userAgent) ||
  (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)

/** The browser's push subscription for this device, if notifications are on. */
async function currentSubscription(): Promise<PushSubscription | null | undefined> {
  const registration = await navigator.serviceWorker.getRegistration()
  if (!registration) return undefined
  return registration.pushManager.getSubscription()
}

function keyBytes(base64url: string): Uint8Array<ArrayBuffer> {
  const base64 = base64url.replace(/-/g, '+').replace(/_/g, '/')
  const binary = atob(base64 + '='.repeat((4 - (base64.length % 4)) % 4))
  const bytes = new Uint8Array(new ArrayBuffer(binary.length))
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i)
  return bytes
}

/** Records the device, or brings its row up to date (its time zone, its owner). */
async function saveDevice(subscription: PushSubscription, profileId: string) {
  const json = subscription.toJSON()
  const { error } = await supabase.from('push_subscriptions').upsert({
    endpoint: subscription.endpoint,
    profile_id: profileId,
    p256dh: json.keys?.p256dh ?? '',
    auth: json.keys?.auth ?? '',
    time_zone: Intl.DateTimeFormat().resolvedOptions().timeZone,
    updated_at: new Date().toISOString(),
  })
  if (error) throw error
}

/**
 * The bell in the header: whether this device gets the morning notification,
 * and switching it. Each device is switched on separately, since the browser
 * asks for permission per device.
 */
export function usePushNotifications(profileId: string) {
  const [status, setStatus] = useState<PushStatus>('checking')
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    let cancelled = false
    const settle = (next: PushStatus) => {
      if (!cancelled) setStatus(next)
    }
    void (async () => {
      if (!PUBLIC_KEY || !('serviceWorker' in navigator)) return settle('unsupported')
      if (!('PushManager' in window) || !('Notification' in window)) {
        return settle(isAppleMobile() ? 'install' : 'unsupported')
      }
      if (Notification.permission === 'denied') return settle('blocked')
      const subscription = await currentSubscription()
      if (subscription === undefined) return settle('unsupported')
      if (!subscription) return settle('off')
      settle('on')
      // Keep the row current: the time zone moves with the phone, and the row
      // may have been removed while this device was away.
      saveDevice(subscription, profileId).catch(() => {})
    })()
    return () => {
      cancelled = true
    }
  }, [profileId])

  const turnOn = useCallback(async () => {
    setBusy(true)
    try {
      // Must run straight from the press: browsers only ask when a person acts.
      const permission = await Notification.requestPermission()
      if (permission !== 'granted') {
        setStatus(permission === 'denied' ? 'blocked' : 'off')
        return
      }
      const registration = await navigator.serviceWorker.ready
      const subscription =
        (await registration.pushManager.getSubscription()) ??
        (await registration.pushManager.subscribe({
          userVisibleOnly: true,
          applicationServerKey: keyBytes(PUBLIC_KEY!),
        }))
      try {
        await saveDevice(subscription, profileId)
      } catch (error) {
        await subscription.unsubscribe()
        throw error
      }
      setStatus('on')
    } finally {
      setBusy(false)
    }
  }, [profileId])

  const turnOff = useCallback(async () => {
    setBusy(true)
    try {
      const subscription = await currentSubscription()
      if (subscription) {
        await supabase.from('push_subscriptions').delete().eq('endpoint', subscription.endpoint)
        await subscription.unsubscribe()
      }
      setStatus('off')
    } finally {
      setBusy(false)
    }
  }, [])

  /** Asks the server to send a test notification to this device. */
  const sendTest = useCallback(async () => {
    const subscription = await currentSubscription()
    const { data } = await supabase.auth.getSession()
    if (!subscription || !data.session) throw new Error('Not signed in or not switched on')
    const response = await fetch('/api/test-notification', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${data.session.access_token}`,
      },
      body: JSON.stringify({ endpoint: subscription.endpoint }),
    })
    if (!response.ok) throw new Error(`Test failed (${response.status})`)
  }, [])

  return { status, busy, turnOn, turnOff, sendTest }
}

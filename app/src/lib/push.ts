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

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

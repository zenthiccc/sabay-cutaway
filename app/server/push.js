// @ts-check
// Shared by the two push endpoints in api/: their settings, the database
// client and sending one notification. See README, "Push notifications", for the
// environment variables they read in Vercel.
import { createClient } from '@supabase/supabase-js'
import webpush from 'web-push'

/**
 * @typedef {{ endpoint: string, profile_id: string, p256dh: string, auth: string,
 *   time_zone: string, last_sent_on: string | null }} Device
 */

/**
 * The service-role database client, with web-push set up, or the names of the
 * settings that are missing.
 * @param {string} origin The deployed site, given to push services as contact.
 * @returns {{ db: import('@supabase/supabase-js').SupabaseClient } | { missing: string[] }}
 */
export function setUp(origin) {
  const settings = {
    VITE_SUPABASE_URL: process.env.VITE_SUPABASE_URL,
    SUPABASE_SERVICE_ROLE_KEY: process.env.SUPABASE_SERVICE_ROLE_KEY,
    VITE_VAPID_PUBLIC_KEY: process.env.VITE_VAPID_PUBLIC_KEY,
    VAPID_PRIVATE_KEY: process.env.VAPID_PRIVATE_KEY,
  }
  const missing = Object.entries(settings)
    .filter(([, value]) => !value)
    .map(([name]) => name)
  if (missing.length) return { missing }

  webpush.setVapidDetails(origin, /** @type {string} */ (settings.VITE_VAPID_PUBLIC_KEY), /** @type {string} */ (settings.VAPID_PRIVATE_KEY))
  const db = createClient(
    /** @type {string} */ (settings.VITE_SUPABASE_URL),
    /** @type {string} */ (settings.SUPABASE_SERVICE_ROLE_KEY),
    { auth: { persistSession: false, autoRefreshToken: false } },
  )
  return { db }
}

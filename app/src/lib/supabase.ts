import { createClient } from '@supabase/supabase-js'

const url = import.meta.env.VITE_SUPABASE_URL as string | undefined
const key = import.meta.env.VITE_SUPABASE_KEY as string | undefined

/** False until .env.local holds the project URL and publishable key. */
export const isConfigured = Boolean(url && key)

// Sessions are stored on the device and refreshed automatically, so a person
// signs in once per device and stays signed in until they sign out.
// The Realtime heartbeat runs in a worker (an inline script, nothing fetched)
// because browsers slow the timers of background tabs, which would otherwise
// drop the connection and with it live updates and showing as away.
export const supabase = createClient(
  url ?? 'http://localhost:54321',
  key ?? 'not-configured',
  { auth: { flowType: 'pkce' }, realtime: { worker: true } },
)

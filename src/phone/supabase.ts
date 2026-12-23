// Vite serves this file wherever the app imports ./lib/supabase.
import { createDemoClient } from '../backend/client'
import type { Person } from '../backend/trace'
import './bridge'

export const person: Person = new URLSearchParams(location.search).get('as') === 'theo' ? 'theo' : 'mika'
export const isConfigured = true
export const supabase = createDemoClient(() => window.parent.sabay!.server, person)

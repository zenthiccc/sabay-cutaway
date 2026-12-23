import { useEffect, useMemo, useState, type ReactNode } from 'react'
import type { Session } from '@supabase/supabase-js'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { supabase } from '../lib/supabase'
import type { Profile } from '../lib/types'
import { AuthContext, type AuthState } from './auth-context'

export function AuthProvider({ children }: { children: ReactNode }) {
  // undefined = not known yet, null = signed out.
  const [session, setSession] = useState<Session | null | undefined>(undefined)
  const queryClient = useQueryClient()

  useEffect(() => {
    // Fires once with the stored session on load, then on every change.
    const { data } = supabase.auth.onAuthStateChange((event, next) => {
      setSession(next)
      if (event === 'SIGNED_OUT') queryClient.clear()
    })
    return () => data.subscription.unsubscribe()
  }, [queryClient])

  const userId = session?.user.id

  // Only members can read this table, so an empty result means "not a member".
  const profiles = useQuery({
    queryKey: ['profiles', userId],
    enabled: Boolean(userId),
    queryFn: async () => {
      const { data, error } = await supabase
        .from('profiles')
        .select('id, display_name, theme')
        .order('created_at')
      if (error) throw error
      return data as Profile[]
    },
  })

  const { data: rows, isError, refetch } = profiles

  const state = useMemo<AuthState>(() => {
    if (session === undefined) return { status: 'loading' }
    if (session === null) return { status: 'signedOut' }
    if (isError) return { status: 'error', retry: () => void refetch() }
    if (!rows) return { status: 'loading' }

    const me = rows.find((profile) => profile.id === session.user.id)
    if (!me) return { status: 'notMember', email: session.user.email ?? '' }

    const partner = rows.find((profile) => profile.id !== me.id) ?? null
    return { status: 'ready', me, partner }
  }, [session, rows, isError, refetch])

  return <AuthContext value={state}>{children}</AuthContext>
}

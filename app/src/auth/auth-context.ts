import { createContext, useContext } from 'react'
import type { Profile } from '../lib/types'

export type AuthState =
  | { status: 'loading' }
  | { status: 'signedOut' }
  | { status: 'error'; retry: () => void }
  | { status: 'notMember'; email: string }
  | {
      status: 'ready'
      me: Profile
      /** Null until the second person has been added to the members list. */
      partner: Profile | null
    }

export const AuthContext = createContext<AuthState>({ status: 'loading' })

export const useAuth = () => useContext(AuthContext)

/** The signed-in member and their partner. Only valid inside the app shell. */
export function useMembers() {
  const auth = useAuth()
  if (auth.status !== 'ready') {
    throw new Error('useMembers must be used inside the signed-in app')
  }
  return auth
}

import { createContext, useContext } from 'react'
import type { Profile, Theme } from './types'

/** Whose items are on screen. */
export type View = 'me' | 'partner'

export interface ViewState {
  view: View
  setView: (view: View) => void
  /** The person whose items are on screen. */
  owner: Profile
  /** The colours for the screen: the owner's theme, whoever is signed in. */
  theme: Theme
}

export const ViewContext = createContext<ViewState | null>(null)

export function useView(): ViewState {
  const state = useContext(ViewContext)
  if (!state) throw new Error('useView must be used inside ViewProvider')
  return state
}

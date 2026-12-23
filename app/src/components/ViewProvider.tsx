import { useMemo, useState, type ReactNode } from 'react'
import { useMembers } from '../auth/auth-context'
import { ViewContext, type View, type ViewState } from '../lib/view'

const STORAGE_KEY = 'sabay.view'

function readStoredView(): View {
  try {
    const stored = localStorage.getItem(STORAGE_KEY)
    // A view no longer offered (the old "both") falls back to the default.
    if (stored === 'me' || stored === 'partner') return stored
  } catch {
    // Storage can be unavailable (private mode); fall back to the default.
  }
  return 'me'
}

export function ViewProvider({ children }: { children: ReactNode }) {
  const { me, partner } = useMembers()
  const [stored, setStored] = useState<View>(readStoredView)

  // Without a partner on the members list there is only one view.
  const view: View = partner ? stored : 'me'

  const state = useMemo<ViewState>(() => {
    const owner = view === 'partner' && partner ? partner : me
    return {
      view,
      owner,
      theme: owner.theme,
      setView(next) {
        setStored(next)
        try {
          localStorage.setItem(STORAGE_KEY, next)
        } catch {
          // Not remembered across reloads, which is fine.
        }
      },
    }
  }, [view, me, partner])

  return <ViewContext value={state}>{children}</ViewContext>
}

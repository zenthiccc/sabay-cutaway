import { createContext, useContext } from 'react'

export interface ToastApi {
  error: (message: string) => void
}

export const ToastContext = createContext<ToastApi>({ error: () => {} })

export const useToast = () => useContext(ToastContext)

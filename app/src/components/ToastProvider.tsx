import { useMemo, useRef, useState, type ReactNode } from 'react'
import { ToastContext, type ToastApi } from '../lib/toast'

const VISIBLE_MS = 6000

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<{ id: number; message: string }[]>([])
  const nextId = useRef(0)

  const api = useMemo<ToastApi>(
    () => ({
      error(message) {
        const id = nextId.current++
        setToasts((current) => [...current, { id, message }])
        window.setTimeout(() => {
          setToasts((current) => current.filter((toast) => toast.id !== id))
        }, VISIBLE_MS)
      },
    }),
    [],
  )

  return (
    <ToastContext value={api}>
      {children}
      <div
        role="alert"
        className="pointer-events-none fixed inset-x-0 bottom-20 z-50 flex flex-col items-center gap-2 px-4 md:bottom-6"
      >
        {toasts.map((toast) => (
          <p
            key={toast.id}
            className="fade-in pointer-events-auto max-w-md rounded-xl bg-red-700 px-4 py-3 text-sm font-medium text-white shadow-lg"
          >
            {toast.message}
          </p>
        ))}
      </div>
    </ToastContext>
  )
}

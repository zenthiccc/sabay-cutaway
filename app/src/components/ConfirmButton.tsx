import { useEffect, useState } from 'react'
import { focusRing } from './styles'

const DISARM_MS = 4000

/**
 * A destructive action that needs two presses: the first arms it and changes
 * the label, the second runs it. It disarms itself after a few seconds.
 */
export function ConfirmButton({
  label,
  confirmLabel,
  onConfirm,
  className,
}: {
  label: string
  confirmLabel: string
  onConfirm: () => void
  className?: string
}) {
  const [armed, setArmed] = useState(false)

  useEffect(() => {
    if (!armed) return
    const timer = window.setTimeout(() => setArmed(false), DISARM_MS)
    return () => window.clearTimeout(timer)
  }, [armed])

  return (
    <button
      type="button"
      onClick={() => (armed ? onConfirm() : setArmed(true))}
      className={`rounded-lg px-3 py-2 text-sm font-medium ${focusRing} ${
        armed ? 'bg-red-700 text-white hover:bg-red-800' : 'text-red-700 hover:bg-red-50'
      } ${className ?? ''}`}
    >
      {armed ? confirmLabel : label}
    </button>
  )
}

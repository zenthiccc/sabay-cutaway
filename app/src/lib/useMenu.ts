import { useCallback, useEffect, useRef, useState, type SyntheticEvent } from 'react'

/**
 * A small menu built on `<details>` that closes on a press anywhere outside
 * it, or the Escape key. Spread `props` on the `<details>`; `close` shuts it
 * after one of its items is chosen.
 */
export function useMenu() {
  const menu = useRef<HTMLDetailsElement>(null)
  const [open, setOpen] = useState(false)

  const close = useCallback(() => {
    if (menu.current) menu.current.open = false
  }, [])

  // Listens only while the menu is open.
  useEffect(() => {
    if (!open) return
    const shut = () => {
      if (menu.current) menu.current.open = false
    }
    const onPress = (event: PointerEvent) => {
      if (!menu.current?.contains(event.target as Node)) shut()
    }
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') shut()
    }
    document.addEventListener('pointerdown', onPress)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('pointerdown', onPress)
      document.removeEventListener('keydown', onKey)
    }
  }, [open])

  return {
    props: {
      ref: menu,
      onToggle: (event: SyntheticEvent<HTMLDetailsElement>) => setOpen(event.currentTarget.open),
    },
    close,
  }
}

import { useEffect, useRef, useState, type ReactNode } from 'react'
import { focusRing, primaryButton, quietButton } from './styles'

/** Every value typed or chosen inside the dialog, as one comparable string. */
function readFields(root: HTMLElement): string {
  return [...root.querySelectorAll<HTMLInputElement>('input, textarea, select')]
    .map((field) => (field.type === 'checkbox' ? String(field.checked) : field.value))
    .join('\u0000')
}

/**
 * An overlay for adding or editing one thing. It sits on top of the screen
 * instead of pushing content around, and the page behind it does not scroll.
 *
 * On a phone it is a card at the top of the screen, sized to the part the
 * on-screen keyboard leaves visible, so the keyboard never covers it. The title
 * stays put and the form scrolls under it when it does not fit, keeping the
 * field being typed in on screen.
 *
 * Closing with the X, the Escape key or a click outside is safe: if anything
 * in the form has changed since it opened, it asks before discarding. A form's
 * own Cancel button closes at once, since pressing it is a decision.
 */
export function Dialog({
  title,
  onClose,
  children,
}: {
  title: string
  onClose: () => void
  children: ReactNode
}) {
  const dialog = useRef<HTMLDialogElement>(null)
  const scrollArea = useRef<HTMLDivElement>(null)
  const opened = useRef('')
  const pressedOutside = useRef(false)
  const [confirming, setConfirming] = useState(false)

  useEffect(() => {
    const element = dialog.current
    if (!element) return
    element.showModal()
    // Start in the first field, not on the close button.
    const first = element.querySelector<HTMLElement>('input, textarea, select')
    first?.focus()
    // A multi-line field puts the cursor before its text when focused; move it
    // to the end, so typing while editing adds on instead of going in front.
    if (first instanceof HTMLTextAreaElement) {
      first.setSelectionRange(first.value.length, first.value.length)
    }
    opened.current = readFields(element)
    // An iPhone scrolls the page behind to show a field it thinks the keyboard
    // will cover, even with the page's overflow hidden. Put it back on close,
    // so the screen is where it was left.
    const scrolledTo = window.scrollY
    return () => {
      element.close()
      if (window.scrollY !== scrolledTo) window.scrollTo({ top: scrolledTo, behavior: 'instant' })
    }
  }, [])

  // Tell the styles which part of the screen is visible. The on-screen
  // keyboard shrinks it (and on an iPhone can slide it down the page) without
  // changing the page's own size, so CSS alone cannot tell.
  useEffect(() => {
    const element = dialog.current
    const area = scrollArea.current
    const viewport = window.visualViewport
    if (!element || !area || !viewport) return

    const measure = () => {
      // Pinch-zooming also changes these numbers; the overlay stays as it was.
      if (viewport.scale > 1.01) return
      const below = window.innerHeight - viewport.offsetTop - viewport.height
      element.style.setProperty('--visible-top', `${Math.max(0, viewport.offsetTop)}px`)
      element.style.setProperty('--visible-bottom', `${Math.max(0, below)}px`)
      element.style.setProperty('--visible-height', `${viewport.height}px`)
    }

    // Keep the field being typed in above the keyboard, by scrolling the form
    // inside the overlay rather than the page.
    const revealFocused = () => {
      const field = document.activeElement
      if (!(field instanceof HTMLElement) || !area.contains(field)) return
      const fieldBox = field.getBoundingClientRect()
      const areaBox = area.getBoundingClientRect()
      const margin = 12
      if (fieldBox.bottom > areaBox.bottom - margin) {
        area.scrollTop += Math.min(
          fieldBox.bottom - areaBox.bottom + margin,
          fieldBox.top - areaBox.top - margin,
        )
      } else if (fieldBox.top < areaBox.top + margin) {
        area.scrollTop -= areaBox.top + margin - fieldBox.top
      }
    }

    // An iPhone reports the keyboard only once it has finished sliding in, and
    // sometimes not at all, so for a moment after a field gains or loses focus
    // the overlay measures on every frame instead of waiting for the event.
    let frame = 0
    let until = 0
    const follow = () => {
      measure()
      revealFocused()
      frame = performance.now() < until ? requestAnimationFrame(follow) : 0
    }
    const settle = () => {
      until = performance.now() + 900
      if (!frame) frame = requestAnimationFrame(follow)
    }
    const onViewportChange = () => {
      measure()
      revealFocused()
    }

    measure()
    viewport.addEventListener('resize', onViewportChange)
    viewport.addEventListener('scroll', onViewportChange)
    window.addEventListener('resize', onViewportChange)
    element.addEventListener('focusin', settle)
    element.addEventListener('focusout', settle)
    return () => {
      cancelAnimationFrame(frame)
      viewport.removeEventListener('resize', onViewportChange)
      viewport.removeEventListener('scroll', onViewportChange)
      window.removeEventListener('resize', onViewportChange)
      element.removeEventListener('focusin', settle)
      element.removeEventListener('focusout', settle)
    }
  }, [])

  // The page behind must not scroll. Hiding its overflow is enough everywhere
  // but on an iPhone, which still moves the page when a drag on the overlay
  // or its dimmed backdrop has nothing of its own to scroll. So a vertical drag
  // is stopped unless something inside the overlay can scroll that way.
  // The listener is on the whole document: an iPhone lets a listener stop a
  // drag only inside the box of the element it is on, and the dimmed backdrop
  // lies outside the overlay's box.
  useEffect(() => {
    const element = dialog.current
    if (!element) return
    let lastY = 0

    const canScroll = (node: HTMLElement, towardTop: boolean) => {
      const { overflowY } = getComputedStyle(node)
      if (overflowY !== 'auto' && overflowY !== 'scroll') return false
      return towardTop
        ? node.scrollTop > 0
        : node.scrollTop + node.clientHeight < node.scrollHeight - 1
    }

    const onTouchStart = (event: TouchEvent) => {
      lastY = event.touches[0].clientY
    }
    const onTouchMove = (event: TouchEvent) => {
      // Two fingers are a pinch-zoom, which stays the person's to make.
      if (event.touches.length > 1 || !event.cancelable) return
      const y = event.touches[0].clientY
      const delta = y - lastY
      lastY = y
      const target = event.target
      if (!(target instanceof Element) || !element.contains(target)) return
      // A finger moving down scrolls content toward its top.
      for (let node: Element | null = target; node && node !== element; node = node.parentElement) {
        if (delta !== 0 && node instanceof HTMLElement && canScroll(node, delta > 0)) return
      }
      event.preventDefault()
    }

    document.addEventListener('touchstart', onTouchStart, { passive: true })
    document.addEventListener('touchmove', onTouchMove, { passive: false })
    return () => {
      document.removeEventListener('touchstart', onTouchStart)
      document.removeEventListener('touchmove', onTouchMove)
    }
  }, [])

  function requestClose() {
    const element = dialog.current
    if (element && readFields(element) !== opened.current) setConfirming(true)
    else onClose()
  }

  return (
    <dialog
      ref={dialog}
      aria-label={title}
      onCancel={(event) => {
        // Escape: route it through the same check instead of closing outright.
        event.preventDefault()
        requestClose()
      }}
      // A click counts as "outside" only when it both starts and ends on the
      // backdrop, so dragging a text selection out of a field does not close it.
      onPointerDown={(event) => {
        pressedOutside.current = event.target === event.currentTarget
      }}
      onClick={(event) => {
        if (event.target === event.currentTarget && pressedOutside.current) requestClose()
      }}
      // Its size and place are in index.css, with the rest of the overlay.
      className="overlay overflow-hidden rounded-2xl bg-white text-left text-slate-900 shadow-2xl"
    >
      <div className="relative flex max-h-[inherit] flex-col">
        <header className="flex shrink-0 items-center justify-between gap-3 px-4 pt-4 pb-3 sm:px-5 sm:pt-5">
          <h2 className="min-w-0 font-display text-xl font-semibold tracking-tight break-words">{title}</h2>
          <button
            type="button"
            aria-label="Close"
            onClick={requestClose}
            className={`-mr-1 grid size-9 place-items-center rounded-lg text-slate-500 hover:bg-slate-100 hover:text-slate-900 ${focusRing}`}
          >
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true" className="size-5">
              <path d="M6 6l12 12M18 6 6 18" />
            </svg>
          </button>
        </header>

        <div ref={scrollArea} className="min-h-0 overflow-y-auto overscroll-contain px-4 pb-4 sm:px-5 sm:pb-5">
          {children}
        </div>

        {confirming && (
          <div
            role="alertdialog"
            aria-label="Discard what you entered?"
            className="fade-in absolute inset-0 grid place-items-center rounded-[inherit] bg-white/95 p-6 text-center"
          >
            <div>
              <p className="font-display text-lg font-semibold">Discard what you entered?</p>
              <p className="mt-1 text-sm text-slate-600">It has not been saved.</p>
              <div className="mt-4 flex flex-wrap justify-center gap-2">
                <button type="button" autoFocus onClick={() => setConfirming(false)} className={primaryButton}>
                  Keep editing
                </button>
                <button
                  type="button"
                  onClick={onClose}
                  className={`${quietButton} text-red-700! hover:bg-red-50! hover:text-red-800!`}
                >
                  Discard
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </dialog>
  )
}

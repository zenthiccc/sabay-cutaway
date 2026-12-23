// Starts the app inside one of the two phones. It mirrors app/src/main.tsx,
// with a router that keeps its history to itself and a bridge to the cutaway.
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { StrictMode, useEffect, useState } from 'react'
import { flushSync } from 'react-dom'
import { createRoot } from 'react-dom/client'
import { MemoryRouter } from 'react-router-dom'
import App from '../../app/src/App'
import { AuthProvider } from '../../app/src/auth/AuthProvider'
import { ToastProvider } from '../../app/src/components/ToastProvider'
import '@fontsource-variable/mona-sans/wdth.css'
import '../../app/src/index.css'
import './phone.css'
import type { Phone } from './bridge'
import { chainOf, inspect } from './inspect'
import { person } from './supabase'

// Opened by itself there is no database to talk to, so show the whole demo.
if (window.parent === window || !window.parent.sabay) location.replace('/')
else start()

const OPEN = 'section[aria-label$=" list"] [role=checkbox][aria-checked=false]'

function start() {
  // Both phones share one web address, so each gets its own storage. Theo's
  // starts on Mika's items, so a tick by one can be seen on the other.
  const first = [['sabay.view', person === 'theo' ? 'partner' : 'me']] as const
  const storage = new Map<string, string>(first)
  Object.defineProperty(window, 'localStorage', {
    value: { getItem: (k: string) => storage.get(k) ?? null, setItem: (k: string, v: string) => void storage.set(k, v), removeItem: (k: string) => void storage.delete(k) },
  })
  let online = true
  Object.defineProperty(navigator, 'onLine', { get: () => online, configurable: true })

  // Reading again when the window gets focus, as the app does, would overwrite a save the story is holding.
  const queryClient = new QueryClient({ defaultOptions: { queries: { staleTime: 30_000, retry: 1, refetchOnWindowFocus: false } } })

  // A new key makes every screen start over, with whatever the person chose or opened on it.
  let again = () => {}
  function Screens() {
    const [run, setRun] = useState(0)
    useEffect(() => { again = () => setRun((n) => n + 1) }, [])
    return <MemoryRouter key={run} initialEntries={['/todos']}><App /></MemoryRouter>
  }

  let pressed = { x: 196, y: 400 }
  document.addEventListener('pointerdown', (e) => { pressed = { x: e.clientX, y: e.clientY } }, true)
  // The story's own press does not count: it is not trusted, in the browser's sense.
  let touched = false, untidy = false
  for (const kind of ['pointerdown', 'keydown', 'click']) document.addEventListener(kind, (e) => { if (e.isTrusted) touched = untidy = true }, true)

  const phone: Phone = {
    person,
    queryClient,
    inspect,
    touched: () => touched,
    tidy() {
      if (!untidy) return
      untidy = false
      storage.clear()
      for (const [k, v] of first) storage.set(k, v)
      flushSync(again)
      window.scrollTo({ top: 0, behavior: 'instant' })
    },
    dropWaiting() {
      const cache = queryClient.getMutationCache()
      for (const change of cache.getAll()) if (change.state.isPaused) cache.remove(change)
    },
    settled: () => new Promise((done) => {
      const look = () => { if (queryClient.isMutating() === 0) { stop(); done() } }
      const stop = queryClient.getMutationCache().subscribe(look)
      look()
    }),
    async restart() {
      await queryClient.invalidateQueries({ refetchType: 'all' })
      phone.tidy()
      touched = false
    },
    nextCircle() {
      const r = document.querySelector(OPEN)?.getBoundingClientRect()
      return r ? { x: r.x + r.width / 2, y: r.y + r.height / 2 } : null
    },
    lastPress: () => pressed,
    showList() {
      const top = document.querySelector('section[aria-label$=" list"]')?.getBoundingClientRect().top
      if (top !== undefined) window.scrollBy({ top: top - 62, behavior: 'instant' })
    },
    setOnline(next) {
      online = next
      window.dispatchEvent(new Event(next ? 'online' : 'offline'))
    },
    tickOne(known) {
      const box = document.querySelector<HTMLElement>(OPEN)
      if (!box) return null
      // Not scrollIntoView: that would also scroll the page this phone is on.
      const seen = box.getBoundingClientRect()
      if (seen.top < 70 || seen.bottom > 690) window.scrollBy({ top: seen.top - 400, behavior: 'instant' })
      const r = box.getBoundingClientRect()
      const at = { x: r.x + r.width / 2, y: r.y + r.height / 2 }
      const boxes = inspect(known)
      const path: number[] = []
      for (let i = boxes.findIndex((b) => b.name === 'TodoRow' && at.y > b.y && at.y < b.y + b.h); i >= 0; i = boxes[i].parent) path.push(i)
      const tapped = { title: (box.getAttribute('aria-label') ?? '').replace(/^Mark as done: /, ''), chain: chainOf(box, known), boxes, path, at }
      // Show the press for a moment, then make it.
      const ring = Object.assign(document.createElement('i'), { className: 'press' })
      ring.style.cssText = `left:${at.x}px;top:${at.y}px`
      document.body.append(ring)
      setTimeout(() => ring.remove(), 900)
      pressed = at
      box.click()
      return tapped
    },
  }
  window.parent.sabay!.register(phone)

  createRoot(document.getElementById('root')!).render(
    <StrictMode>
      <QueryClientProvider client={queryClient}>
        <ToastProvider>
          <AuthProvider>
            <Screens />
          </AuthProvider>
        </ToastProvider>
      </QueryClientProvider>
    </StrictMode>,
  )
}

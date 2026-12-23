import { useEffect, useState, type ComponentType } from 'react'
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom'
import { useMembers } from '../auth/auth-context'
import { useRealtimeSync } from '../lib/db'
import { usePresence } from '../lib/presence'
import { usePushNotifications, type PushStatus } from '../lib/push'
import { supabase } from '../lib/supabase'
import { useToast } from '../lib/toast'
import { useMenu } from '../lib/useMenu'
import { useView, type View } from '../lib/view'
import {
  BellIcon,
  BellOffIcon,
  CalendarIcon,
  CountdownIcon,
  HomeIcon,
  ScheduleIcon,
  TodosIcon,
} from './icons'
import { OfflineBanner } from './OfflineBanner'
import { focusRing, quietButton } from './styles'

const NAV: { to: string; label: string; icon: ComponentType<{ className?: string }> }[] = [
  { to: '/', label: 'Home', icon: HomeIcon },
  { to: '/todos', label: 'To-dos', icon: TodosIcon },
  { to: '/calendar', label: 'Calendar', icon: CalendarIcon },
  { to: '/schedule', label: 'Schedule', icon: ScheduleIcon },
  { to: '/countdowns', label: 'Countdowns', icon: CountdownIcon },
]

/**
 * Leads back to Home. The name is hidden on phones so the header has room for
 * the switcher.
 */
function Brand() {
  return (
    <Link to="/" aria-label="sabay, home" className={`flex items-center gap-2 rounded-lg ${focusRing}`}>
      <img src="/sabay-icon.svg" alt="" width={32} height={32} className="size-8 rounded-lg" />
      <span aria-hidden="true" className="hidden font-display text-lg font-semibold tracking-tight lg:inline">
        sabay
      </span>
    </Link>
  )
}

function ViewSwitcher() {
  const { me, partner } = useMembers()
  const { view, setView } = useView()
  if (!partner) return null

  const options: { value: View; label: string }[] = [
    { value: 'me', label: me.display_name },
    { value: 'partner', label: partner.display_name },
  ]

  return (
    <div role="group" aria-label="Whose items to show" className="flex rounded-lg bg-slate-100 p-1">
      {options.map((option) => (
        <button
          key={option.value}
          type="button"
          aria-pressed={view === option.value}
          onClick={() => setView(option.value)}
          className={`rounded-md px-3 py-1.5 text-sm font-medium transition-colors ${focusRing} ${
            view === option.value
              ? 'bg-white text-accent-ink shadow-sm'
              : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          {option.label}
        </button>
      ))}
    </div>
  )
}

/**
 * The other person's circle, there only while they have the tracker open, as a
 * shared document shows who else is in it. It is in their colour with a green
 * dot while the tracker is on their screen, and faded with a grey dot while it
 * is open only in the background. On a phone it sits over the edge of the
 * account circle so the header still fits. Pressing it says what it means.
 */
function PartnerHere() {
  const { me, partner } = useMembers()
  const people = usePresence(me.id)
  const menu = useMenu()
  const presence = partner ? people[partner.id] : undefined
  const here = presence !== undefined
  const away = presence === 'away'
  const status = partner
    ? away
      ? `${partner.display_name} has the tracker open in the background`
      : `${partner.display_name} is here now`
    : ''

  // The note goes with the circle if they leave while it is open.
  const { close } = menu
  useEffect(() => {
    if (!here) close()
  }, [here, close])

  if (!partner) return null

  return (
    // Always in the page, so the circle grows in and out and the switcher
    // beside it slides over, not jumps. While they are away it has no width
    // and cannot be reached.
    <details
      {...menu.props}
      data-theme={partner.theme}
      inert={!here}
      className={`relative z-[1] shrink-0 transition-[width,margin] duration-300 ${
        here ? '-mr-2 w-9 lg:mr-2' : 'w-0'
      }`}
    >
      <summary
        aria-label={status}
        className={`relative grid size-9 cursor-pointer list-none place-items-center rounded-full bg-accent-soft text-sm font-semibold text-accent-ink ring-2 ring-white transition-[opacity,scale,box-shadow] duration-300 [&::-webkit-details-marker]:hidden ${focusRing} ${
          !here ? 'scale-0 opacity-0' : away ? 'opacity-45' : ''
        }`}
      >
        {partner.display_name.charAt(0).toUpperCase()}
        <span
          aria-hidden="true"
          className={`absolute right-0 bottom-0 size-2.5 rounded-full ring-2 ring-white ${
            away ? 'bg-slate-400' : 'bg-emerald-500'
          }`}
        />
      </summary>
      <div className="fade-in absolute right-0 z-20 mt-2 w-max max-w-56 rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-500 shadow-lg">
        <span className="font-medium text-slate-900">{partner.display_name}</span>{' '}
        {away ? 'has the tracker open in the background' : 'is here now'}
      </div>
    </details>
  )
}

const PUSH_TEXT: Record<PushStatus, string> = {
  checking: 'Checking this device…',
  on: 'On for this device. Anything due that day, and any countdown that lands on it, arrives here at 8:00 AM.',
  off: 'Off for this device. Switch on to get what is due each day at 8:00 AM.',
  install:
    'On an iPhone, notifications work only in the tracker opened from the Home Screen. In Safari, tap Share, then Add to Home Screen, and open it from there.',
  blocked:
    'Notifications are blocked for this site. Allow them in the browser or phone settings, then switch on here.',
  unsupported: 'This browser cannot show notifications from the tracker.',
}

/**
 * The bell: morning notifications on or off for this device. Each phone or
 * computer is switched on separately, because each one asks for permission.
 */
function NotificationsMenu() {
  const { me } = useMembers()
  const toast = useToast()
  const menu = useMenu()
  const { status, busy, turnOn, turnOff, sendTest } = usePushNotifications(me.id)
  const [test, setTest] = useState<'idle' | 'sending' | 'sent' | 'failed'>('idle')
  const on = status === 'on'
  const canSwitch = on || status === 'off'

  function toggle() {
    setTest('idle')
    const action = on ? turnOff : turnOn
    action().catch(() =>
      toast.error(on ? 'Could not switch notifications off. Try again.' : 'Could not switch notifications on. Try again.'),
    )
  }

  function tryTest() {
    setTest('sending')
    sendTest().then(
      () => setTest('sent'),
      () => setTest('failed'),
    )
  }

  const Icon = on ? BellIcon : BellOffIcon

  return (
    // In the signed-in person's colours, like the account circle: it is theirs.
    <details {...menu.props} data-theme={me.theme} className="relative">
      <summary
        aria-label={on ? 'Notifications: on' : 'Notifications: off'}
        className={`grid size-9 cursor-pointer list-none place-items-center rounded-full hover:bg-slate-100 [&::-webkit-details-marker]:hidden ${focusRing} ${
          on ? 'text-accent-ink' : 'text-slate-500'
        }`}
      >
        <Icon />
      </summary>
      {/* On a phone the bell is not at the edge, so the panel spans the
          screen under the header instead of hanging off the bell. */}
      <div className="fade-in fixed inset-x-4 top-14 z-20 mt-2 rounded-xl border border-slate-200 bg-white p-3 shadow-lg lg:absolute lg:inset-x-auto lg:top-auto lg:right-0 lg:w-72">
        <div className="flex items-center justify-between gap-3">
          <p id="notifications-label" className="text-sm font-medium text-slate-900">
            Notifications
          </p>
          {canSwitch && (
            <button
              type="button"
              role="switch"
              aria-checked={on}
              aria-labelledby="notifications-label"
              disabled={busy}
              onClick={toggle}
              className={`relative h-6 w-11 shrink-0 rounded-full disabled:opacity-60 ${focusRing} ${
                on ? 'bg-accent-strong' : 'bg-slate-300'
              }`}
            >
              <span
                aria-hidden="true"
                className={`absolute top-0.5 left-0.5 size-5 rounded-full bg-white shadow-sm ${on ? 'translate-x-5' : ''}`}
              />
            </button>
          )}
        </div>
        <p className="mt-1 text-sm text-slate-600">{PUSH_TEXT[status]}</p>
        {on && (
          <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1">
            <button
              type="button"
              onClick={tryTest}
              disabled={test === 'sending'}
              className={`-ml-2 ${quietButton}`}
            >
              {test === 'sending' ? 'Sending…' : 'Send a test'}
            </button>
            {test === 'sent' && <span className="fade-in text-xs text-slate-500">Sent. It should arrive in a few seconds.</span>}
            {test === 'failed' && <span className="fade-in text-xs text-red-700">The test did not go through.</span>}
          </div>
        )}
      </div>
    </details>
  )
}

function AccountMenu() {
  const { me } = useMembers()
  const menu = useMenu()

  return (
    // Always in the signed-in person's own colours, whoever is being viewed.
    <details {...menu.props} data-theme={me.theme} className="relative">
      <summary
        aria-label="Account"
        className={`grid size-9 cursor-pointer list-none place-items-center rounded-full bg-accent-soft text-sm font-semibold text-accent-ink [&::-webkit-details-marker]:hidden ${focusRing}`}
      >
        {me.display_name.charAt(0).toUpperCase()}
      </summary>
      <div className="fade-in absolute right-0 z-20 mt-2 w-48 rounded-xl border border-slate-200 bg-white p-2 shadow-lg">
        <p className="px-2 py-1 text-sm text-slate-500">
          Signed in as <span className="font-medium text-slate-900">{me.display_name}</span>
        </p>
        <button
          type="button"
          onClick={() => void supabase.auth.signOut()}
          className="mt-1 w-full rounded-lg px-2 py-2 text-left text-sm font-medium text-slate-700 hover:bg-slate-100"
        >
          Sign out
        </button>
      </div>
    </details>
  )
}

export function AppShell() {
  const { theme } = useView()
  const { pathname } = useLocation()
  useRealtimeSync()

  return (
    <div data-theme={theme} className="min-h-dvh">
      <header className="sticky top-0 z-10 border-b border-slate-200 bg-white/90 backdrop-blur">
        <div className="mx-auto flex h-14 max-w-6xl items-center gap-4 px-4 lg:gap-6 lg:px-8">
          <Brand />

          {/* Laptop: tabs in the top bar. Phones use the bottom bar below. */}
          <nav aria-label="Main" className="hidden h-full items-stretch gap-1 lg:flex">
            {NAV.map(({ to, label }) => (
              <NavLink
                key={to}
                to={to}
                end={to === '/'}
                className={({ isActive }) =>
                  `relative flex items-center rounded-md px-3 text-sm font-medium transition-colors ${focusRing} ${
                    isActive
                      ? 'text-accent-ink after:absolute after:inset-x-3 after:bottom-0 after:h-0.5 after:rounded-full after:bg-accent'
                      : 'text-slate-600 hover:text-slate-900'
                  }`
                }
              >
                {label}
              </NavLink>
            ))}
          </nav>

          <div className="ml-auto flex items-center gap-3">
            <ViewSwitcher />
            <NotificationsMenu />
            <div className="flex items-center">
              <PartnerHere />
              <AccountMenu />
            </div>
          </div>
        </div>
        <OfflineBanner />
      </header>

      {/* Re-keyed by route so each screen fades in. */}
      <main key={pathname} className="fade-in mx-auto max-w-6xl px-4 pt-6 pb-28 lg:px-8 lg:pb-10">
        <Outlet />
      </main>

      <nav
        aria-label="Main"
        className="fixed inset-x-0 bottom-0 z-10 grid grid-cols-5 border-t border-slate-200 bg-white pb-[env(safe-area-inset-bottom)] lg:hidden"
      >
        {NAV.map(({ to, label, icon: Icon }) => (
          <NavLink
            key={to}
            to={to}
            end={to === '/'}
            className={({ isActive }) =>
              `flex flex-col items-center gap-1 py-2 text-[11px] font-medium ${
                isActive ? 'text-accent-ink' : 'text-slate-500'
              }`
            }
          >
            <Icon />
            {label}
          </NavLink>
        ))}
      </nav>
    </div>
  )
}

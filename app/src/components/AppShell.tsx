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

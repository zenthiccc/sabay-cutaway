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

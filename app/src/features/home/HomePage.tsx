import type { ComponentType, ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { useMembers } from '../../auth/auth-context'
import { FillGrid } from '../../components/FillGrid'
import { BellIcon, CalendarIcon, GridIcon, ScheduleIcon, TodosIcon } from '../../components/icons'
import { LoadError, Loading } from '../../components/LoadState'
import { focusRing } from '../../components/styles'
import { daysUntil, formatLongDate } from '../../lib/dates'
import { useRowMutations, useRows } from '../../lib/db'
import { formatTime, formatTimeRange, hmOf, toHM, WEEKDAYS } from '../../lib/time'
import type {
  CalendarEvent,
  Countdown,
  Profile,
  Reminder,
  ScheduleBlock,
  ScheduleLabel,
  Theme,
  Todo,
  TodoList,
} from '../../lib/types'
import { useNow, type Now } from '../../lib/useNow'
import { useView } from '../../lib/view'
import { buildDayItems, KIND_LABEL } from '../calendar/items'
import { MiniMonth } from '../calendar/MiniMonth'
import { monthGrid, monthLabel, monthOf } from '../calendar/month'
import { ReminderRow } from '../reminders/ReminderRow'
import { useReminderActions } from '../reminders/useReminderActions'
import { DayBar } from '../schedule/DayBar'
import { TodoRow } from '../todos/TodoRow'
import {
  agendaStatus,
  remindersDueSoon,
  routineNow,
  SOON_DAYS,
  todayBlocks,
  todosDueSoon,
} from './today'

/** How many rows a card lists before it points to the full screen. */
const CARD_LIMIT = 6
/** How many countdowns the banner shows. */
const BANNER_COUNTDOWNS = 3
/** How many routine blocks still to come the routine card lists. */
const ROUTINE_AHEAD = 3

const cardLink = `shrink-0 rounded text-sm font-medium text-accent-ink underline decoration-accent/40 underline-offset-2 hover:decoration-accent ${focusRing}`
const emptyText = 'py-5 text-center text-sm text-slate-500'
const subheading = 'mt-3 text-xs font-medium text-slate-500'

/**
 * One mini view. The icon, the name and the line under it say which part of
 * the app the card is a window onto, and the link opens that part.
 */
function Card({
  icon: Icon,
  title,
  subtitle,
  to,
  linkLabel,
  className,
  children,
}: {
  icon: ComponentType<{ className?: string }>
  title: string
  subtitle: string
  to: string
  linkLabel: string
  className?: string
  children: ReactNode
}) {
  return (
    <section
      aria-label={title}
      className={`rounded-2xl border border-slate-200 bg-white px-4 pt-4 pb-3 ${className ?? ''}`}
    >
      <header className="flex items-start gap-3">
        <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-accent-soft text-accent-ink">
          <Icon />
        </span>
        <div className="min-w-0 flex-1">
          <h3 className="font-display text-lg leading-tight font-semibold">{title}</h3>
          <p className="truncate text-xs text-slate-500">{subtitle}</p>
        </div>
        <Link to={to} className={cardLink}>
          {linkLabel}
        </Link>
      </header>
      {children}
    </section>
  )
}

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

interface Data {
  events: CalendarEvent[]
  blocks: ScheduleBlock[]
  todos: Todo[]
  lists: TodoList[]
  reminders: Reminder[]
  countdowns: Countdown[]
  labels: ScheduleLabel[]
}

function OwnerDay({
  owner,
  now,
  data,
  themeOf,
}: {
  owner: Profile
  now: Now
  data: Data
  themeOf: (ownerId: string | null) => Theme | undefined
}) {
  const todoMutations = useRowMutations<Todo>('todos')
  const reminderActions = useReminderActions()

  const month = monthOf(now.today)
  const grid = monthGrid(month)
  const calendar = buildDayItems({
    from: grid[0].date,
    to: grid[grid.length - 1].date,
    ownerIds: [owner.id],
    events: data.events,
    reminders: data.reminders,
    todos: data.todos,
    lists: data.lists,
    countdowns: data.countdowns,
  })
  const onToday = calendar.get(now.today) ?? []

  const timetable = todayBlocks(data.blocks, owner.id, now.weekday)
  const routine = routineNow(data.blocks, owner.id, now.weekday, now.minutes)
  const dueTodos = todosDueSoon(data.todos, data.lists, owner.id, now.today)
  const dueReminders = remindersDueSoon(data.reminders, owner.id, now.today)
  const labelOf = (layer: 'timetable' | 'routine') =>
    data.labels.find((label) => label.owner_id === owner.id && label.layer === layer)?.label
  const weekday = WEEKDAYS[now.weekday]
  // A card for a part of the app the person has not set up is left out, and
  // the others take its space.
  const mine = data.blocks.filter((block) => block.owner_id === owner.id)
  const hasTimetable = mine.some((block) => block.kind !== 'routine')
  const hasRoutine = mine.some((block) => block.kind === 'routine')

  return (
    <section data-theme={owner.theme} aria-label={`${owner.display_name}'s day`} className="space-y-3">
      <FillGrid>
        <Card
          icon={CalendarIcon}
          title="Calendar"
          subtitle={monthLabel(month)}
          to="/calendar"
          linkLabel="Open"
        >
          <div className="mt-3">
            <MiniMonth month={month} today={now.today} days={calendar} themeOf={themeOf} />
          </div>
          <p className={subheading}>On today</p>
          {onToday.length > 0 ? (
            <ul className="divide-y divide-slate-100">
              {onToday.slice(0, CARD_LIMIT).map((item) => (
                <li key={item.key} className="flex items-baseline gap-3 py-2 text-sm">
                  <span
                    className={`min-w-0 flex-1 break-words ${
                      item.done ? 'text-slate-400 line-through' : 'text-slate-900'
                    }`}
                  >
                    {item.time && <span className="font-medium tabular-nums">{item.time} </span>}
                    {item.title}
                  </span>
                  <span className="shrink-0 text-xs text-slate-500">{KIND_LABEL[item.kind]}</span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="py-3 text-sm text-slate-500">Nothing on the calendar today.</p>
          )}
        </Card>

        {hasTimetable && (
        <Card
          icon={GridIcon}
          title="Timetable"
          subtitle={labelOf('timetable') ?? `Classes and blocks, ${weekday}`}
          to="/schedule"
          linkLabel="Open"
        >
          {timetable.length > 0 ? (
            <ul className="mt-3 space-y-1.5">
              {timetable.map((item) => {
                const status = agendaStatus(item, now.minutes)
                const past = status === 'past'
                return (
                  // Each block is a tile in the owner's colour. One that is
                  // over is washed out, with its name crossed out.
                  <li
                    key={item.key}
                    className={`flex items-baseline gap-3 rounded-lg px-3 py-2 text-sm ${
                      past ? 'bg-accent-soft/40' : 'bg-accent-soft'
                    } ${status === 'now' ? 'ring-1 ring-accent/40' : ''}`}
                  >
                    <span
                      className={`w-28 shrink-0 text-xs tabular-nums ${
                        past ? 'text-slate-400' : 'text-accent-ink'
                      }`}
                    >
                      {item.time}
                    </span>
                    <span
                      className={`min-w-0 flex-1 break-words ${
                        past ? 'text-slate-400 line-through' : 'font-medium text-slate-900'
                      }`}
                    >
                      {item.title}
                      {item.place && (
                        <span className={`font-normal ${past ? '' : 'text-slate-600'}`}> ({item.place})</span>
                      )}
                    </span>
                    {status === 'now' && (
                      <span className="shrink-0 rounded-md bg-accent-strong px-1.5 py-0.5 text-xs font-medium text-white">
                        Now
                      </span>
                    )}
                  </li>
                )
              })}
            </ul>
          ) : (
            <p className={emptyText}>No classes or blocks on {weekday}.</p>
          )}
        </Card>
        )}

        {hasRoutine && (
        <Card
          icon={ScheduleIcon}
          title="Daily routine"
          subtitle={labelOf('routine') ?? `Hour by hour, ${weekday}`}
          to="/schedule?view=routine"
          linkLabel="Open"
        >
          {routine.timeline.length > 0 ? (
            <>
              <div className="mt-3">
                <DayBar timeline={routine.timeline} now={now.minutes} />
              </div>
              {routine.current && (
                <p className="mt-2 rounded-xl bg-accent-soft/60 px-3 py-2 text-sm text-slate-900">
                  <span className="font-semibold text-accent-ink">Now </span>
                  {routine.current.kind === 'free' ? 'Free' : routine.current.block?.title}
                  <span className="text-slate-500"> until {formatTime(hmOf(routine.current.end))}</span>
                </p>
              )}
              <p className={subheading}>Next</p>
              {routine.upcoming.length > 0 ? (
                <ul className="divide-y divide-slate-100">
                  {routine.upcoming.slice(0, ROUTINE_AHEAD).map((segment) => (
                    <li key={segment.block!.id} className="flex items-baseline gap-3 py-2 text-sm">
                      <span className="w-28 shrink-0 text-xs text-slate-500 tabular-nums">
                        {formatTimeRange(
                          toHM(segment.block!.start_time),
                          segment.block!.end_time && toHM(segment.block!.end_time),
                        )}
                      </span>
                      <span className="min-w-0 flex-1 break-words text-slate-900">
                        {segment.block!.title}
                      </span>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="py-3 text-sm text-slate-500">Nothing more planned today.</p>
              )}
            </>
          ) : (
            <p className={emptyText}>No daily routine for {weekday}.</p>
          )}
        </Card>
        )}

        <Card
          icon={TodosIcon}
          title="To-dos due soon"
          subtitle={`Overdue or due within ${SOON_DAYS} days`}
          to="/todos"
          linkLabel="See all"
        >
          {dueTodos.length > 0 ? (
            <ul className="mt-1 divide-y divide-slate-100">
              {dueTodos.slice(0, CARD_LIMIT).map((todo) => (
                <TodoRow
                  key={todo.id}
                  todo={todo}
                  today={now.today}
                  subjects={[]}
                  onToggle={() =>
                    todoMutations.update.mutate({
                      id: todo.id,
                      patch: { done: true, done_at: new Date().toISOString() },
                    })
                  }
                  onSave={(patch) => todoMutations.update.mutate({ id: todo.id, patch })}
                  onDelete={() => todoMutations.remove.mutate(todo.id)}
                />
              ))}
            </ul>
          ) : (
            <p className={emptyText}>Nothing due in the next {SOON_DAYS} days.</p>
          )}
          {dueTodos.length > CARD_LIMIT && (
            <p className="pb-1 text-sm text-slate-500">
              and {dueTodos.length - CARD_LIMIT} more on the To-dos screen
            </p>
          )}
        </Card>

        <Card
          icon={BellIcon}
          title="Reminders due soon"
          subtitle={`Overdue or due within ${SOON_DAYS} days`}
          to="/todos"
          linkLabel="See all"
        >
          {dueReminders.length > 0 ? (
            <ul className="mt-1 divide-y divide-slate-100">
              {dueReminders.slice(0, CARD_LIMIT).map((reminder) => (
                <ReminderRow
                  key={reminder.id}
                  reminder={reminder}
                  today={now.today}
                  onTick={() => reminderActions.tick(reminder, now.today)}
                  onUndo={() => reminderActions.undo(reminder)}
                  onSave={(values) => reminderActions.save(reminder, values)}
                  onDelete={() => reminderActions.remove(reminder)}
                />
              ))}
            </ul>
          ) : (
            <p className={emptyText}>No reminders due in the next {SOON_DAYS} days.</p>
          )}
          {dueReminders.length > CARD_LIMIT && (
            <p className="pb-1 text-sm text-slate-500">
              and {dueReminders.length - CARD_LIMIT} more on the To-dos screen
            </p>
          )}
        </Card>
      </FillGrid>
    </section>
  )
}

export function HomePage() {
  const { me, partner } = useMembers()
  const { owner, view } = useView()
  const now = useNow()

  const countdowns = useRows<Countdown>('countdowns')
  const events = useRows<CalendarEvent>('events')
  const blocks = useRows<ScheduleBlock>('schedule_blocks')
  const todos = useRows<Todo>('todos')
  const lists = useRows<TodoList>('lists')
  const reminders = useRows<Reminder>('reminders')
  // Labels only add a line to two cards, so Home does not wait on them.
  const labels = useRows<ScheduleLabel>('schedule_labels')
  const queries = [countdowns, events, blocks, todos, lists, reminders]

  const upcoming = (countdowns.data ?? [])
    .filter((countdown) => countdown.target_date >= now.today)
    .sort((a, b) => a.target_date.localeCompare(b.target_date))
    .slice(0, BANNER_COUNTDOWNS)

  const themeOf = (ownerId: string | null): Theme | undefined =>
    ownerId === me.id ? me.theme : ownerId === partner?.id ? partner.theme : undefined

  return (
    <div className="space-y-8">
      <section className="flex flex-wrap items-end justify-between gap-x-10 gap-y-6 rounded-2xl bg-accent-strong p-6 text-white md:p-8">
        <div>
          <p className="text-sm text-white/70">{formatLongDate(now.today)}</p>
          <h1 className="mt-1 font-display text-3xl font-semibold tracking-tight">
            Hi, {me.display_name}
          </h1>
          {view !== 'me' && partner && (
            <p className="mt-2 text-sm text-white/80">
              Showing {partner.display_name}'s day
            </p>
          )}
        </div>

        {upcoming.length > 0 && (
          <ul aria-label="Countdowns" className="flex flex-wrap gap-x-8 gap-y-4">
            {upcoming.map((countdown) => {
              const days = daysUntil(countdown.target_date, now.today)
              return (
                <li key={countdown.id}>
                  <Link to="/countdowns" className={`block rounded-lg hover:opacity-80 ${focusRing}`}>
                    <p className="font-display text-4xl leading-none font-semibold tabular-nums">
                      {days === 0 ? 'Today' : days}
                    </p>
                    <p className="mt-1 text-sm text-white/70">
                      {days === 0
                        ? countdown.title
                        : `${days === 1 ? 'day' : 'days'} to ${countdown.title}`}
                    </p>
                  </Link>
                </li>
              )
            })}
          </ul>
        )}
      </section>

      {queries.some((query) => query.isPending) ? (
        <Loading what="your day" />
      ) : queries.some((query) => query.isError) ? (
        <LoadError what="your day" onRetry={() => queries.forEach((query) => void query.refetch())} />
      ) : (
        <OwnerDay
          key={owner.id}
          owner={owner}
          now={now}
          themeOf={themeOf}
          data={{
            events: events.data!,
            blocks: blocks.data!,
            todos: todos.data!,
            lists: lists.data!,
            reminders: reminders.data!,
            countdowns: countdowns.data!,
            labels: labels.data ?? [],
          }}
        />
      )}
    </div>
  )
}

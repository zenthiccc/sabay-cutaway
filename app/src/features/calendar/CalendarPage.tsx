import { useMemo, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { useMembers } from '../../auth/auth-context'
import { Dialog } from '../../components/Dialog'
import { ChevronLeftIcon, ChevronRightIcon, PlusIcon } from '../../components/icons'
import { LoadError, Loading } from '../../components/LoadState'
import { focusRing, quietButton } from '../../components/styles'
import { formatLongDate, todayISO } from '../../lib/dates'
import { useRowMutations, useRows } from '../../lib/db'
import type { CalendarEvent, Countdown, Reminder, Theme, Todo, TodoList } from '../../lib/types'
import { useView } from '../../lib/view'
import { EventForm, type EventValues } from './EventForm'
import { buildDayItems, KIND_LABEL, type DayItem } from './items'
import { addMonths, monthGrid, monthLabel, monthOf } from './month'

const WEEKDAY_INITIALS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']
/** How many items a day cell names before it says "+n more". */
const CELL_LIMIT = 3

/** Items take their owner's colour; countdowns, which are shared, are amber. */
const chipTone = (item: DayItem) =>
  item.kind === 'countdown' ? 'bg-amber-100 text-amber-900' : 'bg-accent-soft text-accent-ink'
const dotTone = (item: DayItem) => (item.kind === 'countdown' ? 'bg-amber-500' : 'bg-accent')

export function CalendarPage() {
  const { me, partner } = useMembers()
  const { owner } = useView()
  const events = useRows<CalendarEvent>('events')
  const reminders = useRows<Reminder>('reminders')
  const todos = useRows<Todo>('todos')
  const lists = useRows<TodoList>('lists')
  const countdowns = useRows<Countdown>('countdowns')
  const eventMutations = useRowMutations<CalendarEvent>('events')

  const today = todayISO()
  // Home's mini calendar links here with the day to open, as ?date=YYYY-MM-DD.
  const [params] = useSearchParams()
  const asked = params.get('date')
  const opening = asked && /^\d{4}-\d{2}-\d{2}$/.test(asked) ? asked : today
  const [month, setMonth] = useState(() => monthOf(opening))
  const [selected, setSelected] = useState(opening)
  // The event being edited, 'new' while adding one, or null.
  const [editing, setEditing] = useState<string | null>(null)

  const grid = useMemo(() => monthGrid(month), [month])
  const queries = [events, reminders, todos, lists, countdowns]

  const days = useMemo(() => {
    if (!events.data || !reminders.data || !todos.data || !lists.data || !countdowns.data) {
      return new Map<string, DayItem[]>()
    }
    return buildDayItems({
      from: grid[0].date,
      to: grid[grid.length - 1].date,
      ownerIds: [owner.id],
      events: events.data,
      reminders: reminders.data,
      todos: todos.data,
      lists: lists.data,
      countdowns: countdowns.data,
    })
  }, [grid, owner, events.data, reminders.data, todos.data, lists.data, countdowns.data])

  if (queries.some((query) => query.isPending)) return <Loading what="the calendar" />
  if (queries.some((query) => query.isError)) {
    return (
      <LoadError
        what="the calendar"
        onRetry={() => queries.forEach((query) => void query.refetch())}
      />
    )
  }

  const themeOf = (ownerId: string | null): Theme | undefined =>
    ownerId === me.id ? me.theme : ownerId === partner?.id ? partner.theme : undefined

  function goTo(nextMonth: string, date?: string) {
    setMonth(nextMonth)
    setEditing(null)
    // Keep a day selected in the month on screen.
    setSelected(date ?? (monthOf(today) === nextMonth ? today : `${nextMonth}-01`))
  }

  function save(values: EventValues) {
    if (editing && editing !== 'new') {
      eventMutations.update.mutate({ id: editing, patch: values })
    } else {
      const now = new Date().toISOString()
      eventMutations.insert.mutate({ id: crypto.randomUUID(), ...values, created_at: now, updated_at: now })
    }
    setEditing(null)
  }

  const selectedItems = days.get(selected) ?? []
  const editingEvent =
    editing && editing !== 'new' ? events.data?.find((event) => event.id === editing) : undefined

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        <h1 className="mr-auto font-display text-2xl font-semibold tracking-tight">
          {monthLabel(month)}
        </h1>
        <button
          type="button"
          aria-label="Previous month"
          onClick={() => goTo(addMonths(month, -1))}
          className={`grid size-9 place-items-center ${quietButton} px-0!`}
        >
          <ChevronLeftIcon />
        </button>
        <button type="button" onClick={() => goTo(monthOf(today), today)} className={quietButton}>
          Today
        </button>
        <button
          type="button"
          aria-label="Next month"
          onClick={() => goTo(addMonths(month, 1))}
          className={`grid size-9 place-items-center ${quietButton} px-0!`}
        >
          <ChevronRightIcon />
        </button>
      </div>

      <div className="grid items-start gap-6 lg:grid-cols-4">
        <div className="lg:col-span-3">
          <div className="mb-1 grid grid-cols-7 gap-1 text-center text-xs font-medium text-slate-500">
            {WEEKDAY_INITIALS.map((name) => (
              <span key={name}>{name}</span>
            ))}
          </div>
          <div key={month} className="fade-in grid grid-cols-7 gap-1">
            {grid.map(({ date, inMonth }) => {
              const dayNumber = Number(date.slice(8))
              if (!inMonth) {
                return (
                  <div
                    key={date}
                    className="min-h-14 rounded-lg bg-slate-100/70 p-1.5 text-xs text-slate-400 md:min-h-28"
                  >
                    {dayNumber}
                  </div>
                )
              }
              const items = days.get(date) ?? []
              return (
                <button
                  key={date}
                  type="button"
                  aria-pressed={selected === date}
                  aria-label={`${formatLongDate(date)}, ${items.length} ${items.length === 1 ? 'item' : 'items'}`}
                  onClick={() => {
                    setSelected(date)
                    setEditing(null)
                  }}
                  className={`flex min-h-14 flex-col items-start gap-1 rounded-lg border bg-white p-1 text-left md:min-h-28 ${focusRing} ${
                    selected === date ? 'border-accent ring-1 ring-accent' : 'border-slate-200 hover:border-slate-300'
                  }`}
                >
                  <span
                    className={`grid size-6 place-items-center rounded-full text-xs font-medium ${
                      date === today ? 'bg-accent-strong text-white' : 'text-slate-700'
                    }`}
                  >
                    {dayNumber}
                  </span>

                  {/* Laptop: name the first few items, with their time. Phone: a dot for each. */}
                  <span className="hidden w-full flex-col gap-0.5 md:flex">
                    {items.slice(0, CELL_LIMIT).map((item) => (
                      <span
                        key={item.key}
                        data-theme={themeOf(item.ownerId)}
                        className={`line-clamp-2 rounded px-1 py-0.5 text-[11px] leading-tight break-words ${chipTone(item)} ${
                          item.done ? 'line-through opacity-60' : ''
                        }`}
                      >
                        {item.time && <span className="font-semibold tabular-nums">{item.time} </span>}
                        {item.title}
                      </span>
                    ))}
                    {items.length > CELL_LIMIT && (
                      <span className="px-1 text-[11px] text-slate-500">
                        +{items.length - CELL_LIMIT} more
                      </span>
                    )}
                  </span>
                  <span className="flex flex-wrap gap-0.5 px-0.5 md:hidden">
                    {items.slice(0, 6).map((item) => (
                      <span
                        key={item.key}
                        data-theme={themeOf(item.ownerId)}
                        className={`size-1.5 rounded-full ${dotTone(item)} ${item.done ? 'opacity-40' : ''}`}
                      />
                    ))}
                  </span>
                </button>
              )
            })}
          </div>
        </div>

        <aside
          aria-label={`Items on ${formatLongDate(selected)}`}
          className="rounded-2xl border border-slate-200 bg-white p-4"
        >
          <h2 className="font-display text-lg font-semibold">{formatLongDate(selected)}</h2>

          {selectedItems.length === 0 && (
            <p className="mt-3 text-sm text-slate-500">Nothing on this day.</p>
          )}

          <ul className="mt-3 space-y-2">
            {selectedItems.map((item) => (
              <li
                key={item.key}
                data-theme={themeOf(item.ownerId)}
                className={`rounded-lg border-l-4 bg-slate-50 px-3 py-2 ${
                  item.kind === 'countdown' ? 'border-amber-400' : 'border-accent'
                }`}
              >
                <div className="flex items-baseline gap-2">
                  <p
                    className={`min-w-0 flex-1 text-sm break-words whitespace-pre-line ${
                      item.done ? 'text-slate-400 line-through' : 'text-slate-900'
                    }`}
                  >
                    {item.title}
                  </p>
                  <span className="shrink-0 text-xs text-slate-500">{KIND_LABEL[item.kind]}</span>
                </div>
                <div className="mt-0.5 flex flex-wrap items-center gap-x-3 text-xs text-slate-500">
                  {item.detail && <span className="tabular-nums">{item.detail}</span>}
                  {item.done && <span>Done</span>}
                  {item.event?.notes && (
                    <span className="basis-full whitespace-pre-line">{item.event.notes}</span>
                  )}
                  {item.event && (
                    <button
                      type="button"
                      onClick={() => setEditing(item.event!.id)}
                      aria-label={`Edit ${item.title}`}
                      className={`rounded font-medium text-accent-ink underline underline-offset-2 ${focusRing}`}
                    >
                      Edit
                    </button>
                  )}
                </div>
              </li>
            ))}
          </ul>

          <button
            type="button"
            onClick={() => setEditing('new')}
            className={`mt-3 inline-flex items-center gap-1 ${quietButton} -ml-3`}
          >
            <PlusIcon className="size-4" />
            Add event
          </button>
        </aside>
      </div>

      {editing && (
        <Dialog
          title={editingEvent ? 'Edit event' : 'New event'}
          onClose={() => setEditing(null)}
        >
          <EventForm
            initial={editingEvent}
            defaultOwnerId={owner.id}
            defaultDate={selected}
            onSubmit={save}
            onCancel={() => setEditing(null)}
            onDelete={
              editingEvent
                ? () => {
                    eventMutations.remove.mutate(editingEvent.id)
                    setEditing(null)
                  }
                : undefined
            }
          />
        </Dialog>
      )}
    </div>
  )
}

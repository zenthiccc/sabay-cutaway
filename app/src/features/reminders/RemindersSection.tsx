import { useState } from 'react'
import { Dialog } from '../../components/Dialog'
import { PlusIcon } from '../../components/icons'
import { LoadError, Loading } from '../../components/LoadState'
import { focusRing } from '../../components/styles'
import { daysUntil, todayISO } from '../../lib/dates'
import { useRows } from '../../lib/db'
import type { Profile, Reminder } from '../../lib/types'
import { useView } from '../../lib/view'
import { ReminderForm } from './ReminderForm'
import { ReminderRow } from './ReminderRow'
import { byDue, isTicked } from './recurrence'
import { useReminderActions } from './useReminderActions'

/** Reminders further out than this sit under "Later" so the list stays short. */
const SOON_DAYS = 30

const summaryClass = `cursor-pointer rounded py-3 text-sm font-medium text-slate-600 ${focusRing}`

function RemindersPanel({
  owner,
  reminders,
  today,
}: {
  owner: Profile
  reminders: Reminder[]
  today: string
}) {
  const actions = useReminderActions()
  const [creating, setCreating] = useState(false)

  const finished = reminders
    .filter((reminder) => reminder.repeat === 'once' && reminder.done_at)
    .sort((a, b) => (b.done_at ?? '').localeCompare(a.done_at ?? ''))
  const waiting = reminders
    .filter((reminder) => !(reminder.repeat === 'once' && reminder.done_at))
    .sort(byDue(today))
  // One with no date is never "later". A reminder ticked today stays in view
  // so the tick can be undone.
  const isSoon = (reminder: Reminder) =>
    reminder.due_date === null ||
    daysUntil(reminder.due_date, today) <= SOON_DAYS ||
    isTicked(reminder, today)
  const soon = waiting.filter(isSoon)
  const later = waiting.filter((reminder) => !isSoon(reminder))

  const row = (reminder: Reminder) => (
    <ReminderRow
      key={reminder.id}
      reminder={reminder}
      today={today}
      onTick={() => actions.tick(reminder, today)}
      onUndo={() => actions.undo(reminder)}
      onSave={(values) => actions.save(reminder, values)}
      onDelete={() => actions.remove(reminder)}
    />
  )

  return (
    <section
      data-theme={owner.theme}
      aria-label="Reminders"
      className="overflow-hidden rounded-2xl border border-slate-200 bg-white"
    >
      <header className="flex items-center justify-between gap-3 bg-accent-soft px-4 py-2.5">
        <h2 className="font-display text-lg font-semibold text-accent-ink">
          Reminders
        </h2>
        <button
          type="button"
          onClick={() => setCreating(true)}
          className={`inline-flex items-center gap-1 rounded-lg px-2 py-1.5 text-sm font-medium text-accent-ink hover:bg-white/60 ${focusRing}`}
        >
          <PlusIcon className="size-4" />
          New reminder
        </button>
      </header>

      <div className="px-4">
        {creating && (
          <Dialog title="New reminder" onClose={() => setCreating(false)}>
            <ReminderForm
              submitLabel="Add reminder"
              onSubmit={(values) => {
                actions.create(owner.id, values)
                setCreating(false)
              }}
              onCancel={() => setCreating(false)}
            />
          </Dialog>
        )}

        {soon.length > 0 && <ul className="divide-y divide-slate-100">{soon.map(row)}</ul>}

        {soon.length === 0 && (
          <p className="py-5 text-center text-sm text-slate-500">
            {reminders.length === 0
              ? 'No reminders yet. Add things that come round again, like bills and renewals.'
              : `Nothing due in the next ${SOON_DAYS} days.`}
          </p>
        )}

        {later.length > 0 && (
          <details className="reveal border-t border-slate-100">
            <summary className={summaryClass}>Later ({later.length})</summary>
            <ul className="divide-y divide-slate-100">{later.map(row)}</ul>
          </details>
        )}

        {finished.length > 0 && (
          <details className="reveal border-t border-slate-100">
            <summary className={summaryClass}>Done ({finished.length})</summary>
            <ul className="divide-y divide-slate-100">{finished.map(row)}</ul>
          </details>
        )}
      </div>
    </section>
  )
}

/** The reminders of the person in view, shown at the top of the To-dos screen. */
export function RemindersSection() {
  const { owner } = useView()
  const reminders = useRows<Reminder>('reminders')
  const today = todayISO()

  if (reminders.isPending) return <Loading what="reminders" />
  if (reminders.isError) {
    return <LoadError what="your reminders" onRetry={() => void reminders.refetch()} />
  }

  return (
    <RemindersPanel
      key={owner.id}
      owner={owner}
      reminders={reminders.data.filter((reminder) => reminder.owner_id === owner.id)}
      today={today}
    />
  )
}

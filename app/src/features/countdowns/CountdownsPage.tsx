import { useState, type FormEvent } from 'react'
import { ConfirmButton } from '../../components/ConfirmButton'
import { Dialog } from '../../components/Dialog'
import { FillGrid } from '../../components/FillGrid'
import { PlusIcon } from '../../components/icons'
import { LoadError, Loading } from '../../components/LoadState'
import { focusRing, inputClass, labelClass, primaryButton, quietButton } from '../../components/styles'
import { daysUntil, formatLongDate, todayISO } from '../../lib/dates'
import { useRowMutations, useRows } from '../../lib/db'
import type { Countdown } from '../../lib/types'

/** Upcoming first (soonest at the top), then past ones, most recent first. */
function sortCountdowns(rows: readonly Countdown[], today: string): Countdown[] {
  const upcoming = rows.filter((row) => row.target_date >= today)
  const past = rows.filter((row) => row.target_date < today)
  upcoming.sort((a, b) => a.target_date.localeCompare(b.target_date))
  past.sort((a, b) => b.target_date.localeCompare(a.target_date))
  return [...upcoming, ...past]
}

function CountdownForm({
  initial,
  submitLabel,
  onSubmit,
  onCancel,
  onDelete,
}: {
  initial?: Countdown
  submitLabel: string
  onSubmit: (values: { title: string; target_date: string }) => void
  onCancel: () => void
  onDelete?: () => void
}) {
  const [title, setTitle] = useState(initial?.title ?? '')
  const [date, setDate] = useState(initial?.target_date ?? '')

  function submit(event: FormEvent) {
    event.preventDefault()
    if (!title.trim() || !date) return
    onSubmit({ title: title.trim(), target_date: date })
  }

  return (
    <form onSubmit={submit} className="space-y-3">
      <label className={labelClass}>
        What are you counting down to?
        <input
          required
          value={title}
          onChange={(event) => setTitle(event.target.value)}
          className={`mt-1 ${inputClass}`}
        />
      </label>
      <label className={labelClass}>
        Date
        <input
          type="date"
          required
          value={date}
          onChange={(event) => setDate(event.target.value)}
          className={`mt-1 ${inputClass}`}
        />
      </label>
      <div className="flex flex-wrap items-center gap-2">
        <button type="submit" className={primaryButton}>
          {submitLabel}
        </button>
        <button type="button" onClick={onCancel} className={quietButton}>
          Cancel
        </button>
        {onDelete && (
          <span className="ml-auto">
            <ConfirmButton label="Delete countdown" confirmLabel="Confirm delete" onConfirm={onDelete} />
          </span>
        )}
      </div>
    </form>
  )
}

function CountdownCard({
  countdown,
  today,
  featured,
  onSave,
  onDelete,
}: {
  countdown: Countdown
  today: string
  /** The next one coming up gets the large, filled treatment. */
  featured: boolean
  onSave: (values: { title: string; target_date: string }) => void
  onDelete: () => void
}) {
  const [editing, setEditing] = useState(false)
  const days = daysUntil(countdown.target_date, today)
  const unit = Math.abs(days) === 1 ? 'day' : 'days'
  const caption = days === 0 ? 'It is today' : days > 0 ? `${unit} left` : `${unit} ago`

  const tone = featured
    ? 'bg-accent-strong text-white sm:flex-row sm:items-end sm:justify-between p-6 md:p-8'
    : `border border-slate-200 bg-white p-5 ${days < 0 ? 'text-slate-400' : 'text-slate-900'}`
  const muted = featured ? 'text-white/70' : 'text-slate-500'

  return (
    <article className={`flex flex-col gap-4 rounded-2xl ${tone}`}>
      <div>
        <p
          className={`font-display leading-none font-semibold tabular-nums ${
            featured ? 'text-7xl md:text-8xl' : 'text-5xl'
          } ${featured || days < 0 ? '' : 'text-accent-ink'}`}
        >
          {days === 0 ? 'Today' : Math.abs(days)}
        </p>
        <p className={`mt-2 text-sm ${muted}`}>{caption}</p>
      </div>
      <div className={featured ? 'sm:text-right' : ''}>
        <h2 className={`font-display font-semibold ${featured ? 'text-2xl' : 'text-lg'}`}>
          {countdown.title}
        </h2>
        <p className={`text-sm ${muted}`}>{formatLongDate(countdown.target_date)}</p>
        <button
          type="button"
          onClick={() => setEditing(true)}
          aria-label={`Edit ${countdown.title}`}
          className={`mt-2 rounded text-sm font-medium underline underline-offset-2 ${muted} ${focusRing} ${
            featured ? 'hover:text-white' : 'hover:text-slate-900'
          }`}
        >
          Edit
        </button>
      </div>

      {editing && (
        <Dialog title="Edit countdown" onClose={() => setEditing(false)}>
          <CountdownForm
            initial={countdown}
            submitLabel="Save changes"
            onCancel={() => setEditing(false)}
            onDelete={onDelete}
            onSubmit={(values) => {
              onSave(values)
              setEditing(false)
            }}
          />
        </Dialog>
      )}
    </article>
  )
}

export function CountdownsPage() {
  const countdowns = useRows<Countdown>('countdowns')
  const { insert, update, remove } = useRowMutations<Countdown>('countdowns')
  const [creating, setCreating] = useState(false)
  const today = todayISO()

  if (countdowns.isPending) return <Loading what="countdowns" />
  if (countdowns.isError) {
    return <LoadError what="your countdowns" onRetry={() => void countdowns.refetch()} />
  }

  const sorted = sortCountdowns(countdowns.data, today)
  const nextUp = sorted.find((row) => row.target_date >= today)
  const card = (countdown: Countdown, featured: boolean) => (
    <CountdownCard
      key={countdown.id}
      countdown={countdown}
      today={today}
      featured={featured}
      onSave={(values) => update.mutate({ id: countdown.id, patch: values })}
      onDelete={() => remove.mutate(countdown.id)}
    />
  )

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-3">
        <h1 className="font-display text-2xl font-semibold tracking-tight">Countdowns</h1>
        <button
          type="button"
          onClick={() => setCreating(true)}
          className={`inline-flex items-center gap-1 ${quietButton}`}
        >
          <PlusIcon className="size-4" />
          New countdown
        </button>
      </div>

      {creating && (
        <Dialog title="New countdown" onClose={() => setCreating(false)}>
          <CountdownForm
            submitLabel="Add countdown"
            onCancel={() => setCreating(false)}
            onSubmit={(values) => {
              insert.mutate({
                id: crypto.randomUUID(),
                ...values,
                created_at: new Date().toISOString(),
              })
              setCreating(false)
            }}
          />
        </Dialog>
      )}

      {sorted.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center">
          <p className="text-sm text-slate-600">
            Nothing to count down to yet. Add a date you are both looking forward to.
          </p>
          <button type="button" onClick={() => setCreating(true)} className={`mt-4 ${primaryButton}`}>
            Add a countdown
          </button>
        </div>
      ) : (
        <div className="space-y-6">
          {nextUp && card(nextUp, true)}
          <FillGrid minWidth="14rem">
            {sorted.filter((countdown) => countdown.id !== nextUp?.id).map((countdown) => card(countdown, false))}
          </FillGrid>
        </div>
      )}
    </div>
  )
}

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

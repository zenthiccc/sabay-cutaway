import { useState, type FormEvent } from 'react'
import { ConfirmButton } from '../../components/ConfirmButton'
import { inputClass, labelClass, primaryButton, quietButton } from '../../components/styles'
import { toHM } from '../../lib/time'
import type { CalendarEvent } from '../../lib/types'

export interface EventValues {
  owner_id: string
  title: string
  date: string
  start_time: string | null
  end_time: string | null
  notes: string | null
}

export function EventForm({
  initial,
  defaultOwnerId,
  defaultDate,
  onSubmit,
  onCancel,
  onDelete,
}: {
  initial?: CalendarEvent
  /** Who a new event belongs to: the person in view. An edited one keeps its owner. */
  defaultOwnerId: string
  defaultDate: string
  onSubmit: (values: EventValues) => void
  onCancel: () => void
  onDelete?: () => void
}) {
  const [title, setTitle] = useState(initial?.title ?? '')
  const ownerId = initial?.owner_id ?? defaultOwnerId
  const [date, setDate] = useState(initial?.date ?? defaultDate)
  const [start, setStart] = useState(initial?.start_time ? toHM(initial.start_time) : '')
  const [end, setEnd] = useState(initial?.end_time ? toHM(initial.end_time) : '')
  const [notes, setNotes] = useState(initial?.notes ?? '')
  const [error, setError] = useState<string | null>(null)

  function submit(event: FormEvent) {
    event.preventDefault()
    if (!title.trim()) return setError('Give the event a name.')
    if (!date) return setError('Choose a date.')
    if (end && !start) return setError('Add a start time, or clear the end time.')

    onSubmit({
      owner_id: ownerId,
      title: title.trim(),
      date,
      start_time: start || null,
      end_time: end || null,
      notes: notes.trim() || null,
    })
  }

  return (
    <form onSubmit={submit} className="space-y-3">
      <label className={labelClass}>
        Event
        <input
          value={title}
          onChange={(event) => setTitle(event.target.value)}
          className={`mt-1 ${inputClass}`}
        />
      </label>

      <div className="grid grid-cols-2 gap-3">
        <label className={`${labelClass} col-span-2`}>
          Date
          <input
            type="date"
            value={date}
            onChange={(event) => setDate(event.target.value)}
            className={`mt-1 ${inputClass}`}
          />
        </label>
        <label className={labelClass}>
          Starts
          <input
            type="time"
            value={start}
            onChange={(event) => setStart(event.target.value)}
            className={`mt-1 ${inputClass}`}
          />
        </label>
        <label className={labelClass}>
          Ends
          <input
            type="time"
            value={end}
            onChange={(event) => setEnd(event.target.value)}
            className={`mt-1 ${inputClass}`}
          />
        </label>
      </div>

      <label className={labelClass}>
        Notes
        <textarea
          rows={2}
          value={notes}
          onChange={(event) => setNotes(event.target.value)}
          className={`mt-1 ${inputClass}`}
        />
      </label>

      {error && (
        <p role="alert" className="text-sm text-red-700">
          {error}
        </p>
      )}

      <div className="flex flex-wrap items-center gap-2">
        <button type="submit" className={primaryButton}>
          {initial ? 'Save changes' : 'Add event'}
        </button>
        <button type="button" onClick={onCancel} className={quietButton}>
          Cancel
        </button>
        {onDelete && (
          <span className="ml-auto">
            <ConfirmButton label="Delete event" confirmLabel="Confirm delete" onConfirm={onDelete} />
          </span>
        )}
      </div>
    </form>
  )
}

import { useEffect, useState, type FormEvent } from 'react'
import { ConfirmButton } from '../../components/ConfirmButton'
import { inputClass, labelClass, primaryButton, quietButton } from '../../components/styles'
import { toHM, WEEK_ORDER, WEEKDAYS } from '../../lib/time'
import type { BlockKind, ScheduleBlock, ScheduleLayer } from '../../lib/types'

export interface BlockValues {
  kind: BlockKind
  day_of_week: number
  start_time: string
  end_time: string | null
  title: string
  location: string | null
  note: string | null
}

const TIMETABLE_KINDS: { value: BlockKind; label: string }[] = [
  { value: 'class', label: 'Class' },
  { value: 'review', label: 'Review' },
  { value: 'work', label: 'Work' },
  { value: 'other', label: 'Other' },
]

export function BlockForm({
  layer,
  initial,
  defaultDay,
  defaultStart,
  defaultEnd,
  onPreview,
  onSubmit,
  onCancel,
  onDelete,
}: {
  layer: ScheduleLayer
  initial?: ScheduleBlock
  defaultDay: number
  /** Pre-filled times for a new block, for example from dragging on the timetable. */
  defaultStart?: string
  defaultEnd?: string
  /** Told the day and times as they are chosen, to draw the block before it is saved. */
  onPreview?: (block: { day: number; start: string; end: string }) => void
  onSubmit: (values: BlockValues) => void
  onCancel: () => void
  onDelete?: () => void
}) {
  const [title, setTitle] = useState(initial?.title ?? '')
  const [kind, setKind] = useState<BlockKind>(initial?.kind ?? (layer === 'routine' ? 'routine' : 'class'))
  const [day, setDay] = useState(initial?.day_of_week ?? defaultDay)
  const [start, setStart] = useState(initial ? toHM(initial.start_time) : (defaultStart ?? ''))
  const [end, setEnd] = useState(initial?.end_time ? toHM(initial.end_time) : initial ? '' : (defaultEnd ?? ''))
  const [location, setLocation] = useState(initial?.location ?? '')
  const [note, setNote] = useState(initial?.note ?? '')
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    onPreview?.({ day, start, end })
  }, [day, start, end, onPreview])

  function submit(event: FormEvent) {
    event.preventDefault()
    if (!title.trim()) return setError('Give the block a name.')
    if (!start) return setError('Choose when it starts.')
    if (layer === 'timetable' && !end) return setError('Choose when it ends.')
    if (end && end === start) return setError('The end must be different from the start.')

    onSubmit({
      kind,
      day_of_week: day,
      start_time: start,
      end_time: end || null,
      title: title.trim(),
      location: location.trim() || null,
      note: note.trim() || null,
    })
  }

  return (
    <form onSubmit={submit} className="space-y-3">
      <div className="grid gap-3 sm:grid-cols-2">
        <label className={labelClass}>
          {layer === 'routine' ? 'What you do' : 'Name'}
          <input
            value={title}
            onChange={(event) => setTitle(event.target.value)}
            className={`mt-1 ${inputClass}`}
          />
        </label>
        {layer === 'timetable' ? (
          <label className={labelClass}>
            Type
            <select
              value={kind}
              onChange={(event) => setKind(event.target.value as BlockKind)}
              className={`mt-1 ${inputClass}`}
            >
              {TIMETABLE_KINDS.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </label>
        ) : (
          <label className={labelClass}>
            Note
            <input
              value={note}
              onChange={(event) => setNote(event.target.value)}
              className={`mt-1 ${inputClass}`}
            />
          </label>
        )}
      </div>

      <div className="grid gap-3 sm:grid-cols-3">
        <label className={labelClass}>
          Day
          <select
            value={day}
            onChange={(event) => setDay(Number(event.target.value))}
            className={`mt-1 ${inputClass}`}
          >
            {WEEK_ORDER.map((weekday) => (
              <option key={weekday} value={weekday}>
                {WEEKDAYS[weekday]}
              </option>
            ))}
          </select>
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
          {layer === 'routine' ? 'Ends (optional)' : 'Ends'}
          <input
            type="time"
            value={end}
            onChange={(event) => setEnd(event.target.value)}
            className={`mt-1 ${inputClass}`}
          />
        </label>
      </div>

      {layer === 'timetable' && (
        <div className="grid gap-3 sm:grid-cols-2">
          <label className={labelClass}>
            Room or place
            <input
              value={location}
              onChange={(event) => setLocation(event.target.value)}
              className={`mt-1 ${inputClass}`}
            />
          </label>
          <label className={labelClass}>
            Note
            <input
              value={note}
              onChange={(event) => setNote(event.target.value)}
              className={`mt-1 ${inputClass}`}
            />
          </label>
        </div>
      )}

      {error && (
        <p role="alert" className="text-sm text-red-700">
          {error}
        </p>
      )}

      <div className="flex flex-wrap items-center gap-2">
        <button type="submit" className={primaryButton}>
          {initial ? 'Save changes' : 'Add block'}
        </button>
        <button type="button" onClick={onCancel} className={quietButton}>
          Cancel
        </button>
        {onDelete && (
          <span className="ml-auto">
            <ConfirmButton label="Delete block" confirmLabel="Confirm delete" onConfirm={onDelete} />
          </span>
        )}
      </div>
    </form>
  )
}

import { useState, type FormEvent } from 'react'
import { ConfirmButton } from '../../components/ConfirmButton'
import { inputClass, labelClass, primaryButton, quietButton } from '../../components/styles'
import type { Currency, Reminder, Repeat } from '../../lib/types'
import { toHttpUrl } from '../../lib/url'
import { CURRENCY_OPTIONS, REPEAT_OPTIONS } from './recurrence'

export interface ReminderValues {
  title: string
  repeat: Repeat
  /** Null when the reminder has no date. */
  due_date: string | null
  amount: number | null
  currency: Currency | null
  notes: string | null
  url: string | null
}

export function ReminderForm({
  initial,
  submitLabel,
  onSubmit,
  onCancel,
  onDelete,
}: {
  initial?: Reminder
  submitLabel: string
  onSubmit: (values: ReminderValues) => void
  onCancel: () => void
  onDelete?: () => void
}) {
  const [title, setTitle] = useState(initial?.title ?? '')
  const [repeat, setRepeat] = useState<Repeat>(initial?.repeat ?? 'monthly')
  const [date, setDate] = useState(initial?.due_date ?? '')
  const [amount, setAmount] = useState(initial?.amount?.toString() ?? '')
  const [currency, setCurrency] = useState<Currency>(initial?.currency ?? 'PHP')
  const [link, setLink] = useState(initial?.url ?? '')
  const [notes, setNotes] = useState(initial?.notes ?? '')
  const [error, setError] = useState<string | null>(null)

  function submit(event: FormEvent) {
    event.preventDefault()
    if (!title.trim()) return setError('A reminder needs a title.')

    const value = amount.trim() === '' ? null : Number(amount)
    if (value !== null && (!Number.isFinite(value) || value < 0)) {
      return setError('The amount must be a number, zero or more.')
    }

    const url = link.trim() === '' ? null : toHttpUrl(link)
    if (link.trim() !== '' && !url) return setError(`Not a web address: ${link.trim()}`)

    onSubmit({
      title: title.trim(),
      repeat,
      due_date: date || null,
      amount: value,
      currency: value === null ? null : currency,
      notes: notes.trim() || null,
      url,
    })
  }

  return (
    <form onSubmit={submit} className="space-y-3">
      <label className={labelClass}>
        Reminder
        <input
          value={title}
          onChange={(event) => setTitle(event.target.value)}
          placeholder="Phone bill, renew passport"
          className={`mt-1 ${inputClass}`}
        />
      </label>

      <div className="grid gap-3 sm:grid-cols-2">
        <label className={labelClass}>
          Repeats
          <select
            value={repeat}
            onChange={(event) => setRepeat(event.target.value as Repeat)}
            className={`mt-1 ${inputClass}`}
          >
            {REPEAT_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </label>
        <label className={labelClass}>
          {repeat === 'once' ? 'Due date, if it has one' : 'Next due date, if it has one'}
          <input
            type="date"
            value={date}
            onChange={(event) => setDate(event.target.value)}
            className={`mt-1 ${inputClass}`}
          />
        </label>
      </div>

      {repeat !== 'once' && !date && (
        <p className="fade-in text-xs text-slate-500">
          With no date, it starts repeating from the day you first tick it off.
        </p>
      )}

      <div className="grid gap-3 sm:grid-cols-2">
        <div>
          <label htmlFor={`amount-${initial?.id ?? 'new'}`} className={labelClass}>
            Amount, if it costs something
          </label>
          <div className="mt-1 flex gap-2">
            <select
              aria-label="Currency"
              value={currency}
              onChange={(event) => setCurrency(event.target.value as Currency)}
              className={`${inputClass} w-28! flex-none`}
            >
              {CURRENCY_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
            <input
              id={`amount-${initial?.id ?? 'new'}`}
              type="number"
              inputMode="decimal"
              min="0"
              step="0.01"
              value={amount}
              onChange={(event) => setAmount(event.target.value)}
              className={`${inputClass} min-w-0`}
            />
          </div>
        </div>
        <label className={labelClass}>
          Link
          <input
            type="text"
            inputMode="url"
            value={link}
            onChange={(event) => setLink(event.target.value)}
            placeholder="Where you pay or renew"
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
          {submitLabel}
        </button>
        <button type="button" onClick={onCancel} className={quietButton}>
          Cancel
        </button>
        {onDelete && (
          <span className="ml-auto">
            <ConfirmButton label="Delete reminder" confirmLabel="Confirm delete" onConfirm={onDelete} />
          </span>
        )}
      </div>
    </form>
  )
}

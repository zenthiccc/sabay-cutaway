import { useState } from 'react'
import { Dialog } from '../../components/Dialog'
import { CheckIcon, LinkIcon } from '../../components/icons'
import { focusRing } from '../../components/styles'
import { formatDate } from '../../lib/dates'
import type { Reminder } from '../../lib/types'
import { isHttpUrl, siteName } from '../../lib/url'
import { ReminderForm, type ReminderValues } from './ReminderForm'
import { dueText, formatAmount, isTicked, REPEAT_OPTIONS } from './recurrence'

interface Props {
  reminder: Reminder
  today: string
  onTick: () => void
  onUndo: () => void
  onSave: (values: ReminderValues) => void
  onDelete: () => void
}

function When({ reminder, today, ticked }: { reminder: Reminder; today: string; ticked: boolean }) {
  if (ticked) {
    return (
      <span className="text-slate-500">
        {reminder.repeat === 'once' || reminder.due_date === null
          ? 'Done'
          : `Done. Next due ${formatDate(reminder.due_date, today)}`}
      </span>
    )
  }
  if (reminder.due_date === null) return <span className="text-slate-500">No date</span>
  const text = dueText(reminder.due_date, today)
  if (reminder.due_date < today) return <span className="font-medium text-red-700">{text}</span>
  if (reminder.due_date === today) return <span className="font-medium text-amber-700">{text}</span>
  return <span className="text-slate-500">{text}</span>
}

export function ReminderRow({ reminder, today, onTick, onUndo, onSave, onDelete }: Props) {
  const [editing, setEditing] = useState(false)
  const ticked = isTicked(reminder, today)
  const repeat = REPEAT_OPTIONS.find((option) => option.value === reminder.repeat)

  return (
    <li className="py-3">
      <div className="flex items-start gap-3">
        <button
          type="button"
          role="checkbox"
          aria-checked={ticked}
          aria-label={ticked ? `Undo tick: ${reminder.title}` : `Tick off: ${reminder.title}`}
          onClick={ticked ? onUndo : onTick}
          className={`mt-0.5 grid size-5 shrink-0 place-items-center rounded-full border-2 active:scale-90 ${focusRing} ${
            ticked
              ? 'border-accent bg-accent text-white'
              : 'border-slate-300 text-transparent hover:border-accent'
          }`}
        >
          <CheckIcon />
        </button>

        <div className="min-w-0 flex-1">
          <button
            type="button"
            aria-haspopup="dialog"
            onClick={() => setEditing(true)}
            className={`block w-full rounded text-left text-sm leading-snug break-words ${focusRing} ${
              ticked ? 'text-slate-400' : 'text-slate-900'
            } ${ticked && reminder.repeat === 'once' ? 'line-through' : ''}`}
          >
            {reminder.title}
          </button>

          {reminder.notes && (
            <p className="mt-1 line-clamp-2 text-xs whitespace-pre-line text-slate-500">
              {reminder.notes}
            </p>
          )}

          <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs">
            {reminder.repeat !== 'once' && repeat && (
              <span className="rounded-md bg-accent-soft px-1.5 py-0.5 font-medium text-accent-ink">
                {repeat.short}
              </span>
            )}
            <When reminder={reminder} today={today} ticked={ticked} />
            {reminder.url && isHttpUrl(reminder.url) && (
              <a
                href={reminder.url}
                target="_blank"
                rel="noreferrer"
                className={`inline-flex max-w-full items-center gap-1 rounded text-accent-ink underline decoration-accent/40 underline-offset-2 hover:decoration-accent ${focusRing}`}
              >
                <LinkIcon className="size-3.5 shrink-0" />
                <span className="truncate">{siteName(reminder.url)}</span>
              </a>
            )}
          </div>
        </div>

        {reminder.amount !== null && reminder.currency && (
          <p
            className={`shrink-0 text-sm font-medium tabular-nums ${
              ticked ? 'text-slate-400' : 'text-slate-900'
            }`}
          >
            {formatAmount(reminder.amount, reminder.currency)}
          </p>
        )}
      </div>

      {editing && (
        <Dialog title="Edit reminder" onClose={() => setEditing(false)}>
          <ReminderForm
            initial={reminder}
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
    </li>
  )
}

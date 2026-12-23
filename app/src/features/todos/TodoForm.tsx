import { useState, type FormEvent } from 'react'
import { ConfirmButton } from '../../components/ConfirmButton'
import { inputClass, labelClass, primaryButton, quietButton } from '../../components/styles'
import type { Todo, TodoLink } from '../../lib/types'
import { formatLinks, parseLinks } from './links'

export interface TodoValues {
  title: string
  subject: string | null
  due_date: string | null
  notes: string | null
  links: TodoLink[]
}

/** The fields of a task, for adding one or editing an existing one. */
export function TodoForm({
  initial,
  defaultSubject,
  subjects,
  onSubmit,
  onCancel,
  onDelete,
}: {
  initial?: Todo
  /** Pre-fills the subject of a new task, for example from the active filter. */
  defaultSubject?: string | null
  /** Subjects already used in this list, offered as suggestions. */
  subjects: string[]
  onSubmit: (values: TodoValues) => void
  onCancel: () => void
  onDelete?: () => void
}) {
  const [title, setTitle] = useState(initial?.title ?? '')
  const [subject, setSubject] = useState(initial?.subject ?? defaultSubject ?? '')
  const [due, setDue] = useState(initial?.due_date ?? '')
  const [notes, setNotes] = useState(initial?.notes ?? '')
  const [linksText, setLinksText] = useState(() => formatLinks(initial?.links ?? []))
  const [error, setError] = useState<string | null>(null)
  const subjectListId = `subjects-${initial?.id ?? 'new'}`

  function submit(event: FormEvent) {
    event.preventDefault()
    if (!title.trim()) return setError('A task needs a title.')
    const { links, invalid } = parseLinks(linksText)
    if (invalid.length > 0) return setError(`Not a web address: ${invalid.join(', ')}`)

    onSubmit({
      title: title.trim(),
      subject: subject.trim() || null,
      due_date: due || null,
      notes: notes.trim() || null,
      links,
    })
  }

  return (
    <form onSubmit={submit} className="space-y-3">
      <label className={labelClass}>
        Task
        <textarea
          rows={2}
          value={title}
          onChange={(event) => setTitle(event.target.value)}
          // Enter saves; Shift+Enter starts a new line.
          onKeyDown={(event) => {
            if (event.key === 'Enter' && !event.shiftKey) {
              event.preventDefault()
              event.currentTarget.form?.requestSubmit()
            }
          }}
          className={`mt-1 ${inputClass}`}
        />
      </label>

      <div className="grid gap-3 sm:grid-cols-2">
        <label className={labelClass}>
          Subject
          <input
            type="text"
            list={subjectListId}
            value={subject}
            onChange={(event) => setSubject(event.target.value)}
            className={`mt-1 ${inputClass}`}
          />
          <datalist id={subjectListId}>
            {subjects.map((option) => (
              <option key={option} value={option} />
            ))}
          </datalist>
        </label>
        <label className={labelClass}>
          Due date
          <input
            type="date"
            value={due}
            onChange={(event) => setDue(event.target.value)}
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

      <label className={labelClass}>
        Links, one per line. Put a name before the address to label it.
        <textarea
          rows={2}
          value={linksText}
          onChange={(event) => setLinksText(event.target.value)}
          placeholder="Zoom link https://…"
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
          {initial ? 'Save changes' : 'Add task'}
        </button>
        <button type="button" onClick={onCancel} className={quietButton}>
          Cancel
        </button>
        {onDelete && (
          <span className="ml-auto">
            <ConfirmButton label="Delete task" confirmLabel="Confirm delete" onConfirm={onDelete} />
          </span>
        )}
      </div>
    </form>
  )
}

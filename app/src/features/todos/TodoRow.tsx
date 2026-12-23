import { useState } from 'react'
import { Dialog } from '../../components/Dialog'
import { CheckIcon, LinkIcon } from '../../components/icons'
import { focusRing } from '../../components/styles'
import { dueStatus, formatDate } from '../../lib/dates'
import type { Todo } from '../../lib/types'
import { isHttpUrl } from '../../lib/url'
import { linkLabel } from './links'
import { TodoForm } from './TodoForm'

interface Props {
  todo: Todo
  today: string
  /** Subjects already used in this list, offered as suggestions. */
  subjects: string[]
  onToggle: () => void
  onSave: (patch: Partial<Todo>) => void
  onDelete: () => void
}

function DueDate({ todo, today }: { todo: Todo; today: string }) {
  if (!todo.due_date) return null
  const date = formatDate(todo.due_date, today)
  const status = todo.done ? 'later' : dueStatus(todo.due_date, today)

  if (status === 'overdue') return <span className="font-medium text-red-700">Due {date}</span>
  if (status === 'today') return <span className="font-medium text-amber-700">Due today</span>
  return <span className="text-slate-500">{date}</span>
}

export function TodoRow({ todo, today, subjects, onToggle, onSave, onDelete }: Props) {
  const [editing, setEditing] = useState(false)
  const links = todo.links.filter((link) => isHttpUrl(link.url))

  return (
    <li className="py-3">
      <div className="flex items-start gap-3">
        <button
          type="button"
          role="checkbox"
          aria-checked={todo.done}
          aria-label={todo.done ? `Mark as not done: ${todo.title}` : `Mark as done: ${todo.title}`}
          onClick={onToggle}
          className={`mt-0.5 grid size-5 shrink-0 place-items-center rounded-full border-2 active:scale-90 ${focusRing} ${
            todo.done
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
            className={`line-clamp-3 block w-full rounded text-left text-sm leading-snug break-words whitespace-pre-line ${focusRing} ${
              todo.done ? 'text-slate-400 line-through' : 'text-slate-900'
            }`}
          >
            {todo.title}
          </button>

          {todo.notes && (
            <p className="mt-1 line-clamp-2 text-xs whitespace-pre-line text-slate-500">
              {todo.notes}
            </p>
          )}

          {(todo.subject || todo.due_date || links.length > 0) && (
            <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs">
              {todo.subject && (
                <span className="rounded-md bg-accent-soft px-1.5 py-0.5 font-medium text-accent-ink">
                  {todo.subject}
                </span>
              )}
              <DueDate todo={todo} today={today} />
              {links.map((link) => (
                <a
                  key={link.url}
                  href={link.url}
                  target="_blank"
                  rel="noreferrer"
                  className={`inline-flex max-w-full items-center gap-1 rounded text-accent-ink underline decoration-accent/40 underline-offset-2 hover:decoration-accent ${focusRing}`}
                >
                  <LinkIcon className="size-3.5 shrink-0" />
                  <span className="truncate">{linkLabel(link)}</span>
                </a>
              ))}
            </div>
          )}
        </div>
      </div>

      {editing && (
        <Dialog title="Edit task" onClose={() => setEditing(false)}>
          <TodoForm
            initial={todo}
            subjects={subjects}
            onCancel={() => setEditing(false)}
            onSubmit={(values) => {
              onSave(values)
              setEditing(false)
            }}
            onDelete={onDelete}
          />
        </Dialog>
      )}
    </li>
  )
}

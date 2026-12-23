import { useMemo, useState, type FormEvent } from 'react'
import { ConfirmButton } from '../../components/ConfirmButton'
import { Dialog } from '../../components/Dialog'
import { MoreIcon, PlusIcon } from '../../components/icons'
import { focusRing, inputClass, labelClass, primaryButton, quietButton } from '../../components/styles'
import { completion } from '../../lib/dates'
import { useRowMutations } from '../../lib/db'
import type { Profile, Todo, TodoList } from '../../lib/types'
import { useMenu } from '../../lib/useMenu'
import { sortDone, sortOpen } from './sort'
import { TodoForm, type TodoValues } from './TodoForm'
import { TodoRow } from './TodoRow'

interface Props {
  list: TodoList
  owner: Profile
  todos: Todo[]
  today: string
}

function RenameForm({
  name,
  onSubmit,
  onCancel,
}: {
  name: string
  onSubmit: (name: string) => void
  onCancel: () => void
}) {
  const [text, setText] = useState(name)

  function submit(event: FormEvent) {
    event.preventDefault()
    if (text.trim()) onSubmit(text.trim())
  }

  return (
    <form onSubmit={submit} className="space-y-3">
      <label className={labelClass}>
        List name
        <input value={text} onChange={(event) => setText(event.target.value)} className={`mt-1 ${inputClass}`} />
      </label>
      <div className="flex flex-wrap gap-2">
        <button type="submit" className={primaryButton}>
          Save name
        </button>
        <button type="button" onClick={onCancel} className={quietButton}>
          Cancel
        </button>
      </div>
    </form>
  )
}

export function ListCard({ list, owner, todos, today }: Props) {
  const { insert, update, remove } = useRowMutations<Todo>('todos')
  const lists = useRowMutations<TodoList>('lists')

  const [filter, setFilter] = useState<string | null>(null)
  const [dialog, setDialog] = useState<'add' | 'rename' | null>(null)
  const menu = useMenu()

  const subjects = useMemo(
    () =>
      [...new Set(todos.flatMap((todo) => (todo.subject ? [todo.subject] : [])))].sort((a, b) =>
        a.localeCompare(b),
      ),
    [todos],
  )
  // A filter whose last task was edited or deleted falls back to "All".
  const subject = filter && subjects.includes(filter) ? filter : null
  const shown = subject ? todos.filter((todo) => todo.subject === subject) : todos
  const open = sortOpen(shown.filter((todo) => !todo.done))
  const done = sortDone(shown.filter((todo) => todo.done))
  const progress = completion(todos)
  const percent = progress.total ? (progress.done / progress.total) * 100 : 0

  function addTask(values: TodoValues) {
    const now = new Date().toISOString()
    insert.mutate({
      id: crypto.randomUUID(),
      list_id: list.id,
      ...values,
      done: false,
      done_at: null,
      sort_order: 0,
      created_at: now,
      updated_at: now,
    })
    setDialog(null)
  }

  const row = (todo: Todo) => (
    <TodoRow
      key={todo.id}
      todo={todo}
      today={today}
      subjects={subjects}
      onToggle={() =>
        update.mutate({
          id: todo.id,
          patch: { done: !todo.done, done_at: todo.done ? null : new Date().toISOString() },
        })
      }
      onSave={(patch) => update.mutate({ id: todo.id, patch })}
      onDelete={() => remove.mutate(todo.id)}
    />
  )

  return (
    <section
      data-theme={owner.theme}
      aria-label={`${list.name} list`}
      className="overflow-hidden rounded-2xl border border-slate-200 bg-white"
    >
      <header className="bg-accent-strong px-4 pt-4 pb-3 text-white">
        <div className="flex items-start gap-3">
          <div className="min-w-0 flex-1">
            <h2 className="truncate font-display text-xl font-semibold">{list.name}</h2>
          </div>

          <details {...menu.props} className="relative">
            <summary
              aria-label={`Options for ${list.name}`}
              className="grid size-8 cursor-pointer list-none place-items-center rounded-lg text-white/80 hover:bg-white/10 hover:text-white [&::-webkit-details-marker]:hidden"
            >
              <MoreIcon />
            </summary>
            <div className="fade-in absolute right-0 z-10 mt-1 flex w-56 flex-col items-stretch rounded-xl border border-slate-200 bg-white p-1.5 text-left shadow-lg">
              <button
                type="button"
                onClick={() => {
                  setDialog('rename')
                  menu.close()
                }}
                className={`${quietButton} text-left`}
              >
                Rename list
              </button>
              <ConfirmButton
                label="Delete list"
                confirmLabel={
                  progress.total === 0
                    ? 'Confirm delete'
                    : `Delete list and its ${progress.total} ${progress.total === 1 ? 'task' : 'tasks'}`
                }
                onConfirm={() => lists.remove.mutate(list.id)}
                className="text-left"
              />
            </div>
          </details>
        </div>

        <div className="mt-3 flex items-center gap-3">
          <div aria-hidden="true" className="h-1.5 flex-1 overflow-hidden rounded-full bg-white/20">
            <div
              className="h-full rounded-full bg-white transition-[width] duration-500 ease-out"
              style={{ width: `${percent}%` }}
            />
          </div>
          <p className="text-sm text-white/80 tabular-nums">
            {progress.done} of {progress.total} done
          </p>
        </div>
      </header>

      <div className="px-4 pt-3 pb-2">
        <button
          type="button"
          onClick={() => setDialog('add')}
          className={`-ml-2 inline-flex items-center gap-1 rounded-lg px-2 py-1.5 text-sm font-medium text-accent-ink hover:bg-accent-soft ${focusRing}`}
        >
          <PlusIcon className="size-4" />
          Add task
        </button>

        {subjects.length > 0 && (
          <div role="group" aria-label="Filter by subject" className="mt-2 flex flex-wrap gap-1.5">
            {[null, ...subjects].map((option) => (
              <button
                key={option ?? 'all'}
                type="button"
                aria-pressed={subject === option}
                onClick={() => setFilter(option)}
                className={`rounded-md px-2 py-1 text-xs font-medium ${focusRing} ${
                  subject === option
                    ? 'bg-accent-strong text-white'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                {option ?? 'All'}
              </button>
            ))}
          </div>
        )}

        {open.length > 0 ? (
          <ul className="mt-1 divide-y divide-slate-100">{open.map(row)}</ul>
        ) : (
          <p className="py-6 text-center text-sm text-slate-500">
            {subject ? `Nothing open for ${subject}.` : 'Nothing open.'}
          </p>
        )}

        {done.length > 0 && (
          <details className="reveal border-t border-slate-100">
            <summary className={`cursor-pointer rounded py-3 text-sm font-medium text-slate-600 ${focusRing}`}>
              Completed ({done.length})
            </summary>
            <ul className="divide-y divide-slate-100">{done.map(row)}</ul>
          </details>
        )}
      </div>

      {dialog === 'add' && (
        <Dialog title={`New task in ${list.name}`} onClose={() => setDialog(null)}>
          <TodoForm
            subjects={subjects}
            defaultSubject={subject}
            onSubmit={addTask}
            onCancel={() => setDialog(null)}
          />
        </Dialog>
      )}

      {dialog === 'rename' && (
        <Dialog title="Rename list" onClose={() => setDialog(null)}>
          <RenameForm
            name={list.name}
            onCancel={() => setDialog(null)}
            onSubmit={(name) => {
              if (name !== list.name) lists.update.mutate({ id: list.id, patch: { name } })
              setDialog(null)
            }}
          />
        </Dialog>
      )}
    </section>
  )
}

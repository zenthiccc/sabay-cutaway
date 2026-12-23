import { useState, type FormEvent } from 'react'
import { Dialog } from '../../components/Dialog'
import { FillGrid } from '../../components/FillGrid'
import { PlusIcon } from '../../components/icons'
import { LoadError, Loading } from '../../components/LoadState'
import { inputClass, labelClass, primaryButton, quietButton } from '../../components/styles'
import { todayISO } from '../../lib/dates'
import { useRowMutations, useRows } from '../../lib/db'
import type { Profile, Todo, TodoList } from '../../lib/types'
import { useView } from '../../lib/view'
import { RemindersSection } from '../reminders/RemindersSection'
import { ListCard } from './ListCard'

/** A new list belongs to the person in view. */
function NewListForm({ owner, onDone }: { owner: Profile; onDone: () => void }) {
  const { insert } = useRowMutations<TodoList>('lists')
  const [name, setName] = useState('')

  function create(event: FormEvent) {
    event.preventDefault()
    const text = name.trim()
    if (!text) return
    insert.mutate({
      id: crypto.randomUUID(),
      owner_id: owner.id,
      name: text,
      sort_order: 0,
      created_at: new Date().toISOString(),
    })
    onDone()
  }

  return (
    <form onSubmit={create} className="space-y-3">
      <label className={labelClass}>
        List name
        <input
          value={name}
          onChange={(event) => setName(event.target.value)}
          placeholder="School, Work, Errands"
          className={`mt-1 ${inputClass}`}
        />
      </label>
      <div className="flex flex-wrap gap-2">
        <button type="submit" className={primaryButton}>
          Create list
        </button>
        <button type="button" onClick={onDone} className={quietButton}>
          Cancel
        </button>
      </div>
    </form>
  )
}

export function TodosPage() {
  const { owner } = useView()
  const lists = useRows<TodoList>('lists')
  const todos = useRows<Todo>('todos')
  const [creating, setCreating] = useState(false)
  const today = todayISO()

  if (lists.isPending || todos.isPending) return <Loading what="to-dos" />
  if (lists.isError || todos.isError) {
    return (
      <LoadError
        what="your to-dos"
        onRetry={() => {
          void lists.refetch()
          void todos.refetch()
        }}
      />
    )
  }

  const byList = new Map<string, Todo[]>()
  for (const todo of todos.data) {
    const group = byList.get(todo.list_id)
    if (group) group.push(todo)
    else byList.set(todo.list_id, [todo])
  }
  const cards = lists.data.filter((list) => list.owner_id === owner.id)

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-3">
        <h1 className="font-display text-2xl font-semibold tracking-tight">To-dos</h1>
        <button
          type="button"
          onClick={() => setCreating(true)}
          className={`inline-flex items-center gap-1 ${quietButton}`}
        >
          <PlusIcon className="size-4" />
          New list
        </button>
      </div>

      {creating && (
        <Dialog title="New list" onClose={() => setCreating(false)}>
          <NewListForm owner={owner} onDone={() => setCreating(false)} />
        </Dialog>
      )}

      <RemindersSection />

      {cards.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center">
          <p className="text-sm text-slate-600">No lists here yet. Create one to start adding tasks.</p>
          <button type="button" onClick={() => setCreating(true)} className={`mt-4 ${primaryButton}`}>
            Create a list
          </button>
        </div>
      ) : (
        <FillGrid minWidth="20rem">
          {cards.map((list) => (
            <ListCard
              key={list.id}
              list={list}
              owner={owner}
              todos={byList.get(list.id) ?? []}
              today={today}
            />
          ))}
        </FillGrid>
      )}
    </div>
  )
}

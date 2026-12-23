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

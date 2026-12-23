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

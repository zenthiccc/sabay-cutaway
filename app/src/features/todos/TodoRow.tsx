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

import type { Todo } from '../../lib/types'

const time = (iso: string | null) => (iso ? Date.parse(iso) : null)

/** Nulls last; otherwise by `direction` (1 ascending, -1 descending). */
function compareNullable<T extends string | number>(a: T | null, b: T | null, direction: 1 | -1) {
  if (a === b) return 0
  if (a === null) return 1
  if (b === null) return -1
  return (a < b ? -1 : 1) * direction
}

/** Open tasks: earliest due date first, undated after, newest first within a tie. */
export function sortOpen(todos: readonly Todo[]): Todo[] {
  return [...todos].sort(
    (a, b) =>
      compareNullable(a.due_date, b.due_date, 1) ||
      compareNullable(time(a.created_at), time(b.created_at), -1),
  )
}

/** Completed tasks: most recently completed first, then latest due date. */
export function sortDone(todos: readonly Todo[]): Todo[] {
  return [...todos].sort(
    (a, b) =>
      compareNullable(time(a.done_at), time(b.done_at), -1) ||
      compareNullable(a.due_date, b.due_date, -1) ||
      compareNullable(time(a.created_at), time(b.created_at), -1),
  )
}

import { useRowMutations } from '../../lib/db'
import type { Reminder } from '../../lib/types'
import type { ReminderValues } from './ReminderForm'
import { tickOff, undoTick } from './recurrence'

/** Everything that can be done to a reminder, shared by the screens that show them. */
export function useReminderActions() {
  const { insert, update, remove } = useRowMutations<Reminder>('reminders')

  return {
    create(ownerId: string, values: ReminderValues) {
      const now = new Date().toISOString()
      insert.mutate({
        id: crypto.randomUUID(),
        owner_id: ownerId,
        ...values,
        anchor_date: values.due_date,
        done_at: null,
        last_due: null,
        last_done_at: null,
        created_at: now,
        updated_at: now,
      })
    },

    save(reminder: Reminder, values: ReminderValues) {
      // A new date or repeat starts the schedule again from that date.
      const rescheduled =
        values.due_date !== reminder.due_date || values.repeat !== reminder.repeat
      update.mutate({
        id: reminder.id,
        patch: {
          ...values,
          ...(rescheduled
            ? { anchor_date: values.due_date, last_due: null, last_done_at: null }
            : {}),
          ...(values.repeat === 'once' ? {} : { done_at: null }),
        },
      })
    },

    tick(reminder: Reminder, today: string) {
      update.mutate({ id: reminder.id, patch: tickOff(reminder, today, new Date().toISOString()) })
    },

    undo(reminder: Reminder) {
      update.mutate({ id: reminder.id, patch: undoTick(reminder) })
    },

    remove(reminder: Reminder) {
      remove.mutate(reminder.id)
    },
  }
}

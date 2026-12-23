// Two made-up people and an ordinary week for them. Every date is counted from
// today, so the demo never looks out of date.
import { addDays, todayISO } from '../../app/src/lib/dates'

export const MIKA = '11111111-1111-4111-8111-111111111111'
export const THEO = '22222222-2222-4222-8222-222222222222'
export const STRANGER = '99999999-9999-4999-8999-999999999999'
export const PEOPLE = { mika: MIKA, theo: THEO, stranger: STRANGER } as const

let counter = 0
/** The same ids on every load, so a link to a row keeps working. */
const id = () => `00000000-0000-4000-8000-${String(++counter).padStart(12, '0')}`

type Row = Record<string, unknown>

export function seedRows(today = todayISO()): [table: string, rows: Row[]][] {
  counter = 0
  const day = (n: number) => addDays(today, n)
  // Rows are read back in the order they were created.
  let minute = 0
  const at = () => new Date(Date.parse(`${day(-9)}T01:00:00Z`) + ++minute * 60_000).toISOString()

  const list = (owner_id: string, name: string, sort_order: number): Row => ({ id: id(), owner_id, name, sort_order, created_at: at() })
  const studio = list(MIKA, 'Studio', 0)
  const home = list(MIKA, 'Home', 1)
  const clinic = list(THEO, 'Clinic', 0)
  const errands = list(THEO, 'Errands', 1)

  const todo = (parent: Row, title: string, due: number | null, more: Row = {}): Row => ({
    id: id(), list_id: parent.id, title, notes: null, subject: null, due_date: due === null ? null : day(due),
    done: false, done_at: null, links: '[]', sort_order: minute, created_at: at(), ...more,
  })
  const done = (n: number): Row => ({ done: true, done_at: `${day(n)}T09:30:00Z` })

  const reminder = (owner_id: string, title: string, repeat: string, due: number | null, more: Row = {}): Row => ({
    id: id(), owner_id, title, repeat, anchor_date: due === null ? null : day(due), due_date: due === null ? null : day(due),
    amount: null, currency: null, notes: null, url: null, created_at: at(), ...more,
  })

  const block = (owner_id: string, kind: string, days: number[], start_time: string, end_time: string | null, title: string, location: string | null = null): Row[] =>
    days.map((day_of_week) => ({ id: id(), owner_id, kind, day_of_week, start_time, end_time, title, location, note: null, created_at: at() }))
  const WEEK = [1, 2, 3, 4, 5]
  const EVERY = [0, 1, 2, 3, 4, 5, 6]

  const event = (owner_id: string, title: string, on: number, start_time: string | null, end_time: string | null = null): Row => ({
    id: id(), owner_id, title, date: day(on), start_time, end_time, notes: null, created_at: at(),
  })

  return [
    ['profiles', [
      { id: MIKA, display_name: 'Mika', theme: 'mango', created_at: at() },
      { id: THEO, display_name: 'Theo', theme: 'sea', created_at: at() },
    ]],
    ['lists', [studio, home, clinic, errands]],
    ['todos', [
      todo(studio, 'Glaze the blue mugs', 0, { subject: 'Kiln' }),
      todo(studio, 'Send photos to the café', 1, { subject: 'Orders', notes: 'They want three angles, plain background.' }),
      todo(studio, 'Order more white clay', 3, { subject: 'Supplies' }),
      todo(studio, 'Price the market pieces', 6),
      todo(studio, 'Pack the Santos order', -1, { subject: 'Orders', ...done(-1) }),
      todo(home, 'Pick up the parcel', 0),
      todo(home, 'Book the ferry tickets', 4, { notes: 'Window seats if there are any.' }),
      todo(home, 'Water the ferns', -2, done(-2)),
      todo(clinic, 'Finish the ward schedule', 0, { subject: 'Roster' }),
      todo(clinic, 'Renew first aid certificate', 9, { subject: 'Training' }),
      todo(clinic, 'Reply to Dr. Reyes', -1, done(0)),
      todo(errands, 'Buy rice and coffee', 1),
      todo(errands, 'Fix the bike brake', 5),
    ]],
    ['reminders', [
      reminder(MIKA, 'Studio rent', 'monthly', 5, { amount: 4500, currency: 'PHP' }),
      reminder(MIKA, 'Call Lola', 'weekly', 0),
      reminder(THEO, 'Internet bill', 'monthly', 2, { amount: 1699, currency: 'PHP' }),
      reminder(THEO, 'Water the garden', 'weekly', 1),
    ]],
    ['countdowns', [
      { id: id(), title: 'Siargao trip', target_date: day(18), created_at: at() },
      { id: id(), title: "Mika's market day", target_date: day(41), created_at: at() },
      { id: id(), title: 'Two years in this flat', target_date: day(97), created_at: at() },
    ]],
    ['schedule_blocks', [
      ...block(MIKA, 'work', [1, 3, 5], '09:00', '12:00', 'Throwing', 'Studio'),
      ...block(MIKA, 'class', [2, 4], '14:00', '16:00', 'Teach beginners', 'Room 2'),
      ...block(MIKA, 'other', [6], '08:00', '11:00', 'Weekend market', 'Plaza'),
      ...block(THEO, 'work', WEEK, '07:00', '15:00', 'Clinic shift', 'Ward B'),
      ...block(THEO, 'review', [2, 4], '17:00', '18:30', 'Study group', 'Library'),
      ...block(MIKA, 'routine', EVERY, '06:30', '07:00', 'Stretch and coffee'),
      ...block(MIKA, 'routine', EVERY, '09:00', '12:00', 'Studio time'),
      ...block(MIKA, 'routine', EVERY, '12:00', '13:00', 'Lunch'),
      ...block(MIKA, 'routine', EVERY, '14:00', '17:00', 'Orders and email'),
      ...block(MIKA, 'routine', EVERY, '19:00', '20:00', 'Dinner together'),
      ...block(THEO, 'routine', EVERY, '05:45', '06:30', 'Run by the river'),
      ...block(THEO, 'routine', EVERY, '07:00', '15:00', 'Clinic'),
      ...block(THEO, 'routine', EVERY, '16:00', '17:00', 'Nap'),
      ...block(THEO, 'routine', EVERY, '19:00', '20:00', 'Dinner together'),
    ]],
    ['schedule_labels', [
      { id: id(), owner_id: MIKA, layer: 'timetable', label: 'Studio season', note: null, created_at: at() },
      { id: id(), owner_id: THEO, layer: 'timetable', label: 'Ward B roster', note: null, created_at: at() },
    ]],
    ['events', [
      event(MIKA, 'Coffee with Ana', 0, '10:00', '11:00'),
      event(MIKA, 'Kiln delivery', 3, '13:00', '14:00'),
      event(THEO, 'Dentist', 0, '16:30', '17:00'),
      event(THEO, 'Movie night', 2, '19:30', '22:00'),
      event(MIKA, 'Dinner with the neighbours', 6, '18:00', null),
    ]],
  ]
}

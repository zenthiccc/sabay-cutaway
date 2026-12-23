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

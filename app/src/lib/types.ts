// Row shapes for the tables in supabase/migrations.

export type Theme = 'sea' | 'mango'

export interface Profile {
  id: string
  display_name: string
  theme: Theme
}

export interface TodoList {
  id: string
  owner_id: string
  name: string
  sort_order: number
  created_at: string
}

export interface TodoLink {
  url: string
  /** Shown instead of the site name when present. */
  label?: string
}

export interface Todo {
  id: string
  list_id: string
  title: string
  notes: string | null
  subject: string | null
  due_date: string | null
  done: boolean
  done_at: string | null
  links: TodoLink[]
  sort_order: number
  created_at: string
  updated_at: string
}

export interface Countdown {
  id: string
  title: string
  target_date: string
  created_at: string
}

export type Repeat = 'once' | 'weekly' | 'monthly' | 'yearly'

export type Currency = 'PHP' | 'USD'

export interface Reminder {
  id: string
  owner_id: string
  title: string
  repeat: Repeat
  /** The date the schedule is counted from. Null while the reminder has no date. */
  anchor_date: string | null
  /** The occurrence currently waiting to be ticked off. Null for a reminder with no date. */
  due_date: string | null
  amount: number | null
  currency: Currency | null
  notes: string | null
  url: string | null
  /** One-time reminders: when it was ticked off. */
  done_at: string | null
  /** Repeating reminders: the occurrence last ticked off, and when. */
  last_due: string | null
  last_done_at: string | null
  created_at: string
  updated_at: string
}

export type BlockKind = 'class' | 'review' | 'work' | 'other' | 'routine'

/** A block of time that repeats every week on one weekday. */
export interface ScheduleBlock {
  id: string
  owner_id: string
  /** `routine` blocks make up the daily routine; the rest show in the timetable. */
  kind: BlockKind
  /** 0 = Sunday. */
  day_of_week: number
  start_time: string
  /** Null for a moment with no length; earlier than the start when it runs past midnight. */
  end_time: string | null
  title: string
  location: string | null
  note: string | null
  created_at: string
  updated_at: string
}

/** The two views of the Schedule screen. */
export type ScheduleLayer = 'timetable' | 'routine'

/**
 * What a person has written about a whole timetable or routine: a short label
 * (the term it is for) and a longer note (where it comes from, links). The row
 * exists only while one of the two is set.
 */
export interface ScheduleLabel {
  id: string
  owner_id: string
  layer: ScheduleLayer
  label: string | null
  note: string | null
  created_at: string
  updated_at: string
}

/** Something that happens on one date. */
export interface CalendarEvent {
  id: string
  owner_id: string
  title: string
  date: string
  start_time: string | null
  end_time: string | null
  notes: string | null
  created_at: string
  updated_at: string
}

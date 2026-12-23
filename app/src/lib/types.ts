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

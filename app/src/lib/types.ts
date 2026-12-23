// Row shapes for the tables in supabase/migrations.

export type Theme = 'sea' | 'mango'

export interface Profile {
  id: string
  display_name: string
  theme: Theme
}

import { useEffect } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { supabase } from './supabase'
import { useToast } from './toast'

export type Table =
  | 'lists'
  | 'todos'
  | 'countdowns'
  | 'reminders'
  | 'schedule_blocks'
  | 'schedule_labels'
  | 'events'

const PAGE = 1000

/** Reads a whole table, paging past the API's per-request row cap. */
async function fetchAll<T>(table: Table): Promise<T[]> {
  const rows: T[] = []
  for (let from = 0; ; from += PAGE) {
    const { data, error } = await supabase
      .from(table)
      .select('*')
      .order('created_at')
      .order('id')
      .range(from, from + PAGE - 1)
    if (error) throw error
    rows.push(...(data as T[]))
    if (data.length < PAGE) return rows
  }
}

export function useRows<T>(table: Table) {
  return useQuery({ queryKey: [table], queryFn: () => fetchAll<T>(table) })
}

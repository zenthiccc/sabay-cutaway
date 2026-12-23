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

/**
 * Insert, update and delete for one table. Each change shows on screen at once
 * and is written to the database in the same step; if the write fails the
 * screen is rolled back and the person is told, so nothing looks saved when it
 * is not.
 */
export function useRowMutations<T extends { id: string }>(table: Table) {
  const queryClient = useQueryClient()
  const toast = useToast()
  const queryKey = [table]

  async function applyNow(change: (rows: T[]) => T[]) {
    await queryClient.cancelQueries({ queryKey })
    const previous = queryClient.getQueryData<T[]>(queryKey)
    queryClient.setQueryData<T[]>(queryKey, (rows = []) => change(rows))
    return { previous }
  }

  const shared = {
    onError: (
      _error: unknown,
      _variables: unknown,
      context: { previous: T[] | undefined } | undefined,
    ) => {
      if (context) queryClient.setQueryData(queryKey, context.previous)
      toast.error("Couldn't save that change. Check your connection and try again.")
    },
    onSettled: () => queryClient.invalidateQueries({ queryKey }),
  }

  const insert = useMutation({
    mutationFn: async (row: T) => {
      const { error } = await supabase.from(table).insert(row)
      if (error) throw error
    },
    onMutate: (row: T) => applyNow((rows) => [...rows, row]),
    ...shared,
  })

  const update = useMutation({
    mutationFn: async ({ id, patch }: { id: string; patch: Partial<T> }) => {
      // The client is untyped (no generated schema), so widen the patch for it.
      const { error } = await supabase
        .from(table)
        .update(patch as Record<string, unknown>)
        .eq('id', id)
      if (error) throw error
    },
    onMutate: ({ id, patch }: { id: string; patch: Partial<T> }) =>
      applyNow((rows) =>
        rows.map((row) => (row.id === id ? { ...row, ...patch } : row)),
      ),
    ...shared,
  })

  const remove = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from(table).delete().eq('id', id)
      if (error) throw error
    },
    onMutate: (id: string) =>
      applyNow((rows) => rows.filter((row) => row.id !== id)),
    ...shared,
  })

  return { insert, update, remove }
}

/** Refreshes a table on this device whenever anyone changes it. */
export function useRealtimeSync() {
  const queryClient = useQueryClient()
  useEffect(() => {
    const channel = supabase
      .channel('db-changes')
      .on('postgres_changes', { event: '*', schema: 'public' }, (payload) => {
        void queryClient.invalidateQueries({ queryKey: [payload.table] })
      })
      .subscribe()
    return () => {
      void supabase.removeChannel(channel)
    }
  }, [queryClient])
}

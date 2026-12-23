// The words. Each thing is explained twice: in plain words, and for people who
// build software. Claims here are checked against the code by tests/content.test.ts.
import type { Kind } from './atlas'

export type Words = 'plain' | 'technical'
export interface Said { plain: string; technical: string }

export type StepKey = 'tap' | 'handled' | 'optimistic' | 'request' | 'access' | 'write' | 'announce' | 'refetch' | 'settled'
export interface Step {
  key: StepKey
  /** The layer this happens in. */
  layer: Said
  title: Said
  text: Said
  /** The part of the code behind it. */
  part: string
}

/** One step for each layer, in the order the tick passes through them. */
export const STEPS: Step[] = [
  { key: 'tap', part: 'TodosPage', layer: { plain: "Mika's phone", technical: 'Client A' },
    title: { plain: 'Mika ticks a to-do', technical: 'A click on a checkbox' },
    text: { plain: 'You just did that by scrolling. It was a real press in a real app, and the save it started is now waiting for you.', technical: 'Your scroll dispatched a real DOM click. The mutation it started is held at each stage until you scroll to it.' } },
  { key: 'handled', part: 'TodoRow', layer: { plain: 'The screen’s parts', technical: 'Component tree' },
    title: { plain: 'One part of the screen notices', technical: 'TodoRow reports the press' },
    text: { plain: 'A screen is built from parts inside parts. The row that was pressed has no idea how to save. It tells the list it sits in, and the list does.', technical: 'Read from React’s fiber tree at the moment of the click. TodoRow only calls onToggle; ListCard owns the mutation.' } },
  { key: 'optimistic', part: 'useRowMutations', layer: { plain: "Mika's copy of the data", technical: 'Query cache' },
    title: { plain: 'The tick appears before it is saved', technical: 'Optimistic update' },
    text: { plain: 'The phone changes its own copy first, so nobody waits. It also keeps the old version, in case the save fails.', technical: 'onMutate cancels in-flight reads, snapshots the rows, then writes the new ones to the cache.' } },
  { key: 'request', part: 'supabase', layer: { plain: 'The internet', technical: 'Data API' },
    title: { plain: 'Only the change is sent', technical: 'One PATCH leaves the client' },
    text: { plain: 'Not the list, not even the to-do. Just which one it was and what is different about it now.', technical: 'Filtered by row id, with only the changed columns in the body.' } },
  { key: 'access', part: 'sql:is_member', layer: { plain: 'The access check', technical: 'Row-level security' },
    title: { plain: 'The database asks who this is', technical: 'The policy runs' },
    text: { plain: 'The check lives next to the data, not in the app, so there is no way around it. Here is the same question asked for a stranger.', technical: 'using and with check both call is_member(), which looks for auth.uid() in profiles. Both results below come from the same policy.' } },
  { key: 'write', part: 'table:todos', layer: { plain: 'The database', technical: 'Postgres tables' },
    title: { plain: 'Now it is saved', technical: 'The row is updated' },
    text: { plain: 'This is the one true copy. If the phones ever disagree, this is what they go by.', technical: 'The transaction commits and a trigger stamps updated_at. This is Postgres, running in your browser tab.' } },
  { key: 'announce', part: 'useRealtimeSync', layer: { plain: 'Live updates', technical: 'Realtime channel' },
    title: { plain: 'Both phones hear that something changed', technical: 'The change is broadcast' },
    text: { plain: 'The phones use only one thing from this message: which kind of item changed. Each then fetches it again the normal way, so the access check always applies.', technical: 'Clients read only the table name from the event. No rows are trusted from it, so there is one code path for loading data.' } },
  { key: 'refetch', part: 'useRows', layer: { plain: "Theo's copy of the data", technical: 'Query cache' },
    title: { plain: 'Theo’s phone asks for a fresh copy', technical: 'One key is invalidated' },
    text: { plain: 'It heard “to-dos”, so it fetches those again and leaves everything else alone. Its copy is still the old one, until you scroll on.', technical: 'invalidateQueries marks one key stale and the active query refetches. That read is being held for you.' } },
  { key: 'settled', part: 'ListCard', layer: { plain: "Theo's phone", technical: 'Client B' },
    title: { plain: 'Theo sees it', technical: 'Client B re-renders' },
    text: { plain: 'The same to-do, done, on another phone, and his count has gone up by one. Nobody pressed refresh. When you are not holding it back, all of this takes a fraction of a second.', technical: 'New rows arrive and React updates what differs. Unheld, the round trip is a few milliseconds of database time plus the network.' } },
]

export const KIND: Record<Kind, Said> = {
  component: { plain: 'Building block', technical: 'React component' },
  hook: { plain: 'Shared behaviour', technical: 'React hook' },
  helper: { plain: 'Small tool', technical: 'Pure function' },
  client: { plain: 'Connection', technical: 'API client' },
  table: { plain: 'Table in the database', technical: 'Postgres table' },
  rule: { plain: 'Rule in the database', technical: 'SQL function or job' },
  endpoint: { plain: 'Task on the server', technical: 'Serverless function' },
  server: { plain: 'Tool on the server', technical: 'Server module' },
}

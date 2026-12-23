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

/** Plain words for the parts people are most likely to open. */
export const PLAIN: Record<string, string> = {
  App: 'The way in. It decides whether you see the sign-in screen, an error, or the app.',
  AppShell: 'The frame around every screen: the header, the tabs, and the listener for changes made elsewhere.',
  AuthProvider: 'Knows who is signed in, and whether they are one of the two people allowed.',
  Brand: 'The name and icon in the corner. Pressing it leads home.',
  ViewSwitcher: 'Switches between your things and the other person\'s.',
  PartnerHere: 'A small circle that appears while the other person has the app open.',
  NotificationsMenu: 'Turns the morning message on or off for this phone.',
  AccountMenu: 'Your own menu, with the way to sign out.',
  Dialog: 'The card that slides in for adding or editing. It stays clear of the phone keyboard.',
  FillGrid: 'Lays cards out so they always use the whole width.',
  ConfirmButton: 'A delete button that asks once more before it acts.',
  OfflineBanner: 'Tells you when there is no signal and that your changes are waiting.',
  ToastProvider: 'Shows a short message when something could not be saved.',
  TodosPage: 'The to-dos screen: reminders at the top, then one card per list.',
  ListCard: 'One list: its name, its progress bar and its tasks. It also does the saving for them.',
  TodoRow: 'One line in a list: the circle, the title, the date. The story above starts by pressing one.',
  TodoForm: 'The form for writing or changing a task.',
  DueDate: 'Shows when a task is due and turns red once it is late.',
  RemindersSection: 'The reminders card at the top of the to-dos screen.',
  RemindersPanel: 'Sorts reminders into soon, later and finished.',
  ReminderRow: 'One reminder. Ticking it moves it on to the next time it is due.',
  HomePage: 'The first screen: what matters today, gathered from every other screen.',
  OwnerDay: 'One person\'s day, as a set of small cards.',
  CalendarPage: 'The month view. It collects events, reminders, to-dos and countdowns in one place.',
  MiniMonth: 'The small month on the home screen.',
  SchedulePage: 'The weekly timetable and the daily routine.',
  Timetable: 'The week as columns. Drag down a column to draw a new block.',
  DayBar: 'A whole day as one bar, with the free time left visible.',
  CountdownsPage: 'Days left until things you look forward to. Shared by both people.',
  useRows: 'How any screen gets its data: ask for a table, get it, stay up to date.',
  useRowMutations: 'How any screen changes data: show it at once, save it, and take it back if the save fails.',
  useRealtimeSync: 'Listens for "something changed" and refreshes only that.',
  usePresence: 'Knows whether the other person has the app open right now. Nothing is stored.',
  usePushNotifications: 'Asks the phone for permission to send the morning message.',
  useNow: 'Keeps the time of day fresh, so "today" is never yesterday.',
  useReminderActions: 'Everything you can do to a reminder, in one place.',
  supabase: 'The one line to the outside. Every request leaves the phone through this.',
  fetchAll: 'Fetches a whole table, however long it is.',
  nextOccurrence: 'Works out when something comes round again, even "the 31st" in a short month.',
  daysUntil: 'Counts the days between two dates without time zones getting in the way.',
  'table:todos': 'Every task: its title, its date, and whether it is done.',
  'table:lists': 'The lists that tasks belong to, and whose they are.',
  'table:profiles': 'The two people. Being in this table is what lets you in.',
  'table:reminders': 'Things that come round again, such as rent or a weekly call.',
  'table:events': 'Things that happen once, on one date.',
  'table:schedule_blocks': 'Blocks of time that repeat every week.',
  'table:schedule_labels': 'A short label for a timetable or routine.',
  'table:countdowns': 'Dates both people are waiting for.',
  'table:push_subscriptions': 'Which phones want the morning message, and their time zones.',
  'sql:is_member': 'The question behind every request: is this one of the two people? Every table asks it.',
  'sql:set_updated_at': 'Stamps a row with the time whenever it changes.',
  'sql:hourly_call': 'A timer inside the database. Once an hour it wakes the code that sends morning messages.',
  'send-notifications': 'Sends the morning message. It finds the phones where it is now 8 AM and tells each one what is due today.',
  'test-notification': 'Sends one test message, so you know notifications work.',
  buildMessage: 'Writes the morning message. One thing gets a sentence; several become a short list.',
  dueItems: 'Gathers everything one person has due on a day.',
  isSendTime: 'Decides whether it is morning where this phone is, and whether it was already told.',
  localNow: 'Works out the date and hour where a phone is.',
}
const FALLBACK: Record<Kind, string> = {
  component: 'A block of the screen, used wherever it is needed.',
  hook: 'Behaviour that several screens share.',
  helper: 'A small tool that does one job and is tested on its own.',
  client: 'A connection to the outside.',
  table: 'One table in the database.',
  rule: 'A rule kept inside the database.',
  endpoint: 'A task that runs on the server.',
  server: 'A tool the server uses.',
}
export const plainFor = (id: string, kind: Kind) => PLAIN[id] ?? FALLBACK[kind]

/** Notes beside the code. `at` must appear in the part's source. */
export const NOTES: Record<string, { at: string; note: string }[]> = {
  useRowMutations: [
    { at: 'cancelQueries', note: 'Stop any read already on its way, or it could overwrite the change with older rows.' },
    { at: 'const previous =', note: 'Keep the old rows. This is what makes taking a change back possible.' },
    { at: 'if (context) queryClient.setQueryData', note: 'The save failed: put the old rows back, then say so.' },
    { at: 'onSettled', note: 'Either way, finish by asking the database what is true.' },
  ],
  useRealtimeSync: [
    { at: 'invalidateQueries({ queryKey: [payload.table] })', note: 'Only the table name is used. The rows are fetched the normal way, so access rules still apply.' },
    { at: 'removeChannel', note: 'Stop listening when the screen goes away.' },
  ],
  fetchAll: [{ at: 'for (let from = 0', note: 'The API hands out 1,000 rows at a time, so keep asking until a page comes back short.' }],
  TodoRow: [
    { at: 'role="checkbox"', note: 'A drawn circle that screen readers still announce as a checkbox.' },
    { at: 'onClick={onToggle}', note: 'The row reports the press. It does not know how saving works.' },
  ],
  ListCard: [{ at: 'onToggle={() =>', note: 'Here the press becomes a change: which row, and what is different.' }],
  'sql:is_member': [
    { at: 'security definer', note: 'Lets the check read the list of people even though callers cannot.' },
    { at: "set search_path = ''", note: 'Closes a known hole: nobody can slip in a fake "profiles" table.' },
    { at: 'auth.uid()', note: 'The person asking, taken from their signed session and not from the request.' },
  ],
  'send-notifications': [
    { at: 'CRON_SECRET', note: 'Only the database clock knows this secret, so nobody else can set off messages.' },
    { at: 'isSendTime(local', note: 'Each phone is judged by its own time zone.' },
    { at: "if (outcome !== 'sent') continue", note: 'A failed message is tried again next hour, while it is still morning.' },
  ],
  usePresence: [{ at: 'private: true', note: 'A private channel. Otherwise anyone could see when the two people are online.' }],
  isSendTime: [{ at: 'SEND_UNTIL_HOUR', note: 'Between 8 and 11, so one missed run does not mean a missed morning.' }],
  buildMessage: [{ at: 'sorted.length === 1', note: 'One thing due reads as a sentence. Several become a list.' }],
}

/** Everyday names, for readers who do not write code. */
const TITLES: Record<string, string> = {
  App: 'The way in', AppShell: 'Frame around every screen', AuthProvider: 'Sign-in check', Brand: 'Name and icon', ViewSwitcher: 'Whose things to show',
  PartnerHere: 'Who else is here', NotificationsMenu: 'Notifications menu', AccountMenu: 'Your menu', Dialog: 'Pop-up card', FillGrid: 'Card layout',
  ConfirmButton: 'Ask-first button', OfflineBanner: 'No-signal banner', ToastProvider: 'Short messages', LinkedText: 'Text with links', LoadError: 'Could not load',
  FullScreen: 'Full-page message', ViewProvider: 'Remembers whose view', Card: 'Home card', OwnerDay: "One person's day",
  TodosPage: 'To-dos screen', ListCard: 'One list', TodoRow: 'One to-do', TodoForm: 'To-do form', DueDate: 'Due date', NewListForm: 'New list form', RenameForm: 'Rename form',
  RemindersSection: 'Reminders area', RemindersPanel: 'Reminders card', ReminderRow: 'One reminder', ReminderForm: 'Reminder form', When: 'When it is due',
  HomePage: 'Home screen', CalendarPage: 'Calendar screen', MiniMonth: 'Small month', EventForm: 'Event form',
  SchedulePage: 'Schedule screen', OwnerSchedule: "One person's schedule", Timetable: 'Weekly timetable', DayBar: 'Day bar', DayTabs: 'Day tabs', Routine: 'Daily routine', LayerDetails: 'Label and note', BlockForm: 'Time block form', Outline: 'Block being drawn',
  CountdownsPage: 'Countdowns screen', CountdownCard: 'One countdown', CountdownForm: 'Countdown form', Login: 'Sign-in screen', GoogleLogo: 'Google logo',
  useAuth: 'Who is signed in', useMembers: 'The two people', useReminderActions: 'Things to do with a reminder', useRows: 'Get and stay up to date', useRowMutations: 'Change and save', useRealtimeSync: 'Listen for changes',
  usePresence: 'Who is here now', usePushNotifications: 'Morning message switch', useToast: 'Show a short message', useMenu: 'Open and close a menu', useNow: 'The time now', useView: 'Whose view it is',
  isHttpUrl: 'Web address check', supabase: 'Connection to the server', fetchAll: 'Fetch a whole table', nextOccurrence: 'Next time it is due', daysUntil: 'Days until',
  'sql:is_member': 'Is this one of the two?', 'sql:set_updated_at': 'Time stamp', 'sql:hourly_call': 'Hourly timer',
  'send-notifications': 'Morning message', 'test-notification': 'Test message', buildMessage: 'Write the message', dueItems: 'Gather what is due', isSendTime: 'Is it morning there?', localNow: 'Time where they are', send: 'Send one message', setUp: 'Get ready to send',
  'table:profiles': 'People', 'table:lists': 'Lists', 'table:todos': 'To-dos', 'table:reminders': 'Reminders', 'table:events': 'Events', 'table:countdowns': 'Countdowns', 'table:schedule_blocks': 'Weekly blocks', 'table:schedule_labels': 'Schedule labels', 'table:push_subscriptions': 'Phones to notify',
}
/** The name to show. Names without a hand-written one are split into words. */
export function titleOf(id: string, name: string, words: Words): string {
  if (words === 'technical') return name
  if (TITLES[id]) return TITLES[id]
  const spaced = name.replace(/([a-z])([A-Z])/g, '$1 $2').toLowerCase()
  return spaced.charAt(0).toUpperCase() + spaced.slice(1)
}

export interface SystemNode { key: string; name: Said; text: Said; x: number; y: number; part: string }
/** Positions are percentages of the map. */
export const NODES: SystemNode[] = [
  { key: 'host', x: 22, y: 13, part: 'App', name: { plain: 'Website', technical: 'Vercel' }, text: { plain: 'Delivers the app', technical: 'Static build, functions' } },
  { key: 'signin', x: 50, y: 13, part: 'AuthProvider', name: { plain: 'Sign-in', technical: 'Supabase Auth' }, text: { plain: 'Knows who you are', technical: 'Google sign-in, PKCE' } },
  { key: 'door', x: 22, y: 45, part: 'supabase', name: { plain: 'Data service', technical: 'Data API' }, text: { plain: 'Takes every request', technical: 'REST over Postgres' } },
  { key: 'database', x: 50, y: 45, part: 'table:todos', name: { plain: 'Database', technical: 'Postgres' }, text: { plain: 'Keeps the true copy', technical: '9 tables, RLS' } },
  { key: 'live', x: 78, y: 45, part: 'useRealtimeSync', name: { plain: 'Live updates', technical: 'Realtime' }, text: { plain: 'Says what changed', technical: 'Changes, presence' } },
  { key: 'clock', x: 50, y: 78, part: 'sql:hourly_call', name: { plain: 'Hourly timer', technical: 'pg_cron' }, text: { plain: 'Wakes the sender', technical: 'Hourly HTTP call' } },
  { key: 'messenger', x: 78, y: 78, part: 'send-notifications', name: { plain: 'Morning message', technical: 'Push function' }, text: { plain: 'Says what is due', technical: 'Web Push, 8 AM local' } },
]
export const CABLES: { from: string; to: string; when?: StepKey[] }[] = [
  { from: 'mika', to: 'door', when: ['request'] }, { from: 'door', to: 'database', when: ['access', 'write'] },
  { from: 'database', to: 'live', when: ['announce'] }, { from: 'live', to: 'theo', when: ['announce'] },
  { from: 'host', to: 'mika' }, { from: 'host', to: 'signin' }, { from: 'signin', to: 'database' },
  { from: 'database', to: 'clock' }, { from: 'clock', to: 'messenger' }, { from: 'messenger', to: 'theo' },
]

export const TABLE_WORDS: Record<string, string> = {
  profiles: 'People', lists: 'Lists', todos: 'To-dos', reminders: 'Reminders', events: 'Events', countdowns: 'Countdowns',
  schedule_blocks: 'Weekly blocks', schedule_labels: 'Labels', push_subscriptions: 'Phones to notify',
}

/** What runs for real here, and what takes the place of a hosted service. */
export const HONEST: { real: Said; standIn: Said }[] = [
  { real: { plain: 'The planner itself. Both phones run its actual code.', technical: 'The app’s React and TypeScript source, renamed and recoloured, with one file swapped.' }, standIn: { plain: 'The hosted service it normally talks to, rebuilt small enough to fit in this tab.', technical: 'supabase-js, replaced by a client for the in-browser server.' } },
  { real: { plain: 'The database, and the rules about who may see what.', technical: 'Postgres compiled to WebAssembly, with the app’s own migrations and RLS policies.' }, standIn: { plain: 'Signing in. Each phone is already signed in as its owner.', technical: 'Google OAuth. Each frame starts with a session.' } },
  { real: { plain: 'The wording and timing of the morning message.', technical: 'buildMessage(), dueItems() and isSendTime() from the server code.' }, standIn: { plain: 'Delivering it. The message is shown here, not sent to a phone.', technical: 'Web Push delivery and the hourly cron call.' } },
]

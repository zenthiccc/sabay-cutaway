import { Link } from 'react-router-dom'
import { focusRing } from '../../components/styles'
import { formatLongDate } from '../../lib/dates'
import type { Theme } from '../../lib/types'
import { KIND_LABEL, type DayItem } from './items'
import { monthGrid } from './month'

const INITIALS = ['S', 'M', 'T', 'W', 'T', 'F', 'S']
/** How many items the hover card names before it says how many more there are. */
const HOVER_LIMIT = 5

/**
 * A month at a glance: today filled in, and a dot under each day for the
 * things on it, in the owner's colour (amber for shared countdowns). Pointing
 * at a day with something on lists it; choosing a day opens it in the calendar.
 */
export function MiniMonth({
  month,
  today,
  days,
  themeOf,
}: {
  month: string
  today: string
  days: Map<string, DayItem[]>
  themeOf: (ownerId: string | null) => Theme | undefined
}) {
  return (
    <div className="grid grid-cols-7 gap-y-0.5 text-center">
      {INITIALS.map((initial, index) => (
        <span key={index} className="pb-1 text-[10px] font-medium text-slate-400">
          {initial}
        </span>
      ))}
      {monthGrid(month).map(({ date, inMonth }, index) => {
        if (!inMonth) return <span key={date} />
        const items = days.get(date) ?? []
        // The hover card opens towards the middle so it stays inside the card.
        const column = index % 7
        const side =
          column < 2 ? 'left-0' : column > 4 ? 'right-0' : 'left-1/2 -translate-x-1/2'
        return (
          <Link
            key={date}
            to={`/calendar?date=${date}`}
            aria-label={`${formatLongDate(date)}, ${items.length} ${items.length === 1 ? 'item' : 'items'}`}
            className={`group relative flex h-9 flex-col items-center gap-0.5 rounded-lg hover:bg-slate-100 ${focusRing}`}
          >
            <span
              className={`grid size-6 place-items-center rounded-full text-xs tabular-nums ${
                date === today ? 'bg-accent-strong font-semibold text-white' : 'text-slate-700'
              }`}
            >
              {Number(date.slice(8))}
            </span>
            <span className="flex h-1.5 gap-0.5">
              {items.slice(0, 3).map((item) => (
                <span
                  key={item.key}
                  data-theme={themeOf(item.ownerId)}
                  className={`size-1.5 rounded-full ${
                    item.kind === 'countdown' ? 'bg-amber-500' : 'bg-accent'
                  } ${item.done ? 'opacity-40' : ''}`}
                />
              ))}
            </span>

            {items.length > 0 && (
              <span
                aria-hidden="true"
                className={`pointer-events-none invisible absolute top-full z-20 mt-1 block w-56 rounded-lg bg-slate-900 p-2.5 text-left text-xs text-white opacity-0 shadow-lg group-hover:visible group-hover:opacity-100 group-focus-visible:visible group-focus-visible:opacity-100 ${side}`}
              >
                <span className="block font-semibold">{formatLongDate(date)}</span>
                {items.slice(0, HOVER_LIMIT).map((item) => (
                  <span key={item.key} className="mt-1.5 flex items-baseline gap-2">
                    <span className={`min-w-0 flex-1 break-words ${item.done ? 'line-through opacity-60' : ''}`}>
                      {item.time && <span className="text-white/70 tabular-nums">{item.time} </span>}
                      {item.title}
                    </span>
                    <span className="shrink-0 text-white/60">{KIND_LABEL[item.kind]}</span>
                  </span>
                ))}
                {items.length > HOVER_LIMIT && (
                  <span className="mt-1.5 block text-white/60">
                    and {items.length - HOVER_LIMIT} more
                  </span>
                )}
              </span>
            )}
          </Link>
        )
      })}
    </div>
  )
}

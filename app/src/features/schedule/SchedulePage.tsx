import {
  useRef,
  useState,
  type FormEvent,
  type PointerEvent as ReactPointerEvent,
  type ReactNode,
} from 'react'
import { useSearchParams } from 'react-router-dom'
import { Dialog } from '../../components/Dialog'
import { PlusIcon } from '../../components/icons'
import { LinkedText } from '../../components/LinkedText'
import { LoadError, Loading } from '../../components/LoadState'
import { focusRing, inputClass, primaryButton, quietButton } from '../../components/styles'
import { useRowMutations, useRows } from '../../lib/db'
import {
  durationMinutes,
  formatDuration,
  formatTimeRange,
  hmOf,
  minutesOf,
  toHM,
  WEEK_ORDER,
  WEEKDAYS,
} from '../../lib/time'
import type {
  BlockKind,
  Profile,
  ScheduleBlock,
  ScheduleLabel,
  ScheduleLayer,
} from '../../lib/types'
import { useView } from '../../lib/view'
import { BlockForm, type BlockValues } from './BlockForm'
import { DayBar } from './DayBar'
import { dayTimeline, freeMinutes } from './timeline'

const DAY_MINUTES = 24 * 60
/** The timetable has one row per half hour, like the sheet it replaces. */
const SLOT_MINUTES = 30
const SLOT_PX = 32
const PX_PER_MINUTE = SLOT_PX / SLOT_MINUTES
/** Dragging out a new block moves in quarter hours; a click with no drag makes one quarter. */
const SNAP_MINUTES = 15
/** The length of a block made with a tap on a phone, where there is no dragging. */
const TAP_MINUTES = 60
/** The hours the timetable always shows, so there is room to draw on either side of the blocks. */
const GRID_START = 8 * 60
const GRID_END = 20 * 60
/** Below this height a block has room for one line only. */
const ONE_LINE_PX = 24
/** Every other half-hour row is tinted so a block can be read across to its time. */
const STRIPES = `repeating-linear-gradient(to bottom, rgb(241 245 249 / 0.9) 0, rgb(241 245 249 / 0.9) ${SLOT_PX}px, transparent ${SLOT_PX}px, transparent ${SLOT_PX * 2}px)`

const KIND_STYLE: Record<Exclude<BlockKind, 'routine'>, string> = {
  class: 'bg-accent-strong text-white',
  review: 'bg-accent-soft text-accent-ink',
  work: 'bg-slate-800 text-white',
  other: 'bg-slate-200 text-slate-800',
}

/** A block being added: the day and, when it came from the timetable grid, its times. */
interface NewBlock {
  day: number
  start?: string
  end?: string
}

const rangeOf = (block: ScheduleBlock) =>
  formatTimeRange(toHM(block.start_time), block.end_time && toHM(block.end_time))

/** Where a timetable block ends, in minutes after midnight. */
function timetableEnd(block: ScheduleBlock): number {
  const start = minutesOf(block.start_time)
  if (!block.end_time) return start + SLOT_MINUTES
  const end = minutesOf(block.end_time)
  return end > start ? end : DAY_MINUTES
}

function DayTabs({
  day,
  today,
  onSelect,
  className,
}: {
  day: number
  today: number
  onSelect: (day: number) => void
  className?: string
}) {
  return (
    <div role="group" aria-label="Day of the week" className={`flex gap-1 ${className ?? ''}`}>
      {WEEK_ORDER.map((weekday) => (
        <button
          key={weekday}
          type="button"
          aria-pressed={day === weekday}
          aria-label={weekday === today ? `${WEEKDAYS[weekday]} (today)` : WEEKDAYS[weekday]}
          onClick={() => onSelect(weekday)}
          className={`flex-1 rounded-lg px-1 py-2 text-sm font-medium ${focusRing} ${
            day === weekday
              ? 'bg-accent-strong text-white'
              : weekday === today
                ? 'bg-accent-soft text-accent-ink'
                : 'bg-white text-slate-600 hover:bg-slate-100'
          }`}
        >
          {WEEKDAYS[weekday].slice(0, 3)}
        </button>
      ))}
    </div>
  )
}

/**
 * The outline of a block that is not saved yet: the one being dragged out, or
 * the one in the overlay's form. A thin one drops to a hairline border and one
 * tight line, so its times stay readable at a quarter of an hour.
 */
function Outline({
  start,
  end,
  first,
  dashed,
  follows,
  children,
}: {
  start: number
  end: number
  /** The minute at the top of the grid. */
  first: number
  dashed?: boolean
  /** Set while it follows the pointer, so it must not ease into place. */
  follows?: boolean
  children: (thin: boolean) => ReactNode
}) {
  const height = (end - start) * PX_PER_MINUTE - 2
  const thin = height < ONE_LINE_PX
  return (
    <div
      style={{
        top: (start - first) * PX_PER_MINUTE + 1,
        height,
        ...(follows ? { transition: 'none' } : {}),
      }}
      className={`pointer-events-none absolute inset-x-0.5 flex flex-col overflow-hidden border-accent bg-accent/15 px-1.5 text-[11px] font-semibold whitespace-nowrap text-accent-ink ${
        dashed ? 'border-dashed' : ''
      } ${thin ? 'justify-center rounded-sm border leading-none' : 'rounded-md border-2 py-0.5 leading-tight'}`}
    >
      <span className="truncate">{children(thin)}</span>
    </div>
  )
}

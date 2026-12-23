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

function Timetable({
  blocks,
  day,
  today,
  onEdit,
  onCreate,
  preview,
}: {
  blocks: ScheduleBlock[]
  day: number
  today: number
  onEdit: (block: ScheduleBlock) => void
  onCreate: (block: NewBlock) => void
  /** The block being added in the overlay, drawn until it is saved or dropped. */
  preview: NewBlock | null
}) {
  // An ordinary day, stretched in whole hours to cover every block and the one
  // being added, so all days share one time column. The grid never shrinks to
  // just the blocks: there is always empty time to click or drag on.
  const adding =
    preview?.start && preview.end && minutesOf(preview.end) > minutesOf(preview.start)
      ? { start: minutesOf(preview.start), end: minutesOf(preview.end) }
      : null
  const first =
    Math.floor(
      Math.min(GRID_START, adding?.start ?? GRID_START, ...blocks.map((block) => minutesOf(block.start_time))) / 60,
    ) * 60
  const last =
    Math.ceil(Math.max(GRID_END, adding?.end ?? GRID_END, ...blocks.map(timetableEnd)) / 60) * 60
  const slots = (last - first) / SLOT_MINUTES

  // The block being dragged out with the mouse, as two minutes on one day.
  const [draft, setDraft] = useState<{ weekday: number; anchor: number; current: number } | null>(null)
  // Set when the mouse made a block, so the click that follows does not make another.
  const madeByMouse = useRef(false)

  const minuteAt = (clientY: number, column: HTMLElement, step: number) => {
    const raw = first + (clientY - column.getBoundingClientRect().top) / PX_PER_MINUTE
    return Math.min(last - step, Math.max(first, Math.floor(raw / step) * step))
  }

  function startDrag(event: ReactPointerEvent<HTMLDivElement>, weekday: number) {
    // Only the mouse drags; a finger needs to scroll, so touch uses a tap instead.
    if (event.pointerType !== 'mouse' || event.button !== 0 || event.target !== event.currentTarget) return
    // Stops the drag from selecting text on the way down the column.
    event.preventDefault()
    event.currentTarget.setPointerCapture(event.pointerId)
    const minute = minuteAt(event.clientY, event.currentTarget, SNAP_MINUTES)
    setDraft({ weekday, anchor: minute, current: minute })
  }

  function finishDrag() {
    if (!draft) return
    // A click with no drag makes the shortest block, the quarter hour clicked.
    const start = Math.min(draft.anchor, draft.current)
    const end = Math.max(draft.anchor, draft.current) + SNAP_MINUTES
    madeByMouse.current = true
    setDraft(null)
    onCreate({ day: draft.weekday, start: hmOf(start), end: hmOf(Math.min(end, DAY_MINUTES)) })
  }

  // The grid's height eases when it grows or shrinks at the bottom, which is
  // what a block being added past the last hour does. Each column clips to its
  // own height, so that block is never drawn outside the grid on the way. A
  // change of the first hour moves every block, so it redraws at once instead
  // (the key).
  const growth = 'overflow-y-clip [overflow-clip-margin:4px] transition-[height] duration-200 ease-out'

  return (
    <div
      key={first}
      className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-1.5 lg:grid-cols-[auto_repeat(7,minmax(0,1fr))]"
    >
      <p className="mb-2 hidden py-1.5 text-center text-sm font-medium text-slate-500 lg:block">
        Time
      </p>
      {WEEK_ORDER.map((weekday) => (
        <h3
          key={weekday}
          className={`mb-2 hidden rounded-lg py-1.5 text-center text-sm font-medium lg:block ${
            weekday === today ? 'bg-accent-soft text-accent-ink' : 'text-slate-500'
          }`}
        >
          {WEEKDAYS[weekday].slice(0, 3)}
        </h3>
      ))}

      <div
        aria-hidden="true"
        style={{ height: slots * SLOT_PX, backgroundImage: STRIPES }}
        className={growth}
      >
        {Array.from({ length: slots }, (_, slot) => {
          const start = first + slot * SLOT_MINUTES
          return (
            <p
              key={slot}
              style={{ height: SLOT_PX }}
              className="flex items-center justify-end px-2 text-[11px] whitespace-nowrap text-slate-500 tabular-nums"
            >
              {formatTimeRange(hmOf(start), hmOf(start + SLOT_MINUTES))}
            </p>
          )
        })}
      </div>

      {WEEK_ORDER.map((weekday) => {
        const dragging = draft?.weekday === weekday ? draft : null
        const dragStart = dragging ? Math.min(dragging.anchor, dragging.current) : 0
        const dragEnd = dragging ? Math.max(dragging.anchor, dragging.current) + SNAP_MINUTES : 0
        // The block in the overlay, once it has a start and a later end.
        const pending =
          preview?.day === weekday && preview.start && preview.end
            ? { start: minutesOf(preview.start), end: minutesOf(preview.end) }
            : null
        return (
          <div
            key={weekday}
            role="group"
            aria-label={WEEKDAYS[weekday]}
            style={{ height: slots * SLOT_PX, backgroundImage: STRIPES }}
            className={`relative cursor-cell select-none ${growth} ${weekday === day ? '' : 'hidden lg:block'}`}
            onPointerDown={(event) => startDrag(event, weekday)}
            onPointerMove={(event) => {
              if (dragging) {
                setDraft({ ...dragging, current: minuteAt(event.clientY, event.currentTarget, SNAP_MINUTES) })
              }
            }}
            onPointerUp={finishDrag}
            onPointerCancel={() => setDraft(null)}
            onClick={(event) => {
              if (event.target !== event.currentTarget) return
              if (madeByMouse.current) {
                madeByMouse.current = false
                return
              }
              // A tap on a phone: an hour from the half hour that was tapped.
              const start = minuteAt(event.clientY, event.currentTarget, SLOT_MINUTES)
              onCreate({ day: weekday, start: hmOf(start), end: hmOf(start + TAP_MINUTES) })
            }}
          >
            {blocks
              .filter((block) => block.day_of_week === weekday)
              .map((block) => {
                const start = minutesOf(block.start_time)
                const height = Math.max(
                  SNAP_MINUTES * PX_PER_MINUTE - 2,
                  (timetableEnd(block) - start) * PX_PER_MINUTE - 2,
                )
                // A quarter-hour block is one thin line: smaller type, no
                // padding above or below, so its name still fits inside.
                const thin = height < ONE_LINE_PX
                return (
                  <button
                    key={block.id}
                    type="button"
                    onClick={() => onEdit(block)}
                    aria-label={`${block.title}, ${WEEKDAYS[weekday]} ${rangeOf(block)}`}
                    title={`${block.title}, ${rangeOf(block)}`}
                    style={{ top: (start - first) * PX_PER_MINUTE + 1, height }}
                    className={`absolute inset-x-0.5 flex cursor-pointer flex-col overflow-hidden px-1.5 text-left hover:brightness-95 ${focusRing} ${
                      thin ? 'justify-center rounded-sm' : 'justify-start rounded-md py-1'
                    } ${KIND_STYLE[block.kind === 'routine' ? 'other' : block.kind]}`}
                  >
                    <span
                      className={`flex items-baseline gap-1 font-semibold ${
                        thin ? 'text-[11px] leading-none' : 'text-xs leading-tight'
                      }`}
                    >
                      <span className="truncate">{block.title}</span>
                      {block.location && (
                        <span className="ml-auto shrink-0 font-normal opacity-80">{block.location}</span>
                      )}
                    </span>
                    {height >= 44 && (
                      <span className="block truncate text-[11px] leading-tight opacity-80">
                        {rangeOf(block)}
                      </span>
                    )}
                  </button>
                )
              })}

            {pending && pending.end > pending.start && (
              <Outline start={pending.start} end={pending.end} first={first} dashed>
                {(thin) =>
                  thin ? (
                    formatTimeRange(hmOf(pending.start), hmOf(pending.end))
                  ) : (
                    <>
                      New block
                      <span className="block font-normal">
                        {formatTimeRange(hmOf(pending.start), hmOf(pending.end))}
                      </span>
                    </>
                  )
                }
              </Outline>
            )}

            {dragging && (
              // Follows the pointer exactly, so it must not ease into place.
              <Outline start={dragStart} end={dragEnd} first={first} follows>
                {() => formatTimeRange(hmOf(dragStart), hmOf(dragEnd))}
              </Outline>
            )}
          </div>
        )
      })}
    </div>
  )
}

const timeColumn = 'w-32 shrink-0 text-sm tabular-nums sm:w-40'

function Routine({
  blocks,
  day,
  onEdit,
}: {
  blocks: ScheduleBlock[]
  day: number
  onEdit: (block: ScheduleBlock) => void
}) {
  const timeline = dayTimeline(blocks, day)
  if (timeline.length === 0) {
    return (
      <p className="py-8 text-center text-sm text-slate-500">
        Nothing planned for {WEEKDAYS[day]}.
      </p>
    )
  }
  const free = freeMinutes(timeline)

  return (
    <div>
      <DayBar timeline={timeline} />
      <p className="mt-2 text-sm text-slate-600">
        {free > 0 ? `${formatDuration(free)} free on ${WEEKDAYS[day]}` : `No free time on ${WEEKDAYS[day]}`}
      </p>

      <ul className="mt-3 space-y-1">
        {timeline.map((segment, index) => {
          const length = segment.end - segment.start

          if (segment.kind === 'free') {
            return (
              <li
                key={`free-${index}`}
                className="flex flex-wrap items-baseline gap-x-4 gap-y-0.5 rounded-lg border border-dashed border-slate-300 px-3 py-2 text-slate-500"
              >
                <span className={timeColumn}>
                  {formatTimeRange(hmOf(segment.start), hmOf(segment.end))}
                </span>
                <span className="min-w-0 flex-1 text-sm">Free</span>
                <span className="shrink-0 text-xs tabular-nums">{formatDuration(length)}</span>
              </li>
            )
          }

          const block = segment.block!
          const carried = segment.kind === 'carried'
          return (
            <li key={`${segment.kind}-${block.id}`}>
              <button
                type="button"
                onClick={() => onEdit(block)}
                className={`flex w-full flex-wrap items-baseline gap-x-4 gap-y-0.5 rounded-lg border-l-4 border-accent bg-slate-50 px-3 py-2 text-left hover:bg-slate-100 ${focusRing}`}
              >
                <span className={`${timeColumn} text-slate-600`}>
                  {carried ? formatTimeRange(hmOf(segment.start), hmOf(segment.end)) : rangeOf(block)}
                </span>
                <span className="min-w-0 flex-1 text-sm text-slate-900">
                  {block.title}
                  {carried && (
                    <span className="block text-xs text-slate-500">
                      Continues from {WEEKDAYS[block.day_of_week]}
                    </span>
                  )}
                  {block.note && <span className="block text-xs text-slate-500">{block.note}</span>}
                </span>
                {block.end_time && (
                  <span className="shrink-0 text-xs text-slate-500 tabular-nums">
                    {formatDuration(
                      carried ? length : durationMinutes(block.start_time, block.end_time),
                    )}
                  </span>
                )}
              </button>
            </li>
          )
        })}
      </ul>
    </div>
  )
}

/**
 * What a person keeps about a whole timetable or routine: a short label (the
 * term it is for) and a note (where it comes from, links, anything to remember).
 */
function LayerDetails({
  owner,
  layer,
  details,
}: {
  owner: Profile
  layer: ScheduleLayer
  details: ScheduleLabel | undefined
}) {
  const { insert, update, remove } = useRowMutations<ScheduleLabel>('schedule_labels')
  const [editing, setEditing] = useState<'label' | 'note' | null>(null)
  const [text, setText] = useState('')
  const what = layer === 'timetable' ? 'timetable' : 'routine'

  function save(event: FormEvent) {
    event.preventDefault()
    const value = text.trim() || null
    const next = {
      label: editing === 'label' ? value : (details?.label ?? null),
      note: editing === 'note' ? value : (details?.note ?? null),
    }
    // The row exists only while there is something in it.
    if (!next.label && !next.note) {
      if (details) remove.mutate(details.id)
    } else if (details) {
      update.mutate({ id: details.id, patch: next })
    } else {
      const now = new Date().toISOString()
      insert.mutate({
        id: crypto.randomUUID(),
        owner_id: owner.id,
        layer,
        ...next,
        created_at: now,
        updated_at: now,
      })
    }
    setEditing(null)
  }

  const open = (field: 'label' | 'note') => {
    setText(details?.[field] ?? '')
    setEditing(field)
  }
  const editLink = `rounded text-sm font-medium text-accent-ink underline underline-offset-2 ${focusRing}`

  return (
    <div className="space-y-2">
      {details?.label && (
        <p className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
          <span className="font-display text-lg font-semibold text-slate-900">{details.label}</span>
          <button type="button" onClick={() => open('label')} className={editLink}>
            Edit label
          </button>
        </p>
      )}

      {details?.note && (
        <div className="rounded-xl bg-accent-soft/60 px-3 py-2">
          <LinkedText text={details.note} className="text-sm text-slate-700" />
          <button type="button" onClick={() => open('note')} className={`mt-1 ${editLink}`}>
            Edit note
          </button>
        </div>
      )}

      {(!details?.label || !details?.note) && (
        <div className="-ml-3 flex flex-wrap gap-1">
          {!details?.label && (
            <button type="button" onClick={() => open('label')} className={quietButton}>
              Add a label
            </button>
          )}
          {!details?.note && (
            <button type="button" onClick={() => open('note')} className={quietButton}>
              Add a note
            </button>
          )}
        </div>
      )}

      {editing && (
        <Dialog
          title={`${editing === 'label' ? 'Label' : 'Note'} for this ${what}`}
          onClose={() => setEditing(null)}
        >
          <form onSubmit={save} className="space-y-3">
            {editing === 'label' ? (
              <input
                aria-label={`Label for this ${what}`}
                value={text}
                onChange={(event) => setText(event.target.value)}
                placeholder={layer === 'timetable' ? 'Year 1, Section B' : 'Exam week routine'}
                className={inputClass}
              />
            ) : (
              <textarea
                rows={4}
                aria-label={`Note about this ${what}`}
                value={text}
                onChange={(event) => setText(event.target.value)}
                placeholder={`Where this ${what} comes from, a link to the source, anything to remember`}
                className={inputClass}
              />
            )}
            <p className="text-xs text-slate-500">Leave it empty and save to remove it.</p>
            <div className="flex flex-wrap gap-2">
              <button type="submit" className={primaryButton}>
                {editing === 'label' ? 'Save label' : 'Save note'}
              </button>
              <button type="button" onClick={() => setEditing(null)} className={quietButton}>
                Cancel
              </button>
            </div>
          </form>
        </Dialog>
      )}
    </div>
  )
}

function OwnerSchedule({
  owner,
  blocks,
  labels,
  initialLayer,
}: {
  owner: Profile
  blocks: ScheduleBlock[]
  /** Null when labels and notes could not be loaded; that part is then left out. */
  labels: ScheduleLabel[] | null
  initialLayer: ScheduleLayer
}) {
  const { insert, update, remove } = useRowMutations<ScheduleBlock>('schedule_blocks')
  // Read once when the section mounts, so rendering stays pure.
  const [today] = useState(() => new Date().getDay())
  const [layer, setLayer] = useState<ScheduleLayer>(initialLayer)
  const [day, setDay] = useState(today)
  // The block being edited, or the starting values of one being added.
  const [editing, setEditing] = useState<ScheduleBlock | NewBlock | null>(null)
  const existing = editing && 'id' in editing ? editing : undefined
  const adding = editing && !('id' in editing) ? editing : undefined
  // The day and times in the overlay's form, kept so the timetable can draw them.
  const [preview, setPreview] = useState<NewBlock | null>(null)
  const close = () => {
    setEditing(null)
    setPreview(null)
  }

  const timetable = blocks.filter((block) => block.kind !== 'routine')
  const routine = blocks.filter((block) => block.kind === 'routine')

  function save(values: BlockValues) {
    if (existing) {
      update.mutate({ id: existing.id, patch: values })
    } else {
      const now = new Date().toISOString()
      insert.mutate({ id: crypto.randomUUID(), owner_id: owner.id, ...values, created_at: now, updated_at: now })
    }
    close()
  }

  return (
    <section data-theme={owner.theme} aria-label={`${owner.display_name}'s schedule`} className="space-y-4">
      <div className="flex flex-wrap items-center gap-3">
        <div role="group" aria-label="Which schedule" className="flex rounded-lg bg-slate-100 p-1">
          {(['timetable', 'routine'] as const).map((option) => (
            <button
              key={option}
              type="button"
              aria-pressed={layer === option}
              onClick={() => setLayer(option)}
              className={`rounded-md px-3 py-1.5 text-sm font-medium ${focusRing} ${
                layer === option ? 'bg-white text-accent-ink shadow-sm' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {option === 'timetable' ? 'Timetable' : 'Daily routine'}
            </button>
          ))}
        </div>
        <button
          type="button"
          onClick={() => setEditing({ day })}
          className={`ml-auto inline-flex items-center gap-1 ${quietButton}`}
        >
          <PlusIcon className="size-4" />
          Add block
        </button>
      </div>

      {labels && (
        <LayerDetails
          key={layer}
          owner={owner}
          layer={layer}
          details={labels.find((label) => label.layer === layer)}
        />
      )}

      <DayTabs
        day={day}
        today={today}
        onSelect={setDay}
        className={layer === 'timetable' ? 'lg:hidden' : ''}
      />

      <div
        // Re-keyed so a change of view or day fades in instead of snapping.
        key={`${layer}-${day}`}
        className="fade-in rounded-2xl border border-slate-200 bg-white p-3 lg:p-4"
      >
        {layer === 'timetable' ? (
          <>
            <Timetable
              blocks={timetable}
              day={day}
              today={today}
              onEdit={setEditing}
              onCreate={setEditing}
              preview={adding ? (preview ?? adding) : null}
            />
            <p className="mt-3 text-center text-xs text-slate-500">
              {timetable.length === 0 && 'No timetable yet. '}
              Click or drag on an empty time to add a class, work shift or review block.
            </p>
          </>
        ) : routine.length > 0 ? (
          <Routine blocks={routine} day={day} onEdit={setEditing} />
        ) : (
          <p className="py-8 text-center text-sm text-slate-500">
            No daily routine yet. Add what you do at each time of day.
          </p>
        )}
      </div>

      {editing && (
        <Dialog
          title={
            existing
              ? 'Edit block'
              : layer === 'timetable'
                ? 'New timetable block'
                : 'New routine block'
          }
          onClose={() => close()}
        >
          <BlockForm
            layer={existing ? (existing.kind === 'routine' ? 'routine' : 'timetable') : layer}
            initial={existing}
            defaultDay={adding?.day ?? day}
            defaultStart={adding?.start}
            defaultEnd={adding?.end}
            onPreview={existing || layer !== 'timetable' ? undefined : setPreview}
            onSubmit={save}
            onCancel={() => close()}
            onDelete={
              existing
                ? () => {
                    remove.mutate(existing.id)
                    close()
                  }
                : undefined
            }
          />
        </Dialog>
      )}
    </section>
  )
}

export function SchedulePage() {
  const { owner } = useView()
  const [params] = useSearchParams()
  const blocks = useRows<ScheduleBlock>('schedule_blocks')
  const labels = useRows<ScheduleLabel>('schedule_labels')

  if (blocks.isPending) return <Loading what="the schedule" />
  if (blocks.isError) {
    return <LoadError what="the schedule" onRetry={() => void blocks.refetch()} />
  }

  return (
    <div className="space-y-8">
      <h1 className="font-display text-2xl font-semibold tracking-tight">Schedule</h1>
      <OwnerSchedule
        // Keyed by person so switching view starts on their own schedule.
        key={owner.id}
        owner={owner}
        blocks={blocks.data.filter((block) => block.owner_id === owner.id)}
        labels={labels.data ? labels.data.filter((label) => label.owner_id === owner.id) : null}
        // Home links straight to the routine with ?view=routine.
        initialLayer={params.get('view') === 'routine' ? 'routine' : 'timetable'}
      />
    </div>
  )
}

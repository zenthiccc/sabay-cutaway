import { useState } from 'react'
import { formatDuration, formatTimeRange, hmOf, WEEKDAYS } from '../../lib/time'
import type { Segment } from './timeline'

const DAY_MINUTES = 24 * 60
const percent = (minutes: number) => `${(minutes / DAY_MINUTES) * 100}%`

/**
 * A day as one bar from midnight to midnight: filled where something is
 * planned, empty where the time is free. Pointing at any stretch names it, with
 * its times and length. `now` adds a green marker at the current time.
 */
export function DayBar({ timeline, now }: { timeline: Segment[]; now?: number }) {
  const [hovered, setHovered] = useState<number | null>(null)
  const stretches = timeline.filter((segment) => segment.end > segment.start)
  const pointed = hovered === null ? null : (stretches[hovered] ?? null)

  return (
    <div aria-hidden="true" className="relative" onPointerLeave={() => setHovered(null)}>
      {pointed && (
        <div
          className="pointer-events-none absolute bottom-full z-20 mb-2 w-max max-w-60 -translate-x-1/2 rounded-lg bg-slate-900 px-2.5 py-1.5 text-xs text-white shadow-lg"
          // Centred on the stretch, but kept inside the bar at either end.
          style={{
            left: `clamp(5rem, ${percent((pointed.start + pointed.end) / 2)}, calc(100% - 5rem))`,
            transition: 'none',
          }}
        >
          <p className="font-semibold">
            {pointed.kind === 'free' ? 'Free' : pointed.block?.title}
          </p>
          <p className="text-white/75 tabular-nums">
            {formatTimeRange(hmOf(pointed.start), hmOf(pointed.end))},{' '}
            {formatDuration(pointed.end - pointed.start)}
          </p>
          {pointed.kind === 'carried' && pointed.block && (
            <p className="text-white/75">Continues from {WEEKDAYS[pointed.block.day_of_week]}</p>
          )}
        </div>
      )}

      <div className="relative">
        {/* Taller than it looks, so the stretches are easy to point at. */}
        <div className="relative h-4 overflow-hidden rounded-full bg-slate-100">
          {stretches.map((segment, index) => (
            <span
              key={index}
              onPointerEnter={() => setHovered(index)}
              className={`absolute inset-y-0 ${
                segment.kind === 'free'
                  ? hovered === index
                    ? 'bg-slate-300'
                    : ''
                  : `border-r border-white ${hovered === index ? 'bg-accent-strong' : 'bg-accent'}`
              }`}
              style={{ left: percent(segment.start), width: percent(segment.end - segment.start) }}
            />
          ))}
        </div>
        {/* The current time: a green line with an arrow pointing down at it.
            Green in both themes, so it never blends into the blocks. */}
        {now !== undefined && (
          <span
            className="pointer-events-none absolute -inset-y-0.5 w-0.5 -translate-x-1/2 rounded-full bg-emerald-500 ring-1 ring-white"
            style={{ left: percent(now) }}
          >
            <svg
              viewBox="0 0 10 7"
              className="absolute bottom-full left-1/2 mb-px h-[7px] w-2.5 -translate-x-1/2 fill-emerald-500"
            >
              <path d="M0 0h10L5 7z" />
            </svg>
          </span>
        )}
      </div>
      <div className="mt-1 flex justify-between text-[11px] text-slate-400 tabular-nums">
        <span>12 AM</span>
        <span>6 AM</span>
        <span>12 PM</span>
        <span>6 PM</span>
        <span>12 AM</span>
      </div>
    </div>
  )
}

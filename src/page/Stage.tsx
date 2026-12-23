// The story: one pinned stage, drawn from the scroll position. The phones and
// the layers between them are the same objects from the first line to the map.
import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react'
import { addGate, onTrace, type Person } from '../backend/trace'
import { useBoxes } from './hooks'
import { CABLES, NODES, STEPS } from './content'
import { Device } from './Device'
import { arc, bend, fly, middle, shine, type Point } from './light'
import { PLATES, WHO } from './plates'
import { screenSize } from './screen'
import { clamp, ease, glide, mix, redraw, scrollToId, useScrub } from './scroll'
import { openPart, patch, setRoom, useStore } from './store'
import { APP, headOn, isSmall, LAST, nodeAt, onFace, PHONE, plateSize, poseOf, restOf, sceneAt, sizeOf, stepAt, T, tall } from './timeline'
import { reach, startOver, tickAgain, useTrip } from './trip'

const PEOPLE = ['mika', 'theo'] as const

/** Rings the list on a phone at the moment it changes. */
function Ring({ person }: { person: Person }) {
  const on = useStore((s) => s.step === (person === 'mika' ? 0 : LAST))
  const pressed = useTrip((s) => s.tapped !== null)
  const card = useBoxes(person, on).find((b) => b.name === 'ListCard')
  return on && pressed && card ? <div className="ring" style={{ left: card.x - 5, top: APP.y - 19.5 + card.y - 5, width: card.w + 10, height: 102 }} /> : null
}

function PhoneFrame({ person }: { person: Person }) {
  const ready = useStore((s) => s.server !== null || s.failed !== null)
  const usable = useStore((s) => s.act === 'turn')
  const offline = useStore((s) => s.offline && person === 'mika')
  return (
    <Device signal={!offline}>
      <div className="app" inert={!usable}>
        {ready
          ? <iframe title={`${WHO[person]}’s phone, running the app`} src={`/phone.html?as=${person}`} width={APP.w} height={APP.h} />
          : <p role="status">Starting a database in this tab</p>}
      </div>
      <Ring person={person} />
    </Device>
  )
}

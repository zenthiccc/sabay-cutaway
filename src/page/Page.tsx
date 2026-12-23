import { useEffect, useRef } from 'react'
import { Closing, Morning, Reading, Statement } from './Chapters'
import { mountLight } from './light'
import { Parts } from './Parts'
import { scrollToId } from './scroll'
import { Stage } from './Stage'
import { FIRST_PART, partFromHash, patch, useStore } from './store'

const PLACES = [['step-tap', 'The tick'], ['break', 'Break it'], ['code', 'The code'], ['parts', 'Every part']] as const

function Bar() {
  const words = useStore((s) => s.words)
  const dark = useStore((s) => s.dark)
  // A phone's browser colours its own edges, and what shows past the ends of the page, to match these.
  useEffect(() => {
    document.documentElement.toggleAttribute('data-light', !dark)
    document.querySelector('meta[name=theme-color]')?.setAttribute('content', dark ? '#000000' : '#f5f5f7')
  }, [dark])
  return (
    <>
    {/* Safari on iOS colours the strip behind the clock from what is fixed below it, and looks again only when that is a new element. */}
    <i key={String(dark)} className="edge" data-dark={dark || undefined} aria-hidden="true" />
    <header className="bar" data-dark={dark || undefined}>
      <button type="button" className="brand" onClick={() => scrollToId('story')}><img src="/sabay-icon.svg" alt="" width="26" height="26" />Sabay</button>
      <nav aria-label="Chapters">{PLACES.map(([id, name]) => <button key={id} type="button" onClick={() => scrollToId(id)}>{name}</button>)}</nav>
      <div className="words" role="group" aria-label="How to explain it">
        {(['plain', 'technical'] as const).map((w) => <button key={w} type="button" aria-pressed={words === w} onClick={() => patch({ words: w })}>{w === 'plain' ? 'Plain words' : 'Technical'}</button>)}
      </div>
    </header>
    </>
  )
}

export function Page() {
  const light = useRef<HTMLCanvasElement>(null)
  useEffect(() => mountLight(light.current!), [])
  useEffect(() => {
    const read = () => { const id = partFromHash(location.hash); patch({ part: id ?? FIRST_PART }); return id }
    if (read()) document.getElementById('part')?.scrollIntoView()
    const on = () => void read()
    addEventListener('popstate', on)
    return () => removeEventListener('popstate', on)
  }, [])
  return (
    <>
      <canvas ref={light} className="light" aria-hidden="true" />
      <Bar />
      <main><Stage /><div className="inside"><Statement /><Reading /><Morning /></div><Parts /></main>
      <Closing />
    </>
  )
}

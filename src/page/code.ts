import { useEffect, useMemo, useState } from 'react'
import { loadCode, partOf, type Part } from './atlas'
import { NOTES } from './content'

const strip = (html: string) => html.replace(/<[^>]+>/g, '').replace(/&lt;/g, '<').replace(/&amp;/g, '&')

/** Turns the names of other parts into buttons, leaving tags and strings alone. */
function linkNames(html: string, names: Map<string, string>): string {
  if (!names.size) return html
  const re = new RegExp(`(?<![\\w$.'/-])(${[...names.keys()].map((n) => n.replace(/[$]/g, '\\$&')).join('|')})(?![\\w$'/-])`, 'g')
  return html.replace(/(<i class="(?:string|comment)[^"]*">.*?<\/i>)|(<[^>]+>)|([^<]+)/g, (all, skip, tag, text) =>
    skip || tag ? all : (text as string).replace(re, (n) => `<button type="button" data-part="${names.get(n)}">${n}</button>`))
}

export interface CodeLine { n: number; html: string; note: string | null }
/** A part's source, line by line, with its notes pinned to the lines they are about. */
export function useSource(part: Part | undefined, link = true): CodeLine[] | null {
  const [file, setFile] = useState<{ path: string; lines: string[] } | null>(null)
  const path = part?.file
  useEffect(() => {
    if (!path) return
    let live = true
    void loadCode(path).then((lines) => live && setFile({ path, lines }))
    return () => { live = false }
  }, [path])
  return useMemo(() => {
    if (!part || !file || file.path !== part.file) return null
    const names = new Map(link ? part.uses.map((u) => [partOf(u)!.name, u]) : [])
    const notes = NOTES[part.id] ?? []
    const used = new Set<number>()
    return file.lines.slice(part.start - 1, part.end).map((html, i) => {
      const text = strip(html)
      const n = notes.findIndex((note, k) => !used.has(k) && text.includes(note.at))
      if (n >= 0) used.add(n)
      return { n: part.start + i, html: linkNames(html, names) || ' ', note: n >= 0 ? notes[n].note : null }
    })
  }, [part, file, link])
}

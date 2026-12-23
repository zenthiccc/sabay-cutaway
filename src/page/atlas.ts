import data from '../generated/atlas.json'

export type Kind = 'component' | 'hook' | 'helper' | 'client' | 'table' | 'rule' | 'endpoint' | 'server'
export interface Part {
  id: string
  name: string
  kind: Kind
  file: string
  start: number
  end: number
  doc: string
  uses: string[]
  usedBy: string[]
}
export interface TableInfo {
  columns: { name: string; type: string; ref: string | null }[]
  policies: { name: string; sql: string; file: string; line: number }[]
  live: boolean
}

export const parts = data.parts as Part[]
export const tables = data.tables as Record<string, TableInfo>
export const stats = data.stats
const byId = new Map(parts.map((p) => [p.id, p]))
export const partOf = (id: string | null) => (id ? byId.get(id) : undefined)
export const componentNames: ReadonlySet<string> = new Set(parts.filter((p) => p.kind === 'component').map((p) => p.name))
export const componentId = (name: string) => parts.find((p) => p.kind === 'component' && p.name === name)?.id

/** Components that lead to a part, nearest first, so it can be pointed out on a phone. */
export function componentsReaching(id: string): string[] {
  const seen = new Set([id])
  let ring = [id]
  while (ring.length) {
    const found = ring.map((i) => byId.get(i)!).filter((p) => p.kind === 'component')
    if (found.length) return found.map((p) => p.name)
    ring = ring.flatMap((i) => byId.get(i)!.usedBy).filter((i) => !seen.has(i) && seen.add(i))
  }
  return []
}

/** The screen of the app where a component is most likely to be on show. */
export function screenOf(names: string[]): string | null {
  const file = parts.find((p) => p.kind === 'component' && names.includes(p.name))?.file ?? ''
  if (/features\/(todos|reminders)\//.test(file)) return '/todos'
  const m = /features\/(calendar|schedule|countdowns)\//.exec(file)
  if (m) return `/${m[1]}`
  return /features\/home\//.test(file) ? '/' : null
}

const code = import.meta.glob<string[]>('../generated/code/*.json', { import: 'default' })
export const loadCode = (file: string) => code[`../generated/code/${file.replace(/^app\//, '').replace(/[/.]/g, '_')}.json`]()

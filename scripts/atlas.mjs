// Reads the app's source and writes a map of it: every component, hook,
// helper, endpoint and table, what each one uses, and its code with colours.
// The cutaway draws its connections from this file, so they are never made up.
import { mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { dirname, join, posix, relative } from 'node:path'
import { fileURLToPath } from 'node:url'
import { parseSync } from 'oxc-parser'
import { createCssVariablesTheme, createHighlighter } from 'shiki'

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..')
const OUT = join(ROOT, 'src/generated')

const walk = (dir) =>
  readdirSync(join(ROOT, dir), { withFileTypes: true }).flatMap((e) =>
    e.isDirectory() ? walk(posix.join(dir, e.name)) : [posix.join(dir, e.name)])

const codeFiles = ['app/src', 'app/server', 'app/api'].flatMap(walk).filter((f) => /\.(tsx?|js)$/.test(f) && !/\.test\./.test(f)).sort()
const sqlFiles = walk('app/supabase/migrations').sort()
const read = (f) => readFileSync(join(ROOT, f), 'utf8')

const lineAt = (text) => {
  const starts = [0]
  for (let i = 0; i < text.length; i++) if (text[i] === '\n') starts.push(i + 1)
  return (offset) => {
    let lo = 0, hi = starts.length - 1
    while (lo < hi) { const mid = (lo + hi + 1) >> 1; if (starts[mid] <= offset) lo = mid; else hi = mid - 1 }
    return lo + 1
  }
}

const cleanDoc = (text) => text.replace(/^\*/, '').split('\n').map((l) => l.replace(/^\s*\*? ?/, '')).join('\n').replace(/^@.*$/gm, '').replace(/([^\n])\n(?!\n)/g, '$1 ').replace(/\n{2,}/g, '\n\n').trim()

/** Visits every node; `visit` gets the node, its parent and the key it sits under. */
function each(node, visit, parent = null, key = '') {
  if (!node || typeof node !== 'object') return
  if (Array.isArray(node)) { for (const n of node) each(n, visit, parent, key); return }
  if (typeof node.type === 'string') { if (visit(node, parent, key) === false) return; parent = node }
  for (const k in node) if (k !== 'type' && typeof node[k] === 'object') each(node[k], visit, parent, k)
}

const TABLE_NAMES = [...sqlFiles.map(read).join('\n').matchAll(/create table public\.(\w+)/g)].map((m) => m[1])

const files = new Map()
for (const path of codeFiles) {
  const text = read(path)
  const { program, comments, errors } = parseSync(path, text)
  if (errors.length) throw new Error(`${path}: ${errors[0].message}`)
  const line = lineAt(text)
  const imports = new Map()
  const decls = []
  for (const statement of program.body) {
    if (statement.type === 'ImportDeclaration') {
      if (!statement.source.value.startsWith('.')) continue
      const base = posix.join(posix.dirname(path), statement.source.value)
      const target = [base, `${base}.ts`, `${base}.tsx`].find((f) => codeFiles.includes(f))
      if (target) for (const s of statement.specifiers) imports.set(s.local.name, { file: target, name: s.imported?.name ?? 'default' })
      continue
    }
    const exported = statement.type.startsWith('Export')
    const d = exported ? statement.declaration : statement
    if (!d) continue
    const add = (name, node) => {
      const doc = comments.filter((c) => c.type === 'Block' && c.value.startsWith('*') && c.end <= statement.start && text.slice(c.end, statement.start).trim() === '').at(-1)
      decls.push({ name, node, exported, start: line(statement.start), end: line(statement.end), doc: doc ? cleanDoc(doc.value) : '' })
    }
    if (d.type === 'FunctionDeclaration') add(d.id?.name ?? 'default', d)
    else if (d.type === 'VariableDeclaration') for (const v of d.declarations) if (v.id.type === 'Identifier') add(v.id.name, v.init)
  }
  files.set(path, { text, imports, decls })
}

function kindOf(path, decl) {
  const { name, node } = decl
  if (path.startsWith('app/api')) return name === 'POST' ? 'endpoint' : null
  let jsx = false
  each(node, (n) => { if (n.type.startsWith('JSX')) jsx = true })
  const isFn = /Function/.test(node?.type ?? '')
  if (/^use[A-Z]/.test(name) && isFn) return 'hook'
  if (/^[A-Z]/.test(name) && isFn && jsx) return 'component'
  if (name === 'supabase') return 'client'
  if (isFn && /^[a-z]/.test(name)) return path.startsWith('app/server') ? 'server' : 'helper'
  return null
}

const parts = []
for (const [path, file] of files) for (const decl of file.decls) {
  const kind = kindOf(path, decl)
  if (kind) parts.push({ path, decl, kind, name: decl.name === 'POST' ? path.split('/').pop().replace('.js', '') : decl.name })
}
// Drawing helpers that say nothing about how the app works.
const DULL = /icons\.tsx$/
const kept = parts.filter((p) => !DULL.test(p.path))
const seen = Object.groupBy(kept, (p) => p.name)
for (const p of kept) p.id = seen[p.name].length > 1 ? `${p.path.split('/').pop().replace(/\.\w+$/, '')}.${p.name}` : p.name
const byPlace = new Map(kept.map((p) => [`${p.path}#${p.decl.name}`, p.id]))

const out = []
for (const p of kept) {
  const file = files.get(p.path)
  const uses = new Set(), tables = new Set()
  each(p.decl.node, (n, parent, key) => {
    if (n.type === 'Identifier' || n.type === 'JSXIdentifier') {
      if (parent?.type === 'MemberExpression' && key === 'property' && !parent.computed) return
      if (parent?.type === 'Property' && key === 'key' && !parent.shorthand) return
      if (parent?.type === 'JSXAttribute') return
      const from = file.imports.get(n.name)
      const id = from ? byPlace.get(`${from.file}#${from.name}`) : byPlace.get(`${p.path}#${n.name}`)
      if (id && id !== p.id) uses.add(id)
    }
    if (n.type === 'Literal' && TABLE_NAMES.includes(n.value) && parent?.type === 'CallExpression') tables.add(n.value)
  })
  out.push({ id: p.id, name: p.name, kind: p.kind, file: p.path, start: p.decl.start, end: p.decl.end, doc: p.decl.doc, uses: [...uses, ...[...tables].map((t) => `table:${t}`)] })
}

const tables = {}
for (const path of sqlFiles) {
  const text = read(path), line = lineAt(text)
  for (const m of text.matchAll(/create table public\.(\w+) \(([\s\S]*?)\n\);/g)) {
    const columns = [...m[2].matchAll(/^ {2}(\w+) ([a-z]+(?:\([\d, ]+\))?)(.*)$/gm)]
      .filter((c) => !['unique', 'check', 'primary', 'foreign'].includes(c[1]))
      .map((c) => ({ name: c[1], type: c[2], ref: /references (?:public|auth)\.(\w+)/.exec(c[3])?.[1] ?? null }))
    const before = text.slice(0, m.index).split('\n\n').pop()
    tables[m[1]] = { columns, policies: [], live: false }
    out.push({ id: `table:${m[1]}`, name: m[1], kind: 'table', file: path, start: line(m.index), end: line(m.index + m[0].length), doc: before.split('\n').filter((l) => l.startsWith('--')).map((l) => l.slice(3)).join(' ').trim(), uses: ['sql:is_member', ...columns.filter((c) => c.ref && c.ref !== m[1] && c.ref !== 'users').map((c) => `table:${c.ref}`)] })
  }
  for (const m of text.matchAll(/create policy "([^"]+)" on (?:public|realtime)\.(\w+)[\s\S]*?;/g)) if (tables[m[2]]) tables[m[2]].policies.push({ name: m[1], sql: m[0], file: path, line: line(m.index) })
  for (const m of text.matchAll(/add table ([^;]+);/g)) for (const t of m[1].matchAll(/public\.(\w+)/g)) tables[t[1]].live = true
  for (const m of text.matchAll(/create function public\.(\w+)\(\)[\s\S]*?\$\$;/g)) {
    const before = text.slice(0, m.index).split('\n\n').pop()
    out.push({ id: `sql:${m[1]}`, name: m[1], kind: 'rule', file: path, start: line(m.index), end: line(m.index + m[0].length), doc: before.split('\n').filter((l) => l.startsWith('--')).map((l) => l.slice(3)).join(' ').trim(), uses: m[1] === 'is_member' ? ['table:profiles'] : [] })
  }
}
const cron = sqlFiles.find((f) => f.includes('0008'))
{
  const text = read(cron), line = lineAt(text), i = text.indexOf('select cron.schedule')
  out.push({ id: 'sql:hourly_call', name: 'hourly call', kind: 'rule', file: cron, start: line(i), end: line(text.length - 2), doc: 'Every hour, on the hour, the database asks the deployed site to send. The site sends to each device whose local time has just reached 8:00 AM, once a day.', uses: ['send-notifications'] })
}

const ids = new Set(out.map((p) => p.id))
for (const p of out) { p.uses = [...new Set(p.uses)].filter((u) => ids.has(u) && u !== p.id); p.usedBy = [] }
const byId = new Map(out.map((p) => [p.id, p]))
for (const p of out) for (const u of p.uses) byId.get(u).usedBy.push(p.id)

rmSync(OUT, { recursive: true, force: true })
mkdirSync(join(OUT, 'code'), { recursive: true })
const theme = createCssVariablesTheme({ name: 'v', variablePrefix: '--c-', variableDefaults: {}, fontStyle: false })
const shiki = await createHighlighter({ themes: [theme], langs: ['tsx', 'sql'] })
const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;')
let total = 0
for (const path of [...codeFiles, ...sqlFiles]) {
  const text = read(path).replace(/\n$/, '')
  const { tokens } = shiki.codeToTokens(text, { lang: path.endsWith('.sql') ? 'sql' : 'tsx', theme: 'v' })
  const lines = tokens.map((l) => l.map((t) => {
    const cls = /--c-([\w-]+)\)/.exec(t.color ?? '')?.[1].replace('token-', '')
    return !cls || cls === 'foreground' || !t.content.trim() ? esc(t.content) : `<i class="${cls}">${esc(t.content)}</i>`
  }).join(''))
  total += lines.length
  writeFileSync(join(OUT, 'code', `${path.replace(/^app\//, '').replace(/[/.]/g, '_')}.json`), JSON.stringify(lines))
}
const links = out.reduce((n, p) => n + p.uses.length, 0)
writeFileSync(join(OUT, 'atlas.json'), JSON.stringify({ parts: out, tables, stats: { files: codeFiles.length + sqlFiles.length, lines: total, links } }, null, 1))
console.log(`atlas: ${out.length} parts, ${links} connections, ${codeFiles.length + sqlFiles.length} files, ${total} lines (${relative(ROOT, OUT)})`)

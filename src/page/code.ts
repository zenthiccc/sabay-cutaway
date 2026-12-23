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

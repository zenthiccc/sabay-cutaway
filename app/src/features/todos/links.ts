import type { TodoLink } from '../../lib/types'
import { siteName, toHttpUrl } from '../../lib/url'

/** The link's own label, or its site name ("docs.google.com"). */
export function linkLabel(link: TodoLink): string {
  return link.label || siteName(link.url)
}

/** One link per line for the editor: "label address", or just the address. */
export function formatLinks(links: readonly TodoLink[]): string {
  return links.map((link) => (link.label ? `${link.label} ${link.url}` : link.url)).join('\n')
}

/**
 * Reads the editor text back. The last word of each line is the address and
 * anything before it is the label. "example.com" is accepted as https.
 */
export function parseLinks(text: string): { links: TodoLink[]; invalid: string[] } {
  const links: TodoLink[] = []
  const invalid: string[] = []

  for (const line of text.split('\n')) {
    const words = line.trim().split(/\s+/).filter(Boolean)
    if (words.length === 0) continue

    const url = toHttpUrl(words[words.length - 1])
    if (!url) {
      invalid.push(line.trim())
      continue
    }

    const label = words.slice(0, -1).join(' ')
    if (!links.some((link) => link.url === url)) links.push(label ? { url, label } : { url })
  }

  return { links, invalid }
}

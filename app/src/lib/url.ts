/** Only web addresses become links, so a stored link can never run script. */
export function isHttpUrl(value: string): boolean {
  try {
    const { protocol } = new URL(value)
    return protocol === 'http:' || protocol === 'https:'
  } catch {
    return false
  }
}

/**
 * Turns what a person typed into a web address, accepting "example.com" as
 * https. Returns null when it is not one.
 */
export function toHttpUrl(typed: string): string | null {
  const text = typed.trim()
  if (!text || /\s/.test(text)) return null
  const url = /^[a-z][a-z0-9+.-]*:/i.test(text) ? text : `https://${text}`
  return isHttpUrl(url) && text.includes('.') ? url : null
}

/** A piece of text, or a web address found in it. */
export interface TextPart {
  text: string
  url?: string
}

/** Splits text into plain pieces and the web addresses in it, in order. */
export function splitLinks(text: string): TextPart[] {
  const parts: TextPart[] = []
  let last = 0
  for (const match of text.matchAll(/https?:\/\/[^\s<>"']+/g)) {
    // Punctuation that ends a sentence is not part of the address.
    const url = match[0].replace(/[.,;:!?)]+$/, '')
    if (!isHttpUrl(url)) continue
    if (match.index > last) parts.push({ text: text.slice(last, match.index) })
    parts.push({ text: url, url })
    last = match.index + url.length
  }
  if (last < text.length) parts.push({ text: text.slice(last) })
  return parts
}

/** An address short enough to read: no "https://www.", cut off with an ellipsis. */
export function shortUrl(url: string, max = 48): string {
  const bare = url.replace(/^https?:\/\/(www\.)?/, '')
  return bare.length > max ? `${bare.slice(0, max - 1)}…` : bare
}

/** A short name for a link: its site, without "www". */
export function siteName(url: string): string {
  try {
    return new URL(url).hostname.replace(/^www\./, '')
  } catch {
    return url
  }
}

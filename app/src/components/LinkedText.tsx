import { shortUrl, splitLinks } from '../lib/url'
import { focusRing } from './styles'

/** Text as written, with any web addresses in it turned into links. */
export function LinkedText({ text, className }: { text: string; className?: string }) {
  return (
    <p className={`whitespace-pre-line ${className ?? ''}`}>
      {splitLinks(text).map((part, index) =>
        part.url ? (
          <a
            key={index}
            href={part.url}
            target="_blank"
            rel="noreferrer"
            title={part.url}
            className={`rounded break-all text-accent-ink underline decoration-accent/40 underline-offset-2 hover:decoration-accent ${focusRing}`}
          >
            {shortUrl(part.url)}
          </a>
        ) : (
          part.text
        ),
      )}
    </p>
  )
}

import { Children, useState, type ReactNode } from 'react'

/**
 * Lays cards out so every row is full, however many there are. One card takes
 * the whole width, two share it, and so on up to `maxPerRow`; beyond that the
 * cards are spread over as few rows as possible, as evenly as possible (four
 * make two rows of two, not three and one). On a narrow screen they stack.
 *
 * A card added to a row grows in from nothing while the others give up the
 * room at the same pace, so the row never overflows and nothing wraps on the
 * way (the styles are with the rest of the motion in index.css). When the
 * cards have to change rows instead, they go straight to their new places.
 */
export function FillGrid({
  children,
  maxPerRow = 3,
  minWidth = '18rem',
  className,
}: {
  children: ReactNode
  maxPerRow?: number
  /** A card never gets narrower than this; rows wrap instead. */
  minWidth?: string
  className?: string
}) {
  // Children.toArray drops empty children, so a card can be left out with `&&`,
  // and gives every card a key.
  const items = Children.toArray(children)
  const rows = Math.ceil(items.length / maxPerRow)
  const perRow = rows ? Math.ceil(items.length / rows) : 1
  const keys = items.map((child, index) =>
    typeof child === 'object' && 'key' in child && child.key !== null ? String(child.key) : String(index),
  )

  // Which cards have just joined, and whether the rows stayed as they were.
  // Kept from one render to the next by comparing against the last set of cards.
  const [last, setLast] = useState({ keys, rows, joined: [] as string[], sameRows: false })
  if (last.keys.join('\n') !== keys.join('\n')) {
    const sameRows = rows === last.rows
    setLast({
      keys,
      rows,
      sameRows,
      joined: sameRows ? keys.filter((key) => !last.keys.includes(key)) : [],
    })
  }

  return (
    <div className={`flex flex-wrap items-start gap-6 ${className ?? ''}`}>
      {items.map((child, index) => (
        <div
          key={keys[index]}
          className={`fill-card fade-in ${last.sameRows ? 'eased' : ''} ${
            last.joined.includes(keys[index]) ? 'joining' : ''
          }`}
          style={{
            // The gap (1.5rem) and a little slack are taken out of the share,
            // so `perRow` cards fit on a row with room to spare; growing fills
            // the rest. The slack keeps a row from wrapping on a rounding error.
            flex: `1 1 calc(${100 / perRow}% - 2rem)`,
            minWidth: `min(${minWidth}, 100%)`,
          }}
        >
          {child}
        </div>
      ))}
    </div>
  )
}

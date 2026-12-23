// Reads React's own tree in this page: which components are on screen, where,
// and which one sits inside which. Nothing here is prepared in advance.

interface Fiber {
  type: unknown
  stateNode: unknown
  child: Fiber | null
  sibling: Fiber | null
  return: Fiber | null
  tag: number
}

export interface Box {
  name: string
  depth: number
  /** Index of the box this one sits in, or -1. */
  parent: number
  x: number
  y: number
  w: number
  h: number
}

const nameOf = (fiber: Fiber) => (typeof fiber.type === 'function' ? fiber.type.name : '')

function rootFiber(): Fiber | null {
  const root = document.getElementById('root') as unknown as Record<string, Fiber> | null
  const key = root && Object.keys(root).find((k) => k.startsWith('__reactContainer$'))
  if (!root || !key) return null
  const host = root[key]
  // The container keeps the first tree it was given; the current one hangs off the root node.
  return (host.stateNode as { current?: Fiber } | null)?.current ?? host
}

/** The outermost elements a component drew. */
function elementsOf(fiber: Fiber): Element[] {
  const found: Element[] = []
  const visit = (f: Fiber | null) => {
    for (let node = f; node; node = node.sibling) {
      if (node.stateNode instanceof Element) found.push(node.stateNode)
      else visit(node.child)
    }
  }
  visit(fiber.child)
  return found
}

function area(elements: Element[]) {
  let left = Infinity, top = Infinity, right = -Infinity, bottom = -Infinity
  for (const element of elements) {
    if (element.checkVisibility && !element.checkVisibility()) continue
    const r = element.getBoundingClientRect()
    if (r.width < 1 || r.height < 1) continue
    left = Math.min(left, r.left); top = Math.min(top, r.top)
    right = Math.max(right, r.right); bottom = Math.max(bottom, r.bottom)
  }
  return right > left ? { x: left, y: top, w: right - left, h: bottom - top } : null
}

export function inspect(known: ReadonlySet<string>): Box[] {
  const boxes: Box[] = []
  const visit = (start: Fiber | null, depth: number, parent: number) => {
    for (let fiber = start; fiber; fiber = fiber.sibling) {
      const name = nameOf(fiber)
      let nextDepth = depth, nextParent = parent
      if (name && known.has(name)) {
        const rect = area(elementsOf(fiber))
        if (rect) {
          nextParent = boxes.push({ name, depth, parent, ...rect }) - 1
          nextDepth = depth + 1
        }
      }
      visit(fiber.child, nextDepth, nextParent)
    }
  }
  visit(rootFiber(), 0, -1)
  return boxes
}

/** The components around an element, innermost first. */
export function chainOf(element: Element | null, known: ReadonlySet<string>): string[] {
  if (!element) return []
  const key = Object.keys(element).find((k) => k.startsWith('__reactFiber$'))
  const names: string[] = []
  for (let f = key ? (element as unknown as Record<string, Fiber>)[key] : null; f; f = f.return) {
    const name = nameOf(f)
    if (name && known.has(name) && names.at(-1) !== name) names.push(name)
  }
  return names
}

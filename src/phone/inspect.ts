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

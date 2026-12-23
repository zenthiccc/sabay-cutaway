// The size of the screen, as lengths that stay the same while you scroll. A
// phone's browser hides its toolbar on the way down, which changes innerHeight
// halfway through the page. So one screen of scrolling is always the height with
// the toolbar showing (100svh), and stages are painted down to the height
// without it (100lvh). The stylesheet uses the same two.
let probe: HTMLElement | null = null

export function screenSize() {
  if (!probe) {
    probe = document.createElement('div')
    probe.style.cssText = 'position:fixed;top:0;left:0;width:0;height:100svh;overflow:hidden;visibility:hidden;pointer-events:none'
    probe.append(Object.assign(document.createElement('div'), { style: 'height:100lvh' }))
    document.body.append(probe)
  }
  return { w: document.documentElement.clientWidth, h: probe.offsetHeight, full: (probe.firstElementChild as HTMLElement).offsetHeight }
}

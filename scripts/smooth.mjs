// Scrolls the whole page at a steady pace and reports how evenly frames arrive.
import { chromium } from '@playwright/test'
const browser = await chromium.launch({ channel: process.env.CHANNEL ?? 'chrome' })
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } })
await page.goto(process.env.URL ?? 'http://localhost:4199')
await page.frameLocator('iframe').last().getByText('Glaze the blue mugs').first().waitFor({ state: 'attached' })
const out = await page.evaluate(() => new Promise((done) => {
  const total = document.documentElement.scrollHeight - innerHeight, time = 24000, frames = []
  let first = 0, last = 0
  const go = (now) => {
    first ||= now
    if (last) frames.push([Math.round(scrollY / innerHeight * 10) / 10, now - last])
    last = now
    scrollTo({ top: Math.min(1, (now - first) / time) * total, behavior: 'instant' })
    if (now - first < time) requestAnimationFrame(go)
    else { const ms = frames.map((f) => f[1]).sort((a, b) => a - b); done({ frames: ms.length, median: ms[ms.length >> 1], p95: ms[Math.floor(ms.length * 0.95)], worst: frames.sort((a, b) => b[1] - a[1]).slice(0, 8).map(([at, d]) => `${Math.round(d)}ms at screen ${at}`) }) }
  }
  requestAnimationFrame(go)
}))
console.log(out)
await browser.close()

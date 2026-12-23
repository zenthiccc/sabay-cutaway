// Close pictures of the phones at double resolution. Usage: node scripts/closeup.mjs OUT
import { chromium } from '@playwright/test'
import { stepAt, T } from '../src/page/timeline.ts'
const out = process.argv[2]
const browser = await chromium.launch()
const shot = async (name, u, clip, size = { width: 1440, height: 900 }) => {
  const page = await browser.newPage({ viewport: size, deviceScaleFactor: 2 })
  await page.goto(process.env.URL ?? 'http://localhost:4199')
  await page.frameLocator('iframe').last().getByText('Glaze the blue mugs').first().waitFor({ state: 'attached', timeout: 25000 })
  const y = typeof u === 'number' ? u * size.height : await page.evaluate(([q, p]) => { const r = document.querySelector(q).getBoundingClientRect(); return r.top + scrollY + (r.height - innerHeight) * p }, u)
  await page.evaluate((v) => scrollTo({ top: v, behavior: 'instant' }), y)
  await page.waitForTimeout(1800)
  await page.screenshot({ path: `${out}/${name}.png`, clip })
  await page.close()
}
await Promise.all([
  shot('top', T.turn + 0.2, { x: 620, y: 70, width: 760, height: 330 }),
  shot('foot', T.turn + 0.2, { x: 620, y: 560, width: 760, height: 330 }),
  shot('stack', T.stack + 0.3, { x: 640, y: 60, width: 560, height: 800 }),
  shot('lock', ['.morning', 0.97], { x: 640, y: 60, width: 600, height: 840 }),
  shot('small', T.tap + 0.3, undefined, { width: 390, height: 664 }),
  shot('small2', stepAt(5) + 0.3, undefined, { width: 390, height: 664 }),
  shot('small3', T.turn + 0.3, undefined, { width: 390, height: 664 }),
  shot('small4', T.end, undefined, { width: 390, height: 664 }),
  shot('small5', ['.morning', 0.95], undefined, { width: 390, height: 664 }),
])
await browser.close()

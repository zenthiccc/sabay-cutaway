// Screenshots along the page, for a look over. Usage: node scripts/shots.mjs <out dir> [filter]
import { chromium } from '@playwright/test'
import { stepAt, T } from '../src/page/timeline.ts'
const [out, filter = ''] = process.argv.slice(2)
const url = process.env.URL ?? 'http://localhost:4199'
const story = { hero: 0, lean: 0.7, tap: T.tap + 0.45, lift: 2.1, stack: T.stack + 0.4, dive: 3.7, ...Object.fromEntries([1, 2, 3, 4, 5, 6, 7, 8].map((k) => [`s${k}`, stepAt(k) + 0.3])), between: stepAt(4) - 0.2, turn: T.turn + 0.5, map1: T.system - 0.3, map: T.end }
const later = [['say', '.statement', 0.5], ['code0', '.reading', 0.02], ['code1', '.reading', 0.3], ['code3', '.reading', 0.85], ['dawn1', '.morning', 0.12], ['dawn15', '.morning', 0.4], ['dawn2', '.morning', 0.62], ['dawn3', '.morning', 0.95], ['parts', '.parts', 0], ['detail', '.detail', -0.12], ['close', '.closing', 0]]
const sizes = { d: { width: 1440, height: 900 }, m: { width: 390, height: 844 }, s: { width: 1280, height: 680 }, i: { width: 390, height: 664 }, t: { width: 820, height: 1100 } }
const browser = await chromium.launch()
await Promise.all(Object.entries(sizes).filter(([k]) => !filter || filter.startsWith(k)).flatMap(([size, viewport]) => ['story', 'later'].map(async (half) => {
  const page = await browser.newPage({ viewport, isMobile: 'mi'.includes(size), hasTouch: 'mi'.includes(size) })
  page.on('console', (m) => m.type() === 'error' && console.log(size, m.text()))
  page.on('pageerror', (e) => console.log(size, 'PAGE ERROR', e.message))
  await page.goto(url)
  if (process.env.WORDS) await page.getByRole('button', { name: 'Technical' }).click()
  await page.frameLocator('iframe').last().getByText('Glaze the blue mugs').first().waitFor({ state: 'attached', timeout: 25000 })
  await page.waitForTimeout(400)
  const to = async (y) => {
    const from = await page.evaluate(() => scrollY)
    for (let i = 1; i <= 6; i++) { await page.evaluate((v) => scrollTo({ top: v, behavior: 'instant' }), from + ((y - from) * i) / 6); await page.waitForTimeout(40) }
    await page.waitForTimeout(650)
  }
  let n = 0
  const shoot = async (name) => { n += 1; if (!filter.includes('-') || filter === `${size}-${name}`) await page.screenshot({ path: `${out}/${size}-${half === 'story' ? 'a' : 'b'}${String(n).padStart(2, '0')}-${name}.jpg`, type: 'jpeg', quality: 82 }) }
  if (half === 'story') for (const [name, u] of Object.entries(story).sort((a, b) => a[1] - b[1])) { await to(u * viewport.height); await shoot(name) }
  else for (const [name, sel, p] of later) {
    await to(await page.evaluate(([s, at]) => { const e = document.querySelector(s), r = e.getBoundingClientRect(); return r.top + scrollY + (r.height > innerHeight * 1.5 && at > 0 ? (r.height - innerHeight) * at : innerHeight * at) }, [sel, p]))
    await shoot(name)
  }
  await page.close()
})))
await browser.close()

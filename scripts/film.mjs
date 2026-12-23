// Every few frames of a stretch of scrolling, to judge how things move between two moments.
// Usage: node scripts/film.mjs OUT NAME[,NAME] [width height]   (names are listed below)
import { chromium } from '@playwright/test'
import { stepAt, T } from '../src/page/timeline.ts'
const [out, names, w = 1440, h = 900] = process.argv.slice(2)
const strips = {
  press: [0, T.tapEnd - 0.1], split: [T.tapEnd - 0.1, T.stack + 0.2], dive: [T.stackEnd - 0.1, T.first + 0.2], fall: [stepAt(2) + T.dwell - 0.1, stepAt(3) + 0.15], fall2: [stepAt(4) + T.dwell - 0.1, stepAt(5) + 0.15],
  out: [stepAt(7) + T.dwell - 0.1, stepAt(8) + 0.2], turn: [stepAt(8) + T.dwell - 0.1, T.turn + 0.15], map: [T.turnEnd - 0.1, T.end], leave: [T.end, T.out + 0.6],
  code: ['.statement', 0.75, '.reading', 0.35], dawn: ['.reading', 0.93, '.morning', 0.5], eight: ['.morning', 0.55, '.morning', 0.95], parts: ['.morning', 1, '.field', -0.12],
}
const browser = await chromium.launch()
await Promise.all(names.split(',').map(async (name) => {
  const page = await browser.newPage({ viewport: { width: +w, height: +h } })
  page.on('pageerror', (e) => console.log(name, 'PAGE ERROR', e.message))
  await page.goto(process.env.URL ?? 'http://localhost:4199')
  await page.frameLocator('iframe').last().getByText('Glaze the blue mugs').first().waitFor({ state: 'attached', timeout: 25000 })
  const s = strips[name]
  const at = (sel, p) => page.evaluate(([q, v]) => { const e = document.querySelector(q), r = e.getBoundingClientRect(); return r.top + scrollY + (r.height > innerHeight * 1.5 ? r.height - innerHeight : innerHeight) * v }, [sel, p])
  const [a, b] = s.length === 2 ? s.map((u) => u * h) : [await at(s[0], s[1]), await at(s[2], s[3])]
  const go = (y) => page.evaluate((v) => scrollTo({ top: v, behavior: 'instant' }), y)
  if (a > 0) { await go(Math.max(0, a - h * 0.4)); await page.waitForTimeout(700) }
  for (let i = 0; i < 12; i++) {
    const from = await page.evaluate(() => scrollY), y = a + ((b - a) * i) / 11
    for (let k = 1; k <= 3; k++) { await go(from + ((y - from) * k) / 3); await page.waitForTimeout(30) }
    await page.waitForTimeout(i ? 130 : 700)
    await page.screenshot({ path: `${out}/${name}-${String(i).padStart(2, '0')}.jpg`, type: 'jpeg', quality: 78 })
  }
  await page.close()
}))
await browser.close()

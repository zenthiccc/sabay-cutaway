// Records the short clip at the top of the README: one tick, from Mika's phone to Theo's. Needs img2webp, from the webp tools.
// Usage: node scripts/clip.mjs OUT.webp
import { execFileSync } from 'node:child_process'
import { mkdtempSync, readdirSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { chromium } from '@playwright/test'
import { LAST, T, stepAt } from '../src/page/timeline.ts'

const out = process.argv[2], fps = 16, width = 1280, height = 800
// Where the page is scrolled to, in screens, and after how many seconds.
const path = [[0, 0], [1, 0], [2.6, T.tap + 0.25], [4.4, T.stack + 0.15], [5.6, T.stackEnd - 0.1], [12, stepAt(LAST) + 0.1], [13.6, stepAt(LAST) + 0.35]]
const at = (t) => {
  const i = path.findIndex(([s]) => s > t), [a, from] = path[i - 1], [b, to] = path[i]
  return from + ((to - from) * (t - a)) / (b - a)
}
const dir = mkdtempSync(join(tmpdir(), 'sabay-clip-'))
const browser = await chromium.launch({ channel: 'chrome' })
const page = await browser.newPage({ viewport: { width, height } })
await page.goto(process.env.URL ?? 'http://localhost:4199')
await page.frameLocator('iframe').last().getByText('Glaze the blue mugs').first().waitFor({ state: 'attached', timeout: 25000 })
await page.waitForTimeout(800)
const frames = Math.floor(path.at(-1)[0] * fps)
for (let i = 0; i < frames; i++) {
  await page.evaluate((u) => scrollTo({ top: u * innerHeight, behavior: 'instant' }), at(i / fps))
  await page.waitForTimeout(40)
  await page.screenshot({ path: join(dir, `${String(i).padStart(4, '0')}.png`) })
}
await browser.close()
const shots = readdirSync(dir).sort().map((name) => join(dir, name))
execFileSync('img2webp', ['-loop', '0', '-min_size', '-lossy', '-q', '80', '-m', '4', '-d', String(Math.round(1000 / fps)), ...shots, '-o', out], { stdio: 'ignore' })
rmSync(dir, { recursive: true })
console.log(frames, 'frames')

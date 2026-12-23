// Films the whole page as numbered frames for a video. Usage: node scripts/movie.mjs OUT
import { chromium } from '@playwright/test'
const out = process.argv[2], width = 1280, height = 800, perScreen = 26, workers = 5
const browser = await chromium.launch({ channel: 'chrome' })
const open = async () => {
  const page = await browser.newPage({ viewport: { width, height } })
  await page.goto(process.env.URL ?? 'http://localhost:4199')
  await page.frameLocator('iframe').last().getByText('Glaze the blue mugs').first().waitFor({ state: 'attached', timeout: 25000 })
  return page
}
const pages = await Promise.all(Array.from({ length: workers }, open))
const total = await pages[0].evaluate(() => (document.querySelector('.field').getBoundingClientRect().top + scrollY - innerHeight * 0.12) / innerHeight)
const frames = Math.round(total * perScreen), go = (page, i) => page.evaluate((v) => scrollTo({ top: v * innerHeight, behavior: 'instant' }), (i / frames) * total)
await Promise.all(pages.map(async (page, n) => {
  const a = Math.round((frames * n) / workers), b = Math.round((frames * (n + 1)) / workers)
  // Arrive a little early, so the light and the app are where they would be.
  for (let i = Math.max(0, a - 24); i < a; i++) { await go(page, i); await page.waitForTimeout(40) }
  if (n) await page.waitForTimeout(500)
  for (let i = a; i < b; i++) { await go(page, i); await page.waitForTimeout(16); await page.screenshot({ path: `${out}/${String(i).padStart(5, '0')}.jpg`, type: 'jpeg', quality: 90 }) }
}))
console.log(frames, 'frames')
await browser.close()

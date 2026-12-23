// Redraws public/preview.png, the picture shown when the page is linked to.
import { chromium } from '@playwright/test'
import { T } from '../src/page/timeline.ts'
const browser = await chromium.launch()
const page = await browser.newPage({ viewport: { width: 1200, height: 630 } })
await page.goto(process.env.URL ?? 'http://localhost:4199')
await page.frameLocator('iframe').last().getByText('Glaze the blue mugs').first().waitFor({ state: 'attached' })
await page.evaluate((u) => scrollTo({ top: u * innerHeight, behavior: 'instant' }), T.stack + 0.4)
await page.waitForTimeout(1500)
await page.addStyleTag({ content: '.bar{display:none}' })
await page.screenshot({ path: 'public/preview.png' })
await browser.close()

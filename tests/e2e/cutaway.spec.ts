import { expect, test, type Locator, type Page } from '@playwright/test'
import { stepAt, T } from '../../src/page/timeline.ts'

const mika = (page: Page) => page.frameLocator('iframe[title^="Mika"]')
const theo = (page: Page) => page.frameLocator('iframe[title^="Theo"]')
const count = (phone: ReturnType<typeof mika>, n: number) => expect(phone.getByRole('region', { name: 'Studio list' }).getByText(`${n} of 5 done`)).toBeAttached()

async function open(page: Page, path = '/') {
  const problems: string[] = []
  page.on('pageerror', (e) => problems.push(e.message))
  page.on('console', (m) => m.type() === 'error' && problems.push(m.text()))
  await page.goto(path)
  await expect(mika(page).getByText('Glaze the blue mugs').first()).toBeAttached({ timeout: 25_000 })
  await expect(theo(page).getByText('Glaze the blue mugs').first()).toBeAttached()
  return problems
}
/** Scrolls to a moment of the story, given in screens. */
const to = (page: Page, u: number) => page.evaluate((v) => scrollTo({ top: v * innerHeight, behavior: 'instant' }), u)
/**
 * Presses something on a phone the way a visitor does, at its place on screen. Playwright's own click first scrolls it
 * into view, which goes wrong inside a phone that stands in a 3D scene: it moves the page, and so the story.
 */
async function press(page: Page, what: Locator, how: 'mouse' | 'finger' = 'mouse') {
  await what.evaluate((e) => {
    const r = e.getBoundingClientRect()
    if (!e.closest('nav') && (r.top < 70 || r.bottom > 690)) window.scrollBy({ top: r.top - 400, behavior: 'instant' })
  })
  let at = ''
  await expect(async () => {
    const before = at
    at = JSON.stringify(await what.boundingBox())
    expect(at, 'the place to press has come to rest').toBe(before)
  }).toPass({ intervals: [50] })
  const box = JSON.parse(at)
  const x = box.x + box.width / 2, y = box.y + box.height / 2
  await (how === 'finger' ? page.touchscreen.tap(x, y) : page.mouse.click(x, y))
}
const says = (page: Page, title: string) => expect(page.getByRole('heading', { name: title, exact: true })).toBeVisible()
const TITLES = ['Mika ticks a to-do', 'One part of the screen notices', 'The tick appears before it is saved', 'Only the change is sent', 'The database asks who this is', 'Now it is saved', 'Both phones hear that something changed', 'Theo’s phone asks for a fresh copy', 'Theo sees it']

test('scrolling carries a real tick to the other phone, and back up resets it', async ({ page }) => {
  const problems = await open(page)
  await count(mika(page), 1)
  for (const [k, title] of TITLES.entries()) {
    await to(page, stepAt(k) + 0.3)
    await says(page, title)
    if (k === 0) await count(mika(page), 2)
    if (k === 3) await expect(page.locator('[data-step=request]')).toContainText('It is done now')
    if (k === 4) { await expect(page.locator('[data-step=access]')).toContainText('Allowed'); await expect(page.locator('[data-step=access]')).toContainText('Refused') }
    if (k === 5) await expect(page.locator('[data-step=write] tr[data-lit]')).toContainText('Glaze the blue mugsYes')
    // Theo has not fetched yet, so his phone must still show the old list.
    if (k === 7) { await expect(page.locator('[data-step=refetch]')).toContainText('Asking again'); await count(theo(page), 1) }
  }
  await count(theo(page), 2)
  await to(page, 0)
  await count(mika(page), 1)
  await count(theo(page), 1)
  await to(page, stepAt(8) + 0.3)
  await count(theo(page), 2)
  expect(problems).toEqual([])
})

test('pressing the to-do never moves the page', async ({ page }) => {
  await open(page)
  await to(page, T.tap + 0.3)
  const y = await page.evaluate(() => scrollY)
  await count(mika(page), 2)
  expect(await page.evaluate(() => scrollY)).toBe(y)
})

test('jumping past the story presses nothing', async ({ page }) => {
  await open(page)
  await page.evaluate(() => document.getElementById('parts')!.scrollIntoView({ behavior: 'instant' }))
  await expect(page.getByRole('heading', { name: 'Every part is open' })).toBeInViewport()
  await count(mika(page), 1)
})

test('a failed save is taken back and said out loud', async ({ page }) => {
  await open(page)
  await to(page, T.turn + 0.4)
  await says(page, 'Now try to break it')
  await page.getByRole('switch', { name: 'Make the next save fail' }).check()
  await press(page, mika(page).getByRole('checkbox', { name: 'Mark as done: Glaze the blue mugs' }))
  await expect(mika(page).getByText("Couldn't save that change")).toBeVisible()
  await expect(page.getByText('The save failed, so Mika’s phone took the change back.')).toBeVisible()
  await count(mika(page), 1)
  await expect(page.getByRole('switch', { name: 'Make the next save fail' })).not.toBeChecked()
  await press(page, theo(page).getByRole('checkbox', { name: 'Mark as done: Glaze the blue mugs' }))
  await count(mika(page), 2)
})

test('with no signal the change waits, then goes through', async ({ page }) => {
  await open(page)
  await to(page, T.turn + 0.4)
  await page.getByRole('switch', { name: 'Cut Mika’s signal' }).check()
  await press(page, mika(page).getByRole('checkbox', { name: 'Mark as done: Glaze the blue mugs' }))
  await expect(mika(page).getByText('You are offline')).toBeVisible()
  await count(mika(page), 2)
  await count(theo(page), 1)
  await page.getByRole('switch', { name: 'Cut Mika’s signal' }).uncheck()
  await count(theo(page), 2)
  await page.getByRole('button', { name: 'Start over' }).click()
  await count(theo(page), 1)
})

test('the wheel is not trapped by the phones @chrome', async ({ page }) => {
  await open(page)
  await to(page, T.turn + 0.4)
  await says(page, 'Now try to break it')
  const box = (await page.locator('iframe[title^="Mika"]').boundingBox())!
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2)
  const y = await page.evaluate(() => scrollY)
  await expect(async () => { await page.mouse.wheel(0, 900); expect(await page.evaluate(() => scrollY)).toBeGreaterThan(y + 200) }).toPass({ timeout: 12_000 })
})

test('the map sends another tick and opens the part behind a service', async ({ page }) => {
  await open(page)
  await to(page, T.end)
  await page.getByRole('button', { name: 'Tick another to-do' }).click()
  await count(theo(page), 2)
  await page.getByRole('button', { name: /^Hourly timer/ }).click()
  await expect(page.getByRole('heading', { name: 'Hourly timer' })).toBeInViewport({ timeout: 12_000 })
})

test('parts open by name, from the source, and with Back', async ({ page }) => {
  const problems = await open(page, '/#/part/ListCard')
  await expect(page.getByRole('heading', { name: 'One list', exact: true })).toBeVisible()
  await page.getByRole('combobox', { name: 'Find a part by name' }).fill('useRealtimeSync')
  await page.keyboard.press('Enter')
  await expect(page.getByRole('heading', { name: 'Listen for changes' })).toBeVisible()
  await page.getByRole('button', { name: 'Is this one of the two?' }).first().click()
  await expect(page.getByRole('region', { name: 'Source of is_member' })).toContainText('Closes a known hole')
  await page.goBack()
  await expect(page.getByRole('heading', { name: 'Listen for changes' })).toBeVisible()
  await page.getByRole('button', { name: 'Technical' }).click()
  await expect(page.getByRole('heading', { name: 'useRealtimeSync' })).toBeVisible()
  expect(problems).toEqual([])
})

test('the morning message arrives at eight, from live data', async ({ page }) => {
  await open(page)
  const at = (p: number) => page.evaluate((v) => { const r = document.getElementById('morning')!.getBoundingClientRect(); scrollTo({ top: r.top + scrollY + (r.height - innerHeight) * v, behavior: 'instant' }) }, p)
  await at(0.2)
  await expect(page.locator('.lock')).not.toHaveAttribute('data-sent')
  await at(0.95)
  await expect(page.locator('.lock')).toHaveAttribute('data-sent')
  await expect(page.locator('.push')).toContainText('4 things today')
})

test('less motion still tells the whole story', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await open(page)
  for (const k of [0, 4, 8]) { await to(page, stepAt(k) + 0.3); await says(page, TITLES[k]) }
  await count(theo(page), 2)
})

test('works on a small screen @small', async ({ page }) => {
  const problems = await open(page)
  for (const k of [0, 2, 5, 8]) { await to(page, stepAt(k) + 0.3); await says(page, TITLES[k]) }
  await count(theo(page), 2)
  await to(page, T.turn + 0.4)
  await page.getByRole('button', { name: 'Show Theo’s phone' }).tap()
  await press(page, theo(page).getByRole('checkbox', { name: 'Mark as done: Send photos to the café' }), 'finger')
  await count(mika(page), 3)
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
  expect(problems).toEqual([])
})

test('each chapter is readable once it has arrived', async ({ page }) => {
  await open(page)
  const seen = (selector: string, share: number) => page.evaluate(([q, p]) => {
    const r = document.querySelector(q as string)!.getBoundingClientRect()
    scrollTo({ top: r.top + scrollY + (r.height - innerHeight) * (p as number), behavior: 'instant' })
  }, [selector, share])
  const opacity = (selector: string) => page.locator(selector).first().evaluate((e) => { let o = 1; for (let n: Element | null = e; n; n = n.parentElement) o *= Number(getComputedStyle(n).opacity); return o })
  for (const [section, share, text] of [['.statement', 0.6, '.lights span'], ['.reading', 0.5, '.reading h2'], ['.morning', 0.4, '.before h2'], ['.morning', 0.97, '.after h2'], ['.morning', 0.97, '.push']] as const) {
    await seen(section, share)
    await expect.poll(() => opacity(text), { message: text }).toBeGreaterThan(0.95)
  }
})

test('the phone has the proportions of the real one, and the app sits inside its safe areas', async ({ page }) => {
  await open(page)
  await to(page, T.turn + 0.2)
  const size = (q: string) => page.locator(q).last().evaluate((e) => [(e as HTMLElement).offsetWidth, (e as HTMLElement).offsetHeight])
  expect(await size('.phone .screen')).toEqual([393, 852])
  expect(await size('.phone .island')).toEqual([126, 37])
  // The status bar is 59 points tall, and the tabs keep clear of the home indicator.
  expect(await size('.phone .app')).toEqual([393, 793])
  const tabs = mika(page).getByRole('navigation', { name: 'Main' }).last()
  expect(await tabs.evaluate((e) => parseFloat(getComputedStyle(e).paddingBottom))).toBe(34)
})

test('the story stays black, and the bar turns light when the white part reaches it', async ({ page }) => {
  await open(page)
  const bar = page.locator('.bar')
  const under = (selector: string) => page.locator(selector).evaluate((e) => getComputedStyle(e).backgroundColor)
  for (const u of [0, T.stack, T.turn + 0.2, T.end]) {
    await to(page, u)
    expect(await under('.stage')).toBe('rgb(0, 0, 0)')
    await expect(bar).toHaveAttribute('data-dark')
  }
  expect(await under('.morning .pin')).toBe('rgb(0, 0, 0)')
  expect(await under('.parts')).toBe('rgb(245, 245, 247)')
  const edge = (gap: number) => page.evaluate((g) => scrollTo({ top: document.querySelector('.parts')!.getBoundingClientRect().top + scrollY - g, behavior: 'instant' }), gap)
  await edge(300)
  await expect(bar).toHaveAttribute('data-dark')
  await edge(0)
  await expect(bar).not.toHaveAttribute('data-dark')
  await edge(300)
  await expect(bar).toHaveAttribute('data-dark')
  // Jumping right past the part, in both directions. The page is made longer first, so the end is well below it.
  await page.locator('.closing').evaluate((e) => { (e as HTMLElement).style.paddingBottom = '300vh' })
  await to(page, 0)
  await expect(bar).toHaveAttribute('data-dark')
  await page.waitForTimeout(500)
  await page.evaluate(() => scrollTo({ top: document.body.scrollHeight, behavior: 'instant' }))
  await expect(bar).not.toHaveAttribute('data-dark')
  expect(await under('html')).toBe('rgb(245, 245, 247)')
  await to(page, 0)
  await expect(bar).toHaveAttribute('data-dark')
  expect(await under('html')).toBe('rgb(0, 0, 0)')
})

test('the phones keep the depth of the real one at every size', async ({ page }) => {
  await open(page)
  // 7.85 mm deep for 71.5 mm across.
  const shape = (i: number) => page.locator(`.slab[data-i="${i}"]`).evaluate((slab) => {
    const [x, , z] = (slab as HTMLElement).style.transform.match(/scale3d\((.+?)\)/)![1].split(',').map(Number)
    return (z * slab.querySelector<HTMLElement>('.wall-side')!.offsetHeight) / (x * slab.querySelector<HTMLElement>('.body')!.offsetWidth)
  })
  for (const u of [0, T.stack + 0.4, T.turn + 0.2, T.end]) {
    await to(page, u)
    for (const i of [0, 8]) await expect.poll(() => shape(i), { message: `phone ${i} at ${u.toFixed(1)}` }).toBeCloseTo(7.85 / 71.5, 2)
  }
})

test('without a signal the status bar loses its bars and Wi-Fi', async ({ page }) => {
  await open(page)
  await to(page, T.turn + 0.4)
  const bar = page.locator('.slab[data-i="0"] .status')
  await expect(bar.locator('.wifi')).toBeAttached()
  await page.getByRole('switch', { name: /Cut Mika/ }).check()
  await expect(bar.locator('.wifi')).toHaveCount(0)
  await expect(bar.locator('.bars-of-signal')).toHaveAttribute('opacity', '0.25')
  await expect(page.locator('.slab[data-i="8"] .status .wifi')).toBeAttached()
})

const GLAZE = 'Mark as done: Glaze the blue mugs'
/** Mika's own to-do once it is ticked. It sits in the closed list of finished ones. */
const glazed = (page: Page) => mika(page).getByRole('checkbox', { name: 'Mark as not done: Glaze the blue mugs', includeHidden: true })
/** Waits long enough for a save that should not happen to have happened. */
const stays = async (page: Page, n: number) => { await count(mika(page), n); await count(theo(page), n); await page.waitForTimeout(2500); await count(mika(page), n); await count(theo(page), n) }

test('an address that cannot be read still opens the page', async ({ page }) => {
  const problems = await open(page, '/#/part/%')
  await expect(page.getByRole('heading', { name: 'One to-do', exact: true })).toBeAttached()
  expect(problems).toEqual([])
})

test('starting over drops a change that was waiting for a signal', async ({ page }) => {
  await open(page)
  await to(page, T.turn + 0.4)
  await page.getByRole('switch', { name: 'Cut Mika’s signal' }).check()
  await press(page, mika(page).getByRole('checkbox', { name: GLAZE }))
  await count(mika(page), 2)
  await page.getByRole('button', { name: 'Start over' }).click()
  await expect(mika(page).getByText('You are offline')).toBeHidden()
  await stays(page, 1)
})

test('starting over waits for a save that is on its way', async ({ page }) => {
  await open(page)
  await to(page, T.turn + 0.4)
  await press(page, mika(page).getByRole('checkbox', { name: GLAZE }))
  await page.getByRole('button', { name: 'Start over' }).click()
  await stays(page, 1)
})

test('a replay starts from the first screen, whatever the phones were left showing', async ({ page }) => {
  await open(page)
  // The first time round the chapter is jumped to, the second time the story has been played.
  for (const round of [1, 2]) {
    await to(page, T.turn + 0.4)
    await says(page, 'Now try to break it')
    await press(page, mika(page).getByRole('button', { name: 'Orders', exact: true }))
    await press(page, mika(page).getByRole('button', { name: 'Theo', exact: true }))
    await press(page, mika(page).getByRole('button', { name: 'Add task' }).first())
    await expect(mika(page).getByRole('dialog')).toBeVisible()
    await press(page, theo(page).getByRole('navigation', { name: 'Main' }).last().getByRole('link', { name: 'Calendar' }))
    await to(page, 0)
    await expect(mika(page).getByRole('dialog')).toHaveCount(0)
    await expect(mika(page).getByRole('button', { name: 'Mika', exact: true })).toHaveAttribute('aria-pressed', 'true')
    for (let k = 0; k <= 8; k++) { await to(page, stepAt(k) + 0.3); await says(page, TITLES[k]) }
    await expect(glazed(page), `round ${round}`).toBeAttached()
    await count(theo(page), 2)
  }
})

test('coming back to the window does not undo the save being held', async ({ page }) => {
  await open(page)
  await to(page, stepAt(2) + 0.3)
  await count(mika(page), 2)
  // As if the visitor had been away for a minute, which is longer than the app trusts its copy.
  await mika(page).locator('body').evaluate(() => { const now = Date.now; Date.now = () => now() + 60_000; window.dispatchEvent(new Event('visibilitychange')) })
  await page.waitForTimeout(1000)
  await count(mika(page), 2)
  await count(theo(page), 1)
})

test('with everything ticked off, the story puts the week back by itself', async ({ page }) => {
  await open(page)
  await to(page, T.turn + 0.4)
  const left = mika(page).locator('section[aria-label$=" list"] [role=checkbox][aria-checked=false]')
  for (let n = await left.count(); n > 0; n--) { await press(page, left.first()); await expect(left).toHaveCount(n - 1) }
  await to(page, T.tap + 0.3)
  await count(mika(page), 2)
  await expect(glazed(page)).toBeAttached()
  await expect(page.getByText('Press Start over')).toHaveCount(0)
})

test('phones seen from the side show their sides', async ({ page }) => {
  await open(page)
  const sides = (i: number) => page.locator(`.slab[data-i="${i}"] .wall-side`).first().evaluate((e) => getComputedStyle(e).visibility)
  await to(page, T.end)
  await expect.poll(() => sides(0)).toBe('visible')
  await expect.poll(() => sides(8)).toBe('visible')
})

test('a message on the phone keeps clear of the tabs', async ({ page }) => {
  await open(page)
  await to(page, T.turn + 0.4)
  await page.getByRole('switch', { name: 'Make the next save fail' }).check()
  await press(page, mika(page).getByRole('checkbox', { name: GLAZE }))
  const toast = mika(page).getByText("Couldn't save that change")
  await expect(toast).toBeVisible()
  const bottom = await toast.evaluate((e) => e.getBoundingClientRect().bottom)
  const tabs = await mika(page).getByRole('navigation', { name: 'Main' }).last().evaluate((e) => e.getBoundingClientRect().top)
  expect(tabs - bottom).toBeGreaterThanOrEqual(12)
})

test('Back to the plain address closes the part that was opened', async ({ page }) => {
  await open(page)
  const heading = page.locator('.about h3')
  await expect(heading).toHaveText('One to-do')
  await page.getByRole('group', { name: 'Good places to start' }).getByRole('button').nth(5).click()
  await expect(heading).not.toHaveText('One to-do')
  await page.goBack()
  await expect(heading).toHaveText('One to-do')
})

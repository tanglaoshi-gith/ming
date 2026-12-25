import { test, expect, type Page } from '@playwright/test'
const click = (p: Page, name: string) => p.getByRole('button', { name, exact: true }).last().click()
const errors = new WeakMap<Page, string[]>()
test.beforeEach(async ({ page }) => {
  errors.set(page, [])
  page.on('pageerror', (e) => errors.get(page)!.push(e.message))
  await page.goto('./')
  await expect(page.getByText('Daily practice', { exact: true })).toBeVisible()
})
test.afterEach(async ({ page }) => expect(errors.get(page)).toEqual([]))
test('responsive tabs, themes, placement', async ({ page }) => {
  for (const width of [320, 390, 768, 1024, 1360]) {
    await page.setViewportSize({ width, height: 820 })
    for (const name of ['Learn', 'Practice', 'Progress', 'Library', 'Today']) {
      await click(page, name)
      await expect(page.getByRole('heading', { name, exact: true })).toBeVisible()
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width)
    }
  }
  await page.emulateMedia({ colorScheme: 'dark' })
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark')
  await page.getByText('Find your level').click()
  await click(page, 'Start level check')
  for (let i = 0; i < 12; i++) {
    await page.locator('.options button').first().click()
    await click(page, 'Continue')
  }
  await page.getByLabel('Starting lesson', { exact: true }).selectOption('10')
  await click(page, 'Use this starting point')
  await expect(page.getByText('A day at home')).toBeVisible()
})
test('offline start, session resume, dictionary and writing assets', async ({ page, context }) => {
  await click(page, 'Settings')
  await expect(page.getByText(/Ready offline/)).toBeVisible({ timeout: 15000 })
  await click(page, 'Close')
  await click(page, 'Start session')
  await click(page, 'Show answer')
  await click(page, 'Good')
  await expect(page.getByText(/^2 \/ /)).toBeVisible()
  await context.setOffline(true)
  await page.reload()
  await expect(page.locator('.shortcut .object')).toHaveCount(4)
  // Verify that the displayed layout, including its responsive artwork, survives disconnection.
  const expectedArt = page.viewportSize()!.width <= 670 ? 'alpine' : 'summit'
  for (const [selector, name] of [
    ['.scenery', expectedArt],
    ['.object', 'modes'],
  ]) {
    const url = await page
      .locator(selector)
      .first()
      .evaluate((el) => getComputedStyle(el).backgroundImage.match(/url\(["']?([^)"']+)/)?.[1])
    expect(url).toContain(name)
    await page.evaluate(async (src) => {
      const image = new Image()
      image.src = src!
      await image.decode()
    }, url)
  }
  await click(page, 'Resume session')
  await expect(page.getByText(/^2 \/ /)).toBeVisible()
  await click(page, 'Close')
  await click(page, 'Library')
  await page.getByLabel('Search dictionary').fill('海豚')
  await expect(page.getByText('海豚', { exact: true })).toBeVisible()
  await page.getByText('海豚', { exact: true }).click()
  await click(page, 'Save')
  await click(page, 'Close')
  await click(page, 'Lists')
  await expect(page.getByText('海豚', { exact: true })).toBeVisible()
  await click(page, 'Today')
  await click(page, 'Writing')
  await page.getByLabel('Characters to practise').fill('一')
  await page.getByText(/Practise 1 character/).click()
  await expect(page.locator('.writing svg')).toBeVisible()
  await expect(page.getByText(/1 stroke/)).toBeVisible()
  const rect = (await page.locator('.writing').boundingBox())!
  await page.mouse.move(rect.x + 35, rect.y + 130)
  await page.mouse.down()
  await page.mouse.move(rect.x + 223, rect.y + 130, { steps: 10 })
  await page.mouse.up()
  await expect(page.getByText(/Character complete/)).toBeVisible()
  await click(page, 'Continue')
  await expect(page.getByText('Session complete')).toBeVisible()
})
test('complete short daily plan, save and restore history', async ({ page }) => {
  await click(page, 'Settings')
  await page.getByLabel('Daily goal').selectOption('5')
  await click(page, 'Close')
  await click(page, 'Start session')
  for (let i = 0; i < 30; i++) {
    const dialog = page.locator('dialog').last()
    const b = dialog
      .getByRole('button', {
        name: /^(Good|Show answer|I’m not sure|Got it|Skip for now|Continue|Back to Today)$/,
      })
      .first()
    await b.waitFor()
    const label = await b.innerText()
    await b.click()
    if (label === 'Back to Today') break
  }
  await expect(page.locator('dialog')).toHaveCount(0)
  await click(page, 'Settings')
  const saved = page.waitForEvent('download')
  await click(page, 'Export backup')
  const f = await (await saved).path()
  await page.getByLabel('Daily goal').selectOption('30')
  page.once('dialog', (d) => d.accept())
  await page.locator('input[type=file]').setInputFiles(f)
  await expect(page.locator('dialog')).toHaveCount(0)
  await click(page, 'Settings')
  await expect(page.getByLabel('Daily goal')).toHaveValue('5')
})
test('lessons, stories, dialogue and custom cards', async ({ page }) => {
  await click(page, 'Learn')
  await page.getByText('First introductions').click()
  await click(page, 'Practise grammar')
  await page.locator('.options button').first().click()
  await click(page, 'Continue')
  await click(page, 'Close')
  await click(page, 'Close')
  await click(page, 'Stories')
  await page.getByText('An early start').click()
  await page.locator('.reading button').first().click()
  await click(page, 'Save')
  await click(page, 'Close')
  await click(page, 'Seven')
  await click(page, 'Continue')
  await click(page, 'Back to Today')
  await click(page, 'Learn')
  await click(page, 'Dialogues')
  await page.getByText('Meeting a classmate').click()
  await page.locator('.choice').first().click()
  await click(page, 'Try another reply')
  await page.locator('.choice').last().click()
  await click(page, 'Finish dialogue')
  await click(page, 'Library')
  await click(page, 'Add word')
  await page.getByLabel('Chinese', { exact: true }).fill('海豚')
  await page.getByLabel('Pinyin', { exact: true }).fill('hǎi tún')
  await page.getByLabel('English', { exact: true }).fill('dolphin')
  await click(page, 'Save card')
  await click(page, 'My words')
  await expect(page.getByText('dolphin')).toBeVisible()
})

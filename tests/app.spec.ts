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
      await expect(
        page.getByRole('heading', { name: name === 'Today' ? 'Daily practice' : name, exact: true }),
      ).toBeVisible()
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
test('text navigation, practice labels and optional help', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  const tabs = ['Today', 'Learn', 'Practice', 'Library', 'Progress']
  await expect(page.getByRole('navigation').getByRole('button')).toHaveText(tabs)
  await expect(
    page.getByRole('button', { name: 'Start session', exact: true }),
  ).toHaveAccessibleDescription('15 min')
  await click(page, 'Settings')
  const help = page.locator('details').filter({ hasText: 'Audio help' })
  await expect(help.locator('p')).toBeHidden()
  await help.locator('summary').click()
  await expect(help.locator('p')).toBeVisible()
  await click(page, 'Close')
  await click(page, 'Practice')
  const quick = page.getByRole('group', { name: 'Practice' })
  await expect(quick.locator('.activity-label')).toHaveText([
    'Flashcards',
    'Listening',
    'Speaking',
    'Writing',
  ])
  await expect(quick.locator('.practice-glyph')).toHaveText(['闪卡', '听力', '口语', '书写'])
  await expect(quick.getByRole('button', { name: 'Speaking' })).toHaveAccessibleDescription('口语')
  for (const mode of ['Listening', 'Speaking', 'Flashcards']) {
    await click(page, mode)
    await expect(page.getByRole('dialog', { name: mode })).toBeVisible()
    await click(page, 'Close')
  }
})
test('offline start, session resume, dictionary and writing assets', async ({ page, context }) => {
  await click(page, 'Settings')
  await expect(page.getByRole('status')).toHaveText('Ready offline', { timeout: 15000 })
  await click(page, 'Close')
  await click(page, 'Start session')
  await click(page, 'Show answer')
  await click(page, 'Good')
  await expect(page.getByRole('dialog').getByText(/^2 \/ /)).toBeVisible()
  await context.setOffline(true)
  await page.reload()
  await expect(page.locator('.shortcut')).toHaveText(['Flashcards', 'Listening', 'Speaking', 'Writing'])
  for (const name of ['Flashcards', 'Listening', 'Speaking', 'Writing']) {
    await expect(page.getByRole('button', { name, exact: true })).toBeVisible()
  }
  // Decode the responsive cover and secondary artwork with the network disabled.
  const art = await page.locator('main img').evaluateAll(async (images) =>
    Promise.all(
      images.map(async (img) => {
        const photo = img as HTMLImageElement
        await photo.decode()
        return photo.currentSrc
      }),
    ),
  )
  expect(art).toHaveLength(4)
  expect(art[0]).toMatch(page.viewportSize()!.width <= 670 ? /river-phone-/ : /river-(?!phone)/)
  const fonts = await page.evaluate(async () =>
    Promise.all([
      document.fonts.load('400 50px "Newsreader Variable"', 'Daily practice'),
      document.fonts.load('480 60px "Ming Serif SC"', '你好'),
    ]).then((groups) => groups.map((group) => group.length)),
  )
  expect(fonts.every((count) => count > 0)).toBe(true)
  await expect(
    page.getByRole('button', { name: 'Resume session', exact: true }),
  ).toHaveAccessibleDescription(/^2 \/ /)
  await click(page, 'Resume session')
  await expect(page.getByRole('dialog').getByText(/^2 \/ /)).toBeVisible()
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
test('featured stories, dialogues, word collections and progress', async ({ page }) => {
  const two = page.getByRole('button', { name: 'Feature 2, Two cups' })
  await two.click()
  await expect(page.getByRole('heading', { name: 'Two cups' })).toBeVisible()
  await click(page, 'Read story')
  await expect(page.getByRole('dialog', { name: 'Two cups' }).locator('.reading')).toBeVisible()
  await click(page, 'Close')
  await two.press('ArrowRight')
  await click(page, 'Start dialogue')
  await expect(page.getByRole('dialog', { name: 'Rainy morning' })).toBeVisible()
  await click(page, 'Close')
  await click(page, 'Feature 1, Daily practice')
  await expect(page.getByRole('button', { name: 'Start session' })).toBeVisible()
  await click(page, 'Library')
  await click(page, 'Travel')
  await expect(page.locator('.lexicon .row').first()).toBeVisible()
  await expect(page.getByText('你好', { exact: true })).toHaveCount(0)
  await page.getByLabel('Search dictionary').fill('你好')
  await expect(page.getByText('你好', { exact: true })).toBeVisible()
  await page.getByLabel('Search dictionary').clear()
  await expect(page.getByRole('button', { name: 'Travel', pressed: true })).toBeInViewport({
    ratio: 0.99,
  })
  await click(page, 'Progress')
  const calendar = page.locator('.calendar button')
  await expect(calendar).toHaveCount(28)
  await calendar.first().click()
  await expect(calendar.first()).toHaveAttribute('aria-pressed', 'true')
  await expect(calendar.last()).toHaveAttribute('aria-pressed', 'false')
})
test('playback feedback follows the active voice, including interruption', async ({ page }) => {
  // No local voice or microphone is required by the test environment.
  await page.evaluate(() => {
    class Voice extends EventTarget {
      getVoices() {
        return [{ localService: true, lang: 'zh-CN' }]
      }
      cancel() {}
      speak(u: SpeechSynthesisUtterance) {
        u.onstart?.call(u, new Event('start') as SpeechSynthesisEvent)
        window.addEventListener(
          'finish-test-audio',
          () => u.onend?.call(u, new Event('end') as SpeechSynthesisEvent),
          { once: true },
        )
      }
    }
    Object.defineProperty(window, 'speechSynthesis', { value: new Voice() })
    Object.defineProperty(window, 'SpeechSynthesisUtterance', { value: class {} })
  })
  await click(page, 'Start session')
  const normal = page.getByRole('dialog').getByRole('button', { name: 'Play pronunciation' })
  const slow = page.getByRole('dialog').getByRole('button', { name: 'Play slowly' })
  await normal.click()
  await expect(normal).toHaveAttribute('data-playing', 'true')
  await slow.click()
  await expect(normal).not.toHaveAttribute('data-playing')
  await expect(slow).toHaveAttribute('data-playing', 'true')
  await page.evaluate(() => window.dispatchEvent(new Event('finish-test-audio')))
  await expect(slow).not.toHaveAttribute('data-playing')
})
test('complete short daily plan, save and restore history', async ({ page }) => {
  await click(page, 'Settings')
  await page.getByRole('combobox', { name: 'Daily goal', exact: true }).selectOption('5')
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
    const position = dialog.getByRole('progressbar', { name: 'Session position' })
    const advances = ['Good', 'Got it', 'Skip for now', 'Continue'].includes(label)
    const current = advances ? await position.getAttribute('value') : null
    await b.click()
    if (label === 'Back to Today') break
    // Wait for the saved answer to advance the question before choosing another action.
    if (current) await expect(dialog.locator('progress[value="' + current + '"]')).toHaveCount(0)
  }
  await expect(page.locator('dialog')).toHaveCount(0)
  await click(page, 'Settings')
  const saved = page.waitForEvent('download')
  await click(page, 'Export backup')
  const f = await (await saved).path()
  await page.getByRole('combobox', { name: 'Daily goal', exact: true }).selectOption('30')
  page.once('dialog', (d) => d.accept())
  await page.locator('input[type=file]').setInputFiles(f)
  await expect(page.locator('dialog')).toHaveCount(0)
  await click(page, 'Settings')
  await expect(page.getByRole('combobox', { name: 'Daily goal', exact: true })).toHaveValue('5')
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

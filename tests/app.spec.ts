import { test, expect, type Page } from '@playwright/test'
const click = (p: Page, name: string) => p.getByRole('button', { name, exact: true }).last().click()
const errors = new WeakMap<Page, string[]>()
test.beforeEach(async ({ page }) => {
  errors.set(page, [])
  page.on('pageerror', (e) => errors.get(page)!.push(e.message))
  await page.goto('./')
  await expect(page.getByRole('button', { name: 'Start first lesson' })).toBeVisible()
})
test.afterEach(async ({ page }) => expect(errors.get(page)).toEqual([]))
test('responsive tabs, themes, placement', async ({ page }) => {
  for (const width of [320, 375, 390, 430, 768, 1024, 1366, 1920]) {
    await page.setViewportSize({ width, height: 820 })
    for (const name of ['Learn', 'Practice', 'Progress', 'Library', 'Today']) {
      await click(page, name)
      await expect(
        page.getByRole('heading', {
          name: name === 'Today' ? 'First introductions' : name,
          exact: true,
        }),
      ).toBeVisible()
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width)
    }
  }
  await page.emulateMedia({ colorScheme: 'dark' })
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark')
  await click(page, 'Level check')
  await click(page, 'Start level check')
  for (let i = 0; i < 12; i++) {
    await expect(page.getByRole('progressbar', { name: 'Session position' })).toHaveAttribute(
      'value',
      String(i + 1),
    )
    await page.locator('.options button:enabled, .listening-gate').first().waitFor()
    if (await page.locator('.listening-gate').count()) await click(page, 'Switch to reading')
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
    await expect(page.getByRole('main', { name: mode })).toBeVisible()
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
  await expect(page.getByRole('main').getByText(/^2 \/ /)).toBeVisible()
  await context.setOffline(true)
  await page.reload()
  await expect(page.getByRole('main').getByText(/^2 \/ /)).toBeVisible()
  await click(page, 'Close')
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
  await expect(page.getByRole('main').getByText(/^2 \/ /)).toBeVisible()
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
  await expect(page.getByRole('main', { name: 'Two cups' }).locator('.reading')).toBeVisible()
  await click(page, 'Close')
  await two.press('ArrowRight')
  await click(page, 'Start dialogue')
  await expect(page.getByRole('main', { name: 'Rainy morning' })).toBeVisible()
  await click(page, 'Close')
  await click(page, 'Feature 1, First introductions')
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
  const normal = page.getByRole('main').getByRole('button', { name: /Play pronunciation/ })
  const slow = page.getByRole('main').getByRole('button', { name: 'Play slowly' })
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
    const dialog = page.locator('main.study-page')
    const b = dialog
      .getByRole('button', {
        name: /^(Good|Show answer|Switch to reading|I’m not sure|Got it|Skip for now|Continue|Back to Today)$/,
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
  await expect(page.locator('main.study-page')).toHaveCount(0)
  await click(page, 'Settings')
  const saved = page.waitForEvent('download')
  await click(page, 'Export backup')
  const f = await (await saved).path()
  await page.getByRole('combobox', { name: 'Daily goal', exact: true }).selectOption('30')
  let preview = ''
  page.once('dialog', (d) => {
    preview = d.message()
    return d.accept()
  })
  await page.locator('input[type=file]').setInputFiles(f)
  await expect(page.locator('dialog')).toHaveCount(0)
  await click(page, 'Settings')
  await expect(page.getByRole('combobox', { name: 'Daily goal', exact: true })).toHaveValue('5')
  expect(preview).toContain('Daily goal · 5 minutes')
  await expect(page.getByText(/Last export/)).toBeVisible()
  page.once('dialog', (d) => d.accept())
  await click(page, 'Recover previous data')
  await expect(page.locator('dialog')).toHaveCount(0)
  await click(page, 'Settings')
  await expect(page.getByRole('combobox', { name: 'Daily goal', exact: true })).toHaveValue('30')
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
test('first lesson, correction, application, retry, return to lesson', async ({ page }) => {
  await click(page, 'Start first lesson')
  await expect(page).toHaveURL(/#\/learn\/lesson\/1$/)
  await expect(page.locator('.pattern')).toContainText('你叫什么名字？')
  await click(page, 'Practise grammar')
  await click(page, '很')
  await expect(page.getByRole('status')).toContainText('很 means “very”')
  await click(page, 'Continue')
  await click(page, '你叫什么名字？')
  await click(page, 'Continue')
  await expect(page.getByText('My name is Xiaolin.')).toBeVisible()
  for (const word of ['我', '叫', '小林'])
    await page.locator('.exercise-order .chips').getByRole('button', { name: word, exact: true }).click()
  await click(page, 'Check answer')
  await click(page, 'Continue')
  await expect(page.locator('.results')).toContainText('2 of 3 correct')
  await click(page, 'Retry missed question')
  await click(page, '什么')
  await click(page, 'Continue')
  await expect(page.locator('.results')).toContainText('Original result · 2 / 3')
  await expect(page.locator('.results')).toContainText('1 of 1 correct')
  await click(page, 'Continue lesson')
  await expect(page).toHaveURL(/#\/learn\/lesson\/1$/)
  await page.goto('./#/practice/mistakes')
  await expect(page.getByText('No mistakes to review.')).toBeVisible()
})
test('silent audio, reading fallback, working voice and graded accuracy', async ({ page }) => {
  await page.evaluate(() => {
    let available = false
    class Speech extends EventTarget {
      getVoices() {
        return available ? [{ localService: true, lang: 'zh-CN' }] : []
      }
      speak(u: SpeechSynthesisUtterance) {
        u.onstart?.call(u, new Event('start') as SpeechSynthesisEvent)
        window.addEventListener(
          'audio-end',
          () => u.onend?.call(u, new Event('end') as SpeechSynthesisEvent),
          { once: true },
        )
        window.addEventListener(
          'audio-error',
          () => u.onerror?.call(u, new Event('error') as SpeechSynthesisErrorEvent),
          { once: true },
        )
      }
      cancel() {}
    }
    const synth = new Speech()
    Object.defineProperty(window, 'speechSynthesis', { value: synth })
    Object.defineProperty(window, 'SpeechSynthesisUtterance', { value: class {} })
    window.addEventListener('add-voice', () => {
      available = true
      synth.dispatchEvent(new Event('voiceschanged'))
    })
  })
  await click(page, 'Listening')
  await expect(page).toHaveURL(/#\/practice\/listening$/)
  await expect(page.locator('.options')).toHaveCount(0)
  await click(page, 'Retry audio')
  await expect(page.locator('.options')).toHaveCount(0)
  await click(page, 'Switch to reading')
  await page.locator('.options button').first().click()
  await click(page, 'Continue')
  await expect(page.locator('.session-position')).toContainText('2 / 10')
  await click(page, 'Use audio')
  await page.evaluate(() => window.dispatchEvent(new Event('add-voice')))
  await click(page, 'Play recording')
  await expect(page.locator('.options')).toHaveCount(0)
  await page.evaluate(() => window.dispatchEvent(new Event('audio-error')))
  await expect(page.locator('.options')).toHaveCount(0)
  await click(page, 'Retry audio')
  await page.evaluate(() => window.dispatchEvent(new Event('audio-end')))
  await page.locator('.options button').first().click()
  await click(page, 'Continue')
  await expect(page.locator('.session-position')).toContainText('3 / 10')
  await click(page, 'Close')
  await click(page, 'Progress')
  for (const name of ['Recognition', 'Listening'])
    await expect(page.getByRole('progressbar', { name, exact: true })).toHaveAttribute('max', '1')
})
test('bookmarkable routes, filters, Back and Forward', async ({ page }) => {
  await click(page, 'Practice')
  await page.reload()
  await expect(page.getByRole('heading', { name: 'Practice', exact: true })).toBeVisible()
  await click(page, 'Library')
  const search = page.getByLabel('Search dictionary')
  await search.fill('ni3 hao3')
  await page.locator('.lexicon').getByText('你好', { exact: true }).click()
  await expect(page).toHaveURL(/#\/library\/word\//)
  await page.goBack()
  await expect(search).toHaveValue('ni3 hao3')
  await page.goForward()
  await expect(page.getByRole('dialog', { name: 'Word details' })).toBeVisible()
  await page.reload()
  await expect(page.locator('.phrase .han')).toHaveText('你好')
  await page.goto('./#/learn/lesson/3')
  await expect(page.locator('.lesson-body')).toContainText('People around you')
  await page.goto('./#/practice/listening')
  await expect(page.locator('.listening-gate')).toBeVisible()
  await page.goto('./#/library/word/' + encodeURIComponent('海豚'))
  await expect(page.getByRole('dialog')).toContainText('dolphin')
})
test('keyboard rating and undo, another drill preserves daily position', async ({ page }) => {
  await click(page, 'Start session')
  await page.locator('.exercise-flash').waitFor()
  await page.keyboard.press('Space')
  await expect(page.getByRole('button', { name: 'Good', exact: true })).toHaveAccessibleDescription(
    /\d+ (min|hr|day|days)/,
  )
  await page.keyboard.press('3')
  await expect(page.locator('.session-position')).toContainText('2 / ')
  await page.keyboard.press('u')
  await expect(page.locator('.session-position')).toContainText('1 / ')
  await click(page, 'Show answer')
  await click(page, 'Again')
  await expect(page.locator('.session-position')).toContainText('2 / ')
  await click(page, 'Close')
  await click(page, 'Learn')
  await page.getByText('First introductions', { exact: true }).click()
  await click(page, 'Practise grammar')
  await click(page, '什么')
  await click(page, 'Continue')
  await expect(page.locator('.session-position')).toContainText('2 / 3')
  await click(page, 'Close')
  await click(page, 'Close')
  await click(page, 'Today')
  await page.reload()
  await click(page, 'Resume session')
  await expect(page.locator('.session-position')).toContainText('2 / 31')
})
test('plan duration and stroke-count alternative work without drawing', async ({ page }) => {
  await click(page, 'Adjust plan · 15 min')
  await click(page, '5')
  await page.getByLabel('Practice focus').selectOption('speaking')
  await expect(page.locator('.plan-summary')).toContainText('3 new words')
  await click(page, 'Start session')
  await expect(page.locator('.session-position')).toContainText('1 / 14')
  await click(page, 'Close')
  await click(page, 'Close')
  await click(page, 'Writing')
  await page.getByLabel('Characters to practise').fill('明')
  await page.getByText(/Practise 1 character/).click()
  await click(page, 'Count strokes instead')
  await click(page, '8')
  await expect(page.getByText('Correct', { exact: true })).toBeVisible()
  await click(page, 'Continue')
  await click(page, 'Back to Today')
  await click(page, 'Progress')
  await expect(page.getByRole('progressbar', { name: 'Stroke count' })).toHaveAttribute('value', '1')
  await expect(page.getByRole('progressbar', { name: 'Writing' })).toHaveCount(0)
})
test('extra-large Chinese, word notes and saved story vocabulary', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 710 })
  await click(page, 'Settings')
  await page.getByLabel('Character size').selectOption('largest')
  await click(page, 'Close')
  await click(page, 'Feature 2, Two cups')
  await click(page, 'Read story')
  await page.locator('.reading button').first().click()
  await click(page, 'Save')
  await page.getByLabel('Personal note').fill('My first reading')
  await click(page, 'Close')
  await page.locator('.reading button').first().click()
  await expect(page.getByLabel('Personal note')).toHaveValue('My first reading')
  await click(page, 'Close')
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320)
  await click(page, 'Dad')
  await click(page, 'Continue')
  await click(page, 'Practise saved words · 1')
  await expect(page.locator('.han')).toHaveText('爸爸')
})

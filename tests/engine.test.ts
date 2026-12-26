import 'fake-indexeddb/auto'
import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  asReading,
  grammarRun,
  lessonPrompt,
  missedRun,
  interval,
  scheduledCard,
  correctPinyin,
  dailyPlan,
  due,
  fresh,
  goals,
  lessonRun,
  lessons,
  nextLesson,
  placement,
  score,
  words,
  stories,
  dialogues,
  numbered,
  wordFor,
  placementLevel,
} from '../src/model'
import {
  replaceProfile,
  recoveryPoint,
  exportCSV,
  initialize,
  parseCSV,
  restore,
  save,
  getState,
} from '../src/store'
import { lookup } from '../src/Library'
import { readFileSync } from 'node:fs'

test('all courses and annotations resolve to words', () => {
  const s = fresh()
  assert.equal(lessons.length, 60)
  assert.equal(new Set(words.map((w) => w.z)).size, 1020)
  for (const line of [...stories, ...dialogues.flatMap((d) => d.lines)]) {
    assert.equal(line.tokens.join(''), line.z)
    for (const z of line.tokens) if (/\p{Script=Han}/u.test(z)) assert(wordFor(s, z).en, z)
  }
  for (let n = 0; n < lessons.length; n++) {
    s.start = n
    assert.equal(nextLesson(s), n)
    assert(lessonRun(s, n).tasks.length >= 20)
    for (const goal of goals) {
      s.goal = goal
      const plan = dailyPlan(s)
      for (const kind of ['write', 'read', 'listen', 'speak', 'flash', 'blank'])
        assert(
          plan.tasks.some((t) => t.kind === kind),
          kind,
        )
      assert.doesNotThrow(() => restore(JSON.stringify({ ...s, daily: plan })))
    }
  }
})
test('FSRS separates tracks, prioritizes due cards and respects known words', () => {
  const t = { kind: 'flash', z: '你好' } as const
  const now = new Date('2026-01-02T03:04:05Z')
  let s = score(fresh(), t, 1, false, now)
  assert.equal(Object.keys(s.mistakes).length, 1)
  s = score(s, { ...t, reverse: true }, 3, false, now)
  s = score(s, { kind: 'write', z: '好' }, 3, false, now)
  assert.equal(Object.keys(s.cards).length, 3)
  assert.equal(due(s, +now).length, 0)
  assert.equal(due(s, +now + 86400000).length, 3)
  assert.equal(dailyPlan(s).tasks[0].z, '你好')
  s = score(s, t, 3, false, new Date(+now + 86400000))
  assert.equal(Object.keys(s.mistakes).length, 0)
  s.known.push('你好')
  assert(!due(s, Infinity).some((x) => x.z === '你好'))
  assert.deepEqual(restore(JSON.stringify(s)), s)
})
test('placement and daily resume', () => {
  assert.equal(placement().tasks.length, 12)
  assert.equal(placementLevel(12), 50)
  assert.equal(placementLevel(1), 0)
  const s = fresh()
  s.daily = dailyPlan(s)
  s.daily.index = 5
  assert.equal(dailyPlan(s).index, 5)
  s.daily.daily = '2023-01-01'
  assert.equal(dailyPlan(s).index, 0)
  s.known = lessons[0].ids
  assert.equal(nextLesson(s), 1)
})
test('pinyin search, marked vowels and numbered input', () => {
  assert.equal(numbered('nǚ ér'), 'nv3er2')
  assert(correctPinyin('Ni3hao3', 'nǐ hǎo'))
  assert(correctPinyin('nu:3', 'nǚ'))
  assert(!correctPinyin('ni2 hao4', 'nǐ hǎo'))
  const dict = JSON.parse(readFileSync('public/data/cedict.json', 'utf8'))
  for (const q of ['你好', 'nǐ hǎo', 'nǐhǎo', 'ni3hao3', 'ni3 hao3', 'hello', 'nihao'])
    assert.equal(lookup(q, [], dict, 10)[0].z, '你好', q)
  assert(lookup('panda', [], dict, 10).some((w) => w.z === '熊猫'))
  assert(lookup('電腦', [], dict, 10).some((w) => w.z === '电脑'))
})
test('CSV round trip, backup validation and IndexedDB persistence', async () => {
  const row = { z: '小雨', p: 'xiǎo yǔ', en: 'light rain, drizzle' }
  const s = fresh()
  s.custom = [row]
  const csv = exportCSV([row, row])
  assert.deepEqual(parseCSV(csv, []), [row])
  assert.deepEqual(parseCSV(csv, s.custom), [])
  assert.throws(() => parseCSV('no,gloss', []))
  assert.throws(() => restore('{}'))
  assert.throws(() => restore(JSON.stringify({ ...s, start: 999 })))
  await initialize()
  await save(s)
  await initialize()
  assert.deepEqual(getState(), s)
})
test('silent questions are never graded, and reading and confidence stay separate', () => {
  let s = fresh()
  for (const kind of ['listen', 'dictate', 'tones'] as const) {
    const t = { kind, z: '你好' }
    assert.equal(score(s, t, 1), s)
    s = score(s, asReading(t), 3)
  }
  assert.equal(s.assessed?.Listening, undefined)
  assert.equal(s.assessed?.Tones, undefined)
  assert.equal(s.assessed?.Recognition.total, 2)
  assert.equal(s.assessed?.Pinyin.total, 1)
  s = score(s, { kind: 'listen', z: '你好' }, 1, false, new Date(), true)
  s = score(s, { kind: 'flash', z: '你好' }, 3)
  s = score(s, { kind: 'speak', z: '你好' }, 3)
  assert.deepEqual(s.assessed?.Listening, { right: 0, total: 1 })
  assert.equal(s.confidence?.Flashcards.total, 1)
  assert.equal(s.confidence?.Speaking.total, 1)
  assert.equal(Object.values(s.days)[0].assessed?.total, 4)
  assert.deepEqual(restore(JSON.stringify(s)), s)
})
test('actual intervals, plan counts, review suspension and original results', () => {
  const now = new Date('2026-01-02T03:04:05Z')
  const s = fresh()
  const t = { kind: 'flash', z: '你好' } as const
  for (const g of [1, 2, 3, 4] as const) {
    const card = scheduledCard(s, t, g, now)!
    const after = score(s, t, g, false, now)
    assert.equal(+card.due, +after.cards['recognition:你好'].due)
    assert.match(interval(card.due, now), /^\d+ (min|hr|day|days)$/)
    after.suspended = ['你好']
    assert.equal(due(after, Infinity).length, 0)
    assert.equal(scheduledCard(after, t, g, now), undefined)
  }
  for (const minutes of goals) {
    const { plan, tasks } = dailyPlan(s, minutes)
    assert.equal(plan!.exercises + plan!.reviews + plan!.newWords, tasks.length)
  }
  for (const [i, l] of lessons.entries()) {
    const r = grammarRun(i)
    assert.notEqual(lessonPrompt(r.tasks[2]).z, l.z)
    assert.equal(l.alternate.parts.join(''), l.alternate.z.slice(0, -1))
    const retry = missedRun({ ...r, missed: [r.tasks[0]], right: 2 })
    assert.equal(retry.sourceLesson, i)
    assert.equal(retry.tasks.length, 1)
    assert.deepEqual(retry.original, { right: 2, total: 3 })
  }
})
test('older backups replace optional fields and preserve a local recovery copy', async () => {
  await initialize()
  const original = {
    ...fresh(),
    notes: { 你好: 'test' },
    suspended: ['你'],
    assessed: { Listening: { right: 0, total: 1 } },
  }
  await save(original)
  const older = restore(JSON.stringify(fresh()))
  await replaceProfile(older)
  assert.deepEqual(getState(), older)
  assert.deepEqual(await recoveryPoint(), original)
  for (const invalid of [
    { assessed: { Listening: { right: 3, total: 1 } } },
    { suspended: 'bad' },
    { notes: { 我: 123 } },
    { daily: { ...dailyPlan(fresh()), missed: [{ kind: 'invalid' }] } },
  ]) {
    assert.throws(() => restore(JSON.stringify({ ...original, ...invalid })))
  }
})

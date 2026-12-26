import data from './generated.json'
import { createEmptyCard, fsrs, type Card, type Grade } from 'ts-fsrs'

export type Word = {
  z: string
  p: string
  en: string
  lesson?: number
  story?: number
  example?: { z: string; p: string; en: string }
}
export const { lessons, words, stories, dialogues, characters } = data
export const groupings: Record<string, string> = Object.assign(Object.create(null), data.groupings)
export const core = new Map<string, Word>(words.map((w) => [w.z, w]))
export const lexicon: Record<string, Word> = data.lexicon
export const examples: Record<string, { z: string; en: string; p: string }> = data.sentences
export const levels = [
  'Foundations',
  'Everyday Mandarin',
  'Building confidence',
  'Independent Mandarin',
  'Expressing ideas',
  'Going further',
]
export const goals = [5, 10, 15, 20, 30]
export const modes = [
  'flash',
  'meaning',
  'translate',
  'listen',
  'dictate',
  'tones',
  'speak',
  'order',
  'blank',
  'correct',
  'write',
  'strokes',
  'read',
  'pinyin',
] as const
export type Mode = (typeof modes)[number]
export type Task = {
  kind: Mode
  z: string
  n?: number
  reverse?: boolean
  variation?: boolean
  reading?: boolean
  retry?: boolean
  prompt?: RecallPrompt
  story?: number
  format?: 'sentence' | 'characters'
}
export type Run = {
  title: string
  tasks: Task[]
  index: number
  right: number
  lesson?: number
  daily?: string
  placement?: boolean
  timed?: boolean
  minutes?: number
  sourceLesson?: number
  missed?: Task[]
  ratings?: Count
  previousAnswers?: Count
  original?: Count
  originalRatings?: Count
  readingMode?: boolean
  drill?: string
  plan?: { reviews: number; newWords: number; exercises: number }
}
export type Count = { right: number; total: number }
export type RecallPrompt = 'introduce' | 'classmate' | 'third'
export type Attempts = { first: Count; retries: Count }
export type Day = Count & { seconds: number; sessions: number; assessed?: Count }
export type Profile = {
  version: 1
  goal: number
  weekGoal: number
  tones: boolean
  pinyin: boolean
  alignPinyin?: boolean
  theme: 'light' | 'dark' | 'auto'
  placement: boolean
  start: number
  completed: number[]
  read: number[]
  spoken: number[]
  saved: string[]
  known: string[]
  lists: Record<string, string[]>
  custom: Word[]
  cards: Record<string, Card>
  mistakes: Record<string, Task>
  days: Record<string, Day>
  skills: Record<string, Count>
  daily?: Run
  assessed?: Record<string, Count>
  attempts?: Record<string, Attempts>
  introduction?: { next: 'classmate' | 'third' | 'done'; date: string }
  confidence?: Record<string, Count>
  size?: 'standard' | 'large' | 'largest'
  face?: 'serif' | 'sans'
  autoSpeak?: boolean
  slow?: boolean
  english?: boolean
  suspended?: string[]
  lastExport?: string
  notes?: Record<string, string>
  recent?: string[]
  focus?: 'balanced' | 'listening' | 'vocabulary' | 'speaking'
  plan?: { date: string; minutes: number }
}
export function fresh(): Profile {
  return {
    version: 1,
    goal: 15,
    weekGoal: 5,
    tones: false,
    pinyin: true,
    theme: 'auto',
    placement: false,
    start: 0,
    completed: [],
    read: [],
    spoken: [],
    saved: [],
    known: [],
    lists: {},
    custom: [],
    cards: {},
    mistakes: {},
    days: {},
    skills: {},
  }
}
export const today = (d = new Date()) =>
  [
    d.getFullYear(),
    String(d.getMonth() + 1).padStart(2, '0'),
    String(d.getDate()).padStart(2, '0'),
  ].join('-')
export function offset(n: number, from = new Date()) {
  const d = new Date(from)
  d.setDate(d.getDate() + n)
  return today(d)
}
export const emptyDay = (): Day => ({ seconds: 0, total: 0, right: 0, sessions: 0 })
export function wordFor(s: Profile, z: string, story?: number): Word {
  const base = core.get(z) ?? s.custom.find((w) => w.z === z) ?? lexicon[z] ?? { z, p: '', en: '' }
  if (story === undefined) return base
  const senses = stories[story]?.senses as Record<string, Word> | undefined
  return senses?.[z] ? { ...base, ...senses[z] } : base
}
export const toggle = <T>(a: T[], x: T) => (a.includes(x) ? a.filter((y) => y !== x) : [...a, x])
export const add = <T>(a: T[], x: T) => (a.includes(x) ? a : [...a, x])
export function shuffle<T>(arr: T[]) {
  const a = arr.slice()
  for (let n = a.length - 1; n > 0; n--) {
    const j = Math.floor(Math.random() * (n + 1))
    ;[a[j], a[n]] = [a[n], a[j]]
  }
  return a
}
export const tone = (s: string) =>
  ['āēīōūǖ', 'áéíóúǘ', 'ǎěǐǒǔǚ', 'àèìòùǜ'].findIndex((v) =>
    [...s.toLowerCase()].some((c) => v.includes(c)),
  ) + 1 || 5
const plain = (s: string) =>
  s
    .toLowerCase()
    .replaceAll('u:', 'v')
    .replace(/[üǖǘǚǜ]/g, 'v')
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
export const normalized = (s: string) => plain(s).replace(/[\s'’.,，。!！?？-]/g, '')
export const numbered = (s: string) =>
  s
    .trim()
    .split(/[\s'’]+/)
    .map((x) => (/\d/.test(x) ? normalized(x) : normalized(x) + tone(x)))
    .join('')
export const correctPinyin = (s: string, p: string) =>
  s.toLowerCase().replaceAll(' ', '') === p.toLowerCase().replaceAll(' ', '') ||
  numbered(s).replaceAll('5', '') === numbered(p).replaceAll('5', '') ||
  (normalized(s) === normalized(p) && ![...s].some((c) => tone(c) < 5) && !/\d/.test(s))
export function streak(s: Profile) {
  let i = s.days[today()]?.total ? 0 : 1,
    n = 0
  while (s.days[offset(-i++)]?.total) n++
  return n
}
export function nextLesson(s: Profile) {
  const n = lessons.findIndex(
    (l, i) => i >= s.start && !s.completed.includes(i) && !l.ids.every((z) => s.known.includes(z)),
  )
  return n < 0 ? Math.max(s.start, s.completed.at(-1) ?? 0) : n
}
export const track = (t: Task) =>
  t.reverse || ['translate', 'dictate', 'pinyin', 'speak'].includes(t.kind)
    ? 'recall'
    : t.kind === 'write'
      ? 'writing'
      : 'recognition'
export const skill = (t: Task) =>
  t.reading
    ? 'Reading'
    : t.prompt
      ? 'Free recall'
      : {
          listen: 'Listening',
          dictate: 'Listening',
          tones: 'Tones',
          speak: 'Speaking',
          write: 'Writing',
          strokes: 'Stroke count',
          order: 'Grammar',
          correct: 'Grammar',
          blank: 'Grammar',
          read: 'Reading',
          meaning: 'Vocabulary',
          translate: 'Vocabulary',
          flash: 'Vocabulary',
          pinyin: 'Tones',
        }[t.kind]
export const taskId = (t: Task) =>
  [t.kind, t.z, t.n ?? '', t.reading ? 'reading' : t.reverse ? 'r' : ''].join(':')
export const isAudio = (t: Task) => ['listen', 'dictate', 'tones'].includes(t.kind)
export const asReading = (t: Task): Task => ({
  kind: 'meaning',
  reading: true,
  z: t.z,
  ...(t.retry ? { retry: true } : {}),
})
export const isRating = (t: Task) => t.kind === 'flash' || t.kind === 'speak'
export const count = (previous: Count | undefined, ok: boolean): Count => ({
  total: (previous?.total ?? 0) + 1,
  right: (previous?.right ?? 0) + Number(ok),
})
export const sum = (counts: Count[]) =>
  counts.reduce(({ right, total }, c) => ({ right: right + c.right, total: total + c.total }), {
    right: 0,
    total: 0,
  })
export const quantity = (n: number, unit: string) => n + ' ' + unit + (n === 1 ? '' : 's')
export const spokenTime = (seconds: number) =>
  seconds > 0 && seconds < 60 ? 'Less than a minute' : quantity(Math.floor(seconds / 60), 'minute')
export const minutesLabel = (seconds: number) =>
  seconds > 0 && seconds < 60 ? 'Under 1 min' : Math.floor(seconds / 60) + ' min'
export const encountered = (s: Profile, z: string) =>
  s.known.includes(z) || !!s.cards['recognition:' + z] || !!s.cards['recall:' + z]
export const lessonExposure = (s: Profile, n: number) => {
  const ids = lessons[n].ids
  return ids.filter((z) => encountered(s, z)).length + ' of ' + quantity(ids.length, 'word') + ' seen'
}
export const isNew = (s: Profile) =>
  !s.placement &&
  !s.start &&
  !s.completed.length &&
  !s.read.length &&
  !s.spoken.length &&
  !s.known.length &&
  !Object.values(s.days).some((d) => d.total > 0) &&
  !s.daily?.index
export const activeDaily = (s: Profile) =>
  s.daily?.daily === today() && s.daily.index < s.daily.tasks.length ? s.daily : undefined
export const chosenTime = (s: Profile) => (s.plan?.date === today() ? s.plan.minutes : s.goal)
export const available = (s: Profile, z: string) => !s.known.includes(z) && !s.suspended?.includes(z)
export function weakestSkill(s: Profile) {
  return Object.entries(s.assessed ?? {})
    .filter(([, v]) => v.total >= 5 && v.right / v.total < 0.8)
    .sort((a, b) => a[1].right / a[1].total - b[1].right / b[1].total)[0]
}
const scheduler = fsrs({ enable_fuzz: false })
export function due(s: Profile, now = Date.now()): Task[] {
  return Object.entries(s.cards)
    .filter(([, c]) => +new Date(c.due) <= now)
    .sort((a, b) => +new Date(a[1].due) - +new Date(b[1].due))
    .flatMap(([key]): Task[] => {
      const [type, ...rest] = key.split(':'),
        z = rest.join(':')
      return !available(s, z)
        ? []
        : [type === 'writing' ? { kind: 'write', z } : { kind: 'flash', z, reverse: type === 'recall' }]
    })
}
export function scheduledCard(s: Profile, t: Task, grade: Grade, now: Date) {
  if (t.n !== undefined || t.kind === 'tones' || t.kind === 'strokes' || !available(s, t.z)) return
  const key = track(t) + ':' + t.z
  return scheduler.next(s.cards[key] ?? createEmptyCard(now), now, grade).card
}
export function interval(due: Date, now: Date) {
  const min = Math.max(1, Math.round((+due - +now) / 60000))
  if (min < 60) return min + ' min'
  if (min < 1440) return Math.round(min / 60) + ' hr'
  const days = Math.round(min / 1440)
  return days + (days === 1 ? ' day' : ' days')
}
export function score(
  s: Profile,
  t: Task,
  grade: Grade,
  placement = false,
  now = new Date(),
  heard = false,
  retry = !!t.retry,
): Profile {
  // A device reporting a voice is insufficient. Only completed playback qualifies.
  if (isAudio(t) && !heard) return s
  const ok = grade > 1,
    d = today(now),
    day = s.days[d] ?? emptyDay(),
    name = skill(t)
  const stat = s.skills[name] ?? { total: 0, right: 0 }
  const mistakes = { ...s.mistakes },
    cards = { ...s.cards },
    key = track(t) + ':' + t.z
  if (ok || t.prompt) delete mistakes[taskId(t)]
  else mistakes[taskId(t)] = t
  const card = !placement && scheduledCard(s, t, grade, now)
  if (card) cards[key] = card
  const rating = isRating(t)
  const category = t.reading
    ? 'Reading'
    : t.kind === 'translate'
      ? 'Recall'
      : t.kind === 'meaning'
        ? 'Recognition'
        : t.kind === 'pinyin'
          ? 'Pinyin'
          : t.kind === 'flash'
            ? 'Flashcards'
            : name
  const bucket = rating ? 'confidence' : 'assessed'
  const results = { ...s[bucket], [category]: count(s[bucket]?.[category], ok) }
  // Only new graded responses have a known round. Leave earlier totals untouched.
  const rounds = s.attempts?.[category] ?? {
    first: { total: 0, right: 0 },
    retries: { total: 0, right: 0 },
  }
  const round = retry ? 'retries' : 'first'
  const attempts = { ...s.attempts, [category]: { ...rounds, [round]: count(rounds[round], ok) } }
  return {
    ...s,
    mistakes,
    cards,
    [bucket]: results,
    ...(!rating ? { attempts } : {}),
    ...(t.prompt ? { introduction: scheduleIntroduction(s, t.prompt, ok, now) } : {}),
    skills: { ...s.skills, [name]: { total: stat.total + 1, right: stat.right + Number(ok) } },
    days: {
      ...s.days,
      [d]: { ...day, ...count(day, ok), ...(!rating ? { assessed: count(day.assessed, ok) } : {}) },
    },
    read: t.kind === 'read' && ok ? add(s.read, t.n!) : s.read,
  }
}
export const run = (title: string, tasks: Task[], extra: Partial<Run> = {}): Run => ({
  title,
  tasks,
  index: 0,
  right: 0,
  ...extra,
})
export const lessonTask = (kind: Mode, n: number, variation = false): Task => ({
  kind,
  n,
  z: lessons[n].z,
  ...(variation ? { variation: true } : {}),
})
export function lessonPrompt(t: Task) {
  const lesson = lessons[t.n ?? 0]
  return t.variation ? { ...lesson, ...lesson.alternate } : lesson
}
export function validOrder(t: Task, answer: string) {
  const prompt = lessonPrompt(t)
  return answer === prompt.parts.join('') || (prompt.accepted as string[]).includes(answer)
}
export const grammarRun = (n: number) =>
  run(
    'Grammar practice',
    [lessonTask('blank', n), lessonTask('correct', n), lessonTask('order', n, true)],
    { sourceLesson: n },
  )
export const recallPrompts = {
  introduce: {
    ...lessons[0].alternate,
    cue: 'Introduce yourself using a name of your choice.',
    tip: 'Use 我叫 followed by your own name.',
  },
  classmate: {
    ...lessons[0],
    cue: 'Ask a classmate for their name.',
    tip: 'Address your classmate with 你.',
  },
  third: {
    cue: 'A new boy joins your class. Ask a friend what his name is.',
    z: '他叫什么名字？',
    p: 'Tā jiào shénme míngzi?',
    en: 'What’s his name?',
    tip: 'Use 他 to ask about someone else.',
  },
} as const
export function recallTask(prompt: RecallPrompt): Task {
  return { kind: 'speak', n: 0, z: recallPrompts[prompt].z, prompt }
}
export function scheduleIntroduction(
  s: Profile,
  prompt: RecallPrompt = 'introduce',
  ok = true,
  now = new Date(),
): Profile['introduction'] {
  if (prompt === 'introduce') return s.introduction ?? { next: 'classmate', date: offset(1, now) }
  if (s.introduction?.next !== prompt) return s.introduction
  if (!ok) return { next: prompt, date: offset(1, now) }
  return prompt === 'classmate'
    ? { next: 'third', date: offset(3, now) }
    : { next: 'done', date: today(now) }
}
export function gradedScore(r: Run): Count {
  return {
    total: r.tasks.length - (r.ratings?.total ?? 0) - (r.previousAnswers?.total ?? 0),
    right: r.right - (r.ratings?.right ?? 0) - (r.previousAnswers?.right ?? 0),
  }
}
export function missedRun(r: Run) {
  return run('Retry missed questions', r.missed ?? [], {
    original: r.original ?? gradedScore(r),
    originalRatings: r.original ? r.originalRatings : r.ratings,
    sourceLesson: r.sourceLesson ?? r.lesson,
  })
}
export function lessonRun(s: Profile, n: number) {
  const pool = lessons[n].ids.filter((z) => available(s, z))
  return run(
    lessons[n].title,
    [
      ...pool.map((z): Task => ({ kind: 'flash', z })),
      ...pool.slice(0, 3).map((z): Task => ({ kind: 'meaning', z })),
      ...shuffle(pool)
        .slice(0, 5)
        .map((z): Task => ({ kind: 'translate', z })),
      lessonTask('blank', n),
      lessonTask('order', n, true),
      n === 0 ? recallTask('introduce') : lessonTask('speak', n, true),
    ],
    { lesson: n },
  )
}
export function placement() {
  const tasks: Task[] = []
  for (const n of [0, 5, 10, 15, 20, 25, 30, 35, 40, 45, 50, 55]) {
    const i = tasks.length,
      kind = (['meaning', 'listen', 'blank', 'translate'] as const)[i % 4]
    tasks.push(kind === 'blank' ? lessonTask('blank', n) : { kind, z: lessons[n].ids[(i * 3 + 9) % 17] })
  }
  return run('Level check', tasks, { placement: true })
}
export const placementLevel = (correct: number) => Math.max(0, Math.min(50, (correct - 2) * 5))
export function poolFor(s: Profile) {
  const index = nextLesson(s)
  const active = Object.keys(s.cards)
    .filter((k) => !k.startsWith('writing:'))
    .map((k) => k.slice(k.indexOf(':') + 1))
  const pool = [
    ...new Set([
      ...lessons[index].ids,
      ...active,
      ...s.saved,
      ...s.custom.map((w) => w.z),
      ...s.completed.flatMap((i) => lessons[i].ids),
    ]),
  ].filter((z) => available(s, z))
  return pool.length ? pool : lessons[index].ids.filter((z) => !s.suspended?.includes(z))
}
export function dailyPlan(s: Profile, minutes = chosenTime(s)): Run {
  const resume = activeDaily(s)
  if (resume) return resume
  s = { ...s, goal: minutes }
  const n = nextLesson(s),
    lesson = lessons[n],
    prior = due(s),
    limit = Math.ceil(s.goal * 0.8)
  const review = [
    ...prior.slice(0, limit),
    ...shuffle(Object.values(s.mistakes))
      .map((t) => ({ ...t, retry: true }))
      .filter((t) => available(s, t.z) && !prior.slice(0, limit).some((p) => taskId(p) === taskId(t))),
  ].slice(0, limit)
  const learning = lesson.ids.filter((z) => available(s, z) && !encountered(s, z))
  const base = [...new Set([...learning, ...shuffle(lesson.ids.filter((z) => available(s, z)))])]
  const freshWords = (base.length ? base : poolFor(s)).slice(0, Math.max(2, Math.round(s.goal / 2)))
  const size = freshWords.length
  const tasks: Task[] = [...review, ...freshWords.map((z): Task => ({ kind: 'flash', z }))]
  const extra = Math.max(2, limit - review.length)
  const practice = shuffle(freshWords)
  for (let i = 0; size && i < extra; i++)
    tasks.push({ kind: i % 2 ? 'translate' : 'meaning', z: practice[i % practice.length] })
  for (let i = 0; size && i < Math.ceil(s.goal / 4); i++)
    tasks.push({ kind: 'listen', z: freshWords[i % size] })
  tasks.push(lessonTask('speak', n), lessonTask('blank', n))
  if (s.goal >= 10) tasks.push(lessonTask('order', n))
  const story = stories.findIndex(
    (_, i) => i >= Math.floor(n / 3) && i < Math.ceil((n + 3) / 3) && !s.read.includes(i),
  )
  tasks.push({ kind: 'read', n: story < 0 ? Math.floor(n / 3) : story, z: '' })
  const chars = [...new Set(freshWords.join(''))].filter(
    (c) => characters.includes(c) && !s.suspended?.includes(c),
  )
  for (const z of chars.slice(0, Math.ceil(s.goal / 5))) tasks.push({ kind: 'write', z })
  const weak = weakestSkill(s)?.[0]
  const target: Record<string, Mode> = {
    Recall: 'translate',
    Recognition: 'meaning',
    Pinyin: 'pinyin',
    Listening: 'listen',
    Grammar: 'order',
    Writing: 'write',
    Reading: 'read',
  }
  const priority =
    s.focus === 'listening'
      ? 'listen'
      : s.focus === 'vocabulary'
        ? 'translate'
        : s.focus === 'speaking'
          ? 'speak'
          : target[weak]
  if (priority === 'speak') tasks.push(lessonTask('speak', n, true))
  else if (priority === 'order') tasks.push(lessonTask('order', n, true))
  else if (priority) tasks.push(...tasks.filter((t) => t.kind === priority).slice(0, 2))
  const newWords = freshWords.filter((z) => !encountered(s, z)).length
  return run('Daily practice', tasks, {
    daily: today(),
    minutes,
    plan: { reviews: review.length, newWords, exercises: tasks.length - review.length - newWords },
    lesson: lesson.ids.every(
      (z) => s.known.includes(z) || s.cards['recognition:' + z] || freshWords.includes(z),
    )
      ? n
      : undefined,
  })
}
export const accuracy = (c: Count) => (c.total ? Math.round((c.right * 100) / c.total) + '%' : '—')

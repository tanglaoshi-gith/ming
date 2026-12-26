import {
  lessonTask,
  lessons,
  shuffle,
  words,
  run,
  nextLesson,
  poolFor,
  type Profile,
  type Mode,
  type Task,
} from './model'
export const drillPaths: Record<string, [string, string]> = {
  flash: ['flashcards', 'Flashcards'],
  listen: ['listening', 'Listening'],
  speak: ['speaking', 'Speaking'],
  mix: ['mixed', 'Mixed practice'],
  timed: ['timed', 'Timed challenge'],
  translate: ['translate', 'Translate'],
  dictate: ['dictation', 'Dictation'],
  pinyin: ['pinyin', 'Pinyin typing'],
  tones: ['tones', 'Tone pairs'],
  order: ['sentences', 'Build sentences'],
  blank: ['blanks', 'Fill the blank'],
  correct: ['correction', 'Error correction'],
}
export const mix: Mode[] = ['meaning', 'translate', 'listen', 'pinyin', 'order', 'blank', 'speak']
export function practiceTasks(pool: string[], kind: string, n: number, count: number) {
  const a = shuffle(pool)
  return Array.from({ length: Math.min(count, a.length) }, (_, i): Task => {
    const mode = kind === 'mix' ? mix[i % mix.length] : kind === 'timed' ? 'meaning' : (kind as Mode)
    if (['order', 'blank', 'correct'].includes(mode)) return lessonTask(mode, (n + i) % lessons.length)
    return { kind: mode, z: a[i] }
  })
}

export function drillRun(s: Profile, k: string, title: string) {
  const pool =
    k === 'tones'
      ? words
          .filter((w) => w.z.length === 2 && w.p.split(' ').length === 2 && !s.suspended?.includes(w.z))
          .map((w) => w.z)
      : poolFor(s)
  return run(title, practiceTasks(pool, k, nextLesson(s), 10), { timed: k === 'timed', drill: k })
}

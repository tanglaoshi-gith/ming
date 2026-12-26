import { useLayoutEffect, useState } from 'react'
import {
  activeDaily,
  dailyPlan,
  today,
  dialogues,
  due,
  grammarRun,
  lessonRun,
  lessons,
  placement,
  recallTask,
  run,
  stories,
  wordFor,
  type Run,
} from './model'
import { getState } from './store'
import { drillRun, drillPaths } from './practice'
import type { Page, Tab } from './ui'

type Entry = {
  path: string
  tab: Tab
  screen?: Page
  dialog?: Page
  child: boolean
  id: string
  lessonFrom?: string
  parentLesson?: number
  scroll?: number
  focus?: number
  filters?: Record<string, unknown>
}
const tabs: Tab[] = ['Today', 'Learn', 'Practice', 'Library', 'Progress']
const simple = {
  settings: 'today/settings',
  level: 'learn/level',
  plan: 'today/plan',
  writing: 'practice/writing',
  match: 'practice/matching',
  sound: 'practice/pinyin-chart',
  mistakes: 'practice/mistakes',
  lists: 'library/add',
  custom: 'practice/quiz',
  basics: 'learn/essentials',
} as const
const quick = (p: Page) => ['word', 'settings', 'level', 'plan', 'lists', 'custom'].includes(p.type)
function pathFor(p: Page) {
  if (p.type === 'lesson' || p.type === 'dialogue') return 'learn/' + p.type + '/' + (p.n + 1)
  if (p.type === 'word') return 'library/word/' + encodeURIComponent(p.w.z)
  if (p.type === 'session') {
    const r = p.run
    if (r.daily) return 'today/session'
    if (r.placement) return 'learn/placement'
    if (r.original) return 'practice/retry'
    if (r.tasks.length === 1 && r.tasks[0].prompt) return 'learn/lesson/1/recall/' + r.tasks[0].prompt
    if (r.lesson !== undefined) return 'learn/lesson/' + (r.lesson + 1) + '/study'
    if (r.sourceLesson !== undefined) return 'learn/lesson/' + (r.sourceLesson + 1) + '/grammar'
    if (r.tasks.length === 1 && r.tasks[0].kind === 'read') return 'learn/story/' + (r.tasks[0].n! + 1)
    if (r.drill && drillPaths[r.drill]) return 'practice/' + drillPaths[r.drill][0]
    if (r.title === 'Review') return 'practice/review'
    return 'practice/session'
  }
  return simple[p.type]
}
function fromPath(path: string): Page | undefined {
  const s = getState()
  for (const [type, url] of Object.entries(simple)) if (url === path) return { type } as Page
  const session = (run: Run): Page => ({ type: 'session', run })
  if (path === 'today/session') return session(dailyPlan(s))
  if (path === 'learn/placement') return session(placement())
  if (path === 'practice/review' && due(s).length) return session(run('Review', due(s)))
  if (path === 'practice/retry') return { type: 'mistakes' }
  for (const prompt of ['introduce', 'classmate', 'third'] as const) {
    if (path === 'learn/lesson/1/recall/' + prompt)
      return session(run('Introductions', [recallTask(prompt)], { sourceLesson: 0 }))
  }
  for (const [key, [slug, title]] of Object.entries(drillPaths)) {
    if (path === 'practice/' + slug) return session(drillRun(s, key, title))
  }
  const m = /^learn\/(lesson|dialogue|story)\/([1-9]\d?)(?:\/(study|grammar))?$/.exec(path)
  if (m) {
    const n = Number(m[2]) - 1
    if (m[1] === 'lesson' && lessons[n]) {
      if (m[3]) return session(m[3] === 'study' ? lessonRun(s, n) : grammarRun(n))
      return { type: 'lesson', n }
    }
    if (m[1] === 'story' && stories[n])
      return session(run(stories[n].title, [{ kind: 'read', n, z: '' }]))
    if (m[1] === 'dialogue' && dialogues[n]) return { type: 'dialogue', n }
  }
  if (path.startsWith('library/word/')) {
    try {
      const z = decodeURIComponent(path.slice('library/word/'.length))
      if (/^[\p{Script=Han}·]{1,60}$/u.test(z)) return { type: 'word', w: wordFor(s, z) }
    } catch {
      /* A malformed link opens Library. */
    }
  }
}

const id = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8)
const base = (tab: Tab): Entry => ({ tab, path: tab.toLowerCase(), child: false, id: id() })
function load(): Entry {
  const path = location.hash.replace(/^#\/?/, '')
  const stored: Entry | undefined = history.state?.ming
  if (stored?.path === path) {
    const screen = stored.screen
    if (screen?.type === 'session' && screen.run.daily) {
      const current = activeDaily(getState())
      // The persisted daily position wins over an older entry in browser history.
      if (current && screen.run.index < screen.run.tasks.length) screen.run = current
      else if (
        screen.run.daily !== today() ||
        (screen.run.index > 0 && screen.run.index < screen.run.tasks.length)
      )
        screen.run = dailyPlan(getState())
    }
    return stored
  }
  const tab = tabs.find((t) => t.toLowerCase() === path.split('/')[0]) ?? 'Today'
  const page = fromPath(path)
  const entry = base(tab)
  if (page) {
    entry.path = path
    if (quick(page)) entry.dialog = page
    else entry.screen = page
  }
  return entry
}
function replace(entry: Entry) {
  history.replaceState({ ming: entry }, '', '#/' + entry.path)
}
export function useFilter<T>(name: string, initial: T) {
  const [value, set] = useState<T>(() => history.state?.ming?.filters?.[name] ?? initial)
  const update = (v: T) => {
    const current: Entry = history.state.ming
    replace({ ...current, filters: { ...current.filters, [name]: v } })
    set(v)
  }
  return [value, update] as const
}
// History stores the active exercise, never the learner's profile or microphone data.
export function checkpoint(r: Run) {
  const e: Entry = history.state.ming
  if (e?.screen?.type === 'session' && !e.dialog)
    replace({ ...e, screen: { type: 'session', run: r }, scroll: 0 })
}
const controls = 'button, input, select, summary, a[href], textarea'
export function useRoutes() {
  const [entry, show] = useState(load)
  const { tab, screen, dialog } = entry
  useLayoutEffect(() => {
    history.scrollRestoration = 'manual'
    replace(entry)
    const pop = () => {
      const next = load()
      replace(next)
      show(next)
    }
    const remember = () => replace({ ...history.state.ming, scroll: window.scrollY })
    window.addEventListener('popstate', pop)
    window.addEventListener('pagehide', remember)
    return () => {
      window.removeEventListener('popstate', pop)
      window.removeEventListener('pagehide', remember)
    }
  }, [])
  useLayoutEffect(() => {
    document.title =
      (dialog?.type === 'word'
        ? dialog.w.z
        : dialog
          ? (document.querySelector('dialog h2')?.textContent ?? tab)
          : screen?.type === 'lesson'
            ? lessons[screen.n].title
            : screen?.type === 'session'
              ? (document.querySelector('.bar h1')?.textContent ?? screen.run.title)
              : screen?.type === 'dialogue'
                ? dialogues[screen.n].title
                : screen?.type === 'basics'
                  ? 'Mandarin essentials'
                  : screen
                    ? document.querySelector('.bar :is(h1,h2)')?.textContent
                    : tab) + ' · Ming'
    if (dialog) return
    const target =
      entry.focus === undefined
        ? undefined
        : document.querySelectorAll<HTMLElement>(controls)[entry.focus]
    target?.focus({ preventScroll: true })
    window.scrollTo(0, entry.scroll ?? 0)
  }, [entry])
  function navigate(next: Entry) {
    const focus = Array.from(document.querySelectorAll(controls)).indexOf(
      document.activeElement as Element,
    )
    replace({ ...history.state.ming, scroll: window.scrollY, focus })
    history.pushState({ ming: next }, '', '#/' + next.path)
    show(next)
  }
  // A retry occupies the finished exercise's history slot. Keep the lesson
  // underneath it, with its own original scroll, focus and exit destination.
  const finished = () => {
    const active: Entry = history.state.ming
    const page = active.screen
    return !active.dialog && page?.type === 'session' && page.run.index >= page.run.tasks.length
  }
  const swap = (next: Entry) => {
    replace(next)
    show(next)
  }
  const go = (t: Tab) => (finished() ? swap : navigate)(base(t))
  const open = (p: Page) => {
    const next: Entry = quick(p) ? { ...history.state.ming, dialog: p } : { ...base(tab), screen: p }
    next.path = pathFor(p)
    next.child = true
    if (finished() && !quick(p)) {
      if (p.type === 'lesson' && entry.parentLesson === p.n) return history.back()
      next.child = entry.child
      if (p.type === 'session' && p.run.original) next.parentLesson = entry.parentLesson
      if (p.type === 'lesson' && entry.parentLesson !== undefined)
        next.lessonFrom = 'Lesson ' + (entry.parentLesson + 1)
      return swap(next)
    }
    if (p.type === 'session' && screen?.type === 'lesson' && !dialog) next.parentLesson = screen.n
    if (p.type === 'lesson') {
      next.lessonFrom =
        dialog?.type === 'word'
          ? 'word'
          : screen?.type === 'lesson'
            ? 'Lesson ' + (screen.n + 1)
            : screen?.type === 'basics'
              ? 'essentials'
              : tab
    }
    navigate(next)
  }
  const back = () => {
    if (entry.child) return history.back()
    const parent = entry.path.match(/^(learn\/lesson\/\d+)\//)?.[1]
    const fallback = base(tab)
    if (parent) {
      fallback.screen = fromPath(parent)
      fallback.path = parent
    }
    replace(fallback)
    show(fallback)
  }
  const lessonExit = entry.child ? 'Back to ' + (entry.lessonFrom ?? tab) : 'All lessons'
  return { tab, screen, dialog, open, go, back, lessonExit, id: entry.id }
}

import Dexie from 'dexie'
import { useSyncExternalStore } from 'react'
import Papa from 'papaparse'
import {
  fresh,
  goals,
  core,
  modes,
  lessons,
  stories,
  dialogues,
  emptyDay,
  today,
  type Word,
  type Profile,
} from './model'

const db = new Dexie('ming-mandarin')
db.version(1).stores({ state: '' })
const table = db.table<Profile, string>('state')
let profile = fresh()
const listeners = new Set<() => void>()
export const getState = () => profile
export const useProfile = () =>
  useSyncExternalStore((fn) => {
    listeners.add(fn)
    return () => {
      listeners.delete(fn)
    }
  }, getState)
export const notify = (message: string) =>
  window.dispatchEvent(new CustomEvent('notice', { detail: message }))
export async function initialize() {
  profile = (await table.get('profile')) ?? fresh()
}
let pending = Promise.resolve()
export function save(patch: Partial<Profile>) {
  const next = { ...profile, ...patch }
  profile = next
  for (const fn of listeners) fn()
  pending = pending
    .then(() => table.put(next, 'profile'))
    .then(() => {})
    .catch(() => {
      notify('Unable to save. Export a backup from Settings before closing.')
    })
  return pending
}
// Keep one local recovery point. It shares the browser's storage lifetime.
export const recoveryPoint = () => table.get('before-restore')
export async function replaceProfile(next: Profile) {
  await pending
  await db.transaction('rw', table, async () => {
    await table.put(profile, 'before-restore')
    await table.put(next, 'profile')
  })
  profile = next
  for (const fn of listeners) fn()
}
export function activity(seconds: number, session = false) {
  const days = { ...profile.days },
    d = today(),
    day = days[d] ?? emptyDay()
  days[d] = { ...day, seconds: day.seconds + seconds, sessions: day.sessions + Number(session) }
  save({ days })
}
export function remember(w: Word) {
  if (core.has(w.z) || profile.custom.some((x) => x.z === w.z)) return
  save({ custom: [...profile.custom, { z: w.z, p: w.p, en: w.en }] })
}
export const exportCSV = (words: Word[]) =>
  Papa.unparse(
    { fields: ['Chinese', 'Pinyin', 'English'], data: words.map((w) => [w.z, w.p, w.en]) },
    { escapeFormulae: true },
  )
export function parseCSV(csv: string, existing: Word[]) {
  const result = Papa.parse<string[]>(csv, { skipEmptyLines: 'greedy', delimiter: ',' })
  const seen = new Set([...core.keys(), ...existing.map((w) => w.z)])
  const out: Word[] = []
  if (result.errors.length) throw Error('Malformed CSV. Check quoted text.')
  for (const [i, row] of result.data.entries()) {
    const [z, p, en] = row.map((x) => x.trim())
    if (i === 0 && z.toLowerCase() === 'chinese') continue
    if (row.length !== 3 || !validWord({ z, p, en }))
      throw Error('Expected Chinese, Pinyin, English on row ' + (i + 1))
    if (!seen.has(z)) {
      out.push({ z, p, en })
      seen.add(z)
    }
  }
  return out
}
export function validWord(w: Word) {
  return (
    !!w &&
    typeof w.z === 'string' &&
    /^[\p{Script=Han}]{1,60}$/u.test(w.z) &&
    [w.en, w.p].every((x) => typeof x === 'string' && x.trim().length > 0 && x.length <= 4000)
  )
}
export function download(name: string, data: string, type: string) {
  const url = URL.createObjectURL(new Blob([data], { type })),
    a = document.createElement('a')
  a.href = url
  a.download = 'ming-' + name
  a.click()
  setTimeout(() => URL.revokeObjectURL(url), 60000)
}
export function restore(raw: string): Profile {
  const p = JSON.parse(raw)
  const fail = () => {
    throw Error('Invalid or incompatible Ming backup. Your data has not changed.')
  }
  const strings = (a: unknown) => Array.isArray(a) && a.every((v) => typeof v === 'string')
  const index = (i: number, n: number) => Number.isInteger(i) && i >= 0 && i < n
  const record = (a: unknown) =>
    !!a &&
    typeof a === 'object' &&
    !Array.isArray(a) &&
    Object.keys(a).every((x) => !['__proto__', 'constructor', 'prototype'].includes(x))
  if (
    !record(p) ||
    p.version !== 1 ||
    !goals.includes(p.goal) ||
    !index(p.weekGoal - 1, 7) ||
    !['auto', 'dark', 'light'].includes(p.theme) ||
    !index(p.start, lessons.length) ||
    ![p.placement, p.pinyin, p.tones].every((x) => typeof x === 'boolean') ||
    ![p.known, p.saved].every(strings) ||
    !Array.isArray(p.custom) ||
    !p.custom.every(
      (w: Word) => w && [w.z, w.p, w.en].every((x) => typeof x === 'string' && x.length > 0),
    ) ||
    ![p.cards, p.days, p.skills, p.mistakes, p.lists].every(record) ||
    !Object.values(p.lists).every(strings)
  )
    fail()
  for (const [a, n] of [
    [p.completed, lessons.length],
    [p.read, stories.length],
    [p.spoken, dialogues.length],
  ])
    if (!Array.isArray(a) || !a.every((x) => index(x, n))) fail()
  for (const c of Object.values(p.cards) as any[]) {
    if (
      !c ||
      !['difficulty', 'stability', 'state', 'reps', 'lapses', 'scheduled_days', 'learning_steps'].every(
        (k) => Number.isFinite(c[k]),
      )
    )
      fail()
    for (const k of ['due', 'last_review']) {
      if (!Number.isFinite(Date.parse(c[k]))) fail()
      c[k] = new Date(c[k])
    }
  }
  for (const v of Object.values(p.days) as any[])
    if (!v || ![v.seconds, v.sessions].every(Number.isFinite)) fail()
  for (const v of [...Object.values(p.days), ...Object.values(p.skills)] as any[])
    if (!v || ![v.right, v.total].every(Number.isFinite)) fail()
  const countOk = (v: any) =>
    v &&
    Number.isInteger(v.total) &&
    v.total >= 0 &&
    Number.isInteger(v.right) &&
    v.right >= 0 &&
    v.right <= v.total
  for (const group of [p.assessed, p.confidence])
    if (group !== undefined && (!record(group) || !Object.values(group).every(countOk))) fail()
  if (p.attempts !== undefined) {
    if (!record(p.attempts)) fail()
    for (const key of Object.keys(p.attempts)) {
      const split = p.attempts[key],
        all = p.assessed?.[key]
      if (!all || !countOk(split?.first) || !countOk(split?.retries)) fail()
      const remaining = all.total - split.first.total - split.retries.total
      const right = all.right - split.first.right - split.retries.right
      if (right < 0 || right > remaining) fail()
    }
  }
  if (
    p.introduction !== undefined &&
    (!record(p.introduction) ||
      !['classmate', 'third', 'done'].includes(p.introduction.next) ||
      typeof p.introduction.date !== 'string' ||
      !/^\d{4}-\d{2}-\d{2}$/.test(p.introduction.date) ||
      !Number.isFinite(Date.parse(p.introduction.date)))
  )
    fail()
  for (const day of Object.values(p.days) as any[])
    if (day.assessed !== undefined && !countOk(day.assessed)) fail()
  for (const list of [p.suspended, p.recent]) if (list !== undefined && !strings(list)) fail()
  if (
    p.notes !== undefined &&
    (!record(p.notes) || Object.values(p.notes).some((x) => typeof x !== 'string'))
  )
    fail()
  if (
    p.plan !== undefined &&
    (!record(p.plan) || !goals.includes(p.plan.minutes) || typeof p.plan.date !== 'string')
  )
    fail()
  if (
    p.lastExport !== undefined &&
    (typeof p.lastExport !== 'string' || !Number.isFinite(Date.parse(p.lastExport)))
  )
    fail()
  if (p.size !== undefined && !['standard', 'large', 'largest'].includes(p.size)) fail()
  if (p.face !== undefined && !['serif', 'sans'].includes(p.face)) fail()
  if (p.focus !== undefined && !['balanced', 'speaking', 'listening', 'vocabulary'].includes(p.focus))
    fail()
  if (
    [p.slow, p.autoSpeak, p.english, p.alignPinyin].some(
      (x) => x !== undefined && typeof x !== 'boolean',
    )
  )
    fail()
  const task = (t: any) =>
    t &&
    modes.includes(t.kind) &&
    typeof t.z === 'string' &&
    [t.reverse, t.variation, t.retry, t.reading].every(
      (x) => x === undefined || typeof x === 'boolean',
    ) &&
    (!t.reading || t.kind === 'meaning') &&
    (t.story === undefined ||
      (t.kind === 'flash' && index(t.story, stories.length) && stories[t.story].tokens.includes(t.z))) &&
    (t.prompt === undefined ||
      (t.n === 0 && t.kind === 'speak' && ['introduce', 'classmate', 'third'].includes(t.prompt))) &&
    (t.format === undefined || ['sentence', 'characters'].includes(t.format)) &&
    (t.kind === 'read'
      ? index(t.n, stories.length)
      : ['blank', 'correct', 'order'].includes(t.kind)
        ? index(t.n, lessons.length)
        : t.n === undefined || index(t.n, lessons.length))
  if (!Object.values(p.mistakes).every(task)) fail()
  const d = p.daily
  if (
    d &&
    (!Array.isArray(d.tasks) ||
      !d.tasks.every(task) ||
      !index(d.index, d.tasks.length + 1) ||
      !Number.isInteger(d.right) ||
      d.right < 0 ||
      d.right > d.index ||
      (d.lesson !== undefined && !index(d.lesson, lessons.length)) ||
      (d.sourceLesson !== undefined && !index(d.sourceLesson, lessons.length)) ||
      (d.minutes !== undefined && !goals.includes(d.minutes)) ||
      (d.readingMode !== undefined && typeof d.readingMode !== 'boolean') ||
      (d.plan !== undefined &&
        (!record(d.plan) ||
          ![d.plan.reviews, d.plan.newWords, d.plan.exercises].every(Number.isInteger))) ||
      (d.missed !== undefined &&
        (!Array.isArray(d.missed) || d.missed.length > d.index || !d.missed.every(task))) ||
      (d.ratings !== undefined && (!countOk(d.ratings) || d.ratings.total > d.index)) ||
      (d.previousAnswers !== undefined &&
        (!countOk(d.previousAnswers) || d.previousAnswers.total > d.index)) ||
      (d.ratings?.total ?? 0) + (d.previousAnswers?.total ?? 0) > d.index ||
      (d.ratings?.right ?? 0) + (d.previousAnswers?.right ?? 0) > d.right ||
      (d.original !== undefined && !countOk(d.original)) ||
      (d.originalRatings !== undefined && !countOk(d.originalRatings)) ||
      typeof d.title !== 'string')
  )
    fail()
  return p as Profile
}

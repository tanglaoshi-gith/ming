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
  const task = (t: any) =>
    t &&
    modes.includes(t.kind) &&
    typeof t.z === 'string' &&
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
      typeof d.title !== 'string')
  )
    fail()
  return p as Profile
}

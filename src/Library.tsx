import { useEffect, useMemo, useRef, useState } from 'react'
import { Bookmark, Check, ChevronRight, Download, FolderPlus, Plus, Search, Upload } from 'lucide-react'
import {
  add,
  characters,
  core,
  examples,
  normalized,
  numbered,
  run,
  toggle,
  wordFor,
  words,
  type Word,
} from './model'
import {
  download,
  exportCSV,
  getState,
  notify,
  parseCSV,
  remember,
  restore,
  save,
  useProfile,
  validWord,
} from './store'
import { AudioButton, Phrase, Row, Segments, Sheet, Start, useNav, useVoice } from './ui'
import { ReadingList, WordRow } from './Course'

type Entry = [string, string, string, string]
let cache: Promise<Entry[]> | undefined
function dictionary(): Promise<Entry[]> {
  return (cache ??= fetch('./data/cedict.json')
    .then((r) => r.json())
    .catch((e) => {
      cache = undefined
      throw e
    }))
}
export function lookup(query: string, custom: Word[], dict: Entry[], limit: number) {
  const q = query.toLowerCase().trim(),
    plain = normalized(q),
    num = numbered(q),
    hasTones = /[1-5āēīōūǖáéíóúǘǎěǐǒǔǚàèìòùǜ]/.test(q)
  const han = /\p{Script=Han}/u.test(q),
    buckets: Word[][] = [[], [], [], []],
    seen = new Set<string>()
  if (!q) return words.slice(0, limit)
  function addWord(z: string, p: string, en: string, trad = '') {
    if (seen.has(z)) return
    let rank = -1
    if (han) {
      if (z === q || trad === q) rank = 0
      else if (z.startsWith(q) || trad.startsWith(q)) rank = 2
      else if (z.includes(q) || trad.includes(q)) rank = 3
    } else {
      const english = en.toLowerCase()
      if (english === q || english === 'to ' + q || english.startsWith(q + ' ·')) rank = 0
      else if (english.startsWith(q) || english.includes(' · ' + q)) rank = 2
      else if (english.includes(q)) rank = 3
      if (plain && p[0] && normalized(p[0])[0] === plain[0]) {
        const target = hasTones ? num : plain,
          value = hasTones ? numbered(p) : normalized(p)
        if (value === target || p.toLowerCase().replaceAll(' ', '') === q.replaceAll(' ', '')) rank = 0
        else if (value.startsWith(target) && rank !== 0) rank = 1
      }
    }
    if (rank >= 0 && buckets[rank].length < limit) {
      seen.add(z)
      buckets[rank].push(core.get(z) ?? { z, p, en })
    }
  }
  for (const w of [...custom, ...words]) addWord(w.z, w.p, w.en)
  for (const [z, p, en, trad] of dict) addWord(z, p, en, trad)
  return buckets.flat().slice(0, limit)
}
function CSV({ list }: { list: Word[] }) {
  const file = useRef<HTMLInputElement>(null)
  async function upload(f: File) {
    try {
      const a = parseCSV(await f.text(), getState().custom)
      save({ custom: [...getState().custom, ...a] })
      notify(a.length + ' new words imported. Existing entries skipped.')
    } catch (e) {
      notify((e as Error).message)
    }
  }
  return (
    <div className="chips">
      <input
        hidden
        type="file"
        accept=".csv,text/csv"
        ref={file}
        onChange={(e) => {
          const f = e.target.files?.[0]
          if (f) void upload(f)
          e.target.value = ''
        }}
      />
      <button className="secondary" onClick={() => file.current?.click()}>
        <Upload size={16} /> Import CSV
      </button>
      <button
        className="secondary"
        onClick={() => download('words.csv', exportCSV(list), 'text/csv;charset=utf-8')}
      >
        <Download size={16} /> Export CSV
      </button>
    </div>
  )
}
// Browse subsets of the existing course. Dictionary searches always use the full index.
const topics: { name: string; lessons: number[] }[] = [
  { name: 'All words', lessons: [] },
  { name: 'Introductions', lessons: [0, 1, 2] },
  { name: 'Food & drink', lessons: [8, 9, 19, 31, 47] },
  { name: 'Travel', lessons: [12, 13, 22, 23, 33, 34] },
  { name: 'Home', lessons: [10, 11, 36, 37] },
  { name: 'Work', lessons: [27, 42, 43, 44] },
  { name: 'Time', lessons: [4, 5, 18] },
]
const collections = topics.map((topic) => words.filter((w) => topic.lessons.includes(w.lesson)))
export function Library() {
  const s = useProfile(),
    { open } = useNav(),
    [tab, show] = useState(0),
    [q, set] = useState(''),
    [query, search] = useState('')
  const [dict, load] = useState<Entry[]>([]),
    [error, fail] = useState(false),
    [limit, more] = useState(40)
  const [list, choose] = useState('Saved'),
    [topic, pick] = useState(0)
  const activeTopic = useRef<HTMLButtonElement>(null)
  useEffect(() => {
    const button = activeTopic.current
    const strip = button?.parentElement
    if (!button || !strip) return
    // Keep the selected topic in view when a search clears, without moving the page.
    if (
      button.offsetLeft < strip.scrollLeft ||
      button.offsetLeft + button.offsetWidth > strip.scrollLeft + strip.clientWidth
    )
      strip.scrollLeft = button.offsetLeft - (strip.clientWidth - button.offsetWidth) / 2
  }, [tab, topic, query])
  useEffect(() => {
    const t = setTimeout(() => {
      search(q.trim())
      more(40)
    }, 230)
    return () => clearTimeout(t)
  }, [q])
  useEffect(() => {
    if (query)
      dictionary()
        .then((a) => {
          load(a)
          fail(false)
        })
        .catch(() => fail(true))
  }, [query])
  const results = useMemo(() => lookup(query, s.custom, dict, limit), [query, dict, s.custom, limit])
  const choices: Record<string, string[]> = {
    Saved: s.saved,
    Known: s.known,
    ...Object.fromEntries(Object.entries(s.lists).map(([k, a]) => ['List · ' + k, a])),
  }
  const browse = !query && topic > 0
  const a =
    tab === 0
      ? browse
        ? collections[topic]
        : results
      : tab === 1
        ? (choices[list] ?? []).map((z) => wordFor(s, z))
        : s.custom
  return (
    <>
      <div className="pagehead">
        <h1>Library</h1>
        <button className="link" onClick={() => open({ type: 'lists' })}>
          <Plus size={18} />
          Add word
        </button>
      </div>
      <Segments labels={['Dictionary', 'Lists', 'My words', 'Reading']} value={tab} set={show} />
      <div key={tab} className="tab-content">
        {tab === 3 ? (
          <ReadingList dialoguesTab={false} />
        ) : (
          <>
            {tab === 0 ? (
              <>
                <label className="search">
                  <Search size={20} />
                  <input
                    aria-label="Search dictionary"
                    type="search"
                    value={q}
                    placeholder="Chinese, pinyin or English"
                    onChange={(e) => set(e.target.value)}
                  />
                </label>
                {!query && (
                  <div className="topics" role="group" aria-label="Course collections">
                    {topics.map(({ name }, i) => (
                      <button
                        key={name}
                        ref={topic === i ? activeTopic : undefined}
                        aria-pressed={topic === i}
                        onClick={() => pick(i)}
                      >
                        {name}
                      </button>
                    ))}
                  </div>
                )}
                {query && (error || !dict.length) && (
                  <small className="my-4" role="status">
                    {error ? 'Offline dictionary unavailable' : 'Searching…'}
                  </small>
                )}
              </>
            ) : (
              <>
                {tab === 1 ? (
                  <select
                    aria-label="List"
                    className="my-5"
                    value={list}
                    onChange={(e) => choose(e.target.value)}
                  >
                    {Object.keys(choices).map((k) => (
                      <option key={k}>{k}</option>
                    ))}
                  </select>
                ) : (
                  <p className="my-5">CSV columns · Chinese, pinyin, English</p>
                )}
                <div className="flex flex-wrap gap-3 mb-5">
                  <CSV list={a} />
                  {a.length > 0 && (
                    <Start
                      onClick={() =>
                        open({
                          type: 'session',
                          run: run(
                            'My cards',
                            a.map((w) => ({ kind: 'flash', z: w.z })),
                          ),
                        })
                      }
                    >
                      Practise list
                    </Start>
                  )}
                </div>
              </>
            )}
            <div className="card rows lexicon mt-5">
              {a.length ? (
                a.map((w) => <WordRow key={w.z} w={w} />)
              ) : tab === 0 && query && !dict.length && !error ? null : (
                <p className="p-5">
                  {tab === 0
                    ? 'No matches.'
                    : tab === 1
                      ? 'Open a word to save it to a list.'
                      : 'Add a word or import a CSV.'}
                </p>
              )}
            </div>
            {tab === 0 && !browse && results.length === limit && (
              <button className="secondary my-4" onClick={() => more(limit + 40)}>
                Show more
              </button>
            )}
          </>
        )}
      </div>
    </>
  )
}
export function WordDetail({ w }: { w: Word }) {
  const s = useProfile(),
    { open } = useNav(),
    [list, set] = useState(''),
    [entries, update] = useState<Entry[]>([])
  useEffect(() => {
    dictionary()
      .then((a) => update(a.filter(([z]) => z === w.z)))
      .catch(() => {})
  }, [w.z])
  const example = examples[w.z]
  const saved = s.saved.includes(w.z),
    known = s.known.includes(w.z)
  function addList(name: string) {
    if (!name || name in Object.prototype) return
    remember(w)
    save({ lists: { ...s.lists, [name]: toggle(s.lists[name] ?? [], w.z) } })
    set('')
  }
  return (
    <Sheet title="Word details">
      <div className="stack">
        <Phrase w={w} />
        <div className="chips justify-center">
          <button
            className="chip"
            aria-pressed={saved}
            onClick={() => {
              remember(w)
              save({ saved: toggle(s.saved, w.z) })
            }}
          >
            <Bookmark size={16} />
            {saved ? 'Saved' : 'Save'}
          </button>
          <button
            className="chip"
            aria-pressed={known}
            onClick={() => {
              remember(w)
              save({ known: toggle(s.known, w.z) })
            }}
          >
            <Check size={16} />
            {known ? 'Known' : 'Mark known'}
          </button>
        </div>
        {example && (
          <div className="panel">
            <div className="between">
              <h3>{example.z}</h3>
              <AudioButton z={example.z} />
            </div>
            <p>{example.en}</p>
          </div>
        )}
        <Start
          onClick={() => {
            remember(w)
            open({
              type: 'session',
              run: run('Quick review', [
                { kind: 'flash', z: w.z },
                { kind: 'flash', z: w.z, reverse: true },
              ]),
            })
          }}
        >
          Review both ways
        </Start>
        {[...w.z].every((z) => characters.includes(z)) && (
          <button
            className="secondary"
            onClick={() =>
              open({
                type: 'session',
                run: run(
                  'Writing',
                  [...w.z].map((z) => ({ kind: 'write', z })),
                ),
              })
            }
          >
            Practise writing
          </button>
        )}
        {!!Object.keys(s.lists).length && (
          <>
            <h3>Personal lists</h3>
            <div className="chips">
              {Object.keys(s.lists).map((k) => (
                <button
                  className="chip"
                  key={k}
                  aria-pressed={s.lists[k].includes(w.z)}
                  onClick={() => addList(k)}
                >
                  {k}
                </button>
              ))}
            </div>
          </>
        )}
        <form
          className="flex gap-2"
          onSubmit={(e) => {
            e.preventDefault()
            addList(list.trim())
          }}
        >
          <input
            aria-label="New list"
            value={list}
            maxLength={40}
            placeholder="New list name"
            onChange={(e) => set(e.target.value)}
          />
          <button className="secondary" disabled={!list.trim() || list.trim() in s.lists}>
            <FolderPlus size={18} />
            Create
          </button>
        </form>
        {entries.length > 0 && <h3>CC-CEDICT</h3>}
        {entries.map(([, p, en, trad], i) => (
          <div key={i}>
            <strong>
              {p} {trad}
            </strong>
            <p>{en}</p>
          </div>
        ))}
      </div>
    </Sheet>
  )
}
export function AddWord() {
  const [z, set] = useState(''),
    [p, py] = useState(''),
    [en, define] = useState('')
  const { open, back } = useNav(),
    s = useProfile(),
    w = { z: z.trim(), p: p.trim(), en: en.trim() }
  const exists = core.get(w.z) ?? s.custom.find((x) => x.z === w.z)
  return (
    <Sheet title="Add a flashcard">
      <form
        className="stack"
        onSubmit={(e) => {
          e.preventDefault()
          if (exists) {
            open({ type: 'word', w: exists })
            return
          }
          if (!validWord(w)) {
            notify('Use Chinese characters only and fill out each field.')
            return
          }
          save({ custom: [...s.custom, w], saved: add(s.saved, w.z) })
          back()
          notify('Flashcard saved.')
        }}
      >
        <label>
          Chinese
          <input
            value={z}
            maxLength={60}
            onChange={(e) => set(e.target.value)}
            placeholder="你好"
            required
          />
        </label>
        {exists ? (
          <button className="secondary">
            Open existing card <ChevronRight size={16} />
          </button>
        ) : (
          <>
            <label>
              Pinyin
              <input value={p} onChange={(e) => py(e.target.value)} placeholder="nǐ hǎo" required />
            </label>
            <label>
              English
              <input value={en} onChange={(e) => define(e.target.value)} placeholder="hello" required />
            </label>
            <button className="primary">Save card</button>
          </>
        )}
      </form>
    </Sheet>
  )
}
export function Settings() {
  const s = useProfile(),
    voice = useVoice(),
    { offline, open, back } = useNav()
  const file = useRef<HTMLInputElement>(null)
  async function importData(f: File) {
    try {
      const next = restore(await f.text())
      if (confirm('Replace all current progress, lists and settings with this backup?')) {
        await save(next)
        back()
        notify('Backup restored.')
      }
    } catch {
      notify('Invalid Ming backup. No changes were made.')
    }
  }
  return (
    <Sheet title="Settings">
      <div className="stack settings">
        <div className="preferences" role="group" aria-label="Study">
          <label>
            Daily goal
            <select value={s.goal} onChange={(e) => save({ goal: +e.target.value, daily: undefined })}>
              {[5, 10, 15, 20, 30].map((n) => (
                <option value={n} key={n}>
                  {n} minutes
                </option>
              ))}
            </select>
          </label>
          <label>
            Weekly goal
            <select value={s.weekGoal} onChange={(e) => save({ weekGoal: +e.target.value })}>
              {[1, 2, 3, 4, 5, 6, 7].map((n) => (
                <option value={n} key={n}>
                  {n} {n === 1 ? 'day' : 'days'}
                </option>
              ))}
            </select>
          </label>
          <Row
            title="Starting level"
            sub={'Lesson ' + (s.start + 1)}
            onClick={() => open({ type: 'level' })}
          />
        </div>
        <div className="preferences" role="group" aria-label="Display">
          <label>
            Appearance
            <select value={s.theme} onChange={(e) => save({ theme: e.target.value as typeof s.theme })}>
              <option value="auto">Follow device</option>
              <option value="light">Light</option>
              <option value="dark">Dark</option>
            </select>
          </label>
          {(['tones', 'pinyin'] as const).map((k) => (
            <label key={k} className="between">
              {k === 'tones' ? 'Tone colours' : 'Pinyin hints'}
              <input type="checkbox" checked={s[k]} onChange={() => save({ [k]: !s[k] })} />
            </label>
          ))}
        </div>
        <div className="preferences">
          {voice && (
            <div className="between">
              <span>Mandarin voice</span>
              <AudioButton z="你好" />
            </div>
          )}
          <details>
            <summary>Audio help{!voice && <small>Voice unavailable</small>}</summary>
            <p>
              On iPhone, download a Chinese (Mainland) voice in Settings under Accessibility, then reopen
              Ming. Without a local voice, listening drills show text.
            </p>
          </details>
        </div>
        <div className="between">
          <h3>Storage</h3>
          <small role="status">{offline}</small>
        </div>
        <p>Progress is stored locally. Back up before clearing storage or changing phones.</p>
        <button
          className="secondary"
          onClick={() => download('backup.json', JSON.stringify(s), 'application/json')}
        >
          <Download size={18} />
          Export backup
        </button>
        <button className="secondary" onClick={() => file.current?.click()}>
          <Upload size={18} />
          Restore backup
        </button>
        <input
          hidden
          ref={file}
          type="file"
          accept=".json,application/json"
          onChange={(e) => {
            const f = e.target.files?.[0]
            if (f) void importData(f)
            e.target.value = ''
          }}
        />
        <div className="preferences">
          <details>
            <summary>Install on iPhone</summary>
            <p>
              In Safari, tap Share, then Add to Home Screen. Open Ming from that icon while online to
              download the course.
            </p>
          </details>
          <details>
            <summary>Credits & licences</summary>
            <small>
              Dictionary adapted from{' '}
              <a target="_blank" href="https://www.mdbg.net/chinese/dictionary?page=cedict">
                CC-CEDICT via MDBG
              </a>
              , 25 December 2026. Converted to JSON with tone marks under{' '}
              <a target="_blank" href="https://creativecommons.org/licenses/by-sa/4.0/">
                CC BY-SA 4.0
              </a>
              .{' '}
              <a href="./data/cedict.json" download>
                Download data
              </a>
              .
            </small>
            <small>
              Hanzi Writer stroke data © 1999 Arphic Technology Co., Ltd.{' '}
              <a href="./data/ARPHICPL.TXT" target="_blank">
                Arphic Public License
              </a>
              . No warranty.{' '}
              <a href="./data/licenses.txt" target="_blank">
                All third-party notices
              </a>
              .
            </small>
          </details>
        </div>
      </div>
    </Sheet>
  )
}

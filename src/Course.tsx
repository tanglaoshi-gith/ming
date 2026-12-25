import { useState } from 'react'
import {
  BookOpen,
  Bookmark,
  CheckCircle2,
  ChevronRight,
  ClipboardCheck,
  Compass,
  Headphones,
  Hourglass,
  Keyboard,
  Layers,
  MessagesSquare,
  NotebookPen,
  Pencil,
  Shuffle,
  SpellCheck,
  TextCursorInput,
  Volume2,
  Waves,
  type LucideIcon,
} from 'lucide-react'
import { quick } from './Home'
import {
  add,
  dialogues,
  due,
  lessons,
  lessonRun,
  lessonTask,
  levels,
  nextLesson,
  poolFor,
  run,
  shuffle,
  stories,
  toggle,
  wordFor,
  words,
  type Mode,
  type Task,
  type Word,
} from './model'
import { activity, save, useProfile } from './store'
import { AudioButton, Phrase, Py, Recorder, Row, Section, Segments, Sheet, Start, useNav } from './ui'
import { Annotated } from './Session'

export function Learn() {
  const s = useProfile(),
    { open } = useNav(),
    n = nextLesson(s)
  const [tab, set] = useState(0),
    [unit, choose] = useState(Math.floor(n / 10))
  return (
    <>
      <div className="pagehead">
        <h1>Learn</h1>
        <button className="link" onClick={() => open({ type: 'level' })}>
          <Compass size={18} />
          Level check
        </button>
      </div>
      <Segments labels={['Lessons', 'Grammar', 'Stories', 'Dialogues']} value={tab} set={set} />
      {tab < 2 ? (
        <>
          <div className="between my-5">
            <select aria-label="Course unit" value={unit} onChange={(e) => choose(+e.target.value)}>
              {levels.map((x, i) => (
                <option value={i} key={x}>
                  {i + 1} · {x}
                </option>
              ))}
            </select>
          </div>
          <div className="card rows">
            {lessons.map(
              (l, i) =>
                Math.floor(i / 10) === unit && (
                  <button
                    className={'row ' + (n === i ? 'active' : '')}
                    key={i}
                    onClick={() => open({ type: 'lesson', n: i })}
                  >
                    <span className="tile sage">
                      {s.completed.includes(i) ? <CheckCircle2 /> : i + 1}
                    </span>
                    <span className="grow">
                      <strong>{tab ? l.grammar : l.title}</strong>
                      <small>{tab ? l.z : l.grammar}</small>
                    </span>
                    {i === n && <small>Next</small>}
                    <ChevronRight size={18} />
                  </button>
                ),
            )}
          </div>
        </>
      ) : (
        <ReadingList dialoguesTab={tab === 3} />
      )}
    </>
  )
}
export function ReadingList({ dialoguesTab: d }: { dialoguesTab: boolean }) {
  const s = useProfile(),
    { open } = useNav()
  const a = d ? dialogues : stories
  return (
    <>
      <p className="my-5">
        {d
          ? 'Choose a reply and practise speaking both sides of a conversation.'
          : 'Read at your own pace. Tap words for definitions and finish with a question.'}
      </p>
      <div className="card rows">
        {a.map((l, i) => (
          <Row
            key={i}
            title={l.title}
            icon={(d ? s.spoken : s.read).includes(i) ? CheckCircle2 : d ? MessagesSquare : BookOpen}
            sub={levels[Math.floor((i * 6) / a.length)]}
            onClick={() =>
              d
                ? open({ type: 'dialogue', n: i })
                : open({ type: 'session', run: run(l.title, [{ kind: 'read', n: i, z: '' }]) })
            }
          />
        ))}
      </div>
    </>
  )
}
export function WordRow({ w }: { w: Word }) {
  const s = useProfile(),
    { open } = useNav()
  return (
    <div className="row">
      <button
        className="flex items-center grow gap-4 text-left min-w-0"
        onClick={() => open({ type: 'word', w })}
      >
        <span className="vocab" lang="zh-CN">
          {w.z}
        </span>
        <span className="grow min-w-0">
          <Py p={w.p} />
          <small className="truncate">{w.en}</small>
        </span>
        {s.saved.includes(w.z) && <Bookmark fill="currentColor" size={16} />}
      </button>
      <AudioButton z={w.z} />
    </div>
  )
}
export function Lesson({ n }: { n: number }) {
  const s = useProfile(),
    { open } = useNav(),
    l = lessons[n]
  return (
    <Sheet title={'Lesson ' + (n + 1)}>
      <div className="stack">
        <h1>{l.title}</h1>
        <div className="panel stack">
          <h3>{l.grammar}</h3>
          <p>{l.note}</p>
          <Phrase w={l} show={s.pinyin} />
        </div>
        <Start onClick={() => open({ type: 'session', run: lessonRun(s, n) })}>Study lesson</Start>
        <button
          className="secondary"
          onClick={() =>
            open({
              type: 'session',
              run: run('Grammar practice', [
                lessonTask('blank', n),
                lessonTask('correct', n),
                lessonTask('order', n),
              ]),
            })
          }
        >
          Practise grammar
        </button>
        <div className="between">
          <h2>Vocabulary</h2>
          <button className="link" onClick={() => save({ completed: toggle(s.completed, n) })}>
            {s.completed.includes(n) ? 'Undo completion' : 'Mark complete'}
          </button>
        </div>
        <div className="rows">
          {l.ids.map((z) => (
            <WordRow key={z} w={wordFor(s, z)} />
          ))}
        </div>
      </div>
    </Sheet>
  )
}
export function Dialogue({ n }: { n: number }) {
  const { lines, title } = dialogues[n],
    s = useProfile(),
    { go } = useNav()
  const [branch, choose] = useState(0)
  return (
    <Sheet title={title}>
      <div className="stack">
        <div className="panel">
          <Annotated line={lines[0]} />
        </div>
        {!branch ? (
          <>
            <h3>How would you reply?</h3>
            {[1, 3].map((i) => (
              <button key={i} className="choice" onClick={() => choose(i)}>
                <strong>{lines[i].z}</strong>
                <small>{lines[i].en}</small>
              </button>
            ))}
          </>
        ) : (
          <>
            <div className="panel mine">
              <Annotated line={lines[branch]} />
            </div>
            <div className="panel">
              <Annotated line={lines[branch + 1]} />
            </div>
            <Recorder />
            <button className="link" onClick={() => choose(0)}>
              Try another reply
            </button>
            <Start
              onClick={() => {
                save({ spoken: add(s.spoken, n) })
                activity(0, true)
                go('Learn')
              }}
            >
              Finish dialogue
            </Start>
          </>
        )}
      </div>
    </Sheet>
  )
}

const drills: [string, LucideIcon, Mode | string, string][] = [
  ['Mixed practice', Shuffle, 'mix', 'A little of everything'],
  ['Timed challenge', Hourglass, 'timed', '12 seconds per word'],
  ['Matching pairs', Layers, 'match', 'Connect five words to their meanings'],
  ['Translate', BookOpen, 'translate', 'English to Chinese'],
  ['Dictation', Headphones, 'dictate', 'Type what you hear'],
  ['Pinyin typing', Keyboard, 'pinyin', 'Build a pronunciation from memory'],
  ['Tone pairs', Waves, 'tones', 'Identify two tones'],
  ['Pinyin chart', Volume2, 'sound', 'Sounds, tone changes and contrasts'],
  ['Build sentences', TextCursorInput, 'order', 'Arrange words in order'],
  ['Fill the blank', Pencil, 'blank', 'Find the missing word'],
  ['Error correction', SpellCheck, 'correct', 'Spot the well-formed sentence'],
  ['Custom quiz', ClipboardCheck, 'custom', 'Pick a topic, list or skill'],
]
const mix: Mode[] = ['meaning', 'translate', 'listen', 'pinyin', 'order', 'blank', 'speak']
export function practiceTasks(pool: string[], kind: string, n: number, count: number) {
  const a = shuffle(pool)
  return Array.from({ length: Math.min(count, a.length) }, (_, i): Task => {
    const mode = kind === 'mix' ? mix[i % mix.length] : kind === 'timed' ? 'meaning' : (kind as Mode)
    if (['order', 'blank', 'correct'].includes(mode)) return lessonTask(mode, (n + i) % lessons.length)
    return { kind: mode, z: a[i] }
  })
}
export function Practice() {
  const s = useProfile(),
    { open } = useNav(),
    d = due(s),
    errors = Object.keys(s.mistakes).length
  function start(k: string, title: string) {
    if (k === 'write') return open({ type: 'writing' })
    if (k === 'custom' || k === 'sound' || k === 'match') return open({ type: k })
    const pool =
      k === 'tones'
        ? words.filter((w) => w.z.length === 2 && w.p.split(' ').length === 2).map((w) => w.z)
        : poolFor(s)
    open({
      type: 'session',
      run: run(title, practiceTasks(pool, k, nextLesson(s), 10), { timed: k === 'timed' }),
    })
  }
  return (
    <>
      <div className="pagehead">
        <h1>Practice</h1>
      </div>
      <div className="quick">
        {quick.map(([name, Icon, color, mode]) => (
          <button key={name} className="card" onClick={() => start(mode, name)}>
            <span className={'tile ' + color}>
              <Icon />
            </span>
            {name}
          </button>
        ))}
      </div>
      <div className="twocol">
        <div>
          <Section title="For you" />
          <div className="card rows">
            <Row
              icon={Layers}
              title="Spaced review"
              sub={d.length ? d.length + ' due' : 'All caught up · Practise flashcards'}
              onClick={() =>
                d.length
                  ? open({ type: 'session', run: run('Review', d) })
                  : start('flash', 'Flashcards')
              }
            />
            <Row
              icon={NotebookPen}
              title="Mistake notebook"
              sub={errors + ' to revisit'}
              onClick={() => open({ type: 'mistakes' })}
            />
            {drills.slice(0, 4).map(([name, Icon, k, sub]) => (
              <Row key={name} title={name} icon={Icon} sub={sub} onClick={() => start(k, name)} />
            ))}
          </div>
        </div>
        <div>
          <Section title="Skill drills" />
          <div className="card rows">
            {drills.slice(4).map(([name, Icon, k, sub]) => (
              <Row
                key={name}
                title={name}
                icon={Icon}
                sub={sub}
                color="blue"
                onClick={() => start(k, name)}
              />
            ))}
          </div>
        </div>
      </div>
    </>
  )
}
export function Custom() {
  const s = useProfile(),
    { open } = useNav()
  const [key, set] = useState('Active words'),
    [mode, choose] = useState('mix'),
    [size, count] = useState(10)
  const pools = new Map<string, string[]>([
    ['Active words', poolFor(s)],
    ['Saved', s.saved],
    ['My words', s.custom.map((w) => w.z)],
    ['Entire course', words.map((w) => w.z)],
  ])
  for (const [name, v] of Object.entries(s.lists)) pools.set('List · ' + name, v)
  for (const [i, l] of lessons.entries()) pools.set(i + 1 + ' · ' + l.title, l.ids)
  const pool = pools.get(key)!
  return (
    <Sheet title="Custom quiz">
      <div className="stack">
        <label>
          Vocabulary
          <select value={key} onChange={(e) => set(e.target.value)}>
            {[...pools].map(([k, a]) => (
              <option key={k} value={k}>
                {k} ({a.length})
              </option>
            ))}
          </select>
        </label>
        <label>
          Skill
          <select value={mode} onChange={(e) => choose(e.target.value)}>
            {Object.entries({
              mix: 'Mixed vocabulary',
              meaning: 'Recognize',
              translate: 'Translate',
              flash: 'Flashcards',
              listen: 'Listening',
              speak: 'Speaking',
              dictate: 'Dictation',
              pinyin: 'Pinyin',
            }).map(([k, v]) => (
              <option key={k} value={k}>
                {v}
              </option>
            ))}
          </select>
        </label>
        <label>
          Questions
          <select value={size} onChange={(e) => count(+e.target.value)}>
            {[5, 10, 20, 50].map((n) => (
              <option key={n}>{n}</option>
            ))}
          </select>
        </label>
        {pool.length ? (
          <Start
            onClick={() =>
              open({
                type: 'session',
                run: run(
                  'Custom quiz',
                  shuffle(pool)
                    .slice(0, size)
                    .map((z, i) => ({ kind: mode === 'mix' ? mix[i % 4] : (mode as Mode), z })),
                ),
              })
            }
          >
            Start {Math.min(pool.length, size)} questions
          </Start>
        ) : (
          <p>Add some words to this collection first.</p>
        )}
      </div>
    </Sheet>
  )
}

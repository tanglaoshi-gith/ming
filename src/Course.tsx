import { useState } from 'react'
import { ArrowRight, ArrowUpRight, Bookmark, CheckCircle2, ChevronRight, Plus } from 'lucide-react'
import { useFilter } from './routes'
import { drillRun, mix } from './practice'
import { Shortcuts } from './Home'
import { covers, readingPage, type Cover } from './Features'
import {
  add,
  dialogues,
  due,
  lessons,
  lessonRun,
  grammarRun,
  lessonExposure,
  quantity,
  recallTask,
  scheduleIntroduction,
  weakestSkill,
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
  type Word,
} from './model'
import { activity, save, useProfile } from './store'
import {
  AudioButton,
  Phrase,
  Py,
  Recorder,
  Row,
  Section,
  Segments,
  Sheet,
  Start,
  StudyLine,
  useNav,
} from './ui'
import { Annotated } from './Session'

export function Learn() {
  const s = useProfile(),
    { open } = useNav(),
    n = nextLesson(s)
  const [tab, set] = useFilter('learn', 0),
    [unit, choose] = useFilter('unit', Math.floor(n / 10))
  const group = lessons.slice(unit * 10, unit * 10 + 10)
  const completed = group.filter((_, i) => s.completed.includes(unit * 10 + i)).length
  const lead = Math.floor(n / 10) === unit ? n : unit * 10
  const current = lessons[lead]
  return (
    <>
      <div className="pagehead">
        <h1>Learn</h1>
        <button className="link" onClick={() => open({ type: 'level' })}>
          Level check <ArrowUpRight size={17} />
        </button>
      </div>
      <Segments labels={['Lessons', 'Grammar', 'Stories', 'Dialogues']} value={tab} set={set} />
      <div className="tab-content" key={tab}>
        {tab < 2 ? (
          <>
            <div className="between course-unit">
              <select aria-label="Course unit" value={unit} onChange={(e) => choose(+e.target.value)}>
                {levels.map((x, i) => (
                  <option value={i} key={x}>
                    {i + 1} · {x}
                  </option>
                ))}
              </select>
              <small>
                {completed} / {group.length} complete
              </small>
            </div>
            <div key={unit} className="tab-content">
              <button className="lead-lesson" onClick={() => open({ type: 'lesson', n: lead })}>
                <span className="preview-text">
                  <span className="kicker">
                    {lead === n ? 'Next · ' : ''}Lesson {String(lead + 1).padStart(2, '0')}
                    {s.completed.includes(lead) ? ' · Complete' : ''}
                  </span>
                  <strong>{tab ? current.grammar : current.title}</strong>
                  <small>{tab ? current.title : current.objective}</small>
                  <ArrowRight size={22} />
                </span>
                <span className="lesson-phrase">
                  <span lang="zh-CN">{current.z}</span>
                  {s.pinyin && <Py p={current.p} />}
                </span>
              </button>
              {unit === 0 && tab === 0 && (
                <Row
                  title="Mandarin essentials"
                  sub="Pinyin, tones and characters"
                  onClick={() => open({ type: 'basics' })}
                />
              )}
              <div className="course-list">
                {group.map((l, i) => {
                  const id = i + unit * 10
                  if (id === lead) return null
                  return (
                    <button className="row" key={id} onClick={() => open({ type: 'lesson', n: id })}>
                      <span className="lesson-number">
                        {s.completed.includes(id) ? (
                          <CheckCircle2 size={20} aria-label="Completed" />
                        ) : (
                          String(id + 1).padStart(2, '0')
                        )}
                      </span>
                      <span className="grow">
                        <strong>{tab ? l.grammar : l.title}</strong>
                        <small lang={tab ? 'zh-CN' : undefined}>{tab ? l.z : l.grammar}</small>
                      </span>
                      <ChevronRight size={17} />
                    </button>
                  )
                })}
              </div>
            </div>
          </>
        ) : (
          <ReadingList dialoguesTab={tab === 3} />
        )}
      </div>
    </>
  )
}
const storyCovers: [number, Cover][] = [
  [1, 'tea'],
  [8, 'study'],
]
const dialogueCovers: [number, Cover][] = [
  [8, 'lane'],
  [3, 'tea'],
]
export function ReadingList({ dialoguesTab: d }: { dialoguesTab: boolean }) {
  const s = useProfile(),
    { open } = useNav()
  const a = d ? dialogues : stories,
    features = d ? dialogueCovers : storyCovers
  const level = (i: number) => levels[Math.floor((i * levels.length) / a.length)]
  const completed = (i: number) => (d ? s.spoken : s.read).includes(i)
  return (
    <>
      <div className="shelf">
        {features.map(([i, art]) => (
          <button key={i} className="selection" onClick={() => open(readingPage(d, i))}>
            <span className="photo">
              <img alt="" src={covers[art]} />
            </span>
            <span className="between">
              <span>
                <span className="kicker">{level(i)}</span>
                <strong>{a[i].title}</strong>
              </span>
              {completed(i) ? <CheckCircle2 aria-label="Completed" /> : <ArrowUpRight size={20} />}
            </span>
          </button>
        ))}
      </div>
      <div className="course-list">
        {a.map((l, i) =>
          features.some(([id]) => id === i) ? null : (
            <Row
              key={i}
              title={l.title}
              aside={completed(i) ? <CheckCircle2 aria-label="Completed" /> : undefined}
              sub={level(i)}
              onClick={() => open(readingPage(d, i))}
            />
          ),
        )}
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
    { open, lessonExit } = useNav(),
    l = lessons[n],
    done = s.completed.includes(n)
  const [py, showPy] = useFilter('hintPinyin', s.pinyin),
    [english, showEnglish] = useFilter('hintEnglish', s.english !== false),
    [reply, showReply] = useFilter('showReply', false)
  const example = (
    <div className="between application" id="lesson-example">
      <div>
        <StudyLine w={l.alternate} show={py} compact />
        {english && <p>{l.alternate.en}</p>}
      </div>
      <AudioButton z={l.alternate.z} />
    </div>
  )
  const duration = Math.max(3, Math.round(lessonRun(s, n).tasks.length * 0.45))
  const unit = Math.floor(n / 10)
  return (
    <Sheet title={'Lesson ' + (n + 1)} exit={lessonExit}>
      <article className="lesson-body stack">
        <div>
          <span className="kicker">
            Unit {unit + 1} · {levels[unit]} ·{' '}
            {n < 10 ? 'Beginner' : n < 30 ? 'Elementary' : 'Lower intermediate'}
          </span>
          <h2 className="title">{l.title}</h2>
          <p>{l.objective}</p>
        </div>
        <section className="pattern">
          <Phrase w={l} show={py} translation={english} />
          {n === 0 && (
            <>
              <button
                className="link reply-toggle"
                aria-expanded={reply}
                aria-controls="lesson-example"
                onClick={() => showReply(!reply)}
              >
                {reply ? 'Hide reply' : 'See the reply'}
              </button>
              {reply && example}
            </>
          )}
          <div className="chips justify-center" role="group" aria-label="Hints for both examples">
            <small>Both examples</small>
            <button className="chip" aria-pressed={py} onClick={() => showPy(!py)}>
              Pinyin
            </button>
            <button className="chip" aria-pressed={english} onClick={() => showEnglish(!english)}>
              English
            </button>
          </div>
        </section>
        <div className="lesson-action">
          <small>
            {done ? 'Complete · ' + quantity(l.ids.length, 'word') : lessonExposure(s, n)} · 1 pattern ·
            ~{duration} min
          </small>
          <Start onClick={() => open({ type: 'session', run: lessonRun(s, n) })}>
            {done ? 'Review lesson' : 'Start lesson'}
          </Start>
        </div>
        <section>
          <h2>{l.grammar}</h2>
          <p>{l.note}</p>
          {!(n === 0 && reply) && example}
          <button className="secondary" onClick={() => open({ type: 'session', run: grammarRun(n) })}>
            Practise grammar
          </button>
          {n === 0 && (
            <Row
              title="Introduce yourself"
              sub="Speak or type from memory"
              onClick={() =>
                open({
                  type: 'session',
                  run: run('Introductions', [recallTask('introduce')], { sourceLesson: 0 }),
                })
              }
            />
          )}
          {n === 0 && (
            <Row
              title="Meeting a classmate"
              sub="Listen and introduce yourself"
              onClick={() => open({ type: 'dialogue', n: 0 })}
            />
          )}
        </section>
        <section>
          <h2>Vocabulary</h2>
          <div className="rows">
            {l.ids.map((z) => (
              <WordRow key={z} w={wordFor(s, z)} />
            ))}
          </div>
        </section>
        <div className="completion">
          <small>
            Completion records that you studied this lesson. Review intervals track retention separately.
          </small>
          <button
            className="link"
            onClick={() =>
              save({
                completed: toggle(s.completed, n),
                ...(n === 0 && !done ? { introduction: scheduleIntroduction(s) } : {}),
              })
            }
          >
            {done ? 'Undo completion' : 'Mark complete'}
          </button>
        </div>
        <div className="between">
          {n > 0 && (
            <button className="link" onClick={() => open({ type: 'lesson', n: n - 1 })}>
              ← Previous lesson
            </button>
          )}
          {n + 1 < lessons.length && (
            <button className="link" onClick={() => open({ type: 'lesson', n: n + 1 })}>
              Next lesson <ArrowRight size={17} />
            </button>
          )}
        </div>
      </article>
    </Sheet>
  )
}
export function Dialogue({ n }: { n: number }) {
  const { lines, title } = dialogues[n],
    s = useProfile(),
    { go } = useNav()
  const [branch, choose] = useFilter('reply', 0)
  return (
    <Sheet title={title}>
      <div className="stack">
        <div className="panel">
          <Annotated line={lines[0]} />
        </div>
        {!branch ? (
          <>
            <h2>How would you reply?</h2>
            {[1, 3].map((i) => (
              <button key={i} className="choice" onClick={() => choose(i)}>
                <strong lang="zh-CN">{lines[i].z}</strong>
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

const drills = [
  ['Mixed practice', 'mix'],
  ['Timed challenge', 'timed', '12 sec per word'],
  ['Matching pairs', 'match'],
  ['Translate', 'translate', 'English to Chinese'],
  ['Dictation', 'dictate'],
  ['Pinyin typing', 'pinyin'],
  ['Tone pairs', 'tones'],
  ['Pinyin chart', 'sound'],
  ['Build sentences', 'order'],
  ['Fill the blank', 'blank'],
  ['Error correction', 'correct'],
] as const
export function Practice() {
  const s = useProfile(),
    { open } = useNav(),
    d = due(s),
    errors = Object.keys(s.mistakes).length
  function start(k: string, title: string) {
    if (k === 'write') return open({ type: 'writing' })
    if (k === 'sound' || k === 'match') return open({ type: k })
    open({ type: 'session', run: drillRun(s, k, title) })
  }
  const weak = weakestSkill(s)
  const target: Record<string, string> = {
    Listening: 'listen',
    Recall: 'translate',
    Tones: 'tones',
    Grammar: 'order',
    Pinyin: 'pinyin',
    Writing: 'write',
  }
  return (
    <>
      <div className="pagehead">
        <h1>Practice</h1>
        <button className="link" onClick={() => open({ type: 'custom' })}>
          <Plus size={18} />
          Custom quiz
        </button>
      </div>
      <div className="recommend">
        {d.length ? (
          <Row
            title={'Review ' + quantity(d.length, 'card')}
            sub="Due now"
            onClick={() => open({ type: 'session', run: run('Review', d) })}
          />
        ) : errors ? (
          <Row
            title={'Revisit ' + quantity(errors, 'mistake')}
            sub="Recommended"
            onClick={() => open({ type: 'mistakes' })}
          />
        ) : weak && target[weak[0]] ? (
          <Row
            title={'Practise ' + weak[0].toLowerCase()}
            sub={weak[1].right + ' of ' + weak[1].total + ' correct'}
            onClick={() => start(target[weak[0]], weak[0])}
          />
        ) : (
          <Row
            title="Mandarin essentials"
            sub="Pinyin, tones and characters"
            onClick={() => open({ type: 'basics' })}
          />
        )}
      </div>
      <Shortcuts start={start} bilingual />
      <div className="twocol">
        <div>
          <Section title="Review & quizzes" />
          <div className="card rows">
            {d.length > 0 && (
              <Row
                title="Spaced review"
                sub={d.length + ' due'}
                onClick={() => open({ type: 'session', run: run('Review', d) })}
              />
            )}
            <Row
              title="Mistake notebook"
              sub={errors ? errors + ' to revisit' : undefined}
              onClick={() => open({ type: 'mistakes' })}
            />
            {drills.slice(0, 4).map(([name, k, sub]) => (
              <Row key={k} title={name} sub={sub} onClick={() => start(k, name)} />
            ))}
          </div>
        </div>
        <div>
          <Section title="Skill drills" />
          <div className="card rows">
            {drills.slice(4).map(([name, k]) => (
              <Row key={k} title={name} onClick={() => start(k, name)} />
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
              reverse: 'Reverse flashcards',
              sentence: 'Sentence flashcards',
              characters: 'Character-only flashcards',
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
                    .map((z, i) =>
                      mode === 'reverse'
                        ? { kind: 'flash', z, reverse: true }
                        : mode === 'characters' || mode === 'sentence'
                          ? { kind: 'flash', z, format: mode }
                          : { kind: mode === 'mix' ? mix[i % 4] : (mode as Mode), z },
                    ),
                ),
              })
            }
          >
            Start quiz · {Math.min(pool.length, size)}
          </Start>
        ) : (
          <p>Add words to this list first.</p>
        )}
      </div>
    </Sheet>
  )
}

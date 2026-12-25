import { useState } from 'react'
import {
  ArrowRight,
  Bookmark,
  Check,
  ChevronRight,
  Headphones,
  Layers,
  AudioLines,
  PenLine,
} from 'lucide-react'
import {
  accuracy,
  dailyPlan,
  due,
  emptyDay,
  lessons,
  nextLesson,
  offset,
  placement,
  poolFor,
  run,
  shuffle,
  streak,
  stories,
  today,
  toggle,
  words,
  type Mode,
  type Profile,
} from './model'
import { save, useProfile } from './store'
import { AudioButton, Py, Row, Section, Sheet, Start, useNav } from './ui'

export function Level() {
  const s = useProfile(),
    { open, back } = useNav()
  const [n, setN] = useState(nextLesson(s))
  return (
    <Sheet title="Find your level">
      <div className="stack">
        <p>12 questions to find your starting lesson.</p>
        <Start onClick={() => open({ type: 'session', run: placement() })}>Start level check</Start>
        <label>
          Or choose a lesson
          <select value={n} onChange={(e) => setN(+e.target.value)}>
            {lessons.map((l, i) => (
              <option key={i} value={i}>
                {i + 1}. {l.title}
              </option>
            ))}
          </select>
        </label>
        <button
          className="secondary"
          onClick={() => {
            save({ start: n, placement: true, daily: undefined })
            back()
          }}
        >
          Use lesson {n + 1}
        </button>
      </div>
    </Sheet>
  )
}
export function Week({ s }: { s: Profile }) {
  const day = (new Date().getDay() + 6) % 7
  return (
    <div className="week">
      {['M', 'T', 'W', 'T', 'F', 'S', 'S'].map((l, i) => {
        const d = s.days[offset(i - day)],
          done = d?.seconds >= s.goal * 60
        return (
          <div
            key={i}
            className={i === day ? 'current' : ''}
            aria-current={i === day ? 'date' : undefined}
          >
            <span aria-hidden="true">{l}</span>
            <span className="sr-only">
              {offset(i - day)} · {done ? 'Goal met' : d?.total ? 'Studied' : 'No activity'}
            </span>
            <i className={done ? 'done' : d?.total ? 'started' : ''}>
              {done ? <Check size={14} /> : null}
            </i>
          </div>
        )
      })}
    </div>
  )
}
function DailyGoal() {
  const s = useProfile(),
    day = s.days[today()] ?? emptyDay(),
    { go } = useNav()
  const pct = Math.min(100, Math.floor((day.seconds / (s.goal * 60)) * 100))
  return (
    <button
      className="card goal"
      aria-label={'View progress, ' + Math.floor(day.seconds / 60) + ' of ' + s.goal + ' minutes today'}
      onClick={() => go('Progress')}
    >
      <div className="between">
        <h2>Daily goal</h2>
        <ChevronRight size={19} />
      </div>
      <div className="minutes">
        {Math.floor(day.seconds / 60)} <span>/ {s.goal} min</span>
      </div>
      <progress aria-hidden="true" max={100} value={pct} />
      <Week s={s} />
    </button>
  )
}
function DailyWord() {
  const s = useProfile(),
    { open } = useNav()
  const exampleWords = words.filter(
    (w) => w.z.length >= 2 && lessons.some((l) => l.ids.includes(w.z) && l.z.includes(w.z)),
  )
  const w = exampleWords[Math.floor(Date.parse(today()) / 86400000) % exampleWords.length]
  const line = lessons[w.lesson]
  const saved = s.saved.includes(w.z)
  return (
    <div className="card wordday">
      <div className="between">
        <h2>Word of the day</h2>
        <button
          className="round clear"
          aria-label="Save word"
          aria-pressed={saved}
          onClick={() => save({ saved: toggle(s.saved, w.z) })}
        >
          <Bookmark fill={saved ? 'currentColor' : 'none'} size={21} />
        </button>
      </div>
      <div className="flex gap-4 items-center">
        <button lang="zh-CN" className="word" onClick={() => open({ type: 'word', w })}>
          {w.z}
        </button>
        <AudioButton z={w.z} />
      </div>
      <button className="flex gap-3 items-center text-left" onClick={() => open({ type: 'word', w })}>
        <Py p={w.p} /> <span className="dot" /> {w.en.replaceAll('_', ' ')}
      </button>
      <button onClick={() => open({ type: 'lesson', n: lessons.indexOf(line) })} className="example">
        <strong lang="zh-CN">{line.z}</strong>
        <small>{line.en}</small>
      </button>
    </div>
  )
}
const shortcuts = [
  ['Flashcards', 'flash', Layers],
  ['Listening', 'listen', Headphones],
  ['Speaking', 'speak', AudioLines],
  ['Writing', 'write', PenLine],
] as const
export function Shortcuts({ start }: { start: (mode: Mode, title: string) => void }) {
  return (
    <div className="quick" role="group" aria-label="Practice">
      {shortcuts.map(([name, mode, Icon]) => (
        <button key={mode} className="shortcut" onClick={() => start(mode, name)}>
          <Icon size={23} aria-hidden="true" />
          {name}
        </button>
      ))}
    </div>
  )
}
export function Home() {
  const s = useProfile(),
    { open } = useNav(),
    n = nextLesson(s),
    lesson = lessons[n],
    reviews = due(s)
  const resume = s.daily?.daily === today() && s.daily.index < s.daily.tasks.length ? s.daily : null
  const start = (kind: Mode, title: string) =>
    open({
      type: 'session',
      run: run(
        title,
        shuffle(poolFor(s))
          .slice(0, 10)
          .map((z) => ({ z, kind })),
      ),
    })
  return (
    <>
      <section className="hero">
        <time dateTime={today()}>
          {new Date().toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' })}
        </time>
        <h1>Daily practice</h1>
        <button
          className="launch"
          aria-describedby="session-detail"
          onClick={() => open({ type: 'session', run: dailyPlan(s) })}
        >
          {resume ? 'Resume session' : 'Start session'}
          <span id="session-detail" aria-hidden="true">
            {resume ? resume.index + 1 + ' / ' + resume.tasks.length : s.goal + ' min'}
          </span>
        </button>
      </section>
      <Shortcuts
        start={(mode, name) => (mode === 'write' ? open({ type: 'writing' }) : start(mode, name))}
      />
      <div className="homegrid">
        <section className="card learncard">
          <Section title="Up next" />
          <div className="rows">
            {!s.placement && <Row title="Find your level" onClick={() => open({ type: 'level' })} />}
            <Row
              title={lesson.title}
              sub={'Lesson ' + (n + 1) + ' · ' + lesson.ids.length + ' words'}
              onClick={() => open({ type: 'lesson', n })}
            />
            {reviews.length > 0 && (
              <Row
                title={'Review ' + reviews.length + (reviews.length === 1 ? ' card' : ' cards')}
                onClick={() => open({ type: 'session', run: run('Review', reviews) })}
              />
            )}
          </div>
        </section>
        <DailyGoal />
        <DailyWord />
      </div>
    </>
  )
}
export function Progress() {
  const s = useProfile(),
    { open } = useNav(),
    days = Object.values(s.days)
  const totals = days.reduce(
    (a, d) => ({
      total: a.total + d.total,
      right: a.right + d.right,
      seconds: a.seconds + d.seconds,
      sessions: a.sessions + d.sessions,
    }),
    emptyDay(),
  )
  const seen = new Set([
    ...s.known,
    ...Object.keys(s.cards)
      .filter((k) => !k.startsWith('writing:'))
      .map((k) => k.split(':')[1]),
  ])
  const week = Array.from(
    { length: 7 },
    (_, i) => s.days[offset(i - ((new Date().getDay() + 6) % 7))],
  ).filter((d) => d?.seconds >= s.goal * 60).length
  const weakest = Object.entries(s.skills).sort(
    (a, b) => a[1].right / a[1].total - b[1].right / b[1].total,
  )
  const mistakes = Object.keys(s.mistakes).length
  const cards = Object.values(s.cards)
  const retained = cards.filter((c) => c.scheduled_days >= 7).length
  const level = nextLesson(s)
  return (
    <>
      <div className="pagehead">
        <h1>Progress</h1>
      </div>
      <div className="stats">
        {[
          [streak(s), 'Day streak'],
          [seen.size, 'Words studied'],
          [accuracy(totals), 'Accuracy'],
          [Math.floor(totals.seconds / 60), 'Minutes'],
        ].map(([value, label]) => (
          <div key={label} className="card">
            <b>{value}</b>
            <small>{label}</small>
          </div>
        ))}
      </div>
      <div className="twocol">
        <div className="stack">
          <div className="card stack">
            <h2>Weekly goal</h2>
            <p>
              {week} / {s.weekGoal} days · {s.goal} min per day
            </p>
            <Week s={s} />
          </div>
          <div className="card stack">
            <h2>Last 28 days</h2>
            <div className="calendar">
              {Array.from({ length: 28 }, (_, i) => {
                const date = offset(i - 27),
                  sec = s.days[date]?.seconds ?? 0
                return (
                  <span
                    key={date}
                    title={date + ' · ' + Math.floor(sec / 60) + ' min'}
                    className={sec >= s.goal * 60 ? 'done' : s.days[date]?.total ? 'started' : ''}
                  >
                    {+date.slice(-2)}
                  </span>
                )
              })}
            </div>
            <div className="legend">
              <span>Studied</span>
              <span>Goal met</span>
            </div>
          </div>
          <div className="card stack">
            <h2>Milestones</h2>
            {[
              [totals.sessions > 0, 'First session'],
              [streak(s) >= 7, 'Seven days in a row'],
              [seen.size >= 100, '100 words studied'],
              [s.read.length >= 5, 'Five stories understood'],
              [s.spoken.length >= 10, 'Ten conversations'],
            ].map(([on, name]) => (
              <div key={String(name)} className="flex gap-3 items-center">
                <span className={'badge ' + (on ? 'done' : '')}>
                  {on && <Check size={16} />}
                  <span className="sr-only">{on ? 'Completed' : 'Incomplete'}</span>
                </span>
                {name}
              </div>
            ))}
          </div>
        </div>
        <div className="stack">
          <div className="card stack">
            <h2>Course estimate</h2>
            <h3>{level < 10 ? 'Beginner' : level < 30 ? 'Elementary' : 'Lower intermediate'}</h3>
            <p>
              {s.completed.length} / {lessons.length} lessons · {s.read.length} / {stories.length}{' '}
              stories
            </p>
            {cards.length > 0 && (
              <p>
                {retained} / {cards.length} cards at a 7+ day interval
              </p>
            )}
            <button className="link" onClick={() => open({ type: 'level' })}>
              Check your level <ArrowRight size={16} />
            </button>
          </div>
          {weakest.length > 0 && (
            <div className="card stack">
              <h2>Accuracy by skill</h2>
              {weakest.map(([name, c]) => (
                <div key={name}>
                  <div className="between">
                    {name}
                    <small>
                      {c.right}/{c.total} · {accuracy(c)}
                    </small>
                  </div>
                  <progress max={c.total} value={c.right} />
                </div>
              ))}
              <small>Includes self-ratings.</small>
            </div>
          )}
          {mistakes > 0 && (
            <div className="card rows">
              <Row
                title="Mistake notebook"
                sub={mistakes + ' to revisit'}
                onClick={() => open({ type: 'mistakes' })}
              />
            </div>
          )}
        </div>
      </div>
    </>
  )
}

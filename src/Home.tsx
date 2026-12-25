import { useState } from 'react'
import {
  ArrowRight,
  AudioLines,
  BookOpen,
  Bookmark,
  CalendarDays,
  Check,
  ChevronRight,
  Clock3,
  Compass,
  Headphones,
  Layers3,
  PenLine,
  SlidersHorizontal,
  Sparkles,
  Target,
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
        <span className="tile sage">
          <Compass />
        </span>
        <h2>Start with what you know</h2>
        <p>
          Try 12 short questions on vocabulary, listening and grammar. We’ll suggest where to begin. You
          can change your starting lesson anytime.
        </p>
        <Start onClick={() => open({ type: 'session', run: placement() })}>Start level check</Start>
        <label>
          Or choose your starting lesson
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
          <div key={i} className={i === day ? 'current' : ''}>
            {l}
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
    <button className="card goal" onClick={() => go('Progress')}>
      <div className="between">
        <h2>Daily goal</h2>
        <ChevronRight size={19} />
      </div>
      <div className="flex items-center gap-5">
        <div
          className="ring"
          style={{ background: 'conic-gradient(var(--green) ' + pct + '%, var(--track) 0)' }}
        >
          <div>
            <Target size={31} />
          </div>
        </div>
        <div>
          <div className="minutes">
            {Math.floor(day.seconds / 60)} <span>/ {s.goal} min</span>
          </div>
          <p>{pct === 100 ? 'Goal reached!' : pct + '% complete'}</p>
        </div>
      </div>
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
  const line = lessons.find((l) => l.z.includes(w.z))!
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
export const quick = [
  ['Flashcards', Layers3, 'sage', 'flash'],
  ['Listening', Headphones, 'blue', 'listen'],
  ['Speaking', AudioLines, 'peach', 'speak'],
  ['Writing', PenLine, 'lilac', 'write'],
] as const
export function Home() {
  const s = useProfile(),
    { open, go } = useNav(),
    n = nextLesson(s),
    lesson = lessons[n],
    reviews = due(s)
  const resume = s.daily?.daily === today() && s.daily.index < s.daily.tasks.length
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
      <div className="pagehead">
        <h1>Today</h1>
        <span className="date">
          <CalendarDays size={17} />
          {new Date().toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' })}
        </span>
      </div>
      <div className="homegrid">
        <div className="leftcol">
          <article className="hero">
            <div className="eyebrow">
              <Sparkles size={16} /> {resume ? 'In progress' : 'Personalized for you'}
            </div>
            <h2>Daily practice</h2>
            <div className="meta">
              <Clock3 size={17} /> {s.goal} min <span className="dot" /> 4 skills
            </div>
            <Start onClick={() => open({ type: 'session', run: dailyPlan(s) })}>
              {resume ? 'Resume session' : 'Start session'}
            </Start>
          </article>
          <div>
            <Section title="Quick practice" action="View all" onClick={() => go('Practice')} />
            <div className="quick">
              {quick.map(([name, Icon, color, mode]) => (
                <button
                  className={'card ' + color}
                  key={name}
                  onClick={() => (mode === 'write' ? open({ type: 'writing' }) : start(mode, name))}
                >
                  <span className={'tile ' + color}>
                    <Icon />
                  </span>
                  {name}
                </button>
              ))}
            </div>
          </div>
          <div>
            <Section title="Your learning" action="All lessons" onClick={() => go('Learn')} />
            <div className="card rows">
              {!s.placement && (
                <Row
                  title="Find your level"
                  sub="Take a short check or choose a starting lesson"
                  icon={Compass}
                  color="peach"
                  onClick={() => open({ type: 'level' })}
                />
              )}
              <Row
                title={lesson.title}
                sub={'Lesson ' + (n + 1) + ' · ' + lesson.ids.length + ' words'}
                icon={BookOpen}
                onClick={() => open({ type: 'lesson', n })}
              />
              {reviews.length > 0 && (
                <Row
                  title="Review queue"
                  sub={reviews.length + ' cards ready'}
                  icon={Layers3}
                  color="blue"
                  onClick={() => open({ type: 'session', run: run('Review', reviews) })}
                />
              )}
            </div>
          </div>
        </div>
        <aside>
          <DailyGoal />
          <DailyWord />
        </aside>
      </div>
    </>
  )
}
export function Progress() {
  const s = useProfile(),
    { open, go } = useNav(),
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
  const retained = Object.values(s.cards).filter((c) => c.scheduled_days >= 7).length
  const level = nextLesson(s)
  return (
    <>
      <div className="pagehead">
        <h1>Progress</h1>
        <button className="secondary" onClick={() => open({ type: 'settings' })}>
          <SlidersHorizontal size={17} />
          Settings
        </button>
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
              {week} of {s.weekGoal} days at {s.goal} minutes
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
            <small>Pale green marks activity. Dark green marks a completed goal.</small>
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
                  {on ? <Check size={16} /> : <Target size={16} />}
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
              Based on your starting point and course progress. {s.completed.length} lessons completed,{' '}
              {s.read.length} stories read.
            </p>
            <p>
              {retained} of {Object.keys(s.cards).length} cards have reached a review interval of at
              least one week.
            </p>
            <button className="link" onClick={() => open({ type: 'level' })}>
              Check your level <ArrowRight size={16} />
            </button>
          </div>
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
            <p>
              {weakest.length
                ? 'Try more ' + weakest[0][0].toLowerCase() + ' practice next.'
                : 'Complete practice questions to see your strongest skills.'}{' '}
              Self-ratings count toward accuracy.
            </p>
            <button className="secondary" onClick={() => go('Practice')}>
              Explore practice
            </button>
          </div>
          <div className="card rows">
            <Row
              title="Mistake notebook"
              sub={Object.keys(s.mistakes).length + ' to revisit'}
              icon={BookOpen}
              onClick={() => open({ type: 'mistakes' })}
            />
          </div>
        </div>
      </div>
    </>
  )
}

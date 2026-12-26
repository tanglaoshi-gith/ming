import { useState } from 'react'
import {
  ArrowRight,
  Bookmark,
  Check,
  ChevronRight,
  ArrowUpRight,
  Headphones,
  Layers,
  AudioLines,
  PenLine,
} from 'lucide-react'
import {
  accuracy,
  due,
  emptyDay,
  lessons,
  nextLesson,
  offset,
  placement,
  isNew,
  sum,
  minutesLabel,
  lessonExposure,
  quantity,
  spokenTime,
  recallTask,
  run,
  streak,
  stories,
  today,
  toggle,
  words,
  type Mode,
  type Count,
  type Profile,
} from './model'
import { save, useProfile } from './store'
import { AudioButton, Py, Row, Sheet, Start, useNav } from './ui'
import { FocusChoice } from './Guide'
import { drillRun } from './practice'
import { covers, Features } from './Features'

export function Level() {
  const s = useProfile(),
    { open, back } = useNav()
  const [n, setN] = useState(nextLesson(s))
  return (
    <Sheet title="Level check">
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
            save({ start: n, placement: true })
            back()
          }}
        >
          Use lesson {n + 1}
        </button>
        <details className="study-setup">
          <summary>Study preferences</summary>
          <div className="stack">
            <label>
              Minutes each day
              <select value={s.goal} onChange={(e) => save({ goal: +e.target.value })}>
                {[5, 10, 15, 20, 30].map((m) => (
                  <option key={m}>{m}</option>
                ))}
              </select>
            </label>
            <FocusChoice value={s.focus} choose={(focus) => save({ focus })} />
            <label className="between">
              Pinyin hints
              <input type="checkbox" checked={s.pinyin} onChange={() => save({ pinyin: !s.pinyin })} />
            </label>
            <label className="between">
              Tone colours
              <input type="checkbox" checked={s.tones} onChange={() => save({ tones: !s.tones })} />
            </label>
            <div className="between">
              Test Mandarin audio
              <AudioButton z="你好" />
            </div>
          </div>
        </details>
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
export function DailyMeter() {
  const s = useProfile(),
    { go } = useNav()
  const seconds = s.days[today()]?.seconds ?? 0,
    minutes = Math.floor(seconds / 60)
  const pct = Math.min(100, (seconds / (s.goal * 60)) * 100)
  return (
    <button
      className="daily-meter"
      onClick={() => go('Progress')}
      aria-label={
        'View progress. ' +
        spokenTime(seconds) +
        ' studied today. Goal ' +
        quantity(s.goal, 'minute') +
        '.'
      }
    >
      <svg viewBox="0 0 32 32" width={26} height={26} aria-hidden="true" fill="none">
        <circle cx="16" cy="16" r="13" stroke="var(--track)" strokeWidth="2.8" />
        <circle
          cx="16"
          cy="16"
          r="13"
          stroke="currentColor"
          strokeWidth="2.8"
          pathLength={100}
          strokeDasharray={pct + ' 100'}
          strokeLinecap={pct ? 'round' : 'butt'}
          transform="rotate(-90 16 16)"
        />
        {pct === 100 && <path d="M10 16l4 4 8-8" stroke="currentColor" strokeWidth="2" />}
      </svg>
      <span>
        {seconds > 0 && !minutes ? '<1' : minutes} <span>/ {s.goal} min</span>
      </span>
    </button>
  )
}
const dailyWords = words.filter(
  (w) => w.z.length >= 2 && lessons.some((l) => l.ids.includes(w.z) && l.z.includes(w.z)),
)
function DailyWord() {
  const s = useProfile(),
    { open } = useNav()
  const w = dailyWords[Math.floor(Date.parse(today()) / 86400000) % dailyWords.length]
  const line = lessons[w.lesson]
  const saved = s.saved.includes(w.z)
  return (
    <section className="wordday">
      <div className="between">
        <h2>Word of the day</h2>
        <div className="inline-controls">
          <AudioButton z={w.z} />
          <button
            className="round clear"
            aria-label="Save word"
            aria-pressed={saved}
            onClick={() => save({ saved: toggle(s.saved, w.z) })}
          >
            <Bookmark fill={saved ? 'currentColor' : 'none'} size={20} />
          </button>
        </div>
      </div>
      <button className="daily-word" onClick={() => open({ type: 'word', w })}>
        <span className="word" lang="zh-CN">
          {w.z}
        </span>
        <span className="definition">
          <Py p={w.p} />
          {w.en.replaceAll('_', ' ')}
        </span>
      </button>
      <button onClick={() => open({ type: 'lesson', n: w.lesson })} className="example">
        <span>
          <strong lang="zh-CN">{line.z}</strong>
          <small>{line.en}</small>
        </span>
        <ArrowUpRight size={17} />
      </button>
    </section>
  )
}
const shortcuts = [
  ['Flashcards', 'flash', Layers, '闪卡'],
  ['Listening', 'listen', Headphones, '听力'],
  ['Speaking', 'speak', AudioLines, '口语'],
  ['Writing', 'write', PenLine, '书写'],
] as const
export function Shortcuts({
  start,
  bilingual = false,
}: {
  start: (mode: Mode, title: string) => void
  bilingual?: boolean
}) {
  return (
    <div className="quick" role="group" aria-label="Practice">
      {shortcuts.map(([name, mode, Icon, chinese]) => (
        <button
          key={mode}
          className="shortcut"
          onClick={() => start(mode, name)}
          aria-describedby={bilingual ? 'practice-' + mode : undefined}
        >
          {bilingual ? (
            <span className="practice-glyph" id={'practice-' + mode} lang="zh-CN" aria-hidden="true">
              {chinese}
            </span>
          ) : (
            <span className="practice-icon" aria-hidden="true">
              <Icon size={24} />
            </span>
          )}
          <span className="activity-label">{name}</span>
        </button>
      ))}
    </div>
  )
}
export function Home() {
  const s = useProfile(),
    { open, go } = useNav(),
    n = nextLesson(s),
    lesson = lessons[n],
    reviews = due(s)
  const prompt = s.introduction && s.introduction.date <= today() ? s.introduction.next : undefined
  const start = (kind: Mode, title: string) =>
    open({
      type: 'session',
      run: drillRun(s, kind, title),
    })
  return (
    <>
      <Features />
      <Shortcuts
        start={(mode, name) => (mode === 'write' ? open({ type: 'writing' }) : start(mode, name))}
      />
      {prompt && prompt !== 'done' && (
        <Row
          title="Recall · Introductions"
          sub="Speak or type from memory"
          onClick={() =>
            open({
              type: 'session',
              run: run('Introductions', [recallTask(prompt)], { sourceLesson: 0 }),
            })
          }
        />
      )}
      <div className="homegrid">
        <section className="learncard">
          <div className="between">
            <h2>{isNew(s) ? 'Start here' : 'Up next'}</h2>
            {!s.placement && !isNew(s) ? (
              <button className="link" onClick={() => open({ type: 'level' })}>
                Level check <ArrowUpRight size={16} />
              </button>
            ) : (
              <button className="link" onClick={() => go('Learn')}>
                All lessons <ArrowRight size={16} />
              </button>
            )}
          </div>
          <button className="lesson-preview" onClick={() => open({ type: 'lesson', n })}>
            <span className="photo">
              <img alt="" src={covers.study} />
            </span>
            <span className="preview-text">
              <span className="kicker">
                Lesson {String(n + 1).padStart(2, '0')} · {lessonExposure(s, n)}
              </span>
              <strong>{lesson.title}</strong>
              <small>{lesson.objective}</small>
              <span className="lesson-sample" lang="zh-CN">
                {lesson.z}
              </span>
              <ArrowRight size={23} />
            </span>
          </button>
          {isNew(s) && (
            <Row
              title="Mandarin essentials"
              sub="Pinyin, tones and characters"
              onClick={() => open({ type: 'basics' })}
            />
          )}
          {Object.keys(s.mistakes).length > 0 && (
            <Row
              title="Mistake notebook"
              sub={Object.keys(s.mistakes).length + ' to revisit'}
              onClick={() => open({ type: 'mistakes' })}
            />
          )}
          {reviews.length > 0 && (
            <Row
              title={'Review ' + quantity(reviews.length, 'card')}
              onClick={() => open({ type: 'session', run: run('Review', reviews) })}
            />
          )}
        </section>
        <DailyWord />
      </div>
      <button className="week-link" onClick={() => go('Progress')}>
        <div>
          <h2>This week</h2>
          <small>
            {minutesLabel(
              Array.from(
                { length: 7 },
                (_, i) => s.days[offset(i - ((new Date().getDay() + 6) % 7))]?.seconds ?? 0,
              ).reduce((a, b) => a + b, 0),
            )}
          </small>
        </div>
        <Week s={s} />
        <ChevronRight size={19} />
      </button>
    </>
  )
}
function Month({ s }: { s: Profile }) {
  const [picked, select] = useState(today())
  const day = s.days[picked] ?? emptyDay()
  return (
    <section className="card stack">
      <h2>Last 28 days</h2>
      <div className="calendar">
        {Array.from({ length: 28 }, (_, index) => {
          const date = offset(index - 27)
          const d = s.days[date],
            sec = d?.seconds ?? 0
          const status = sec >= s.goal * 60 ? 'done' : d?.total || sec ? 'started' : ''
          const name = new Date(date + 'T12:00:00').toLocaleDateString('en-US', {
            month: 'long',
            day: 'numeric',
          })
          return (
            <button
              key={date}
              aria-pressed={date === picked}
              onClick={() => select(date)}
              aria-label={
                name +
                ', ' +
                spokenTime(sec) +
                (status === 'done' ? ', goal met' : status === 'started' ? ', studied' : '')
              }
              className={status}
            >
              {+date.slice(-2)}
            </button>
          )
        })}
      </div>
      <div className="legend">
        <span>Studied</span>
        <span>Goal met</span>
      </div>
      <div className="day-summary" role="status">
        <strong>
          {picked === today()
            ? 'Today'
            : new Date(picked + 'T12:00:00').toLocaleDateString('en-US', {
                month: 'short',
                day: 'numeric',
              })}
        </strong>
        <span>
          {minutesLabel(day.seconds)} · {quantity(day.total, 'answer')}
          {!!day.assessed?.total && <> · {fraction(day.assessed)} graded correct</>}
        </span>
      </div>
    </section>
  )
}

const fraction = (c: Count) => (c.total ? c.right + '/' + c.total : '—')
function RoundCounts({ first, retries }: { first: Count; retries: Count }) {
  return (
    <div className="round-counts">
      <span>
        First attempts <b>{fraction(first)}</b>
      </span>
      <span>
        Corrected on retry <b>{fraction(retries)}</b>
      </span>
    </div>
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
  const assessed = sum(Object.values(s.assessed ?? {}))
  const attempts = Object.values(s.attempts ?? {})
  const first = sum(attempts.map((a) => a.first))
  const retries = sum(attempts.map((a) => a.retries))
  const older = {
    total: assessed.total - first.total - retries.total,
    right: assessed.right - first.right - retries.right,
  }
  const confidence = Object.entries(s.confidence ?? {})
  const prior = totals.total - assessed.total - sum(Object.values(s.confidence ?? {})).total
  const weakest = Object.entries(s.assessed ?? {}).sort(
    (a, b) => a[1].right / a[1].total - b[1].right / b[1].total,
  )
  const mistakes = Object.keys(s.mistakes).length
  const cards = Object.values(s.cards)
  const retained = cards.filter((c) => c.scheduled_days >= 7).length
  const established = [...seen].filter(
    (z) =>
      s.known.includes(z) ||
      ['recognition', 'recall'].some((track) => s.cards[track + ':' + z]?.scheduled_days >= 7),
  ).length
  const nextWeek = Array.from({ length: 7 }, (_, i) => offset(i))
  const workload = nextWeek.map(() => 0)
  for (const [key, card] of Object.entries(s.cards)) {
    const z = key.slice(key.indexOf(':') + 1)
    if (s.known.includes(z) || s.suspended?.includes(z)) continue
    const date = today(new Date(card.due))
    const index = date < nextWeek[0] ? 0 : nextWeek.indexOf(date)
    if (index >= 0) workload[index]++
  }
  const reminder =
    Object.entries(s.days).filter(
      ([date, d]) => d.total && (!s.lastExport || date > today(new Date(s.lastExport))),
    ).length >= 7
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
          [
            accuracy(assessed),
            'Graded accuracy · includes retries',
            assessed.total ? fraction(assessed) + ' correct' : undefined,
          ],
          [
            totals.seconds > 0 && totals.seconds < 60 ? '<1 min' : minutesLabel(totals.seconds),
            'Study time',
          ],
        ].map(([value, label, detail]) => (
          <div key={label} className="card">
            <b>
              {value === '<1 min' ? (
                <>
                  <span aria-hidden="true">{value}</span>
                  <span className="sr-only">Less than a minute</span>
                </>
              ) : (
                value
              )}
            </b>
            <small>{label}</small>
            {detail && <small>{detail}</small>}
          </div>
        ))}
      </div>
      {!!attempts.length && <RoundCounts first={first} retries={retries} />}
      <details className="metric-info">
        <summary>How progress is measured</summary>
        <p>
          One answer counts toward your streak. A goal day needs {s.goal} active minutes. Words studied
          include rated, tested and marked-known words. Writing is tracked separately.
        </p>
        <p>
          Graded accuracy includes every graded response, including retries. Self-ratings are separate.
          Listening requires completed playback. A dash means there are no answers in that group.
        </p>
        <p>
          First attempts are the initial answers in each round. Each attempt to correct a miss counts
          once in the retry total, even if it takes several tries. Scheduled card reviews start a new
          round.
        </p>
        {!!assessed.total && <p>All graded attempts · {fraction(assessed)} correct</p>}
        {older.total > 0 && (
          <p>
            Earlier graded answers · {fraction(older)} correct. These count towards overall accuracy. The
            first attempt and retry split is unavailable.
          </p>
        )}
        {prior > 0 && (
          <p>
            Earlier mixed history · {quantity(prior, 'answer')}. Older versions combined self-ratings
            with graded answers. These are excluded from graded accuracy.
          </p>
        )}
      </details>
      <div className="twocol">
        <div className="stack">
          <section className="card stack">
            <h2>Weekly goal</h2>
            <div className="weekly">
              <div className="weekly-ring">
                <svg viewBox="0 0 100 100" aria-hidden="true" fill="none">
                  <circle cx="50" cy="50" r="46" stroke="var(--track)" strokeWidth="4" />
                  <circle
                    cx="50"
                    cy="50"
                    r="46"
                    stroke="var(--bronze)"
                    strokeWidth="4"
                    pathLength="100"
                    strokeDasharray={Math.min(100, (week / s.weekGoal) * 100) + ' 100'}
                    strokeLinecap={week ? 'round' : 'butt'}
                    transform="rotate(-90 50 50)"
                  />
                </svg>
                <span>
                  {week} <small>/ {s.weekGoal}</small>
                </span>
              </div>
              <div className="week-target">
                <p>
                  {s.weekGoal} {s.weekGoal === 1 ? 'day' : 'days'} · {s.goal} min per day
                </p>
                <Week s={s} />
              </div>
            </div>
          </section>
          <Month s={s} />
          {cards.length > 0 && (
            <section className="card stack">
              <h2>Upcoming reviews</h2>
              <div className="forecast">
                {workload.map((n, i) => (
                  <div key={i}>
                    <b>{n}</b>
                    <div style={{ height: Math.round((n * 58) / Math.max(1, ...workload)) + 2 }} />
                    <small>
                      {!i
                        ? 'Today'
                        : new Date(nextWeek[i] + 'T12:00:00').toLocaleDateString('en-GB', {
                            weekday: 'short',
                          })}
                    </small>
                  </div>
                ))}
              </div>
              <small>Cards due by the end of each day. Today includes overdue cards.</small>
              {!!due(s).length && (
                <button
                  className="link"
                  onClick={() => open({ type: 'session', run: run('Review', due(s)) })}
                >
                  Review now <ArrowRight size={16} />
                </button>
              )}
            </section>
          )}
        </div>
        <div className="stack">
          <div className="card stack">
            <h2>Course estimate</h2>
            <h3>{level < 10 ? 'Beginner' : level < 30 ? 'Elementary' : 'Lower intermediate'}</h3>
            <p>
              {s.completed.length} / {lessons.length} lessons · {s.read.length} / {stories.length}{' '}
              stories
            </p>
            {!!seen.size && (
              <p>
                {quantity(seen.size - established, 'word')} in practice · {established} marked known or
                at a 7+ day interval
              </p>
            )}
            {cards.length > 0 && (
              <p>
                {retained} of {quantity(cards.length, 'card')} at a 7+ day interval
              </p>
            )}
            <button className="link" onClick={() => open({ type: 'level' })}>
              Level check <ArrowRight size={16} />
            </button>
          </div>
          <div className="card stack">
            <h2>Milestones</h2>
            {[
              [totals.sessions, 1, 'First session'],
              [streak(s), 7, 'Seven-day streak'],
              [seen.size, 100, '100 words studied'],
              [s.read.length, 5, 'Five stories read'],
              [s.spoken.length, 10, 'Ten conversations'],
            ].map(([count, goal, name]) => (
              <div key={String(name)} className="milestone">
                <span>{name}</span>
                {count >= goal ? (
                  <Check aria-label="Completed" size={18} />
                ) : (
                  <small>
                    {count} / {goal}
                  </small>
                )}
              </div>
            ))}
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
                  <progress aria-label={name} max={c.total} value={c.right} />
                  {s.attempts?.[name] && <RoundCounts {...s.attempts[name]} />}
                </div>
              ))}
              <small>Graded accuracy · includes retries</small>
            </div>
          )}
          {reminder && (
            <Row
              title="Back up progress"
              sub="At least seven study days since the last export"
              onClick={() => open({ type: 'settings' })}
            />
          )}
          {!!confidence.length && (
            <section className="card stack">
              <h2>Self-rated confidence</h2>
              {confidence.map(([name, c]) => (
                <div key={name} className="between">
                  {name}
                  <small>
                    {c.right}/{c.total} · {accuracy(c)}
                  </small>
                </div>
              ))}
              <small>Hard, Good and Easy count as remembered. Speaking uses your own assessment.</small>
            </section>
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

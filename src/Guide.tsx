import { useMemo, useState } from 'react'
import {
  activeDaily,
  chosenTime,
  dailyPlan,
  goals,
  lessons,
  nextLesson,
  run,
  today,
  type Profile,
  type Run,
} from './model'
import { save, useProfile } from './store'
import { AudioButton, Row, Sheet, Start, useNav, useVoice } from './ui'

export function planSummary(r: Run) {
  if (r.index > 0 || !r.plan) return r.tasks.length - r.index + ' questions left'
  const { reviews, newWords, exercises } = r.plan
  return [
    reviews && reviews + ' review' + (reviews === 1 ? '' : 's'),
    newWords && newWords + ' new word' + (newWords === 1 ? '' : 's'),
    exercises + ' exercises',
  ]
    .filter(Boolean)
    .join(' · ')
}
export function FocusChoice({
  value,
  choose,
}: {
  value: Profile['focus']
  choose: (focus: Profile['focus']) => void
}) {
  return (
    <label>
      Practice focus
      <select value={value ?? 'balanced'} onChange={(e) => choose(e.target.value as Profile['focus'])}>
        <option value="balanced">Balanced</option>
        <option value="listening">Listening</option>
        <option value="speaking">Speaking</option>
        <option value="vocabulary">Vocabulary</option>
      </select>
    </label>
  )
}
export function Plan() {
  const s = useProfile(),
    { open } = useNav()
  const resume = activeDaily(s)
  const [minutes, set] = useState(chosenTime(s))
  const [focus, choose] = useState(s.focus)
  const r = useMemo(() => dailyPlan({ ...s, focus }, minutes), [s, focus, minutes])
  const counts = new Map<string, number>()
  for (const t of r.tasks.slice(r.index)) {
    const label =
      (
        {
          flash: 'Flashcards',
          write: 'Handwriting',
          strokes: 'Stroke count',
          read: 'Reading',
          listen: 'Listening',
          speak: 'Speaking',
          translate: 'Recall',
          meaning: 'Recognition',
        } as Record<string, string>
      )[t.kind] ?? 'Other exercises'
    counts.set(label, (counts.get(label) ?? 0) + 1)
  }
  return (
    <Sheet title="Today’s plan">
      <div className="stack">
        {!resume && (
          <>
            <fieldset>
              <legend>Minutes today</legend>
              <div className="time-picks">
                {goals.map((m) => (
                  <button key={m} aria-pressed={minutes === m} onClick={() => set(m)}>
                    {m}
                  </button>
                ))}
              </div>
            </fieldset>
            <FocusChoice value={focus} choose={choose} />
          </>
        )}
        <div className="panel plan-summary">
          <h3>{planSummary(r)}</h3>
          {[...counts].map(([label, n]) => (
            <div key={label} className="between">
              <span>{label}</span>
              <b>{n}</b>
            </div>
          ))}
        </div>
        {!resume && (
          <small>
            Estimated time. Your daily goal stays at {s.goal} minutes. Practice focus applies to future
            plans.
          </small>
        )}
        <Start
          onClick={() => {
            save({ plan: { date: today(), minutes }, focus })
            open({ type: 'session', run: r })
          }}
        >
          {resume ? 'Resume session' : 'Start session'}
        </Start>
      </div>
    </Sheet>
  )
}
export function AudioHelp() {
  return (
    <details className="audio-help">
      <summary>Audio help</summary>
      <p>
        Turn up the volume and check your audio output. On iPhone, download a Chinese (Mainland) voice in
        Settings under Accessibility. Reopen Ming, then try the audio again.
      </p>
      <p>
        Only local voices are used. You can practise by reading without affecting listening accuracy.
      </p>
    </details>
  )
}
export function Basics() {
  const { open } = useNav(),
    s = useProfile(),
    voice = useVoice()
  const n = nextLesson(s)
  const [piece, set] = useState(2)
  const pieces = [
    ['日', 'rì', 'sun'],
    ['月', 'yuè', 'moon'],
    ['明', 'míng', 'bright'],
  ]
  return (
    <Sheet title="Mandarin essentials">
      <div className="stack basics">
        <h2 className="title">Sounds & characters</h2>
        <section>
          <h2>Read pinyin</h2>
          <p>
            Pinyin spells Mandarin sounds using Latin letters. In mā, the initial m meets the final a.
            The mark above the vowel tells you the tone.
          </p>
          <div className="between">
            <span className="han" lang="zh-CN">
              你好
            </span>
            <span>nǐ hǎo · hello</span>
            <AudioButton z="你好" />
          </div>
          {!voice && <AudioHelp />}
          <p>
            Two third tones together change in speech. In 你好, the first sounds like ní. The written
            tones stay nǐ hǎo.
          </p>
          <Row
            title="Pinyin chart"
            sub="Four tones, a neutral tone and common syllables"
            onClick={() => open({ type: 'sound' })}
          />
        </section>
        <section>
          <h2>Look inside 明</h2>
          <p>Think of the sun and moon together to remember the character for bright.</p>
          <div className="parts">
            {pieces.map(([z], i) => (
              <button key={z} aria-pressed={piece === i} onClick={() => set(i)} lang="zh-CN">
                {z}
              </button>
            ))}
          </div>
          <div className="between" role="status">
            <span>{pieces[piece].slice(1).join(' · ')}</span>
            <AudioButton z={pieces[piece][0]} />
          </div>
          <p>
            Strokes often go from top to bottom and left to right. Watch the order, then trace each
            stroke.
          </p>
          <Row
            title="Write 明"
            onClick={() => open({ type: 'session', run: run('Writing', [{ kind: 'write', z: '明' }]) })}
          />
        </section>
        <section>
          <h2>Type in Mandarin</h2>
          <p>
            Enable the simplified Chinese pinyin keyboard, type nihao and choose 你好. In Ming’s pinyin
            exercises you can also type ni3 hao3.
          </p>
        </section>
        <Start onClick={() => open({ type: 'lesson', n })}>
          {'Lesson ' + (n + 1) + ' · ' + lessons[n].title}
        </Start>
      </div>
    </Sheet>
  )
}

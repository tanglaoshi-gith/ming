import { useMemo, useRef, useState } from 'react'
import {
  activeDaily,
  chosenTime,
  dailyPlan,
  goals,
  isAudio,
  lessons,
  nextLesson,
  quantity,
  run,
  today,
  type Profile,
  type Run,
  type Mode,
} from './model'
import { save, useProfile } from './store'
import { AudioButton, playbackFailed, Row, Sheet, Start, useNav, useVoice } from './ui'

export function planSummary(r: Run) {
  if (r.index > 0 || !r.plan) return quantity(r.tasks.length - r.index, 'question') + ' left'
  const { reviews, newWords, exercises } = r.plan
  return [
    reviews && quantity(reviews, 'review'),
    newWords && quantity(newWords, 'new word'),
    quantity(exercises, 'exercise'),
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
const activities: Record<Mode, string> = {
  flash: 'Flashcards',
  write: 'Handwriting',
  strokes: 'Stroke count',
  read: 'Story reading',
  listen: 'Listening',
  speak: 'Speaking',
  translate: 'Recall',
  meaning: 'Recognition',
  order: 'Sentence building',
  blank: 'Fill the blank',
  correct: 'Error correction',
  pinyin: 'Pinyin typing',
  tones: 'Tone pairs',
  dictate: 'Dictation',
}
export function Plan() {
  const s = useProfile(),
    { open } = useNav()
  const resume = activeDaily(s)
  const starting = useRef(false)
  const voice = useVoice()
  const [reading, switchToReading] = useState(!!resume?.readingMode)
  const [minutes, set] = useState(chosenTime(s))
  const [focus, choose] = useState(s.focus)
  const r = useMemo(() => dailyPlan({ ...s, focus }, minutes), [s, focus, minutes])
  const counts = new Map<string, number>()
  const remaining = r.tasks.slice(r.index)
  const audioCount = remaining.filter(isAudio).length
  for (const t of remaining) {
    const label = t.reading || (reading && isAudio(t)) ? 'Reading practice' : activities[t.kind]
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
          <h3>{resume ? quantity(remaining.length, 'question') + ' left' : planSummary(r)}</h3>
          {[...counts].map(([label, n]) => (
            <div key={label} className="between">
              <span>{label}</span>
              <b>{n}</b>
            </div>
          ))}
        </div>
        {audioCount > 0 && (
          <div className="plan-audio">
            <label className="between">
              <span>Use reading for {quantity(audioCount, 'audio question')}</span>
              <input
                type="checkbox"
                checked={reading}
                onChange={(e) => switchToReading(e.target.checked)}
              />
            </label>
            <small role="status">
              {reading
                ? 'These answers count towards reading. You can try audio again during practice.'
                : !voice
                  ? 'No local Mandarin voice detected. Audio questions will pause until you can play them or switch to reading.'
                  : playbackFailed()
                    ? 'Playback failed earlier. You can try again at each audio question or switch to reading now.'
                    : 'Audio questions require playback.'}
            </small>
          </div>
        )}
        {resume ? (
          <small>
            Duration and focus changes apply to your next session. This plan keeps your place.
          </small>
        ) : (
          <small>
            Estimated time. Your daily goal stays at {s.goal} minutes. Practice focus applies to future
            plans.
          </small>
        )}
        <Start
          onClick={async () => {
            if (starting.current) return
            starting.current = true
            const dialog = document.querySelector('dialog[open]')
            const next = { ...r, readingMode: reading }
            // A reload will prefer IndexedDB over the browser history entry.
            // Commit the audio choice before showing the resumed question.
            if (resume) await save({ daily: next })
            else
              await save({
                plan: { date: today(), minutes },
                focus,
                ...(reading ? { daily: next } : {}),
              })
            if (dialog?.isConnected) open({ type: 'session', run: next })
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

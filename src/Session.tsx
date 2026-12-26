import { useEffect, useRef, useState } from 'react'
import type { Grade } from 'ts-fsrs'
import {
  add,
  emptyDay,
  accuracy,
  asReading,
  count,
  encountered,
  interval,
  isAudio,
  isRating,
  lessonPrompt,
  missedRun,
  run,
  scheduledCard,
  skill,
  type Profile,
  correctPinyin,
  examples,
  lessons,
  normalized,
  placementLevel,
  score,
  shuffle,
  stories,
  today,
  tone,
  wordFor,
  words,
  type Run,
  type Task,
  type Word,
} from './model'
import { getState, save, useProfile } from './store'
import { AudioButton, Phrase, Py, Recorder, Sheet, Start, stopSpeech, useNav, useVoice } from './ui'
import { say } from './ui'
import { checkpoint } from './routes'
import { AudioHelp } from './Guide'
import { Writer, StrokeCount } from './Writing'

export function Annotated({
  line,
}: {
  line: (typeof stories)[number] | { z: string; tokens: string[]; en: string; p: string }
}) {
  const s = useProfile(),
    { open } = useNav()
  const [py, showPy] = useState(false),
    [en, showEn] = useState(false)
  const [highlight, toggle] = useState(false)
  const reading = 'q' in line
  const tokens = line.tokens.filter((z) => wordFor(s, z).en)
  const seen = tokens.filter((z) => encountered(s, z)).length
  const sentences = line.z.match(/[^。！？]+[。！？]?/g) ?? [line.z]
  return (
    <div className="stack text-left">
      {reading && (
        <div className="reader-meta">
          <small>{line.z.replace(/[^\p{Script=Han}]/gu, '').length} characters</small>
          <button className="link" aria-pressed={highlight} onClick={() => toggle(!highlight)}>
            {Math.round((100 * seen) / Math.max(1, tokens.length))}% familiar
          </button>
        </div>
      )}
      {highlight && (
        <small>
          Highlighted words have a practice card or are marked known. Repeated words count each time.
        </small>
      )}
      <div className="reading" lang="zh-CN">
        {line.tokens.map((k, i) => {
          const w = wordFor(s, k)
          return w.en ? (
            <button
              key={i}
              className={highlight && encountered(s, k) ? 'familiar' : ''}
              onClick={() => open({ type: 'word', w })}
            >
              {k}
            </button>
          ) : (
            k
          )
        })}
      </div>
      {py && <Py p={line.p} />}
      {en && <p>{line.en}</p>}
      {reading && sentences.length > 1 && (
        <details className="sentence-audio">
          <summary>Listen by sentence</summary>
          {sentences.map((z, i) => (
            <div className="between" key={i}>
              <span lang="zh-CN">{z}</span>
              <AudioButton z={z} />
            </div>
          ))}
        </details>
      )}
      <div className="reading-actions flex flex-wrap gap-2 items-center">
        <AudioButton z={line.z} />
        <AudioButton z={line.z} slow />
        <button className="chip" aria-pressed={py} onClick={() => showPy(!py)}>
          Pinyin
        </button>
        <button className="chip" aria-pressed={en} onClick={() => showEn(!en)}>
          English
        </button>
      </div>
    </div>
  )
}
function choices(t: Task, w: Word) {
  const l = lessonPrompt(t)
  const others = shuffle(words.filter((a) => a.z !== w.z && a.en !== w.en && a.p !== w.p))
  const local = shuffle(others.filter((x) => x.lesson === w.lesson))
  const pool = [...local, ...others]
  function pick(a: string, b: string[]) {
    return { answer: a, options: shuffle([...new Set([a, ...b])].slice(0, 4)) }
  }
  if (t.kind === 'read') {
    const story = stories[t.n!]
    return pick(story.options[0], story.options.slice(1))
  }
  if (t.kind === 'blank') {
    const index = Math.max(1, Math.floor(l.parts.length / 2))
    return {
      ...pick(
        l.parts[index],
        t.n === 0
          ? ['很', '和', '已经']
          : shuffle(
              [
                '和',
                '不',
                '已经',
                '到',
                '开',
                '想',
                '很',
                '去',
                '他',
                '明天',
                '什么',
                '名字',
                '有',
                '每',
                '能',
                '吧',
                '跟',
                '比',
              ].filter((k) => !l.z.includes(k)),
            ),
      ),
      question: l.parts.map((x, i) => (i === index ? ' ____ ' : x)).join(''),
    }
  }
  if (t.kind === 'correct') {
    return pick(l.z, [l.wrong])
  }
  if (t.kind === 'tones')
    return pick(
      w.p
        .split(' ')
        .map((p) => tone(p))
        .join(' + '),
      pool
        .filter((x) => x.p.split(' ').length === w.p.split(' ').length)
        .map((x) =>
          x.p
            .split(' ')
            .map((p) => tone(p))
            .join(' + '),
        ),
    )
  if (t.kind === 'translate')
    return pick(
      w.z,
      pool.map((x) => x.z),
    )
  return pick(
    w.en,
    pool.map((x) => x.en),
  )
}
function ListeningGate({ z, heard, read }: { z: string; heard: () => void; read: () => void }) {
  const voice = useVoice()
  const [failed, fail] = useState(false)
  const [checking, check] = useState(false)
  const problem = failed || !voice
  const retry = () => {
    check(true)
    say(
      z,
      false,
      () => {
        fail(true)
        check(false)
      },
      undefined,
      heard,
    )
  }
  return (
    <div className="listening-gate stack">
      <h2>{problem ? 'Check your audio' : 'Listen first'}</h2>
      <p role="status">
        {checking
          ? 'Playing…'
          : failed
            ? 'Playback failed. No attempt recorded.'
            : !voice
              ? 'No local Mandarin voice detected. No attempt recorded.'
              : 'Play the word to hear it before answering.'}
      </p>
      {problem ? (
        <button className="primary" onClick={retry}>
          Retry audio
        </button>
      ) : (
        <div className="listen">
          <AudioButton label="Play recording" z={z} onFail={() => fail(true)} onHeard={heard} />
          <AudioButton label="Play slowly" z={z} slow onFail={() => fail(true)} onHeard={heard} />
        </div>
      )}
      <button className="secondary" onClick={read}>
        Switch to reading
      </button>
      <small>Reading answers are scored separately.</small>
      <AudioHelp />
    </div>
  )
}
function explain(t: Task, answer: string, correct: string, entered: string) {
  const s = getState()
  const options = wordFor(s, answer)
  const word = wordFor(s, correct)
  if (t.kind === 'blank') {
    if (t.n === 0 && correct === '什么')
      return (
        (answer === '很'
          ? '很 means “very” and usually comes before an adjective. 我很好 means “I’m very well”. '
          : options.en
            ? answer + ' means “' + options.en + '”. '
            : '') + '什么 means “what”. It takes the place of the name in this question.'
      )
    return (
      (options.en ? answer + ' means “' + options.en + '”. ' : '') +
      (word.en ? correct + ' means “' + word.en + '”.' : '')
    )
  }
  if (t.kind === 'order') {
    const parts = lessonPrompt(t).parts
    return entered
      ? 'Your order was ' + entered + '. Start with ' + parts.slice(0, 2).join('') + '.'
      : 'Start with ' + parts.slice(0, 2).join('') + '.'
  }
  if (t.kind === 'correct')
    return answer ? 'Compare the word order in ' + answer + ' with the example below.' : ''
  if (t.kind === 'tones')
    return answer ? 'You chose ' + answer + '. Match each tone mark to its syllable.' : ''
  if (t.kind === 'pinyin' || t.kind === 'dictate')
    return entered ? 'You entered “' + entered + '”. Compare the spelling and tones above.' : ''
  if (t.kind === 'write') return 'Watch the stroke order and try again from the notebook.'
  if (t.kind === 'strokes') return 'Watch the stroke order to see where each stroke starts and ends.'
  if (t.kind === 'read') return 'Answer · ' + correct
  if (t.kind === 'translate')
    return (
      (options.en ? answer + ' means “' + options.en + '”. ' : '') + 'The answer is ' + correct + '.'
    )
  return 'Answer · ' + correct
}
function RatingButtons({ t, advance }: { t: Task; advance: (grade: Grade) => void }) {
  const s = useProfile(),
    now = new Date()
  return (
    <div className="ratings">
      {['Again', 'Hard', 'Good', 'Easy'].map((name, i) => {
        const g = (i + 1) as Grade
        const c = scheduledCard(s, t, g, now)
        return (
          <button
            key={name}
            onClick={() => advance(g)}
            aria-label={name}
            aria-describedby={'interval-' + i}
          >
            {name}
            <small id={'interval-' + i}>{c ? interval(c.due, now) : 'Unscheduled'}</small>
          </button>
        )
      })}
    </div>
  )
}
function shortcuts(e: KeyboardEvent) {
  if (e.ctrlKey || e.altKey || e.metaKey || e.repeat || document.querySelector('dialog[open]')) return
  const el = e.target as HTMLElement
  if (el.closest('textarea,input,select,[contenteditable]')) return
  const main = document.querySelector('main.study-page')
  if (!main) return
  let button: HTMLButtonElement | undefined | null
  if (/^[1-9]$/.test(e.key))
    button = main.querySelectorAll<HTMLButtonElement>(
      '.ratings button,.options button,.exercise-order .chips button',
    )[+e.key - 1]
  else if (e.key === ' ' || e.key === 'Enter') {
    if (el.closest('button,summary,a')) return
    button = main.querySelector<HTMLButtonElement>(
      '.exercise .primary,.listening-gate .primary,.listening-gate .sound,.results .primary',
    )
  } else if (e.key.toLowerCase() === 'p') button = main.querySelector<HTMLButtonElement>('.sound')
  else if (e.key.toLowerCase() === 'u') button = main.querySelector<HTMLButtonElement>('.undo')
  if (button && !button.disabled) {
    e.preventDefault()
    button.click()
  }
}
function Exercise({
  switchMode,
  t,
  advance,
  timed,
  placement,
}: {
  t: Task
  switchMode: () => void
  advance: (g: Grade, heard?: boolean) => void
  timed: boolean
  placement: boolean
}) {
  const s = useProfile(),
    l = lessonPrompt(t)
  const w = t.n !== undefined && t.kind !== 'read' ? l : wordFor(s, t.z)
  const [set] = useState(() => choices(t, w)),
    [input, edit] = useState(''),
    [selected, select] = useState<number[]>([])
  const [chunks] = useState(() => {
      const a = shuffle(l.parts)
      if (a.join('') === l.parts.join('')) a.push(a.shift()!)
      return a
    }),
    [result, mark] = useState<Grade | undefined>(),
    [answer, choose] = useState(''),
    [show, reveal] = useState(false)
  const [seconds, tick] = useState(12),
    [heard, listen] = useState(false),
    voice = useVoice()
  const { kind } = t,
    flash = kind === 'flash',
    reading = kind === 'read',
    writing = kind === 'write' || kind === 'strokes',
    speaking = kind === 'speak'
  const aural = isAudio(t),
    audio = voice
  const ordering = kind === 'order',
    typing = ['dictate', 'pinyin'].includes(kind),
    grammar = ordering || kind === 'blank' || kind === 'correct'
  const reverse = t.reverse || kind === 'translate'
  const title = {
    flash: 'Recall the Chinese',
    meaning: 'Choose the meaning',
    listen: 'What did you hear?',
    translate: 'Choose the Chinese',
    tones: audio ? 'Which tones did you hear?' : 'Choose the tones',
    dictate: 'Type what you hear',
    speak: audio ? 'Listen and repeat' : 'Read aloud',
    order: 'Build the sentence',
    blank: 'Fill in the blank',
    correct: 'Choose the correct sentence',
    write: 'Handwriting',
    strokes: 'Count strokes',
    read: 'Read and answer',
    pinyin: 'Type the pinyin',
  }[kind]
  const wrap = useRef<HTMLDivElement>(null)
  useEffect(() => {
    window.scrollTo(0, 0)
    wrap.current?.focus({ preventScroll: true })
    if (flash && s.autoSpeak && !reverse && voice) say(w.z)
    return stopSpeech
  }, [])
  useEffect(() => {
    if (heard) wrap.current?.focus({ preventScroll: true })
  }, [heard])
  useEffect(() => {
    if (!result) return
    const action = wrap.current?.querySelector<HTMLButtonElement>('.feedback + .primary')
    action?.focus({ preventScroll: true })
    action?.scrollIntoView({ block: 'nearest' })
  }, [result])
  useEffect(() => {
    if (show && flash) {
      wrap.current?.focus({ preventScroll: true })
      wrap.current?.querySelector('.ratings')?.scrollIntoView({ block: 'nearest' })
    }
  }, [show])
  useEffect(() => {
    if (!timed || result || (aural && !heard)) return
    if (seconds <= 0) {
      mark(1)
      return
    }
    const id = setTimeout(() => tick(seconds - 1), 1000)
    return () => clearTimeout(id)
  }, [timed, seconds, result, heard, aural])
  const test = (ok: boolean) => mark(ok ? 3 : 1)
  if (aural && !heard) return <ListeningGate z={w.z} heard={() => listen(true)} read={switchMode} />
  return (
    <div className={'exercise stack exercise-' + kind} ref={wrap} tabIndex={-1} aria-label={title}>
      {!writing && !reading && (!flash || (reverse && !show)) && (
        <div className="eyebrow justify-center">
          {title}
          {timed && ' · ' + seconds + 's'}
        </div>
      )}
      {writing ? (
        <>
          {kind === 'write' ? (
            <Writer z={w.z} complete={test} />
          ) : (
            <StrokeCount z={w.z} complete={test} />
          )}
          {!result && (
            <button className="link self-center" onClick={switchMode}>
              {kind === 'write' ? 'Count strokes instead' : 'Use drawing pad'}
            </button>
          )}
        </>
      ) : reading ? (
        <>
          <small>Tap a word for its meaning</small>
          <Annotated line={stories[t.n!]} />
          <h2>{stories[t.n!].q}</h2>
        </>
      ) : speaking ? (
        <>
          <Phrase w={w} show={s.pinyin} />
          <Recorder />
        </>
      ) : grammar ? (
        <>
          <h2>{l.en}</h2>
          {kind === 'blank' && (
            <div className="sentence" lang="zh-CN">
              {'question' in set ? String(set.question) : ''}
            </div>
          )}
        </>
      ) : aural && !result ? (
        <div className="listen">
          <AudioButton z={w.z} label="Play again" />
          <AudioButton z={w.z} label="Play slowly" />
        </div>
      ) : flash && t.format === 'sentence' && !show && examples[w.z] ? (
        <div className="sentence" lang="zh-CN">
          {examples[w.z].z}
        </div>
      ) : reverse && !show && !result ? (
        <h2 className="my-5">{w.en}</h2>
      ) : (
        <>
          <Phrase
            w={w}
            show={
              !!(
                show ||
                result ||
                (s.pinyin &&
                  t.format !== 'characters' &&
                  kind !== 'pinyin' &&
                  kind !== 'dictate' &&
                  kind !== 'tones' &&
                  !placement)
              )
            }
            translation={show || !!result}
          />
        </>
      )}
      {flash && show && examples[w.z] && (
        <div className="panel text-left">
          <div className="between">
            <strong lang="zh-CN">{examples[w.z].z}</strong>
            <AudioButton z={examples[w.z].z} label={'Play example sentence for ' + w.z} />
          </div>
          {s.pinyin && <Py p={examples[w.z].p} />}
          <p>{examples[w.z].en}</p>
        </div>
      )}
      {flash ? (
        show ? (
          <RatingButtons t={t} advance={advance} />
        ) : (
          <button className="primary" onClick={() => reveal(true)}>
            Show answer
          </button>
        )
      ) : speaking ? (
        <div className="flex justify-center gap-2">
          <button className="secondary" onClick={() => advance(1)}>
            Needs work
          </button>
          <button className="primary" onClick={() => advance(3)}>
            Got it
          </button>
        </div>
      ) : writing ? null : ordering ? (
        <>
          <div className="tray">
            {selected.length ? (
              selected.map((i) => (
                <button
                  disabled={!!result}
                  className="chip"
                  lang="zh-CN"
                  key={i}
                  onClick={() => select(selected.filter((x) => x !== i))}
                >
                  {chunks[i]}
                </button>
              ))
            ) : (
              <small>Tap the words in order</small>
            )}
          </div>
          <div className="chips justify-center" lang="zh-CN">
            {chunks.map((x, i) => (
              <button
                key={i}
                className="chip"
                disabled={selected.includes(i) || !!result}
                onClick={() => select([...selected, i])}
              >
                {x}
              </button>
            ))}
          </div>
          {!result && (
            <button
              className="primary"
              disabled={selected.length !== chunks.length}
              onClick={() => test(selected.map((i) => chunks[i]).join('') === l.parts.join(''))}
            >
              Check answer
            </button>
          )}
        </>
      ) : typing ? (
        <form
          className="stack"
          onSubmit={(e) => {
            e.preventDefault()
            if (!result)
              test(
                correctPinyin(input, w.p) ||
                  (kind === 'dictate' && normalized(input) === normalized(w.z)),
              )
          }}
        >
          <input
            required
            autoCapitalize="off"
            autoCorrect="off"
            spellCheck={false}
            aria-label="Your answer"
            disabled={!!result}
            value={input}
            placeholder={kind === 'dictate' ? 'Chinese or pinyin' : 'nǐ hǎo, ni3 hao3 or ni hao'}
            onChange={(e) => edit(e.target.value)}
          />
          {!result && <button className="primary">Check answer</button>}
        </form>
      ) : (
        <div
          className={kind === 'correct' ? 'options full' : 'options'}
          lang={grammar || kind === 'translate' ? 'zh-CN' : undefined}
        >
          {set.options.map((x) => (
            <button
              className={result ? (x === set.answer ? 'yes' : x === answer ? 'no' : '') : ''}
              disabled={!!result}
              key={x}
              onClick={() => {
                choose(x)
                test(x === set.answer)
              }}
            >
              {x}
            </button>
          ))}
        </div>
      )}
      {result ? (
        <>
          <div role="status" className={'feedback ' + (result === 1 ? 'no' : 'yes')}>
            <b>{result === 1 ? (seconds === 0 ? 'Time’s up' : 'Incorrect') : 'Correct'}</b>
            {result === 1 && (
              <p>
                {explain(
                  t,
                  answer,
                  set.answer,
                  ordering ? selected.map((i) => chunks[i]).join('') : input,
                )}
              </p>
            )}
            {grammar && (
              <>
                <h3 lang="zh-CN">{l.z}</h3>
                <Py p={l.p} />
                <p>{l.en}</p>
                <p>{l.note}</p>
              </>
            )}
            {reading && <p>{stories[t.n!].en}</p>}
            {kind === 'tones' && <p>Tones · {set.answer}</p>}
          </div>
          <button className="primary" onClick={() => advance(result, heard)}>
            Continue
          </button>
        </>
      ) : (
        !flash &&
        !speaking && (
          <button className="link self-center" onClick={() => (writing ? advance(1) : mark(1))}>
            {writing ? 'Skip for now' : 'I’m not sure'}
          </button>
        )
      )}
    </div>
  )
}
function Results({ r, suggested, pick }: { r: Run; suggested: number; pick: (n: number) => void }) {
  const { go, open } = useNav()
  const s = useProfile()
  const heading = useRef<HTMLHeadingElement>(null)
  const n = placementLevel(r.right)
  const lesson = r.sourceLesson ?? r.lesson
  const rated = r.ratings ?? { total: 0, right: 0 }
  const previous = r.previousAnswers ?? { total: 0, right: 0 }
  const graded = {
    total: r.tasks.length - rated.total - previous.total,
    right: r.right - rated.right - previous.right,
  }
  const missed = r.missed ?? []
  const next = lesson === undefined ? undefined : lesson + 1
  const savedWords = [
    ...new Set(
      r.tasks
        .filter((t) => t.kind === 'read')
        .flatMap((t) => stories[t.n!].tokens.filter((z) => s.saved.includes(z))),
    ),
  ]
  useEffect(() => {
    window.scrollTo(0, 0)
    heading.current?.focus({ preventScroll: true })
  }, [])
  return (
    <div className="stack results">
      <h2 tabIndex={-1} ref={heading}>
        {r.placement
          ? 'Level check complete'
          : r.original
            ? 'Retry complete'
            : r.lesson !== undefined
              ? 'Lesson ' + (r.lesson + 1) + ' complete'
              : 'Session complete'}
      </h2>
      {lesson !== undefined && <p>{lessons[lesson].objective}</p>}
      <div className="result-score">
        {graded.total > 0 && (
          <div>
            <strong>{accuracy(graded)}</strong>
            <span>
              {graded.right} of {graded.total} correct
            </span>
          </div>
        )}
        {rated.total > 0 && (
          <div>
            <strong>
              {rated.right} / {rated.total}
            </strong>
            <span>Confident · self-rated</span>
          </div>
        )}
        {previous.total > 0 && (
          <small>
            Before the update · {previous.right} / {previous.total} passed, including self-ratings
          </small>
        )}
        {r.original && (
          <small>
            Original result · {r.original.right} / {r.original.total} passed
          </small>
        )}
      </div>
      {!!missed.length && (
        <>
          <div className="missed-list">
            {missed.slice(0, 3).map((t, i) => {
              const grammar = t.n !== undefined && t.kind !== 'read'
              const w =
                t.kind === 'read'
                  ? { z: stories[t.n!].title, en: stories[t.n!].q }
                  : grammar
                    ? lessonPrompt(t)
                    : wordFor(s, t.z)
              return (
                <div key={i}>
                  <strong lang={t.kind === 'read' ? 'en' : 'zh-CN'}>{w.z}</strong>
                  <small>{grammar ? lessons[t.n!].note : w.en || skill(t)}</small>
                </div>
              )
            })}
          </div>
          {!r.placement && (
            <Start onClick={() => open({ type: 'session', run: missedRun(r) })}>
              {missed.length === 1
                ? 'Retry missed question'
                : 'Retry ' + missed.length + ' missed questions'}
            </Start>
          )}
        </>
      )}
      {r.placement ? (
        <>
          <p>Suggested start · Lesson {n + 1}</p>
          <select aria-label="Starting lesson" value={suggested} onChange={(e) => pick(+e.target.value)}>
            {lessons.map((l, i) => (
              <option value={i} key={i}>
                {i + 1}. {l.title}
              </option>
            ))}
          </select>
          <Start
            onClick={() => {
              save({ start: suggested, placement: true })
              go('Today')
            }}
          >
            Use this starting point
          </Start>
        </>
      ) : (
        <>
          {lesson !== undefined && (
            <>
              {!missed.length && lesson === 0 && (
                <Start onClick={() => open({ type: 'dialogue', n: 0 })}>
                  Introduce yourself · Dialogue
                </Start>
              )}
              {!missed.length && lesson !== 0 && next !== undefined && lessons[next] && (
                <Start onClick={() => open({ type: 'lesson', n: next })}>
                  Next lesson · {lessons[next].title}
                </Start>
              )}
              <button className="secondary" onClick={() => open({ type: 'lesson', n: lesson })}>
                Continue lesson
              </button>
            </>
          )}
          {savedWords.length > 0 && (
            <button
              className="secondary"
              onClick={() =>
                open({
                  type: 'session',
                  run: run(
                    'Saved from reading',
                    savedWords.map((z) => ({ kind: 'flash', z })),
                  ),
                })
              }
            >
              Practise saved words · {savedWords.length}
            </button>
          )}
          {missed.length > 0 && (
            <button className="link" onClick={() => open({ type: 'mistakes' })}>
              Mistake notebook
            </button>
          )}
          <button
            className={missed.length || lesson !== undefined ? 'secondary' : 'primary'}
            onClick={() => go('Today')}
          >
            Back to Today
          </button>
        </>
      )}
    </div>
  )
}
type Undo = { profile: Profile; run: Run; message: string }
export function Session({ initial }: { initial: Run }) {
  // Pre-update daily sessions have a single aggregate score. Keep it separate.
  const [r, set] = useState<Run>(() =>
    initial.daily && !initial.plan && initial.index && !initial.previousAnswers
      ? { ...initial, previousAnswers: { right: initial.right, total: initial.index } }
      : initial,
  )
  const [suggested, pick] = useState(() => placementLevel(r.right))
  const [undo, remember] = useState<Undo>()
  const submitting = useRef(false)
  const mounted = useRef(true)
  const source = r.tasks[r.index]
  const fallback = !!(source && isAudio(source) && r.readingMode)
  const t = fallback ? asReading(source) : source
  useEffect(() => {
    document.addEventListener('keydown', shortcuts)
    return () => {
      mounted.current = false
      document.removeEventListener('keydown', shortcuts)
    }
  }, [])
  function switchMode() {
    stopSpeech()
    const next: Run = isAudio(source)
      ? { ...r, readingMode: !r.readingMode }
      : {
          ...r,
          tasks: r.tasks.map((item, i) =>
            i === r.index ? { ...item, kind: item.kind === 'write' ? 'strokes' : 'write' } : item,
          ),
        }
    if (r.daily) save({ daily: next })
    checkpoint(next)
    set(next)
  }
  async function advance(g: Grade, heard = false) {
    if (submitting.current || !t || (isAudio(t) && !heard)) return
    stopSpeech()
    const now = new Date(),
      before = getState()
    const next: Run = { ...r, index: r.index + 1, right: r.right + Number(g > 1) }
    if (g === 1) next.missed = [...(r.missed ?? []), t]
    if (isRating(t)) next.ratings = count(r.ratings, g > 1)
    const s = score(before, t, g, r.placement, now, heard)
    if (r.daily) s.daily = next
    if (next.index === r.tasks.length) {
      s.days[today(now)].sessions++
      if (r.lesson !== undefined) s.completed = add(s.completed, r.lesson)
      pick(placementLevel(next.right))
    }
    const card = t.kind === 'flash' && scheduledCard(before, t, g, now)
    submitting.current = true
    const saved = save(s)
    checkpoint(next)
    await saved
    submitting.current = false
    if (!mounted.current) return
    remember(
      t.kind === 'flash'
        ? {
            profile: before,
            run: r,
            message: card ? 'Next review in ' + interval(card.due, now) : 'Rating saved',
          }
        : undefined,
    )
    set(next)
  }
  async function revert() {
    if (!undo || submitting.current) return
    submitting.current = true
    const { profile: before, run: previous } = undo
    const s = getState(),
      day = today(),
      oldDay = before.days[day]
    const days = { ...s.days, [day]: { ...emptyDay(), ...oldDay, seconds: s.days[day]?.seconds ?? 0 } }
    const saved = save({
      days,
      confidence: before.confidence,
      cards: before.cards,
      skills: before.skills,
      mistakes: before.mistakes,
      completed: before.completed,
      ...(previous.daily ? { daily: previous } : {}),
    })
    checkpoint(previous)
    await saved
    submitting.current = false
    remember(undefined)
    set(previous)
  }
  return (
    <Sheet title={r.title} wide>
      {t && (
        <div className="between session-position">
          <progress aria-label="Session position" value={r.index + 1} max={r.tasks.length} />
          <small aria-live="polite">
            {r.index + 1} / {r.tasks.length}
          </small>
        </div>
      )}
      {undo && (
        <div className="undo-row">
          <small role="status">{undo.message}</small>
          <button className="link undo" onClick={revert}>
            Undo
          </button>
        </div>
      )}
      {fallback && (
        <div className="reading-mode between">
          <small>Reading mode · {t.kind === 'meaning' ? 'Recognition' : 'Pinyin'}</small>
          <button className="link" onClick={switchMode}>
            Use audio
          </button>
        </div>
      )}
      {t ? (
        <Exercise
          key={r.index + t.kind}
          t={t}
          advance={advance}
          switchMode={switchMode}
          timed={!!r.timed}
          placement={!!r.placement}
        />
      ) : (
        <Results r={r} suggested={suggested} pick={pick} />
      )}
      {t && (
        <small className="key-hints">
          Space to advance · 1–4 to choose · P to play{undo ? ' · U to undo' : ''}
        </small>
      )}
    </Sheet>
  )
}

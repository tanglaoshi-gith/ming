import { useEffect, useRef, useState } from 'react'
import type { Grade } from 'ts-fsrs'
import {
  add,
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
import { Writer } from './Writing'

export function Annotated({
  line,
}: {
  line: (typeof stories)[number] | { z: string; tokens: string[]; en: string; p: string }
}) {
  const s = useProfile(),
    { open } = useNav()
  const [py, showPy] = useState(false),
    [en, showEn] = useState(false)
  return (
    <div className="stack text-left">
      <div className="reading" lang="zh-CN">
        {line.tokens.map((k, i) => {
          const w = wordFor(s, k)
          return w.en ? (
            <button key={i} onClick={() => open({ type: 'word', w })}>
              {k}
            </button>
          ) : (
            k
          )
        })}
      </div>
      {py && <Py p={line.p} />}
      {en && <p>{line.en}</p>}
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
  const l = lessons[t.n ?? w.lesson ?? 0]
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
        shuffle(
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
function Exercise({
  t,
  advance,
  timed,
  placement,
}: {
  t: Task
  advance: (g: Grade) => void
  timed: boolean
  placement: boolean
}) {
  const s = useProfile(),
    l = lessons[t.n ?? 0]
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
    [failed, fail] = useState(false),
    voice = useVoice()
  const { kind } = t,
    flash = kind === 'flash',
    reading = kind === 'read',
    writing = kind === 'write',
    speaking = kind === 'speak'
  const aural = ['listen', 'dictate', 'tones'].includes(kind),
    audio = voice && !failed
  const ordering = kind === 'order',
    typing = ['dictate', 'pinyin'].includes(kind),
    grammar = ordering || kind === 'blank' || kind === 'correct'
  const reverse = t.reverse || kind === 'translate'
  const title = {
    flash: 'Recall the Chinese',
    meaning: 'Choose the meaning',
    listen: audio ? 'What did you hear?' : 'Choose the meaning',
    translate: 'Choose the Chinese',
    tones: audio ? 'Which tones did you hear?' : 'Choose the tones',
    dictate: audio ? 'Type what you hear' : 'Type the word or pinyin',
    speak: audio ? 'Listen and repeat' : 'Read aloud',
    order: 'Build the sentence',
    blank: 'Fill in the blank',
    correct: 'Choose the correct sentence',
    write: 'Handwriting',
    read: 'Read and answer',
    pinyin: 'Type the pinyin',
  }[kind]
  const wrap = useRef<HTMLDivElement>(null)
  useEffect(() => {
    wrap.current?.closest('dialog')?.scrollTo(0, 0)
  }, [])
  useEffect(() => {
    if (!timed || result) return
    if (seconds <= 0) {
      mark(1)
      return
    }
    const id = setTimeout(() => tick(seconds - 1), 1000)
    return () => clearTimeout(id)
  }, [timed, seconds, result])
  const test = (ok: boolean) => mark(ok ? 3 : 1)
  return (
    <div className={'exercise stack exercise-' + kind} ref={wrap}>
      {!writing && !reading && (!flash || (reverse && !show)) && (
        <div className="eyebrow justify-center">
          {title}
          {timed && ' · ' + seconds + 's'}
        </div>
      )}
      {writing ? (
        <Writer z={w.z} complete={test} />
      ) : reading ? (
        <>
          <small>Tap a word for its meaning</small>
          <Annotated line={stories[t.n!]} />
          <h3>{stories[t.n!].q}</h3>
        </>
      ) : speaking ? (
        <>
          <Phrase w={w} show={s.pinyin} />
          <Recorder />
        </>
      ) : grammar ? (
        <>
          <h3>{l.en}</h3>
          {kind === 'blank' && (
            <div className="sentence" lang="zh-CN">
              {'question' in set ? String(set.question) : ''}
            </div>
          )}
        </>
      ) : aural && !result && audio ? (
        <div className="listen">
          <AudioButton z={w.z} onFail={() => fail(true)} />
          <AudioButton z={w.z} slow onFail={() => fail(true)} />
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
                (s.pinyin && kind !== 'pinyin' && kind !== 'dictate' && kind !== 'tones' && !placement)
              )
            }
            translation={show || !!result}
          />
          {aural && !audio && !result && <small>No audio. Check Audio help in Settings.</small>}
        </>
      )}
      {flash && show && examples[w.z] && (
        <div className="panel text-left">
          <div className="between">
            <strong lang="zh-CN">{examples[w.z].z}</strong>
            <AudioButton z={examples[w.z].z} />
          </div>
          <p>{examples[w.z].en}</p>
        </div>
      )}
      {flash ? (
        show ? (
          <div className="ratings">
            {['Again', 'Hard', 'Good', 'Easy'].map((name, i) => (
              <button key={name} onClick={() => advance((i + 1) as Grade)}>
                {name}
              </button>
            ))}
          </div>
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
            {grammar && (
              <>
                <h3 lang="zh-CN">{l.z}</h3>
                <Py p={l.p} />
                <p>{l.note}</p>
              </>
            )}
            {reading && <p>{stories[t.n!].en}</p>}
            {kind === 'tones' && <p>Tones · {set.answer}</p>}
          </div>
          <button className="primary" onClick={() => advance(result)}>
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
export function Session({ initial }: { initial: Run }) {
  const [r, set] = useState(initial),
    { go } = useNav()
  const t = r.tasks[r.index],
    n = placementLevel(r.right)
  const [suggested, pick] = useState(n)
  const submitting = useRef(false)
  async function advance(g: Grade) {
    if (submitting.current) return
    stopSpeech()
    const now = new Date()
    const next = { ...r, index: r.index + 1, right: r.right + Number(g > 1) }
    const s = score(getState(), t, g, r.placement, now)
    if (r.daily) s.daily = next
    if (next.index === r.tasks.length) {
      s.days[today(now)].sessions++
      if (r.lesson !== undefined) s.completed = add(s.completed, r.lesson)
      pick(placementLevel(next.right))
    }
    // Persist the answer and resume position together before the next question is visible.
    submitting.current = true
    await save(s)
    submitting.current = false
    set(next)
  }
  return (
    <Sheet title={r.title} wide>
      {t ? (
        <>
          <div className="between session-position">
            <progress aria-label="Session position" value={r.index + 1} max={r.tasks.length} />
            <small>
              {r.index + 1} / {r.tasks.length}
            </small>
          </div>
          <Exercise key={r.index} t={t} advance={advance} timed={!!r.timed} placement={!!r.placement} />
        </>
      ) : (
        <div className="stack text-center">
          <h1>
            {r.placement
              ? 'Level check complete'
              : r.lesson !== undefined
                ? 'Lesson ' + (r.lesson + 1) + ' complete'
                : 'Session complete'}
          </h1>
          <p>
            {r.right} of {r.tasks.length} correct
          </p>
          {r.placement ? (
            <>
              <p>Suggested start · Lesson {n + 1}</p>
              <select
                aria-label="Starting lesson"
                value={suggested}
                onChange={(e) => pick(+e.target.value)}
              >
                {lessons.map((l, i) => (
                  <option value={i} key={i}>
                    {i + 1}. {l.title}
                  </option>
                ))}
              </select>
              <Start
                onClick={() => {
                  save({ start: suggested, placement: true, daily: undefined })
                  go('Today')
                }}
              >
                Use this starting point
              </Start>
            </>
          ) : (
            <button className="primary" onClick={() => go('Today')}>
              Back to Today
            </button>
          )}
        </div>
      )}
    </Sheet>
  )
}

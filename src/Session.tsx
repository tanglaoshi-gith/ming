import { useEffect, useRef, useState } from 'react'
import { CheckCircle2, ChevronRight, RotateCcw } from 'lucide-react'
import type { Grade } from 'ts-fsrs'
import {
  accuracy,
  add,
  correctPinyin,
  examples,
  lessons,
  normalized,
  placementLevel,
  score,
  shuffle,
  skill,
  stories,
  tone,
  wordFor,
  words,
  type Run,
  type Task,
  type Word,
} from './model'
import { activity, getState, save, useProfile } from './store'
import { AudioButton, Phrase, Py, Recorder, Sheet, Start, useNav, useVoice } from './ui'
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
      <div className="flex flex-wrap gap-2 items-center">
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
    flash: t.reverse ? 'Recall the Chinese' : 'Recall the meaning',
    meaning: 'Choose the meaning',
    listen: 'What did you hear?',
    translate: 'Choose the Chinese',
    tones: 'Which tones did you hear?',
    dictate: 'Type what you hear',
    speak: 'Listen and repeat',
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
      <div className="eyebrow justify-center">
        {title}
        {timed && ' · ' + seconds + 's'}
      </div>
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
            <div className="sentence">{'question' in set ? String(set.question) : ''}</div>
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
          {aural && !audio && !result && (
            <small>Reading fallback · No local Mandarin audio. See Settings for voice setup.</small>
          )}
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
          <div className="chips justify-center">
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
            placeholder={kind === 'dictate' ? 'Chinese or pinyin' : 'e.g. ni3 hao3 or nǐ hǎo'}
            onChange={(e) => edit(e.target.value)}
          />
          <small>Use tone marks, numbers or plain pinyin.</small>
          {!result && <button className="primary">Check answer</button>}
        </form>
      ) : (
        <div className={kind === 'correct' ? 'options full' : 'options'}>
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
            <b>{result === 1 ? (seconds === 0 ? 'Time’s up' : 'Review this one') : 'Well done'}</b>
            {grammar && (
              <>
                <h3>{l.z}</h3>
                <Py p={l.p} />
                <p>{l.note}</p>
              </>
            )}
            {reading && <p>{stories[t.n!].en}</p>}
            {kind === 'tones' && <p>Tones · {set.answer}</p>}
          </div>
          <button className="primary" onClick={() => advance(result)}>
            Continue <ChevronRight size={18} />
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
    { go, back } = useNav()
  const t = r.tasks[r.index],
    n = placementLevel(r.right)
  const [suggested, pick] = useState(n)
  function advance(g: Grade) {
    window.speechSynthesis?.cancel()
    const next = { ...r, index: r.index + 1, right: r.right + Number(g > 1) }
    const s = score(getState(), t, g, r.placement)
    if (r.daily) s.daily = next
    if (next.index === r.tasks.length) {
      if (r.lesson !== undefined) s.completed = add(s.completed, r.lesson)
      pick(placementLevel(next.right))
    }
    save(s)
    if (next.index === r.tasks.length) activity(0, true)
    set(next)
  }
  return (
    <Sheet title={r.title} wide>
      {t ? (
        <>
          <div className="between">
            <small>{skill(t)}</small>
            <small>
              {r.index + 1} / {r.tasks.length}
            </small>
          </div>
          <progress aria-label="Session position" value={r.index + 1} max={r.tasks.length} />
          <Exercise key={r.index} t={t} advance={advance} timed={!!r.timed} placement={!!r.placement} />
        </>
      ) : (
        <div className="stack text-center">
          <CheckCircle2 size={54} className="mx-auto accent" />
          <h2>{r.placement ? 'Level check complete' : 'Session complete'}</h2>
          <p>
            {r.right} of {r.tasks.length} correct · {accuracy({ right: r.right, total: r.tasks.length })}
          </p>
          {r.placement ? (
            <>
              <p>We suggest lesson {n + 1}. Earlier lessons stay available in Learn.</p>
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
            <>
              <p>
                {r.lesson !== undefined ? 'Lesson ' + (r.lesson + 1) + ' complete. ' : ''}Your progress
                is saved on this device.
              </p>
              <button className="primary" onClick={() => go('Today')}>
                Back to Today
              </button>
              <button className="link self-center" onClick={back}>
                <RotateCcw size={16} />
                Return to practice
              </button>
            </>
          )}
        </div>
      )}
    </Sheet>
  )
}

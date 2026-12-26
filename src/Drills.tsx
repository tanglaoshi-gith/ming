import { useState } from 'react'
import { lessons, poolFor, quantity, run, score, shuffle, skill, stories, wordFor, words } from './model'
import { activity, getState, save, useProfile } from './store'
import { Row, Sheet, Start, say, useNav, useVoice } from './ui'
export function Mistakes() {
  const s = useProfile(),
    { open } = useNav(),
    tasks = Object.values(s.mistakes).map((t) => ({ ...t, retry: true }))
  return (
    <Sheet title="Mistake notebook">
      <div className="stack">
        {tasks.length ? (
          <>
            <p>Correct answers leave this list.</p>
            <Start onClick={() => open({ type: 'session', run: run('Revisit mistakes', tasks) })}>
              Review {quantity(tasks.length, 'mistake')}
            </Start>
            {tasks.map((t, i) => (
              <Row
                key={i}
                title={t.kind === 'read' ? stories[t.n!].title : t.z}
                sub={skill(t)}
                onClick={() => open({ type: 'session', run: run('Try again', [t]) })}
              />
            ))}
          </>
        ) : (
          <p>No mistakes to review.</p>
        )}
      </div>
    </Sheet>
  )
}
export function Match() {
  const s = useProfile(),
    { back } = useNav()
  const [pairs] = useState(() => {
    const a: string[] = [],
      seen = new Set<string>()
    for (const z of [...shuffle(poolFor(s)), ...lessons[0].ids]) {
      const w = wordFor(s, z)
      if (!seen.has(w.en)) {
        a.push(z)
        seen.add(w.en)
      }
      if (a.length === 5) break
    }
    return a
  })
  const [right] = useState(() => shuffle(pairs)),
    [attempted, remember] = useState<string[]>([]),
    [selected, pick] = useState(''),
    [done, finish] = useState<string[]>([]),
    [text, tell] = useState('Choose Chinese, then its English meaning.')
  function check(z: string) {
    const ok = selected === z
    save(
      score(
        getState(),
        { kind: 'meaning', z: selected, retry: attempted.includes(selected) },
        ok ? 3 : 1,
      ),
    )
    if (!attempted.includes(selected)) remember([...attempted, selected])
    if (ok) {
      finish([...done, z])
      if (done.length === 4) activity(0, true)
    }
    tell(ok ? 'Correct' : 'Try again · ' + selected + ' means ' + wordFor(s, selected).en)
    pick('')
  }
  return (
    <Sheet title="Matching pairs">
      <div className="stack">
        <p role="status">{text}</p>
        <div className="pairs">
          {pairs.map((z, i) => (
            <div className="contents" key={z}>
              <button
                lang="zh-CN"
                disabled={done.includes(z)}
                aria-pressed={selected === z}
                onClick={() => pick(z)}
              >
                {z}
              </button>
              <button disabled={done.includes(right[i])} onClick={() => selected && check(right[i])}>
                {wordFor(s, right[i]).en}
              </button>
            </div>
          ))}
        </div>
        {done.length === 5 && <Start onClick={back}>All matched</Start>}
      </div>
    </Sheet>
  )
}
export function Sounds() {
  const voice = useVoice()
  const [initial, choose] = useState('m'),
    [term, set] = useState('妈')
  const initials = [
    '∅',
    'b',
    'p',
    'm',
    'f',
    'd',
    't',
    'n',
    'l',
    'g',
    'k',
    'h',
    'j',
    'q',
    'x',
    'zh',
    'ch',
    'sh',
    'r',
    'z',
    'c',
    's',
    'y',
    'w',
  ]
  const group = words.filter(
    (w) => w.z.length === 1 && (w.p.match(/^(zh|ch|sh|[bpmfdtnlgkhjqxrzcswy])/)?.[0] ?? '∅') === initial,
  )
  const examples: Record<string, string> = {
    b: '八 bā',
    p: '怕 pà',
    m: '妈 mā',
    f: '发 fā',
    d: '大 dà',
    t: '他 tā',
    n: '你 nǐ',
    l: '来 lái',
    g: '高 gāo',
    k: '看 kàn',
    h: '好 hǎo',
    j: '家 jiā',
    q: '去 qù',
    x: '小 xiǎo',
    zh: '这 zhè',
    ch: '吃 chī',
    sh: '是 shì',
    r: '人 rén',
    z: '早 zǎo',
    c: '菜 cài',
    s: '三 sān',
    y: '有 yǒu',
    w: '我 wǒ',
    '∅': '爱 ài',
  }
  const sounds = [examples[initial], ...group.map((w) => w.z + ' ' + w.p)]
  return (
    <Sheet title="Sound lab">
      <div className="stack">
        {!voice && <p>For audio, set up a Mandarin voice in Settings.</p>}
        <h2>Four tones and a neutral tone</h2>
        <div className="chips">
          {['妈 mā', '麻 má', '马 mǎ', '骂 mà', '吗 ma'].map((x) => (
            <button
              key={x}
              className="chip"
              aria-pressed={term === x[0]}
              onClick={() => {
                set(x[0])
                say(x[0])
              }}
            >
              {x}
            </button>
          ))}
        </div>
        <p>
          1 high and level · 2 rising · 3 low, dipping in isolation · 4 sharply falling · 5 light and
          short.
        </p>
        <h2>Initials and syllables</h2>
        <div className="chips">
          {initials.map((i) => (
            <button
              className="chip"
              key={i}
              aria-pressed={initial === i}
              onClick={() => {
                choose(i)
                say(examples[i][0])
              }}
            >
              {i}
            </button>
          ))}
        </div>
        <div className="chips">
          {[...new Set(sounds)].map((x) => (
            <button key={x} className="chip" onClick={() => say(x[0])}>
              {x}
            </button>
          ))}
        </div>
        <h2>Listen for the difference</h2>
        {[
          '早 zǎo · 找 zhǎo',
          '四 sì · 是 shì',
          '南 nán · 蓝 lán',
          '去 qù · 吃 chī',
          '女 nǚ · 努 nǔ',
        ].map((x) => (
          <div className="chips" key={x}>
            {x.split(' · ').map((y) => (
              <button key={y} className="chip" onClick={() => say(y[0], true)}>
                {y}
              </button>
            ))}
          </div>
        ))}
        <h2>Tone changes in speech</h2>
        {[
          '你好|Before another third tone, the first sounds like a second tone. Listen for ní hǎo.',
          '不是|Before a fourth tone, bù becomes bú.',
          '一个|Before a fourth tone, yī becomes yí.',
          '一天|Before a first, second or third tone, yī becomes yì.',
        ].map((x) => {
          const [z, en] = x.split('|')
          return <Row key={z} title={z} sub={en} onClick={() => say(z, true)} />
        })}
      </div>
    </Sheet>
  )
}

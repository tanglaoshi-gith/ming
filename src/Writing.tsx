import { useEffect, useRef, useState } from 'react'
import type HanziWriter from 'hanzi-writer'
import type { CharacterJson } from 'hanzi-writer'
import { Eye, Play, RotateCcw } from 'lucide-react'
import { characters, due, lessons, nextLesson, run, shuffle } from './model'
import { useProfile } from './store'
import { Row, Sheet, Start, useNav } from './ui'

let strokes: Promise<Record<string, CharacterJson>> | undefined
function load() {
  return (strokes ??= fetch('./data/strokes.json')
    .then((r) => r.json())
    .catch((e) => {
      strokes = undefined
      throw e
    }))
}
const radicals = [
  ['亻', 'person', '你他休住位件作使们便信假借什低但像'],
  ['氵', 'water', '河海洗汉江湖没汤游活法清流汽酒满演'],
  ['扌', 'hand', '打把换找提接持排拍拉挑报挂掉'],
  ['讠', 'speech', '说话语请谢讲认读记让课试诉讨议误谁词'],
  ['口', 'mouth', '吃喝叫听吗呢吧唱味哪问只嘴响'],
  ['女', 'woman', '好她妈姐妹奶姓婚妻'],
  ['木', 'tree', '机杯校林树桥板桌椅样楼村查'],
  ['日', 'sun', '时明晚早昨晴星暖照题暗是日'],
  ['心', 'heart', '想息忘思意感念急总愿您怎'],
  ['忄', 'heart', '快怕情慢懂惯性忙'],
  ['辶', 'movement', '这边进过迟近远运还道送遇通达'],
  ['钅', 'metal', '钱钟铁错银锁'],
  ['艹', 'grass', '花草茶菜药蓝英苦节莓'],
  ['纟', 'silk', '红绿纸线给结练经级'],
  ['宀', 'roof', '家室安完客定字害它容实'],
  ['饣', 'food', '饭馆饿饱饮饺'],
  ['足', 'foot', '跑路踢跳跟跨'],
  ['犭', 'animal', '狗猫猪狼'],
  ['阝', 'city or hill', '都那阳院阴邮附部邻'],
  ['囗', 'enclosure', '国回园图圆围'],
  ['雨', 'rain', '雪零需'],
  ['门', 'gate', '间闪闭'],
  ['火', 'fire', '灯烧烦热炒'],
  ['贝', 'shell', '贵费货负员'],
] as const
const components: Record<string, string> = {
  你: '亻 + 尔',
  好: '女 + 子',
  叫: '口 + 丩',
  们: '亻 + 门',
  他: '亻 + 也',
  她: '女 + 也',
  明: '日 + 月',
  字: '宀 + 子',
  家: '宀 + 豕',
  吗: '口 + 马',
  妈: '女 + 马',
  语: '讠 + 吾',
  休: '亻 + 木',
  谢: '讠 + 射',
  汉: '氵 + 又',
  说: '讠 + 兑',
  林: '木 + 木',
  和: '禾 + 口',
  吃: '口 + 乞',
  认: '讠 + 人',
  问: '门 + 口',
  样: '木 + 羊',
  请: '讠 + 青',
  湖: '氵 + 胡',
  朋: '月 + 月',
  姐: '女 + 且',
  妹: '女 + 未',
  时: '日 + 寸',
  河: '氵 + 可',
  男: '田 + 力',
  想: '相 + 心',
}
export function Writer({ z, complete }: { z: string; complete: (ok: boolean) => void }) {
  const s = useProfile(),
    ref = useRef<HTMLDivElement>(null),
    writer = useRef<HanziWriter | null>(null)
  const memory = (s.cards['writing:' + z]?.reps ?? 0) >= 2
  const [outline, set] = useState(!memory),
    [feedback, setText] = useState(''),
    [error, fail] = useState(false),
    [count, total] = useState(0)
  const group = radicals.find(([, , chars]) => chars.includes(z))
  function quiz(w: HanziWriter) {
    w.cancelQuiz()
    setText('Start with the first stroke.')
    w.quiz({
      onMistake: ({ strokeNum }) => setText('Try stroke ' + (strokeNum + 1) + ' again.'),
      onCorrectStroke: ({ strokeNum }) => setText('Stroke ' + (strokeNum + 1) + ' complete.'),
      onComplete: ({ totalMistakes }) => {
        setText(
          'Character complete' +
            (totalMistakes ? ' · ' + totalMistakes + (totalMistakes === 1 ? ' retry' : ' retries') : ''),
        )
        complete(totalMistakes < 3)
      },
    })
  }
  useEffect(() => {
    let active = true
    Promise.all([load(), import('hanzi-writer')])
      .then(([data, { default: HanziWriter }]) => {
        if (!active || !ref.current) return
        if (!data[z]) {
          fail(true)
          return
        }
        total(data[z].strokes.length)
        const canvas = ref.current
        const w = HanziWriter.create(canvas, z, {
          width: 256,
          height: 256,
          padding: 15,
          showCharacter: false,
          showOutline: !memory,
          charDataLoader: (_, ok) => ok(data[z]),
          strokeColor: '#252722',
          radicalColor: '#946938',
          outlineColor: '#dfdcd2',
          drawingColor: '#252722',
          highlightColor: '#998665',
          showHintAfterMisses: 2,
        })
        writer.current = w
        quiz(w)
      })
      .catch(() => fail(true))
    return () => {
      active = false
      writer.current?.cancelQuiz()
      writer.current = null
    }
  }, [z])
  return (
    <div className="stack items-center">
      <h2>
        {memory ? 'Write from memory' : 'Trace the character'} · <span lang="zh-CN">{z}</span>
      </h2>
      {error ? (
        <p>Stroke data unavailable. Reconnect to load practice.</p>
      ) : (
        <>
          <div ref={ref} className="writing" role="img" aria-label={'Character writing pad for ' + z} />
          <small aria-live="polite">
            {count} {count === 1 ? 'stroke' : 'strokes'} · {feedback}
          </small>
          <div className="flex flex-wrap justify-center gap-2">
            <button
              className="secondary"
              onClick={() => {
                const w = writer.current
                if (w) {
                  w.cancelQuiz()
                  setText('Watch the stroke order…')
                  w.animateCharacter({
                    onComplete: (r) => {
                      if (!r.canceled && writer.current) quiz(w)
                    },
                  })
                }
              }}
            >
              <Play size={16} />
              Watch
            </button>
            <button
              className="secondary"
              onClick={() => {
                if (outline) writer.current?.hideOutline()
                else writer.current?.showOutline()
                set(!outline)
              }}
            >
              <Eye size={16} />
              {outline ? 'Hide' : 'Guide'}
            </button>
            <button
              className="round"
              aria-label="Retry"
              onClick={() => writer.current && quiz(writer.current)}
            >
              <RotateCcw size={19} />
            </button>
          </div>
          {components[z] && (
            <p>
              Components · <span lang="zh-CN">{components[z]}</span>
            </p>
          )}
          {group && (
            <small>
              {group[0]} · {group[1]} component · Also in{' '}
              {[...group[2]]
                .filter((c) => c !== z)
                .slice(0, 4)
                .join(' ')}
            </small>
          )}
        </>
      )}
    </div>
  )
}
export function StrokeCount({ z, complete }: { z: string; complete: (ok: boolean) => void }) {
  const [total, set] = useState(0),
    [choice, pick] = useState(0)
  useEffect(() => {
    load()
      .then((data) => set(data[z]?.strokes.length ?? -1))
      .catch(() => set(-1))
  }, [z])
  const choices = Array.from({ length: 4 }, (_, i) => Math.max(1, total - 2) + i)
  return (
    <div className="stack">
      <h2>How many strokes?</h2>
      <div className="han" lang="zh-CN">
        {z}
      </div>
      {total > 0 ? (
        <div className="options">
          {choices.map((n) => (
            <button
              key={n}
              disabled={!!choice}
              className={choice ? (n === total ? 'yes' : n === choice ? 'no' : '') : ''}
              onClick={() => {
                pick(n)
                complete(n === total)
              }}
            >
              {n}
            </button>
          ))}
        </div>
      ) : (
        <p>{total < 0 ? 'Stroke data unavailable.' : 'Loading…'}</p>
      )}
      {choice > 0 && (
        <p role="status">
          {total} {total === 1 ? 'stroke' : 'strokes'}
        </p>
      )}
      <small>Scored separately from handwriting.</small>
    </div>
  )
}
export function Writing() {
  const s = useProfile(),
    { open } = useNav()
  const [value, set] = useState(lessons[nextLesson(s)].ids.slice(0, 5).join(''))
  const chars = [...new Set(value)].filter((c) => characters.includes(c)),
    queue = due(s).filter((t) => t.kind === 'write')
  const start = (a: string[]) =>
    open({
      type: 'session',
      run: run(
        'Writing',
        a.map((z) => ({ kind: 'write', z })),
      ),
    })
  return (
    <Sheet title="Handwriting">
      <div className="stack">
        <label>
          Characters to practise
          <input value={value} onChange={(e) => set(e.target.value)} maxLength={50} />
        </label>
        {chars.length > 0 ? (
          <Start onClick={() => start(chars)}>
            Practise {chars.length} {chars.length === 1 ? 'character' : 'characters'}
          </Start>
        ) : (
          <p>Enter characters from the course.</p>
        )}
        {chars.length > 0 && [...value].some((c) => !characters.includes(c)) && (
          <small>Only course characters are included.</small>
        )}
        <Row
          title={queue.length ? 'Writing reviews' : '5 random characters'}
          sub={queue.length ? queue.length + ' due' : undefined}
          onClick={() =>
            start(queue.length ? queue.map((t) => t.z) : shuffle([...characters]).slice(0, 5))
          }
        />
        <h2>Components</h2>
        <div className="chips">
          {radicals.map(([c, name, examples]) => (
            <button
              key={c}
              className="chip"
              onClick={() => set([...examples].filter((x) => characters.includes(x)).join(''))}
            >
              {c} · {name}
            </button>
          ))}
        </div>
        <small>
          Stroke data © 1999 Arphic Technology Co., Ltd. No warranty. Redistributable under the{' '}
          <a href="./data/ARPHICPL.TXT" target="_blank">
            Arphic Public License
          </a>
          .
        </small>
      </div>
    </Sheet>
  )
}

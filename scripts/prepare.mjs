import {
  readFileSync as read,
  writeFileSync as write,
  mkdirSync,
  copyFileSync,
  existsSync,
} from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { Resvg } from '@resvg/resvg-js'
import { convert, pinyin } from 'pinyin-pro'
import Papa from 'papaparse'
import assert from 'node:assert/strict'

for (const dir of ['public/data', 'public/icons']) mkdirSync(dir, { recursive: true })
const mark = read('public/mark.svg', 'utf8').replace('rx="18"', 'rx="0"')
for (const width of [180, 192, 512])
  write(
    'public/icons/' + width + '.png',
    new Resvg(mark, { fitTo: { mode: 'width', value: width } }).render().asPng(),
  )
const source = 'node_modules/hanzi-writer-data/'
copyFileSync(source + 'ARPHICPL.TXT', 'public/data/ARPHICPL.TXT')
const table = (name, n, size) => {
  const rows = read('content/' + name + '.txt', 'utf8')
    .trim()
    .split(/\r?\n/)
    .map((x) => x.split('|'))
  assert.equal(rows.length, n, name)
  for (const row of rows) assert(row.length === size && row.every(Boolean), row[0])
  return rows
}
const fixes = {
  得: 'de',
  还: 'hái',
  还钱: 'huán qián',
  长: 'cháng',
  着: 'zhe',
  了: 'le',
  只: 'zhǐ',
  的: 'de',
  呢: 'ne',
  吧: 'ba',
  吗: 'ma',
  谁: 'shéi',
  那: 'nà',
  哪: 'nǎ',
  什么: 'shén me',
  名字: 'míng zi',
  时候: 'shí hou',
  多少: 'duō shao',
  认识: 'rèn shi',
  觉得: 'jué de',
  朋友: 'péng you',
  过: 'guo',
  没: 'méi',
  便宜: 'pián yi',
  东西: 'dōng xi',
  一点儿: 'yì diǎnr',
  有点儿: 'yǒu diǎnr',
  一会儿: 'yí huìr',
  好吃: 'hǎo chī',
  一直: 'yì zhí',
  方便: 'fāng biàn',
  行李: 'xíng li',
  睡着: 'shuì zháo',
  了解: 'liǎo jiě',
  生日: 'shēng rì',
  好: 'hǎo',
  种: 'zhǒng',
  一: 'yī',
  音乐: 'yīn yuè',
  教室: 'jiào shì',
  给: 'gěi',
  了不起: 'liǎo bu qǐ',
  还是: 'hái shi',
  银行: 'yín háng',
  地方: 'dì fang',
  事情: 'shì qing',
  眼睛: 'yǎn jing',
  再见: 'zài jiàn',
  谢谢: 'xiè xie',
  喜欢: 'xǐ huan',
  孩子: 'hái zi',
  学生: 'xué sheng',
  漂亮: 'piào liang',
  明白: 'míng bai',
  知道: 'zhī dao',
  等一下: 'děng yí xià',
}
Object.assign(fixes, {
  切: 'qiē',
  裤子: 'kù zi',
  包子: 'bāo zi',
  饺子: 'jiǎo zi',
  裙子: 'qún zi',
  箱子: 'xiāng zi',
  肚子: 'dù zi',
  妻子: 'qī zi',
  橙子: 'chéng zi',
  例子: 'lì zi',
  关系: 'guān xi',
  舒服: 'shū fu',
  意思: 'yì si',
  消息: 'xiāo xi',
  告诉: 'gào su',
  清楚: 'qīng chu',
  葡萄: 'pú tao',
  月亮: 'yuè liang',
  星星: 'xīng xing',
  热闹: 'rè nao',
  故事: 'gù shi',
  窗户: 'chuāng hu',
  地方: 'dì fang',
})
const py = (z) =>
  fixes[z] ??
  pinyin(z)
    .replace(/ ([。，！？])/g, '$1')
    .replace(/diǎn (ér|er)/g, 'diǎnr')
    .replaceAll('míng zì', 'míng zi')
    .replaceAll('xiě dé', 'xiě de')
    .replaceAll('qǐ dé hěn', 'qǐ de hěn')
    .replaceAll('shuō dé', 'shuō de')
    .replaceAll('shí hòu', 'shí hou')
    .replaceAll('chuāng hù', 'chuāng hu')
    .replaceAll('gào sù', 'gào su')
    .replaceAll('wǎn shàng', 'wǎn shang')
    .replaceAll('péng yǒu', 'péng you')
    .replaceAll('jiǎo zǐ', 'jiǎo zi')
    .replaceAll('我', 'wǒ')
const entries = gunzipSync(read('content/cedict.gz')).toString().split('\n')
const dictionary = [],
  lookup = new Map(),
  syllables = new Map()
function accent(s) {
  if (!syllables.has(s))
    syllables.set(s, convert(s.replaceAll('u:', 'ü').replaceAll('U:', 'Ü').replace(/5$/, '')))
  return syllables.get(s)
}
for (const line of entries) {
  const m = line.match(/^(\S+) (\S+) \[([^\]]+)\] \/(.*)\/\s*$/)
  if (!m) continue
  const [, trad, z, num, en] = m
  const p = num.split(' ').map(accent).join(' ')
  const record = [z, p, en.replaceAll('/', ' · '), trad === z ? '' : trad]
  dictionary.push(record)
  if (!lookup.has(z) || /^[a-z]/.test(num)) lookup.set(z, record)
}
assert.equal(dictionary.length, 125660)
write('public/data/cedict.json', JSON.stringify(dictionary))
const words = [],
  core = new Map()
const corrections = table('corrections', 60, 1).flat()
const applications = table('applications', 60, 3)
const readings = table('lesson-readings', 60, 2)
const orders = new Map(
  read('content/accepted-orders.txt', 'utf8')
    .trim()
    .split(/\r?\n/)
    .map((row) => {
      const [sentence, ...variants] = row.split('|')
      return [sentence, variants]
    }),
)
const groupings = {}
const bySentence = new Map()
function grouped(z, syllables) {
  const p = syllables.replaceAll('-', '')
  assert.equal(z.replace(/[儿。？，！]/g, '').length, syllables.split(/[ -]/).length, z)
  groupings[p] = syllables
  bySentence.set(z, p)
  return p
}
function pattern(lesson, index, z, en, parts) {
  const key = parts.join('')
  const variants = orders.get(key) ?? []
  for (const variant of variants) {
    assert.deepEqual(variant.split(' ').sort(), [...parts].sort(), z)
    assert.notEqual(variant, parts.join(' '))
  }
  orders.delete(key)
  return {
    z,
    en,
    parts,
    p: grouped(z, readings[lesson][index]),
    accepted: variants.map((v) => v.replaceAll(' ', '')),
  }
}
const lessons = table('course', 60, 6).map(([title, grammar, note, example, en, terms], lesson) => {
  const parts = example.replace(/[。？]/g, '').split(' ')
  const z = example.replaceAll(' ', '')
  const ids = terms.split(' ').map((term) => {
    const [z, gloss] = term.split(':')
    assert(gloss && !core.has(z), term)
    const word = { z, p: py(z), en: gloss.replaceAll('_', ' '), lesson }
    words.push(word)
    core.set(z, word)
    return z
  })
  assert.equal(ids.length, 17)
  assert(parts.length >= 3)
  assert.notEqual(corrections[lesson], z)
  const [objective, chunks, meaning] = applications[lesson]
  const line = chunks.replaceAll(' ', '')
  const alternate = pattern(lesson, 1, line, meaning, chunks.replace(/[。？]/g, '').split(' '))
  assert(alternate.parts.length >= 3 && line !== z, title)
  return {
    title,
    grammar,
    note,
    ...pattern(lesson, 0, z, en, parts),
    ids,
    wrong: corrections[lesson],
    objective,
    alternate,
  }
})
assert.equal(orders.size, 0, 'Unknown sentence in accepted orders')
grouped('他叫什么名字？', 'Tā jiào shén-me míng-zi?')
grouped('你好！你叫什么名字？', 'Nǐ hǎo! Nǐ jiào shén-me míng-zi?')
grouped('小林，很高兴认识你！', 'Xiǎo-lín, hěn gāo-xìng rèn-shi nǐ!')
grouped('叫我小王吧。', 'Jiào wǒ Xiǎo-wáng ba.')
grouped('好的，小王！', 'Hǎo de, Xiǎo-wáng!')
grouped('我喝茶。', 'Wǒ hē chá.')
const readingFor = (z) => bySentence.get(z) ?? py(z)
const lexicon = {}
function annotate(z) {
  const tokens = []
  for (let i = 0; i < z.length;) {
    let k = z[i]
    for (let l = Math.min(z.length - i, 4); l > 1; l--) {
      const candidate = z.slice(i, i + l)
      if (['的哥', '十分', '在外', '大一', '再说', '得很'].includes(candidate)) continue
      if (['小王', '小林'].includes(candidate) || core.has(candidate) || lookup.has(candidate)) {
        k = candidate
        break
      }
    }
    if (!core.has(k) && /\p{Script=Han}/u.test(k)) {
      const record =
        { 小王: ['小王', 'Xiǎo Wáng', 'Xiaowang (name)'], 小林: ['小林', 'Xiǎo Lín', 'Xiaolin (name)'] }[
          k
        ] ?? lookup.get(k)
      if (record) lexicon[k] = { z: k, p: record[1], en: record[2] }
      else console.warn('Missing word', k)
    }
    tokens.push(k)
    i += k.length
  }
  return tokens
}
const line = (z, en) => ({ z, en, p: readingFor(z), tokens: annotate(z) })
const stories = table('stories', 20, 7).map(([title, z, en, q, ...options]) => ({
  title,
  ...line(z, en),
  q,
  options,
}))
// A story can use a different reading or sense from the standalone course card.
const storySenses = table('story-senses', 36, 6)
for (const [id, z, p, en, fragment, translation] of storySenses) {
  const story = stories[Number(id) - 1]
  assert(
    story.tokens.includes(z) && story.z.includes(fragment) && fragment.includes(z),
    story.title + ' ' + z,
  )
  story.senses ??= {}
  story.senses[z] = {
    z,
    p,
    en,
    story: Number(id) - 1,
    example: { z: fragment, p: readingFor(fragment), en: translation },
  }
}
const dialogues = table('dialogues', 30, 6).map(([title, ...lines]) => ({
  title,
  lines: lines.map((s) => line(...s.split('/'))),
}))
const examples = table('examples', 236, 2).map(([z, en]) => ({ z, en }))
const contexts = [...lessons, ...examples, ...dialogues.flatMap((d) => d.lines), ...stories].sort(
  (a, b) => a.z.length - b.z.length,
)
const sentences = {}
for (const w of words) {
  const best =
    contexts.find((x) => x.z.includes(w.z) && x.z.length > w.z.length + 1) ??
    contexts.find((x) => x.z.includes(w.z))
  assert(best, 'Missing example for ' + w.z)
  sentences[w.z] = {
    z: best.z,
    en: best.z === '我喝茶。' ? 'I drink tea. When ordering, “I’ll have tea.”' : best.en,
    p: readingFor(best.z),
  }
}
if (process.argv.includes('--review')) {
  const linkedCards = (z) =>
    Object.keys(sentences)
      .filter((k) => sentences[k].z === z)
      .join(' ')
  const rows = lessons.flatMap((l, i) =>
    [l, l.alternate].map((x, j) => [
      'L' + String(i + 1).padStart(2, '0') + (j ? 'B' : 'A'),
      x.z,
      x.p,
      x.en,
      l.objective,
      [x.parts.join(''), ...x.accepted].join(' / '),
      linkedCards(x.z),
      '',
      'Pending',
    ]),
  )
  rows.push([
    'D04',
    '我喝茶。',
    sentences.我.p,
    sentences.我.en,
    'Choosing a drink',
    'Dialogue reply',
    linkedCards('我喝茶。'),
    '',
    'Pending',
  ])
  rows.push([
    'L01C',
    '他叫什么名字？',
    readingFor('他叫什么名字？'),
    'What’s his name?',
    'Ask about a classmate',
    'Self-assessed',
    '',
    '',
    'Pending',
  ])
  const fields = [
    'ID',
    'Chinese',
    'Pinyin',
    'English',
    'Context',
    'Accepted answers',
    'Linked cards',
    'Reviewer',
    'Status',
  ]
  mkdirSync('tmp.local', { recursive: true })
  const output = 'tmp.local/lesson-review.csv'
  write(output, '\uFEFF' + Papa.unparse({ fields, data: rows }, { escapeFormulae: true }), {
    flag: 'wx',
  })
  console.log('Review worksheet', output)
}
const chars = new Set(
  [...JSON.stringify({ lessons, dialogues, stories })].filter((k) => /\p{Script=Han}/u.test(k)),
)
const strokes = {
  notice:
    'Ming course subset, aggregated from Hanzi Writer Data on 2026-12-25. © 1999 Arphic Technology Co., Ltd. Arphic Public License. No warranty.',
}
for (const c of chars) {
  const path = source + c + '.json'
  assert(existsSync(path), c)
  strokes[c] = JSON.parse(read(path, 'utf8'))
}
write('public/data/strokes.json', JSON.stringify(strokes))
write(
  'src/generated.json',
  JSON.stringify({
    version: 1,
    words,
    lessons,
    stories,
    dialogues,
    lexicon,
    sentences,
    groupings,
    characters: [...chars].join(''),
  }),
)
const notices = [
  'Noto Serif SC · Ming course subset · (c) 2017-2024 Adobe (http://www.adobe.com/).\n' +
    read('src/type/OFL.txt', 'utf8'),
]
for (const name of [
  'react',
  'react-dom',
  'scheduler',
  'dexie',
  'ts-fsrs',
  'hanzi-writer',
  'hanzi-writer-data',
  'pinyin-pro',
  '@fontsource-variable/dm-sans',
  '@fontsource-variable/newsreader',
  'lucide-react',
  'papaparse',
  'tailwindcss',
]) {
  const folder = 'node_modules/' + name + '/'
  const file = [
    'LICENSE',
    'LICENSE.txt',
    'LICENSE.md',
    'LICENSE-MIT',
    'ARPHICPL.TXT',
    'LICENSE-MIT.txt',
  ].find((x) => existsSync(folder + x))
  if (file) notices.push(name + '\n' + read(folder + file, 'utf8'))
  else console.warn('Missing license', name)
}
write('public/data/licenses.txt', notices.join('\n\n'))
console.log(
  words.length,
  'words,',
  lessons.length,
  'lessons,',
  stories.length,
  'stories,',
  dialogues.length,
  'conversations,',
  chars.size,
  'characters,',
  dictionary.length,
  'dictionary entries.',
)

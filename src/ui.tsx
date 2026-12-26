import {
  createContext,
  useContext,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type ReactNode,
} from 'react'
import { ArrowLeft, ChevronRight, Mic, Square, Volume2, X } from 'lucide-react'
import { groupings, tone, type Run, type Word } from './model'
import { getState, notify, useProfile } from './store'

export type Page =
  | { type: 'lesson' | 'dialogue'; n: number }
  | { type: 'word'; w: Word }
  | { type: 'session'; run: Run }
  | {
      type:
        | 'settings'
        | 'sound'
        | 'lists'
        | 'custom'
        | 'match'
        | 'mistakes'
        | 'writing'
        | 'level'
        | 'plan'
        | 'basics'
    }
export type Tab = 'Today' | 'Learn' | 'Practice' | 'Library' | 'Progress'
export const Navigation = createContext({
  open: (_p: Page) => {},
  back: () => {},
  go: (_t: Tab) => {},
  lessonExit: '',
  offline: '',
})
export const StudyPage = createContext(false)
export const useNav = () => useContext(Navigation)
export function Row({
  title,
  sub,
  onClick,
  aside,
}: {
  title: string
  sub?: ReactNode
  onClick: () => void
  aside?: ReactNode
}) {
  return (
    <button className="row" onClick={onClick}>
      <span className="grow min-w-0">
        <strong>{title}</strong>
        {sub && <small>{sub}</small>}
      </span>
      {aside ?? <ChevronRight size={18} />}
    </button>
  )
}
export function Start({ children, onClick }: { children: ReactNode; onClick: () => void }) {
  return (
    <button className="primary" onClick={onClick}>
      {children}
    </button>
  )
}
export function Section({ title }: { title: string }) {
  return <h2 className="section">{title}</h2>
}
export function Segments({
  labels,
  value,
  set,
}: {
  labels: string[]
  value: number
  set: (n: number) => void
}) {
  return (
    <div className="segments">
      {labels.map((l, i) => (
        <button key={l} aria-pressed={i === value} onClick={() => set(i)}>
          {l}
        </button>
      ))}
    </div>
  )
}
export function Sheet({
  title,
  children,
  wide = false,
  exit,
}: {
  title: string
  children: ReactNode
  wide?: boolean
  exit?: string
}) {
  const page = useContext(StudyPage)
  const heading = useRef<HTMLHeadingElement>(null)
  const ref = useRef<HTMLDialogElement>(null),
    { back } = useNav()
  useLayoutEffect(() => {
    const el = ref.current
    el?.showModal()
    heading.current?.focus({ preventScroll: true })
    return () => {
      el?.close()
      stopSpeech()
    }
  }, [])
  const Title = page ? 'h1' : 'h2'
  const body = (
    <div className="sheetbody">
      <div className="bar">
        <Title tabIndex={-1} ref={heading}>
          {title}
        </Title>
        {exit ? (
          <button className="lesson-exit" aria-label={exit} onClick={back}>
            <ArrowLeft size={19} aria-hidden="true" />
            <span>{exit}</span>
          </button>
        ) : (
          <button className="round" aria-label="Close" onClick={back}>
            <X size={21} />
          </button>
        )}
      </div>
      {children}
    </div>
  )
  if (page)
    return (
      <main
        className={'study-page' + (wide ? ' wide' : '')}
        aria-label={title}
        onKeyDown={(e) => {
          if (e.key === 'Escape' && !e.defaultPrevented) back()
        }}
      >
        {body}
      </main>
    )
  return (
    <dialog
      ref={ref}
      aria-label={title}
      className={wide ? 'wide' : ''}
      onCancel={(e) => {
        e.preventDefault()
        back()
      }}
      onClick={(e) => {
        if (e.target === ref.current) back()
      }}
    >
      {body}
    </dialog>
  )
}
export function Py({ p }: { p: string }) {
  const { tones } = useProfile()
  return (
    <span className="py" lang="zh-Latn">
      {tones
        ? (groupings[p] ?? p).split(' ').map((word, i) => (
            <span key={i}>
              {i ? ' ' : ''}
              {(groupings[p] ? word.split('-') : [word]).map((x, j) => (
                <span key={j} className={'tone' + tone(x)}>
                  {x}
                </span>
              ))}
            </span>
          ))
        : p}
    </span>
  )
}
export function StudyLine({ w, show, compact = false }: { w: Word; show: boolean; compact?: boolean }) {
  const { alignPinyin } = useProfile()
  const grouped = alignPinyin && show ? groupings[w.p] : undefined
  const chunks = w.z.match(/\p{Script=Han}儿?[，。？！]?/gu)
  let part = 0
  const aligned =
    grouped &&
    chunks &&
    chunks.length === grouped.split(/[ -]/).length &&
    grouped
      .replace(/[.,?!]/g, '')
      .split(' ')
      .map((word, i) => (
        <span className="aligned-word" key={i}>
          {word.split('-').map((syllable, j) => {
            const c = chunks[part++]
            return (
              <span key={j}>
                <ruby>
                  {c.replace(/[，。？！]/g, '')}
                  <rt>
                    <Py p={syllable} />
                  </rt>
                </ruby>
                {c.match(/[，。？！]/)?.[0]}
              </span>
            )
          })}
        </span>
      ))
  const Line = compact ? 'strong' : 'div'
  return (
    <>
      <Line className={compact ? '' : 'han ' + (w.z.length > 5 ? 'sentence' : '')} lang="zh-CN">
        {aligned || w.z}
      </Line>
      {show && !aligned && <Py p={w.p} />}
    </>
  )
}
const findVoice = () =>
  typeof SpeechSynthesisUtterance === 'undefined'
    ? undefined
    : window.speechSynthesis
        ?.getVoices()
        .find((v) => v.localService && /^(zh[-_]CN|zh[-_]Hans|cmn[-_]CN)/i.test(v.lang))
export const voiceAvailable = () => !!findVoice()
let failedVoice = false
export const playbackFailed = () => failedVoice
export function useVoice() {
  const [available, set] = useState(!!findVoice())
  useEffect(() => {
    const sync = () => set(!!findVoice())
    sync()
    window.speechSynthesis?.addEventListener('voiceschanged', sync)
    return () => window.speechSynthesis?.removeEventListener('voiceschanged', sync)
  }, [])
  return available
}
// Some system voices omit the end event on cancel. Clear the playback state first.
let speaking: SpeechSynthesisUtterance | undefined
let speechTimer = 0
let indicate: ((playing: boolean) => void) | undefined
function finishSpeech() {
  window.clearTimeout(speechTimer)
  indicate?.(false)
  speaking = undefined
  indicate = undefined
}
export function stopSpeech() {
  finishSpeech()
  window.speechSynthesis?.cancel()
}
export function say(
  text: string,
  slow = false,
  onFail?: () => void,
  onPlaying?: (playing: boolean) => void,
  onHeard?: () => void,
) {
  const voice = findVoice()
  if (!voice) {
    notify('No Mandarin voice. Open Audio help in Settings.')
    onFail?.()
    return
  }
  stopSpeech()
  const u = new SpeechSynthesisUtterance(text)
  speaking = u
  indicate = onPlaying
  u.lang = voice.lang
  u.voice = voice
  u.rate = slow ? 0.62 : getState().slow ? 0.76 : 0.9
  let started = false
  u.onstart = () => {
    started = true
    if (speaking === u) indicate?.(true)
  }
  u.onend = () => {
    if (speaking !== u) return
    finishSpeech()
    failedVoice = !started
    if (started) onHeard?.()
    else onFail?.()
  }
  u.onerror = (e) => {
    if (speaking !== u) return
    finishSpeech()
    if (!['interrupted', 'canceled'].includes(e.error)) {
      failedVoice = true
      onFail?.()
      notify('Audio unavailable. Check your Mandarin voice in Settings.')
    }
  }
  speechTimer = window.setTimeout(
    () => {
      if (speaking !== u) return
      stopSpeech()
      failedVoice = true
      onFail?.()
      notify('Playback timed out. Check your Mandarin voice in Settings.')
    },
    Math.max(8000, text.length * 1200 + 3500),
  )
  try {
    window.speechSynthesis.speak(u)
  } catch {
    finishSpeech()
    failedVoice = true
    onFail?.()
    notify('Audio unavailable. Check your Mandarin voice in Settings.')
  }
}
export function AudioButton({
  z,
  slow = false,
  onFail,
  onHeard,
  label,
}: {
  z: string
  slow?: boolean
  onFail?: () => void
  onHeard?: () => void
  label?: string
}) {
  const [playing, setPlaying] = useState(false)
  return (
    <button
      className={slow ? 'slow' : 'round sound'}
      aria-label={label ?? (slow ? 'Play slowly' : 'Play pronunciation') + ' for ' + z}
      data-playing={playing || undefined}
      onClick={() => say(z, slow, onFail, setPlaying, onHeard)}
    >
      {slow ? 'Slow' : <Volume2 size={21} />}
    </button>
  )
}
export function Phrase({
  w,
  translation = true,
  show = true,
  audio = true,
}: {
  w: Word
  translation?: boolean
  show?: boolean
  audio?: boolean
}) {
  return (
    <div className="phrase">
      {audio && (
        <div className="pronunciation flex items-center justify-center gap-2">
          <AudioButton z={w.z} />
          <AudioButton z={w.z} slow />
        </div>
      )}
      <StudyLine w={w} show={show} />
      {translation && <p>{w.en}</p>}
    </div>
  )
}
export function Recorder() {
  const rec = useRef<MediaRecorder | null>(null),
    [url, setUrl] = useState(''),
    [recording, set] = useState(false),
    [error, setError] = useState(false)
  const mounted = useRef(true)
  useEffect(
    () => () => {
      mounted.current = false
      rec.current?.stream.getTracks().forEach((t) => t.stop())
    },
    [],
  )
  useEffect(
    () => () => {
      if (url) URL.revokeObjectURL(url)
    },
    [url],
  )
  async function toggle() {
    if (rec.current?.state === 'recording') {
      rec.current.stop()
      return
    }
    let stream: MediaStream | undefined
    try {
      stopSpeech()
      stream = await navigator.mediaDevices.getUserMedia({ audio: true })
      if (!mounted.current) {
        stream.getTracks().forEach((t) => t.stop())
        return
      }
      const r = new MediaRecorder(stream)
      rec.current = r
      const chunks: Blob[] = []
      r.ondataavailable = (e) => chunks.push(e.data)
      r.onstop = () => {
        r.stream.getTracks().forEach((t) => t.stop())
        if (mounted.current) {
          set(false)
          setUrl(URL.createObjectURL(new Blob(chunks, { type: r.mimeType })))
        }
      }
      r.start()
      set(true)
      setError(false)
      setTimeout(() => {
        if (r.state === 'recording') r.stop()
      }, 30000)
    } catch {
      stream?.getTracks().forEach((t) => t.stop())
      setError(true)
    }
  }
  return (
    <div className="stack items-center">
      <button className="secondary" onClick={toggle}>
        {recording ? <Square size={18} /> : <Mic size={18} />}
        {recording ? 'Stop recording' : 'Record'}
      </button>
      {url && !recording && <audio controls src={url} />}
      <small>
        {error
          ? 'Microphone unavailable. Allow microphone access and try again, or practise aloud without recording.'
          : 'Recordings are deleted when you leave.'}
      </small>
    </div>
  )
}

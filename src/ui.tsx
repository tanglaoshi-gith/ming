import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from 'react'
import { ArrowRight, ChevronRight, Mic, Square, Volume2, X, type LucideIcon } from 'lucide-react'
import { tone, type Run, type Word } from './model'
import { notify, useProfile } from './store'

export type Page =
  | { type: 'lesson' | 'story' | 'dialogue'; n: number }
  | { type: 'word'; w: Word }
  | { type: 'session'; run: Run }
  | { type: 'settings' | 'sound' | 'lists' | 'custom' | 'match' | 'mistakes' | 'writing' | 'level' }
export type Tab = 'Today' | 'Learn' | 'Practice' | 'Library' | 'Progress'
export const Navigation = createContext({
  open: (_p: Page) => {},
  back: () => {},
  go: (_t: Tab) => {},
  offline: '',
})
export const useNav = () => useContext(Navigation)
export function Row({
  title,
  sub,
  icon: Icon,
  color = 'sage',
  onClick,
  aside,
  active = false,
}: {
  title: string
  sub?: ReactNode
  icon?: LucideIcon
  color?: string
  onClick: () => void
  aside?: ReactNode
  active?: boolean
}) {
  return (
    <button className={'row ' + (active ? 'active' : '')} onClick={onClick}>
      {Icon && (
        <span className={'tile ' + color}>
          <Icon />
        </span>
      )}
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
      <ArrowRight size={19} />
    </button>
  )
}
export function Section({
  title,
  action,
  onClick,
}: {
  title: string
  action?: string
  onClick?: () => void
}) {
  return (
    <div className="section">
      <h2>{title}</h2>
      {action && (
        <button className="link" onClick={onClick}>
          {action} <ChevronRight size={16} />
        </button>
      )}
    </div>
  )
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
}: {
  title: string
  children: ReactNode
  wide?: boolean
}) {
  const ref = useRef<HTMLDialogElement>(null),
    { back } = useNav()
  useEffect(() => {
    const el = ref.current!
    el.showModal()
    el.querySelector<HTMLElement>('.bar h2')?.focus({ preventScroll: true })
    return () => {
      el.close()
      window.speechSynthesis?.cancel()
    }
  }, [])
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
      <div className="sheetbody">
        <div className="bar">
          <h2 tabIndex={-1}>{title}</h2>
          <button className="round" aria-label="Close" onClick={back}>
            <X size={21} />
          </button>
        </div>
        {children}
      </div>
    </dialog>
  )
}
export function Py({ p }: { p: string }) {
  const { tones } = useProfile()
  return (
    <span className="py">
      {p.split(' ').map((x, i) => (
        <span key={i} className={tones ? 'tone' + tone(x) : ''}>
          {i ? ' ' : ''}
          {x}
        </span>
      ))}
    </span>
  )
}
const findVoice = () =>
  window.speechSynthesis
    ?.getVoices()
    .find((v) => v.localService && /^(zh[-_]CN|zh[-_]Hans|cmn[-_]CN)/i.test(v.lang))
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
export function say(text: string, slow = false, onFail?: () => void) {
  const voice = findVoice()
  if (!voice) {
    notify('No local Mainland Mandarin voice. See Settings → Audio help.')
    onFail?.()
    return
  }
  const synth = window.speechSynthesis
  synth.cancel()
  const u = new SpeechSynthesisUtterance(text)
  u.lang = voice.lang
  u.voice = voice
  u.rate = slow ? 0.62 : 0.9
  u.onerror = (e) => {
    if (!['interrupted', 'canceled'].includes(e.error)) {
      onFail?.()
      notify('Audio unavailable. Check your Mandarin voice in Settings.')
    }
  }
  synth.speak(u)
}
export function AudioButton({
  z,
  slow = false,
  onFail,
}: {
  z: string
  slow?: boolean
  onFail?: () => void
}) {
  return (
    <button
      className={slow ? 'slow' : 'round sound'}
      aria-label={slow ? 'Play slowly' : 'Play pronunciation'}
      onClick={() => say(z, slow, onFail)}
    >
      {slow ? 'Slow' : <Volume2 size={21} />}
    </button>
  )
}
export function Phrase({
  w,
  translation = true,
  show = true,
}: {
  w: Word
  translation?: boolean
  show?: boolean
}) {
  return (
    <div className="phrase">
      <div className="flex items-center justify-center gap-2">
        <AudioButton z={w.z} />
        <AudioButton z={w.z} slow />
      </div>
      <div className={'han ' + (w.z.length > 5 ? 'sentence' : '')} lang="zh-CN">
        {w.z}
      </div>
      {show && <Py p={w.p} />}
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
      window.speechSynthesis?.cancel()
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
        {recording ? 'Stop recording' : 'Record my voice'}
      </button>
      {url && !recording && <audio controls src={url} />}
      <small>
        {error
          ? 'Microphone unavailable. Practise aloud or allow microphone access and retry.'
          : 'Compare by ear. Recordings disappear when you leave.'}
      </small>
    </div>
  )
}

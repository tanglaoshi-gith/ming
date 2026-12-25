import { useEffect, useState } from 'react'
import { createRoot } from 'react-dom/client'
import {
  BookOpen,
  ChartNoAxesColumn,
  Flame,
  House,
  LibraryBig,
  Settings as Gear,
  Shapes,
} from 'lucide-react'
import '@fontsource-variable/dm-sans'
import './styles.css'
import { streak } from './model'
import { activity, initialize, useProfile } from './store'
import { Navigation, type Tab, type Page } from './ui'
import { Home, Progress, Level } from './Home'
import { Learn, Practice, Lesson, Dialogue, Custom } from './Course'
import { Library, WordDetail, AddWord, Settings } from './Library'
import { Mistakes, Match, Sounds } from './Drills'
import { Writing } from './Writing'
import { Session } from './Session'

function Overlay({ page: p }: { page: Page }) {
  switch (p.type) {
    case 'level':
      return <Level />
    case 'settings':
      return <Settings />
    case 'lesson':
      return <Lesson n={p.n} />
    case 'session':
      return <Session initial={p.run} />
    case 'word':
      return <WordDetail w={p.w} />
    case 'dialogue':
      return <Dialogue n={p.n} />
    case 'lists':
      return <AddWord />
    case 'writing':
      return <Writing />
    case 'match':
      return <Match />
    case 'mistakes':
      return <Mistakes />
    case 'custom':
      return <Custom />
    case 'sound':
      return <Sounds />
  }
}
const tabs = [
  ['Today', House, Home],
  ['Learn', BookOpen, Learn],
  ['Practice', Shapes, Practice],
  ['Library', LibraryBig, Library],
  ['Progress', ChartNoAxesColumn, Progress],
] as const
function App() {
  const [tab, set] = useState<Tab>('Today'),
    [pages, push] = useState<Page[]>([]),
    s = useProfile()
  const [offline, status] = useState('Preparing offline study…')
  const [notice, tell] = useState(''),
    [, tick] = useState(0)
  const open = (p: Page) => push((a) => [...a, p]),
    back = () => push((a) => a.slice(0, -1)),
    go = (t: Tab) => {
      set(t)
      push([])
      window.scrollTo(0, 0)
    }
  const Current = tabs.find(([t]) => t === tab)![2]
  const active = pages.at(-1)?.type
  useEffect(() => {
    if (!['lesson', 'dialogue', 'session', 'match', 'sound', 'writing', 'word'].includes(active ?? ''))
      return
    let start = Date.now(),
      last = start
    function count() {
      const now = Date.now(),
        elapsed = Math.floor((Math.min(now, last + 60000) - start) / 1000)
      if (elapsed > 0 && !document.hidden) activity(elapsed)
      start = now
    }
    const touch = () => {
      last = Date.now()
    }
    const id = setInterval(count, 5000)
    window.addEventListener('pointerdown', touch)
    window.addEventListener('keydown', touch)
    document.addEventListener('visibilitychange', count)
    return () => {
      clearInterval(id)
      count()
      window.removeEventListener('pointerdown', touch)
      window.removeEventListener('keydown', touch)
      document.removeEventListener('visibilitychange', count)
    }
  }, [active])
  useEffect(() => {
    const timer = setInterval(() => tick((x) => x + 1), 30000)
    let timeout = 0
    function show(e: Event) {
      tell((e as CustomEvent).detail)
      clearTimeout(timeout)
      timeout = window.setTimeout(() => tell(''), 4500)
    }
    window.addEventListener('notice', show)
    if (import.meta.env.PROD && 'serviceWorker' in navigator) {
      const sw = navigator.serviceWorker
      const check = async () => {
        const worker = (await sw.ready).active
        const channel = new MessageChannel()
        channel.port1.onmessage = (e) =>
          status(
            e.data
              ? 'Ready offline · Course, dictionary and writing data saved.'
              : 'Incomplete download. Reconnect and reopen Ming.',
          )
        worker?.postMessage('check', [channel.port2])
      }
      sw.addEventListener('controllerchange', check)
      sw.register('./sw.js')
        .then(check)
        .catch(() => status('Offline setup failed. Reconnect and try again.'))
    } else status('Offline mode requires a production build on HTTPS or localhost.')
    return () => {
      clearInterval(timer)
      window.removeEventListener('notice', show)
    }
  }, [])
  useEffect(() => {
    const media = matchMedia('(prefers-color-scheme: dark)')
    function apply() {
      document.documentElement.dataset.theme =
        s.theme === 'auto' ? (media.matches ? 'dark' : 'light') : s.theme
      document
        .querySelector('meta[name=theme-color]')
        ?.setAttribute(
          'content',
          tab === 'Today'
            ? '#162339'
            : document.documentElement.dataset.theme === 'dark'
              ? '#1e2a41'
              : '#e9edf6',
        )
    }
    apply()
    media.addEventListener('change', apply)
    return () => media.removeEventListener('change', apply)
  }, [s.theme, tab])
  return (
    <Navigation.Provider value={{ open, back, go, offline }}>
      <div className={tab === 'Today' ? 'app landing' : 'app inside'}>
        <div className="scenery" aria-hidden="true" />
        <header>
          <div className="top">
            <button className="brand" onClick={() => go('Today')}>
              <svg viewBox="0 0 46 36" aria-hidden="true" fill="none">
                <path
                  d="M3 30 16 6l7 13L30 6l13 24M15 30l8-11 7 11"
                  stroke="currentColor"
                  strokeWidth="4.3"
                  strokeLinejoin="round"
                  strokeLinecap="round"
                />
              </svg>
              Ming
            </button>
            <nav aria-label="Main">
              <span
                className="nav-indicator"
                aria-hidden="true"
                style={{
                  transform: 'translateX(' + tabs.findIndex(([name]) => tab === name) * 100 + '%)',
                }}
              />
              {tabs.map(([name, Icon]) => (
                <button
                  key={name}
                  onClick={() => go(name)}
                  aria-current={tab === name ? 'page' : undefined}
                >
                  <Icon size={20} />
                  {name}
                </button>
              ))}
            </nav>
            <div className="tools">
              <button
                className="streak"
                aria-label={streak(s) + ' day streak'}
                onClick={() => go('Progress')}
              >
                <Flame size={19} />
                {streak(s)}
                <span>day{streak(s) !== 1 ? 's' : ''}</span>
              </button>
              <button
                className="round clear"
                aria-label="Settings"
                onClick={() => open({ type: 'settings' })}
              >
                <Gear size={20} />
              </button>
            </div>
          </div>
        </header>
        <main key={tab} className={'page-' + tab.toLowerCase()}>
          <Current />
        </main>
      </div>
      {pages.map((p, i) => (
        <Overlay key={i} page={p} />
      ))}
      <Toast text={notice} />
    </Navigation.Provider>
  )
}
function Toast({ text }: { text: string }) {
  useEffect(() => {
    if (text) {
      const el = document.getElementById('toast')
      el?.showPopover?.()
      return () => el?.hidePopover?.()
    }
  }, [text])
  return text ? (
    <div id="toast" popover="manual" role="status">
      {text}
    </div>
  ) : null
}
const root = createRoot(document.getElementById('root')!)
initialize()
  .then(() => root.render(<App />))
  .catch(() =>
    root.render(
      <main>
        <h1>Storage unavailable</h1>
        <p>Allow website data and reopen Ming. Your existing data hasn’t been replaced.</p>
      </main>,
    ),
  )

import { useRef, useMemo } from 'react'
import { SlidersHorizontal, ArrowRight, ChevronLeft, ChevronRight, Play } from 'lucide-react'
import { planSummary } from './Guide'
import { useFilter } from './routes'
import { activeDaily, isNew, dailyPlan, dialogues, run, stories, today } from './model'
import { useProfile } from './store'
import { useNav, type Page } from './ui'
const river = new URL('./art/river.webp', import.meta.url).href
const phone = new URL('./art/river-phone.webp', import.meta.url).href
const tea = new URL('./art/tea.webp', import.meta.url).href
const lane = new URL('./art/lane.webp', import.meta.url).href
const study = new URL('./art/study.webp', import.meta.url).href

export const covers = { tea, study, lane, river }
export type Cover = keyof typeof covers

export function readingPage(dialogue: boolean, n: number): Page {
  return dialogue
    ? { type: 'dialogue', n }
    : { type: 'session', run: run(stories[n].title, [{ kind: 'read', n, z: '' }]) }
}

const featuredStory = 1
const featuredDialogue = 8

export function Features() {
  const s = useProfile(),
    { open } = useNav()
  const first = isNew(s)
  const resume = activeDaily(s)
  const plan = useMemo(() => dailyPlan(s), [s, today()])
  const duration = (plan.minutes ?? s.goal) + ' min'
  const start = () => open({ type: 'session', run: plan })
  const dailyAction = resume ? 'Resume session' : 'Start session'
  const detail = resume ? 'Question ' + (resume.index + 1) + ' of ' + resume.tasks.length : duration
  const items = [
    {
      art: 'river',
      title: first ? 'First introductions' : 'Daily practice',
      label: new Date().toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' }),
      action: first ? 'Start first lesson' : dailyAction,
      detail: first || resume ? '' : detail,
      launch: () => (first ? open({ type: 'lesson', n: 0 }) : start()),
    },
    {
      art: 'tea',
      title: stories[featuredStory].title,
      label: 'Story · Foundations',
      action: 'Read story',
      detail: '',
      launch: () => open(readingPage(false, featuredStory)),
    },
    {
      art: 'lane',
      title: dialogues[featuredDialogue].title,
      label: 'Dialogue · Everyday Mandarin',
      action: 'Start dialogue',
      detail: '',
      launch: () => open(readingPage(true, featuredDialogue)),
    },
  ] as const
  const [index, set] = useFilter('feature', 0)
  const touch = useRef<{ x: number; y: number } | null>(null)
  const change = (by: number) => set((index + by + items.length) % items.length)
  const item = items[index]
  return (
    <>
      <section
        className={'hero hero-' + item.art + (first && index === 0 ? ' first-visit' : '')}
        aria-label="Featured study"
        aria-roledescription="carousel"
        onKeyDown={(e) => {
          if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
            e.preventDefault()
            change(e.key === 'ArrowRight' ? 1 : -1)
          }
        }}
        onTouchStart={(e) => {
          const first = e.touches[0]
          touch.current = e.touches.length === 1 ? { x: first.clientX, y: first.clientY } : null
        }}
        onTouchEnd={(e) => {
          if (!touch.current) return
          const dx = e.changedTouches[0].clientX - touch.current.x,
            dy = e.changedTouches[0].clientY - touch.current.y
          if (Math.abs(dx) > 50 && Math.abs(dx) > 1.6 * Math.abs(dy)) change(dx < 0 ? 1 : -1)
          touch.current = null
        }}
        onTouchCancel={() => {
          touch.current = null
        }}
      >
        {items.map(({ art }, i) => (
          <picture
            className={'cover cover-' + art}
            key={art}
            data-selected={i === index}
            aria-hidden="true"
          >
            {i === 0 && <source media="(max-width:670px)" srcSet={phone} />}
            <img alt="" src={covers[art]} fetchPriority={i === 0 ? 'high' : 'low'} />
          </picture>
        ))}
        <div className="hero-copy" aria-live="polite" aria-atomic="true">
          <div className="hero-heading" key={item.title}>
            {index === 0 ? (
              <time className="kicker" dateTime={today()}>
                {item.label}
              </time>
            ) : (
              <span className="kicker">{item.label}</span>
            )}
            <h1>{item.title}</h1>
            {index === 0 && (
              <p id="plan-caption">
                {first
                  ? 'Greet someone and ask their name.'
                  : resume
                    ? 'Next up · ' + detail
                    : planSummary(plan)}
              </p>
            )}
          </div>
          <div className="hero-actions">
            <button
              className="launch"
              aria-describedby={
                item.detail ? 'session-detail' : index === 0 && resume ? 'plan-caption' : undefined
              }
              onClick={item.launch}
            >
              {index === 0 && !first && <Play size={14} fill="currentColor" aria-hidden="true" />}
              {item.action}
              {item.detail ? (
                <span id="session-detail" aria-hidden="true">
                  {item.detail}
                </span>
              ) : index === 0 && !first ? null : (
                <ArrowRight size={17} aria-hidden="true" />
              )}
            </button>
            {index === 0 &&
              (first ? (
                <button className="hero-link" onClick={() => open({ type: 'level' })}>
                  Level check <ArrowRight size={15} />
                </button>
              ) : (
                <button className="hero-link" onClick={() => open({ type: 'plan' })}>
                  {resume ? 'View plan' : 'Adjust plan'}
                </button>
              ))}
          </div>
        </div>
        <div className="paging">
          <div className="page-marks">
            {items.map((it, i) => (
              <button
                type="button"
                key={it.art}
                onClick={() => set(i)}
                aria-label={'Feature ' + (i + 1) + ', ' + it.title}
                aria-pressed={i === index}
              />
            ))}
          </div>
          <div className="page-arrows">
            <button
              type="button"
              aria-label="Previous feature"
              className="round"
              onClick={() => change(-1)}
            >
              <ChevronLeft size={20} />
            </button>
            <button type="button" aria-label="Next feature" className="round" onClick={() => change(1)}>
              <ChevronRight size={20} />
            </button>
          </div>
        </div>
      </section>
      {(first || index !== 0) && (
        <div className="daily-strip">
          <button
            className="plan-link"
            aria-label={(resume ? 'View' : 'Adjust') + ' plan · ' + duration}
            onClick={() => open({ type: 'plan' })}
          >
            <span>
              <SlidersHorizontal aria-hidden="true" size={15} />
              Daily practice · {duration}
            </span>
            <small>{resume ? 'Next up · ' + detail : planSummary(plan)}</small>
          </button>
          <button className="link" aria-label={dailyAction} aria-description={detail} onClick={start}>
            {dailyAction}
            <ArrowRight size={16} />
          </button>
        </div>
      )}
    </>
  )
}

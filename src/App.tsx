import { lazy, Suspense, useEffect, useRef, useState } from 'react'
import { ArrowLeft, Download, Github, Menu, Search, Sparkles, X } from 'lucide-react'
import { type LessonPrompt, chapters, isChapter, labs, repoUrl } from './course'
import { recall, remember } from './lib/site'
import { scoresFrom, validAnswers, type Answers } from './questions'
import { Mark } from './components/Figures'
import { Home } from './components/Home'
const SearchDialog = lazy(() =>
  import('./components/SearchDialog').then((m) => ({ default: m.SearchDialog })),
)

const Lesson = lazy(() => import('./components/Lesson').then((m) => ({ default: m.Lesson })))
const Quiz = lazy(() => import('./components/Quiz').then((m) => ({ default: m.Quiz })))
const AllLabs = lazy(() => import('./components/AllLabs').then((m) => ({ default: m.AllLabs })))
const Code = lazy(() => import('./components/RosettaStone').then((m) => ({ default: m.RosettaStone })))
const ConceptMap = lazy(() => import('./components/ConceptMap').then((m) => ({ default: m.ConceptMap })))
const LabPage = lazy(() => import('./labs/LabPage'))
const Tutor = lazy(() => import('./components/AITutorDrawer').then((m) => ({ default: m.AITutorDrawer })))
const links = [
  ['#home', '首页'],
  ['#chapters', '课程章节'],
  ['#map', '知识地图'],
  ['#labs', '交互实验'],
  ['#ch5', '公式与代码'],
  ['#quiz', '随堂自测'],
]
function Brand() {
  return (
    <a className="brand" href="#home">
      <Mark />
      <span>
        几何图谱<small>Geometry Atlas</small>
      </span>
    </a>
  )
}
const locationHash = () => (!location.hash || location.hash === '#top' ? '#home' : location.hash)
export default function App() {
  const [href, setHref] = useState(locationHash)
  const [menu, setMenu] = useState(false)
  const [popup, setPopup] = useState('')
  const [started, setStarted] = useState(false)
  const [prompt, setPrompt] = useState<LessonPrompt | null>(null)
  const [answers, setAnswers] = useState<Answers>(() => recall('answers', {}, validAnswers))
  const [persistent, setPersistent] = useState(true)
  const [last, setLast] = useState<number | undefined>(() => recall('last', undefined, isChapter))
  const scores = scoresFrom(answers)
  const route = href.split('?')[0]
  const number = Number(/^#ch(0|[1-9]\d*)$/.exec(route)?.[1])
  const ch = isChapter(number) ? number : undefined
  const quizMatch = /^#quiz(?:\/(0|[1-9]\d*))?$/.exec(route)
  const quiz = quizMatch?.[1] && !isChapter(Number(quizMatch[1])) ? null : quizMatch
  const lab = labs.find((l) => '#lab/' + l.id === route)
  const home = ['#home', '#chapters'].includes(route)
  const active =
    ch === 5
      ? '#ch5'
      : ch !== undefined || route === '#chapters'
        ? '#chapters'
        : route.startsWith('#lab')
          ? '#labs'
          : quiz
            ? '#quiz'
            : route === '#map'
              ? '#map'
              : '#home'
  const toggle = useRef<HTMLButtonElement>(null)
  const heading =
    ch !== undefined
      ? chapters[ch].name
      : (lab?.name ??
        (quiz
          ? '随堂自测'
          : route === '#labs'
            ? '交互实验室'
            : route === '#map'
              ? '知识地图'
              : '外微分与张量丛，现代 AI 的几何语言'))
  const ask = (q?: string, context?: Omit<LessonPrompt, 'text'>) => {
    setStarted(true)
    setPrompt(q ? { text: q, ...context } : null)
    setPopup('tutor')
    setMenu(false)
  }
  function change(next: Answers) {
    setAnswers(next)
    setPersistent(remember('answers', next))
  }
  function goTop() {
    if (route === '#chapters') document.getElementById('chapters')?.scrollIntoView()
    else window.scrollTo(0, 0)
  }
  useEffect(() => {
    const change = () => {
      setHref(locationHash())
      setMenu(false)
      setPopup('')
    }
    const shortcut = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (menu) {
          setMenu(false)
          toggle.current?.focus()
        }
      }
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k' && popup !== 'tutor') {
        e.preventDefault()
        setMenu(false)
        setPopup('search')
      }
    }
    const outside = (e: Event) => {
      if (menu && !(e.target as Element)?.closest('header')) setMenu(false)
    }
    addEventListener('hashchange', change)
    addEventListener('keydown', shortcut)
    addEventListener('pointerdown', outside)
    return () => {
      removeEventListener('hashchange', change)
      removeEventListener('keydown', shortcut)
      removeEventListener('pointerdown', outside)
    }
  }, [menu, popup])
  useEffect(() => {
    document.title = '几何图谱 · ' + heading
    const current = ch ?? lab?.ch
    if (current !== undefined) {
      setLast(current)
      remember('last', current)
    }
    // Typing in the map search clears the selected concept. Keep the caret in the input.
    if (href === '#map' && document.activeElement?.matches('main input')) return
    if (route !== '#home') document.querySelector('main')?.focus({ preventScroll: true })
    goTop()
  }, [href])
  return (
    <>
      <a
        href="#main"
        className="skip"
        onClick={(e) => {
          e.preventDefault()
          document.querySelector('main')?.focus()
        }}
      >
        跳至正文
      </a>
      <header>
        <div className="wrap topbar">
          <Brand />
          <nav id="primary" aria-label="站点导航" className={menu ? 'expanded' : ''}>
            {links.map(([path, name]) => (
              <a
                href={path}
                key={path}
                aria-current={active === path ? 'page' : undefined}
                onClick={() => {
                  setMenu(false)
                  if (route === path) goTop()
                }}
              >
                {name}
              </a>
            ))}
          </nav>
          <div className="utilities">
            <button
              className="icon"
              aria-label="搜索课程与实验"
              title="搜索课程与实验 (Ctrl K)"
              onClick={() => {
                setMenu(false)
                setPopup('search')
              }}
            >
              <Search />
            </button>
            <a className="icon git" aria-label="GitHub 源码" href={repoUrl} target="_blank" rel="noreferrer">
              <Github />
            </a>
            <i />
            <button className="ask" onClick={() => ask()}>
              <Sparkles size={17} />
              AI 导师
            </button>
            <button
              className="icon mobile"
              ref={toggle}
              aria-controls="primary"
              aria-expanded={menu}
              aria-label={menu ? '关闭导航' : '展开导航'}
              onClick={() => setMenu(!menu)}
            >
              {menu ? <X /> : <Menu />}
            </button>
          </div>
        </div>
      </header>
      <main id="main" tabIndex={-1}>
        <Suspense
          fallback={
            <div className="wrap empty" role="status">
              正在加载图解…
            </div>
          }
        >
          {home ? (
            <Home scores={scores} last={last} />
          ) : ch === 5 ? (
            <Code />
          ) : ch !== undefined ? (
            <Lesson key={ch} n={ch} score={scores[ch]} ask={ask} />
          ) : route === '#labs' ? (
            <AllLabs />
          ) : route === '#map' ? (
            <ConceptMap />
          ) : lab ? (
            <LabPage key={href} lab={lab} ask={ask} />
          ) : quiz ? (
            <Quiz
              key={route}
              ch={quiz[1] === undefined ? undefined : Number(quiz[1])}
              answers={answers}
              change={change}
              persistent={persistent}
            />
          ) : (
            <div className="empty">
              此链接未对应到章节或实验。
              <a className="text-link" href="#home">
                <ArrowLeft size={17} />
                回到首页
              </a>
            </div>
          )}
        </Suspense>
      </main>
      <footer>
        <div className="wrap bottom">
          <Brand />
          <span>外微分、张量丛与现代 AI</span>
          {import.meta.env.PROD && location.protocol !== 'file:' && (
            <a className="offline" href="./geometry-atlas.html" download="geometry-atlas.html">
              <Download size={16} />
              离线版
            </a>
          )}
          <a href={repoUrl} target="_blank" rel="noreferrer">
            <Github size={16} /> GitHub
          </a>
        </div>
      </footer>
      {popup === 'search' && (
        <Suspense fallback={null}>
          <SearchDialog close={() => setPopup('')} />
        </Suspense>
      )}
      {started && (
        <Suspense fallback={null}>
          <Tutor
            open={popup === 'tutor'}
            incomingPrompt={prompt}
            onClose={() => setPopup('')}
            onConsumePrompt={() => setPrompt(null)}
          />
        </Suspense>
      )}
    </>
  )
}

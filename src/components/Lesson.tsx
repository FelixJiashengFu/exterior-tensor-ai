import {
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  BookOpen,
  ChevronRight,
  FlaskConical,
  ListChecks,
  Sparkles,
  Waypoints,
} from 'lucide-react'
import { useEffect } from 'react'
import { type LessonPrompt, chapters, chapterLink, labs, labLink, path, two } from '../course'
import { conceptLink, concepts } from '../concepts'
import { questions } from '../questions'
import { lessons } from '../lessons'
import { ChapterArt } from './Figures'
import { MathTex, Rich } from './MathTex'
import '../styles/map.css'

export function ChapterNav({ n }: { n: number }) {
  return (
    <div className="chapter-list" aria-label="选择章节" role="navigation">
      {path.map((i) => (
        <a key={i} aria-current={n === i ? 'page' : undefined} href={chapterLink(i)}>
          <small>{two(i)}</small>
          {chapters[i].name}
        </a>
      ))}
    </div>
  )
}
export type Ask = (question: string, context?: Omit<LessonPrompt, 'text'>) => void
export function Lesson({ n, score, ask }: { n: number; score: number; ask: Ask }) {
  const lesson = lessons[n]!
  const part = new URLSearchParams(location.hash.split('?')[1]).get('part')
  useEffect(() => {
    if (!part) return
    const frame = requestAnimationFrame(() => {
      const section = document.getElementById('part-' + part)
      section?.focus({ preventScroll: true })
      section?.scrollIntoView({ block: 'start' })
    })
    return () => cancelAnimationFrame(frame)
  }, [n, part])
  const chapter = chapters[n]
  const chapterLabs = labs.filter((l) => l.ch === n)
  const at = path.indexOf(n)
  const previous = path[at - 1],
    next = path[at + 1]
  return (
    <article className={'wrap inner-page c' + n}>
      <div className="crumb">
        <a href="#home">首页</a>
        <ChevronRight />
        <a href="#chapters">课程章节</a>
        <ChevronRight />第 {n} 章
      </div>
      <ChapterNav n={n} />
      <div className="lesson-head">
        <div>
          <div className="eyebrow">
            Chapter {two(n)} · {chapter.en}
          </div>
          <h1>{chapter.name}</h1>
          <p>{chapter.question}</p>
        </div>
        <ChapterArt chapter={n} />
      </div>
      <div className="reader">
        <div className="prose">
          <p className="lead">{lesson.lead}</p>
          {lesson.parts.map((part, i) => (
            <section key={i} id={'part-' + (i + 1)} tabIndex={-1}>
              <h2>
                <span>{two(i + 1)}</span>
                {part.title}
              </h2>
              <p>
                <Rich text={part.body} />
              </p>
              {part.math && <MathTex math={part.math} display />}
              {part.example && (
                <p>
                  <Rich text={part.example} />
                </p>
              )}
              {part.lab && (
                <a className="try-link" href={labLink(part.lab)}>
                  <FlaskConical size={17} />
                  动手实验 · {labs.find((l) => l.id === part.lab)?.name}
                  <ArrowRight size={17} />
                </a>
              )}
            </section>
          ))}
          <div className="chapter-concepts">
            <h2>
              <Waypoints size={20} />
              本章概念
            </h2>
            <div className="chips">
              {concepts
                .filter((c) => c.ch === n)
                .map((c) => (
                  <a key={c.id} className="concept" href={conceptLink(c.id)}>
                    {c.name}
                  </a>
                ))}
            </div>
          </div>
          <div className="references">
            <h2>
              <BookOpen size={20} />
              延伸阅读
            </h2>
            {lesson.references.map(([title, href]) => (
              <a key={href} target="_blank" rel="noreferrer" href={href}>
                {title}
                <ArrowUpRight size={16} />
              </a>
            ))}
          </div>
        </div>
        <aside className="lesson-rail">
          <details className="contents">
            <summary>本章目录</summary>
            {lesson.parts.map((section, i) => (
              <a
                href={chapterLink(n) + '?part=' + (i + 1)}
                key={section.title}
                aria-current={part === String(i + 1) ? 'location' : undefined}
                onClick={(event) => {
                  event.currentTarget.closest('details')!.open = false
                  if (part === String(i + 1)) document.getElementById('part-' + part)?.scrollIntoView()
                }}
              >
                <small>{two(i + 1)}</small>
                {section.title}
              </a>
            ))}
          </details>
          <h2>
            <FlaskConical size={18} />
            本章实验
          </h2>
          {chapterLabs.map((l) => (
            <a key={l.id} href={labLink(l.id)}>
              <small>{two(labs.indexOf(l) + 1)}</small>
              {l.name}
              <ArrowUpRight size={16} />
            </a>
          ))}
          <a className="test-link" href={'#quiz/' + n}>
            <ListChecks size={17} />
            本章自测
            <span>
              {score} / {questions[n].length}
            </span>
          </a>
          <button onClick={() => ask(chapter.question)} className="text-link">
            <Sparkles size={16} />
            请导师讲解本章
          </button>
        </aside>
      </div>
      <div className="end-links">
        <a className="text-link" href={previous === undefined ? '#chapters' : chapterLink(previous)}>
          <ArrowLeft size={16} />
          {previous === undefined ? '学习路径' : chapters[previous].name}
        </a>
        <a className="btn primary" href={'#quiz/' + n}>
          本章自测 <ListChecks size={18} />
        </a>
        <a className="text-link" href={next === undefined ? '#quiz' : chapterLink(next)}>
          {next === undefined ? '查看进度' : chapters[next].name}
          <ArrowRight size={16} />
        </a>
      </div>
    </article>
  )
}

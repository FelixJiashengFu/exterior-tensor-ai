import {
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  BookOpen,
  ChevronRight,
  FlaskConical,
  ListChecks,
  Sparkles,
} from 'lucide-react'
import { type LessonPrompt, chapters, chapterLink, labs, labLink, two } from '../course'
import { lessons } from '../lessons'
import { ChapterArt } from './Figures'
import { MathTex, Rich } from './MathTex'

export function ChapterNav({ n }: { n: number }) {
  return (
    <div className="chapter-list" aria-label="选择章节" role="navigation">
      {chapters.map((item, i) => (
        <a key={i} aria-current={n === i + 1 ? 'page' : undefined} href={chapterLink(i + 1)}>
          <small>{two(i + 1)}</small>
          {item.name}
        </a>
      ))}
    </div>
  )
}
export type Ask = (question: string, context?: Omit<LessonPrompt, 'text'>) => void
export function Lesson({ n, score, ask }: { n: number; score: number; ask: Ask }) {
  const lesson = lessons[n - 1]
  const chapter = chapters[n - 1]
  const chapterLabs = labs.filter((l) => l.ch === n)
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
            <section key={i}>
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
            本章自测<span>{score} / 3</span>
          </a>
          <button onClick={() => ask(chapter.question)} className="text-link">
            <Sparkles size={16} />
            请导师讲解本章
          </button>
        </aside>
      </div>
      <div className="end-links">
        <a className="text-link" href={n === 1 ? '#chapters' : chapterLink(n - 1)}>
          <ArrowLeft size={16} />
          {n === 1 ? '学习路径' : '上一章'}
        </a>
        <a className="btn primary" href={'#quiz/' + n}>
          本章自测 <ListChecks size={18} />
        </a>
        <a className="text-link" href={chapterLink(n + 1)}>
          下一章
          <ArrowRight size={16} />
        </a>
      </div>
    </article>
  )
}

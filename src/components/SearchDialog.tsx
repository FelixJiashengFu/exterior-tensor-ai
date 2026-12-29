import { useEffect, useRef, useState } from 'react'
import { ArrowUpRight, BookOpen, FlaskConical, ListChecks, Search, Waypoints, X } from 'lucide-react'
import { chapters, chapterLink, labs, labLink, two } from '../course'
import { conceptLink, concepts } from '../concepts'
import { lessons } from '../lessons'
import { total } from '../questions'
import { normalize, useDialog } from '../lib/site'

const entries = [
  ...chapters.map((item, i) => ({
    path: chapterLink(i),
    icon: BookOpen,
    title: item.name,
    kind: '第 ' + two(i) + ' 章',
    terms: [item.en, item.desc, item.tags, item.question],
  })),
  ...labs.map((item, i) => ({
    path: labLink(item.id),
    icon: FlaskConical,
    title: item.name,
    kind: '实验 ' + two(i + 1),
    terms: [item.en, item.goal, item.tags, item.formula],
  })),
  ...concepts.map((item) => ({
    path: conceptLink(item.id),
    icon: Waypoints,
    title: item.name,
    kind: '概念',
    terms: [item.en, item.gist, item.math ?? ''],
  })),
  {
    path: '#map',
    icon: Waypoints,
    title: '知识地图',
    kind: concepts.length + ' 个概念',
    terms: ['先修 依赖 学习路线 concept map'],
  },
  ...lessons.flatMap(
    (lesson, n) =>
      lesson?.parts.map((part, i) => ({
        path: chapterLink(n) + '?part=' + (i + 1),
        icon: BookOpen,
        title: part.title,
        kind: '小节 ' + two(n) + ' · ' + two(i + 1),
        terms: [part.body, part.example ?? '', part.math ?? ''],
      })) ?? [],
  ),
  {
    path: '#quiz',
    icon: ListChecks,
    title: '随堂自测',
    kind: total + ' 题',
    terms: ['进度 习题 试题 测验 练习 quiz'],
  },
]
export function SearchDialog({ close }: { close: () => void }) {
  const [query, setQuery] = useState('')
  const [index, setIndex] = useState(0)
  const dialog = useDialog(close)
  const input = useRef<HTMLInputElement>(null)
  const exact = (e: { title: string }) => Number(normalize(e.title) === normalize(query))
  const results = entries
    .filter((e) =>
      query
        .trim()
        .split(/\s+/)
        .every((word) => normalize([e.title, e.kind, ...e.terms].join(' ')).includes(normalize(word))),
    )
    .sort((a, b) => exact(b) - exact(a))
  useEffect(() => {
    input.current?.focus()
  }, [])
  useEffect(() => {
    document.getElementById('result-' + index)?.scrollIntoView({ block: 'nearest' })
  }, [query, index])
  return (
    <dialog className="find" {...dialog} aria-label="站内搜索">
      <div className="find-input">
        <Search size={21} />
        <input
          ref={input}
          placeholder="搜索章节、概念、实验与公式…"
          aria-label="站内搜索"
          role="combobox"
          aria-expanded={true}
          aria-autocomplete="list"
          aria-controls="results"
          aria-activedescendant={results.length ? 'result-' + index : undefined}
          value={query}
          onChange={(e) => {
            setQuery(e.target.value)
            setIndex(0)
          }}
          onKeyDown={(e) => {
            if (e.nativeEvent.isComposing || !results.length) return
            if (['ArrowDown', 'ArrowUp'].includes(e.key)) {
              e.preventDefault()
              setIndex((i) => (i + (e.key === 'ArrowDown' ? 1 : -1) + results.length) % results.length)
            }
            if (e.key === 'Enter') {
              e.preventDefault()
              location.hash = results[index].path
              close()
            }
          }}
        />
        <button className="icon" onClick={close} aria-label="关闭搜索">
          <X />
        </button>
      </div>
      <div role="listbox" id="results" aria-label="搜索结果">
        {results.map(({ path, icon: Icon, title, kind }, i) => (
          <a
            key={path}
            role="option"
            aria-selected={i === index}
            id={'result-' + i}
            tabIndex={-1}
            href={path}
            onClick={close}
          >
            <Icon size={18} />
            {title}
            <small>{kind}</small>
            <ArrowUpRight size={16} />
          </a>
        ))}
      </div>
      {!results.length && (
        <div className="empty" role="status">
          没找到相关内容。试试“楔积”“分子”或 Hodge。
        </div>
      )}
      <div className="key-tips">
        <span>{results.length} 项结果</span>
        <span>↑ ↓ 选择　Enter 打开　Esc 关闭</span>
      </div>
    </dialog>
  )
}

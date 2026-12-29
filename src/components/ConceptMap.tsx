import { ArrowRight, BookOpen, ChevronRight, FlaskConical, Route, Search, Waypoints, X } from 'lucide-react'
import { useLayoutEffect, useMemo, useRef, useState } from 'react'
import { chapterLink, chapters, labs, labLink, tracks, two } from '../course'
import { conceptLink, conceptOf, concepts, descendants, route, sectionLink, unlocks } from '../concepts'
import type { Concept } from '../chapters/types'
import { lessons } from '../lessons'
import { normalize } from '../lib/site'
import { MathTex, Rich } from './MathTex'
import '../styles/map.css'

type Edge = { key: string; d: string; kind: 'before' | 'after' }

function Chips({ items }: { items: Concept[] }) {
  return (
    <div className="chips">
      {items.map((c) => (
        <a key={c.id} className={'concept c' + c.ch} href={conceptLink(c.id)}>
          {c.name}
        </a>
      ))}
    </div>
  )
}

function Detail({ item, close }: { item: Concept; close: () => void }) {
  const steps = route(item.id)
  const next = unlocks(item.id)
  const direct = item.needs.map((id) => conceptOf(id)).filter((c) => c !== undefined)
  const part = lessons[item.ch]?.parts[item.part - 1]
  const lab = labs.find((l) => l.id === part?.lab)
  return (
    <section className={'concept-detail c' + item.ch} aria-label={item.name}>
      <button className="icon" aria-label="取消选择" title="取消选择" onClick={close}>
        <X />
      </button>
      <div className="eyebrow">{item.en}</div>
      <h2>{item.name}</h2>
      <p>
        <Rich text={item.gist} />
      </p>
      {item.math && <MathTex math={item.math} display />}
      <div className="concept-links">
        <a className="text-link" href={sectionLink(item)}>
          <BookOpen size={16} />第 {item.ch} 章 · {part?.title}
        </a>
        {lab && (
          <a className="text-link" href={labLink(lab.id)}>
            <FlaskConical size={16} />
            {lab.name}
          </a>
        )}
        <button
          className="text-link"
          onClick={() => document.getElementById('concept-' + item.id)?.scrollIntoView({ block: 'center' })}
        >
          <Waypoints size={16} />
          在地图中查看连线
        </button>
      </div>
      {direct.length > 0 && (
        <>
          <h3>直接先修</h3>
          <Chips items={direct} />
        </>
      )}
      {next.length > 0 && (
        <>
          <h3>接着可以学</h3>
          <Chips items={next} />
        </>
      )}
      {steps.length > 0 && (
        <details>
          <summary>
            <Route size={16} />
            从头学到这里，共 {steps.length} 步
          </summary>
          <ol>
            {steps.map((c) => (
              <li key={c.id}>
                <a href={sectionLink(c)}>{c.name}</a>
              </li>
            ))}
          </ol>
        </details>
      )}
    </section>
  )
}

export function ConceptMap() {
  const item = conceptOf(new URLSearchParams(location.hash.split('?')[1]).get('c'))
  const [query, setQuery] = useState('')
  const board = useRef<HTMLDivElement>(null)
  const [edges, setEdges] = useState<Edge[]>([])
  const before = useMemo(() => new Set(item ? route(item.id).map((c) => c.id) : []), [item])
  const after = useMemo(() => (item ? descendants(item.id) : new Set<string>()), [item])
  const word = normalize(query)
  const hit = (c: Concept) => normalize([c.name, c.en, c.gist].join(' ')).includes(word)
  const found = word ? concepts.filter(hit).length : concepts.length

  // Connect the selected concept with its direct neighbours, using the laid-out chip positions.
  useLayoutEffect(() => {
    const el = board.current
    if (!el) return
    const measure = () => {
      if (!item) return setEdges([])
      const origin = el.getBoundingClientRect()
      const at = (id: string) => {
        const r = el.querySelector('#concept-' + id)?.getBoundingClientRect()
        return r && { x: r.left - origin.left + r.width / 2, y: r.top - origin.top + r.height / 2 }
      }
      const link = (a: string, b: string, kind: Edge['kind']): Edge[] => {
        const p = at(a),
          q = at(b)
        if (!p || !q) return []
        const bend = Math.max(24, Math.abs(q.y - p.y) / 2)
        const sign = q.y >= p.y ? 1 : -1
        return [
          {
            key: a + '>' + b,
            kind,
            d: `M${p.x} ${p.y}C${p.x} ${p.y + sign * bend} ${q.x} ${q.y - sign * bend} ${q.x} ${q.y}`,
          },
        ]
      }
      setEdges([
        ...item.needs.flatMap((id) => link(id, item.id, 'before')),
        ...unlocks(item.id).flatMap((c) => link(item.id, c.id, 'after')),
      ])
    }
    const observer = new ResizeObserver(measure)
    observer.observe(el)
    measure()
    return () => observer.disconnect()
  }, [item])

  const state = (c: Concept) =>
    c.id === item?.id
      ? 'current'
      : before.has(c.id)
        ? 'before'
        : after.has(c.id)
          ? 'after'
          : item || (word && !hit(c))
            ? 'dim'
            : undefined
  return (
    <div className="wrap inner-page map-page">
      <div className="crumb">
        <a href="#home">首页</a>
        <ChevronRight />
        知识地图
      </div>
      <div className="page-title">
        <div>
          <h1>知识地图</h1>
          <p>{concepts.length} 个概念和它们的先修关系。选一个概念，看看要先学什么，学完能去哪里。</p>
        </div>
        <div className="search-bar">
          <Search size={18} />
          <input
            type="search"
            aria-label="筛选概念"
            placeholder="搜索概念"
            value={query}
            onChange={(e) => {
              setQuery(e.currentTarget.value)
              if (item) location.hash = '#map'
            }}
          />
        </div>
      </div>
      <p className="map-hint" role="status">
        {item
          ? `已选中「${item.name}」，先修 ${before.size} 个，后续 ${after.size} 个。`
          : word && (found ? '找到 ' + found + ' 个概念。' : '没有匹配的概念。')}
      </p>
      {!item && word && found > 0 && found <= 12 && <Chips items={concepts.filter(hit)} />}
      {item && <Detail item={item} close={() => (location.hash = '#map')} />}
      {item && (
        <div className="map-key" aria-hidden="true">
          <span className="before">先修</span>
          <span className="current">当前概念</span>
          <span className="after">后续</span>
        </div>
      )}
      <div className="board" ref={board}>
        <svg aria-hidden="true">
          {edges.map((e) => (
            <path key={e.key} d={e.d} className={e.kind} />
          ))}
        </svg>
        {tracks.map((track) => (
          <section key={track.name}>
            <h2>
              {track.name}
              <small>{track.desc}</small>
            </h2>
            <div className="lanes">
              {track.chapters.map((n) => (
                <div key={n} className={'lane c' + n}>
                  <a href={chapterLink(n)}>
                    <small>{two(n)}</small>
                    {chapters[n].name}
                    <ArrowRight size={15} />
                  </a>
                  {n === 5 ? (
                    <p>{labs.length} 个可运行的示例，把各章公式逐个写成代码。</p>
                  ) : (
                    <div className="chips">
                      {concepts
                        .filter((c) => c.ch === n)
                        .map((c) => (
                          <a
                            key={c.id}
                            id={'concept-' + c.id}
                            className="concept"
                            href={conceptLink(c.id)}
                            data-state={state(c)}
                            aria-current={c.id === item?.id ? 'true' : undefined}
                          >
                            {c.name}
                          </a>
                        ))}
                    </div>
                  )}
                </div>
              ))}
            </div>
          </section>
        ))}
      </div>
    </div>
  )
}

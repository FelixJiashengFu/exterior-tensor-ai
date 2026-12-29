import { ArrowRight, ChevronRight, Search, X } from 'lucide-react'
import { useState } from 'react'
import { chapters, labs, labLink, two, type Lab } from '../course'
import { normalize } from '../lib/site'
import { MathTex } from './MathTex'

export function LabRow({ lab }: { lab: Lab }) {
  return (
    <a href={labLink(lab.id)} className={'lab-row c' + lab.ch}>
      <div className="lab-number">{two(labs.indexOf(lab) + 1)}</div>
      <div className="lab-name">
        <strong>{lab.name}</strong>
        <small>{lab.en}</small>
      </div>
      <p>{lab.goal}</p>
      <span className="symbol">
        <MathTex math={lab.formula} />
      </span>
      <ArrowRight size={19} />
    </a>
  )
}

export function AllLabs() {
  const [filter, setFilter] = useState(-1)
  const [query, setQuery] = useState('')
  const items = labs.filter(
    (lab) =>
      (filter === -1 || lab.ch === filter) &&
      normalize([lab.name, lab.en, lab.goal, lab.tags, lab.formula].join(' ')).includes(normalize(query)),
  )
  return (
    <div className="wrap inner-page">
      <div className="crumb">
        <a href="#home">首页</a>
        <ChevronRight />
        交互实验
      </div>
      <div className="page-title">
        <div>
          <h1>交互实验室</h1>
          <p>选择一个问题，调整参数，在图形和数值之间对照验证。</p>
        </div>
        <div className="search-bar">
          <Search size={18} />
          <input
            type="search"
            aria-label="筛选实验"
            placeholder="搜索实验或关键词"
            value={query}
            onChange={(e) => setQuery(e.currentTarget.value)}
          />
        </div>
      </div>
      <div className="filters" role="group" aria-label="按章节筛选">
        <button aria-pressed={filter === -1} onClick={() => setFilter(-1)}>
          全部实验
        </button>
        {chapters.map(
          (ch, i) =>
            labs.some((l) => l.ch === i) && (
              <button key={ch.en} aria-pressed={filter === i} onClick={() => setFilter(i)}>
                {ch.name}
              </button>
            ),
        )}
      </div>
      <div className="lab-index">
        {items.map((lab) => (
          <LabRow key={lab.id} lab={lab} />
        ))}
        {!items.length && (
          <div className="empty" role="status">
            没有匹配的实验。
            <button
              className="text-link"
              onClick={() => {
                setQuery('')
                setFilter(-1)
              }}
            >
              <X size={15} />
              清除筛选
            </button>
          </div>
        )}
      </div>
    </div>
  )
}

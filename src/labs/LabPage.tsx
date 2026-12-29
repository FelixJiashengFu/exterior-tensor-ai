import { ArrowLeft, ArrowRight, ChevronRight, ListChecks } from 'lucide-react'
import { lazy, useState } from 'react'
import { type Lab, chapters, chapterLink, labs, labLink, two } from '../course'
import { type Ask } from '../components/Lesson'
import { LabInfo } from './tools'

const components = {
  bundle: lazy(() => import('./Bundle')),
  transport: lazy(() => import('./Transport')),
  wedge: lazy(() => import('./Wedge')),
  slater: lazy(() => import('./Slater')),
  stokes: lazy(() => import('./Stokes')),
  symbolic: lazy(() => import('./Symbolic')),
  gradient: lazy(() => import('./Gradient')),
  hodge: lazy(() => import('./Hodge')),
  equivariance: lazy(() => import('./Equivariance')),
  flow: lazy(() => import('./Flow')),
}
export default function LabPage({ lab, ask }: { lab: Lab; ask: Ask }) {
  const [revision, increment] = useState(0)
  const reset = () => {
    if (location.hash.includes('?')) location.replace(labLink(lab.id))
    else increment((n) => n + 1)
  }
  const i = labs.indexOf(lab)
  const previous = labs[i - 1],
    next = labs[i + 1]
  const Component = components[lab.id]
  return (
    <div className="wrap inner-page experiment">
      <div className="crumb">
        <a href="#labs">交互实验</a>
        <ChevronRight />
        <a href={chapterLink(lab.ch)}>
          第 {lab.ch} 章 · {chapters[lab.ch - 1].name}
        </a>
        <ChevronRight />
        实验 {two(i + 1)}
      </div>
      <div className="page-title">
        <div>
          <h1>{lab.name}</h1>
          <p>{lab.goal}</p>
        </div>
        <div className="switch-labs" role="group" aria-label="选择实验">
          {labs.map((entry, j) => (
            <a
              key={j}
              href={labLink(entry.id)}
              aria-current={j === i ? 'page' : undefined}
              title={entry.name}
              aria-label={two(j + 1) + ' ' + entry.name}
            >
              {two(j + 1)}
            </a>
          ))}
        </div>
      </div>
      <LabInfo.Provider value={{ lab, ask, reset }}>
        <Component key={revision} />
      </LabInfo.Provider>
      <div className="end-links">
        <a className="text-link" href={previous ? labLink(previous.id) : '#labs'}>
          <ArrowLeft size={16} />
          {previous ? '上一个实验' : '实验目录'}
        </a>
        <div className="lab-related">
          <a className="btn" href={'#ch5?topic=' + lab.id}>
            对应代码
          </a>
          <a className="btn" href={'#quiz/' + lab.ch}>
            本章自测
            <ListChecks size={17} />
          </a>
        </div>
        <a className="text-link" href={next ? labLink(next.id) : '#ch5'}>
          {next ? '下一个实验' : '公式与代码'}
          <ArrowRight size={16} />
        </a>
      </div>
    </div>
  )
}

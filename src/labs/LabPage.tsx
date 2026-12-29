import { ArrowLeft, ArrowRight, ChevronRight, ListChecks } from 'lucide-react'
import { lazy, useState } from 'react'
import { type Lab, chapters, chapterLink, labs, labLink, trackOf, two } from '../course'
import { type Ask } from '../components/Lesson'
import { recall, remember } from '../lib/site'
import { LabInfo, type Snapshot } from './tools'

const components = {
  polar: lazy(() => import('./Polar')),
  curvature: lazy(() => import('./Curvature')),
  jacobi: lazy(() => import('./Jacobi')),
  gauss: lazy(() => import('./Gauss')),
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
  ricci: lazy(() => import('./Ricci')),
  persistence: lazy(() => import('./Persistence')),
  lie: lazy(() => import('./Lie')),
  chern: lazy(() => import('./Chern')),
  symplectic: lazy(() => import('./Symplectic')),
  spectrum: lazy(() => import('./Spectrum')),
  information: lazy(() => import('./Information')),
  diffusion: lazy(() => import('./Diffusion')),
}
export default function LabPage({ lab, ask }: { lab: Lab; ask: Ask }) {
  const [revision, increment] = useState(0)
  const storageKey = 'comparison-' + lab.id
  const [saved, setSaved] = useState(() =>
    recall<Snapshot | null>(
      storageKey,
      null,
      (v): v is Snapshot =>
        !!v &&
        typeof v === 'object' &&
        'details' in v &&
        typeof v.details === 'string' &&
        'route' in v &&
        typeof v.route === 'string' &&
        v.route.startsWith(labLink(lab.id) + '?'),
    ),
  )
  const [persistent, setPersistent] = useState(true)
  function pin(next: Snapshot | null) {
    setSaved(next)
    setPersistent(remember(storageKey, next))
  }
  function restore() {
    if (!saved) return
    // Even on the saved URL the live sliders may have moved since landing.
    if (location.hash === saved.route) increment((n) => n + 1)
    else location.hash = saved.route
  }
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
          第 {lab.ch} 章 · {chapters[lab.ch].name}
        </a>
        <ChevronRight />
        <span className="lab-caption">实验 {two(i + 1)}</span>
        <select
          className="compact-labs"
          aria-label="切换实验"
          value={lab.id}
          onChange={(e) => (location.hash = labLink(e.target.value))}
        >
          {labs.map((entry, j) => (
            <option key={entry.id} value={entry.id}>
              实验 {two(j + 1)}
              {lab.id === entry.id ? '' : ' · ' + entry.name}
            </option>
          ))}
        </select>
      </div>
      <div className="page-title">
        <div>
          <h1>{lab.name}</h1>
          <p>{lab.goal}</p>
        </div>
        <div className="switch-labs" role="group" aria-label="同一主题的实验">
          {labs.map(
            (entry, j) =>
              trackOf(entry.ch) === trackOf(lab.ch) && (
                <a
                  key={j}
                  href={labLink(entry.id)}
                  aria-current={j === i ? 'page' : undefined}
                  title={entry.name}
                  aria-label={two(j + 1) + ' ' + entry.name}
                >
                  {two(j + 1)}
                </a>
              ),
          )}
        </div>
      </div>
      <LabInfo.Provider value={{ lab, ask, reset, saved, pin, restore, persistent }}>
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

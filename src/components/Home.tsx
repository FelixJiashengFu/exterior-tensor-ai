import { ArrowRight, ArrowUpRight, BookOpen, CircleCheck, FlaskConical, ListChecks } from 'lucide-react'
import { chapters, chapterLink, labs, two } from '../course'
import { ChapterArt } from './Figures'
import { HeroManifoldCanvas } from './HeroManifoldCanvas'

type HomeProps = { scores: number[]; last?: number }

export function Home({ scores, last }: HomeProps) {
  const completed = scores.filter((x) => x === 3).length
  return (
    <>
      <div className="hero" id="home">
        <div className="wrap hero-inner">
          <div className="intro">
            <div className="eyebrow">Differential Geometry &amp; AI</div>
            <h1>
              外微分与张量丛
              <br />
              <span>
                现代 <em>AI</em> 的几何语言
              </span>
            </h1>
            <p>
              从曲面上的一支切向量出发，动手理解微分形式与外微分，探索它们如何连接自然梯度、等变网络与生成模型。
            </p>
            <div className="actions">
              <a className="btn primary" href={chapterLink(last ?? 1)}>
                {last ? '继续学习' : '开始学习'}
                <ArrowRight size={18} />
              </a>
              <a className="btn" href="#labs">
                <FlaskConical size={17} />
                探索实验室
              </a>
            </div>
            <div className="counts">
              <span>
                <BookOpen />
                {chapters.length} 个章节
              </span>
              <i />
              <span>
                <FlaskConical />
                {labs.length} 个实验
              </span>
              <i />
              <span>
                <ListChecks />
                15 道自测
              </span>
            </div>
          </div>
          <HeroManifoldCanvas />
        </div>
      </div>
      <section id="chapters" className="wrap path">
        <div className="section-title">
          <h2>学习路径</h2>
          <a href="#quiz" className="progress-link" title="答对一章的全部自测题即可完成该章">
            <span>
              已完成 <b>{completed}</b> / 5 章
            </span>
            <span className="tracks">
              {scores.map((s, i) => (
                <i key={i}>
                  <span style={{ width: (s / 3) * 100 + '%' }} />
                </i>
              ))}
            </span>
          </a>
        </div>
        <div className="pathways">
          {chapters.map((ch, i) => (
            <a key={ch.en} href={chapterLink(i + 1)} className={'path-step c' + (i + 1)}>
              <div className="step-label">
                <span>CHAPTER {two(i + 1)}</span>
                {scores[i] === 3 ? <CircleCheck size={18} aria-label="已完成" /> : <ArrowUpRight size={18} />}
              </div>
              <ChapterArt chapter={i + 1} />
              <h3>{ch.name}</h3>
              <p>{ch.desc}</p>
            </a>
          ))}
        </div>
      </section>
    </>
  )
}

import {
  ArrowRight,
  ArrowUpRight,
  BookOpen,
  CircleCheck,
  FlaskConical,
  ListChecks,
  Star,
  Waypoints,
} from 'lucide-react'
import { chapters, chapterLink, labs, path, repoUrl, tracks, two } from '../course'
import { isDone, questions, total } from '../questions'
import { ChapterArt } from './Figures'
import { HeroManifoldCanvas } from './HeroManifoldCanvas'

type HomeProps = { scores: number[]; last?: number }

export function Home({ scores, last }: HomeProps) {
  const completed = scores.filter((x, i) => isDone(i, x)).length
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
              从极坐标中的一小步出发，理解切向量、外微分与曲率，再走进李群、规范场与谱几何，看它们怎样进入等变网络和生成模型。
            </p>
            <div className="actions">
              <a className="btn primary" href={chapterLink(last ?? 0)}>
                {last !== undefined ? '继续学习' : '开始学习'}
                <ArrowRight size={18} />
              </a>
              <a className="btn" href="#labs">
                <FlaskConical size={17} />
                探索实验室
              </a>
              <a className="btn" href={repoUrl} target="_blank" rel="noreferrer" aria-label="在 GitHub 上给课程点星">
                <Star size={17} aria-hidden="true" />
                GitHub Star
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
                {total} 道自测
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
              已完成 <b>{completed}</b> / {chapters.length} 章
            </span>
            <span className="tracks">
              {path.map((i) => (
                <i key={i}>
                  <span style={{ width: (scores[i] / questions[i].length) * 100 + '%' }} />
                </i>
              ))}
            </span>
          </a>
        </div>
        {tracks.map((track) => (
          <div key={track.name} className="track">
            <h3 className="track-title">
              {track.name}
              <small>{track.desc}</small>
            </h3>
            <div className="pathways">
              {track.chapters.map((i) => (
                <a key={i} href={chapterLink(i)} className={'path-step c' + i}>
                  <div className="step-label">
                    <span>CHAPTER {two(i)}</span>
                    {isDone(i, scores[i]) ? (
                      <CircleCheck size={18} aria-label="已完成" />
                    ) : (
                      <ArrowUpRight size={18} />
                    )}
                  </div>
                  <ChapterArt chapter={i} />
                  <h4>{chapters[i].name}</h4>
                  <p>{chapters[i].desc}</p>
                </a>
              ))}
            </div>
          </div>
        ))}
        <a className="text-link map-link" href="#map">
          <Waypoints size={17} />
          在知识地图中查看概念之间的先修关系
        </a>
      </section>
    </>
  )
}

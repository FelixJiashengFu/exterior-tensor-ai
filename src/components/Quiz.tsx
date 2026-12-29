import {
  ArrowLeft,
  ArrowUpRight,
  ArrowRight,
  CheckCircle2,
  ChevronRight,
  CircleAlert,
  RefreshCcw,
  RotateCcw,
} from 'lucide-react'
import { useState } from 'react'
import { type Answers, isDone, itemKey, questions, scoresFrom, total } from '../questions'
import { chapters, chapterLink, path, two } from '../course'

interface Props {
  ch?: number
  answers: Answers
  change: (answers: Answers) => void
  persistent: boolean
}
export function Quiz({ ch, answers, change, persistent }: Props) {
  const [confirm, setConfirm] = useState(false)
  const scores = scoresFrom(answers)
  const correct = scores.reduce((a, b) => a + b, 0)
  const mistakes = Object.keys(answers).length - correct
  const reset = () => {
    change({})
    setConfirm(false)
  }
  if (ch !== undefined) return <QuizSet ch={ch} answers={answers} change={change} persistent={persistent} />
  const next = path.find((i) => !isDone(i, scores[i])) ?? path[0]
  return (
    <div className="wrap inner-page quiz-index">
      <div className="crumb">
        <a href="#home">首页</a>
        <ChevronRight />
        随堂自测
      </div>
      <div className="page-title">
        <div>
          <h1>随堂自测</h1>
          <p>每章 5 题。答题后查看解析，全部答对即完成该章。</p>
        </div>
        <a href={'#quiz/' + next} className="btn primary">
          {!Object.keys(answers).length ? '开始自测' : correct === total ? '查看解析' : '继续自测'}
          <ArrowRight size={17} />
        </a>
      </div>
      <section className="scoreboard">
        <div>
          <h2>
            {correct} <small>/ {total} 题答对</small>
          </h2>
          <span>
            {mistakes} 道待订正 · {scores.filter((s, i) => isDone(i, s)).length} 章已完成
          </span>
        </div>
        <progress value={correct} max={total} aria-label="已答对题目数" />
      </section>
      <div className="lab-index">
        {path.map((i) => (
          <a key={i} href={'#quiz/' + i} className={'quiz-row c' + i}>
            <small>{two(i)}</small>
            <strong>{chapters[i].name}</strong>
            <span>
              {isDone(i, scores[i]) ? (
                <>
                  <CheckCircle2 size={17} /> 已完成
                </>
              ) : (
                scores[i] + ' / ' + questions[i].length
              )}
            </span>
            <ChevronRight size={18} />
          </a>
        ))}
      </div>
      <div className="save-line">
        <span>{persistent ? '进度仅保存在当前浏览器。' : '浏览器存储不可用，进度仅在当前页面有效。'}</span>
        {confirm ? (
          <div className="actions">
            <strong>清空全部答题记录？</strong>
            <button className="text-link" onClick={() => setConfirm(false)}>
              取消
            </button>
            <button className="text-link warn" onClick={reset}>
              确认清空
            </button>
          </div>
        ) : (
          <button
            className="text-link"
            disabled={!Object.keys(answers).length}
            onClick={() => setConfirm(true)}
          >
            <RotateCcw size={15} />
            重置答题记录
          </button>
        )}
      </div>
    </div>
  )
}

function QuizSet({ ch, answers, change, persistent }: Props & { ch: number }) {
  const list = questions[ch]
  const [index, setIndex] = useState(() =>
    Math.max(
      0,
      list.findIndex((q, i) => answers[itemKey(ch, i)] !== q.answer),
    ),
  )
  const [finished, setFinished] = useState(false)
  const key = itemKey(ch, index),
    selected = answers[key],
    q = list[index]
  const count = scoresFrom(answers)[ch]
  const ok = q.answer === selected
  const done = isDone(ch, count)
  const following = path[path.indexOf(ch) + 1]
  const retry = () => {
    const updated = { ...answers }
    delete updated[key]
    change(updated)
  }
  const move = (i: number) => {
    setIndex(i)
    setFinished(false)
  }
  return (
    <div className="wrap inner-page quiz-set">
      <div className="crumb">
        <a href="#home">首页</a>
        <ChevronRight />
        <a href="#quiz">随堂自测</a>
        <ChevronRight />第 {ch} 章
      </div>
      <div className="page-title">
        <div>
          <div className="eyebrow">Chapter {two(ch)} · Quiz</div>
          <h1>{chapters[ch].name}</h1>
        </div>
        <div className="quiz-steps">
          {list.map((item, i) => {
            const a = answers[itemKey(ch, i)]
            const result = a === undefined ? '' : a === item.answer ? 'right' : 'wrong'
            return (
              <button
                key={i}
                aria-label={
                  '第 ' + (i + 1) + ' 题' + (result === 'right' ? '，答对' : result ? '，待订正' : '')
                }
                className={result}
                aria-current={!finished && i === index ? 'step' : undefined}
                onClick={() => move(i)}
              >
                {i + 1}
              </button>
            )
          })}
        </div>
      </div>
      {finished ? (
        <section className="question summary">
          <h2>{done ? '本章完成' : '本章答对 ' + count + ' / ' + list.length + ' 题'}</h2>
          <p>
            {done
              ? '你已经答对本章全部题目。点击题号可以回看解析。'
              : '可以回到尚未答对的题目，或重新阅读本章。'}
          </p>
          <div className="actions">
            {!done && (
              <button
                className="btn primary"
                onClick={() => move(list.findIndex((item, i) => answers[itemKey(ch, i)] !== item.answer))}
              >
                回到未完成的题目
              </button>
            )}
            {done && following !== undefined && (
              <a className="btn primary" href={chapterLink(following)}>
                学习下一章 <ArrowRight size={18} />
              </a>
            )}
            <a className="btn" href="#quiz">
              查看全部进度
            </a>
          </div>
        </section>
      ) : (
        <section className="question">
          <p className="question-meta">第 {index + 1} / {list.length} 题 · 单选</p>
          <h2>{q.ask}</h2>
          <div className="choices">
            {q.choices.map((answer, i) => (
              <button
                key={i}
                aria-pressed={selected === i}
                className={selected === i ? (ok ? 'right' : 'wrong') : ''}
                disabled={selected !== undefined}
                onClick={() => change({ ...answers, [key]: i })}
              >
                <span>{'ABC'[i]}</span>
                {answer}
                {selected === i && (ok ? <CheckCircle2 /> : <CircleAlert />)}
              </button>
            ))}
          </div>
          <div role="status">
            {selected !== undefined && (
              <div className={'explanation ' + (ok ? 'right' : 'wrong')}>
                <strong>{ok ? '回答正确' : '正确选项为 ' + 'ABC'[q.answer]}</strong>
                <p>{q.reason}</p>
                <a href={q.review[1]} className="text-link review">
                  {q.review[0]}
                  <ArrowUpRight size={15} />
                </a>
              </div>
            )}
          </div>
          <div className="actions">
            <a className="text-link" href={chapterLink(ch)}>
              <ArrowLeft size={16} />
              回顾本章
            </a>
            {selected !== undefined && (
              <button className="text-link" onClick={retry}>
                <RefreshCcw size={15} />
                重试
              </button>
            )}
            <button
              className="btn primary"
              disabled={selected === undefined}
              onClick={() => (index === list.length - 1 ? setFinished(true) : move(index + 1))}
            >
              {index === list.length - 1 ? '查看结果' : '下一题'}
              <ArrowRight size={16} />
            </button>
          </div>
        </section>
      )}
      {!persistent && <p role="status">存储不可用，答题记录只保留到页面刷新。</p>}
    </div>
  )
}

import { useEffect, useRef, useState } from 'react'
import { ArrowUpRight, Send, Settings2, Sparkles, Square, Trash2, X } from 'lucide-react'
import { type Config, initialConfig, localAnswer, remoteAnswer, type Message } from '../lib/tutor'
import type { LessonPrompt } from '../course'
import { useDialog } from '../lib/site'
import { MathTex } from './MathTex'
import { TutorSettings, providers } from './TutorSettings'
import '../styles/tutor.css'

interface Props {
  open: boolean
  onClose: () => void
  incomingPrompt: LessonPrompt | null
  onConsumePrompt: () => void
}
const prompts = [
  '雅可比场是什么？',
  '环面的总曲率是多少？',
  '为什么 d² = 0？',
  '计算 d(-y dx + x dy)',
  '自然梯度是什么？',
  '交换两个电子会怎样？',
]
function Text({ value }: { value: string }) {
  const parts = value.split(/(\$\$[\s\S]+?\$\$|\$[^$\n]+\$|\*\*[^*\n]+\*\*)/g)
  return (
    <>
      {parts.map((part, i) => {
        if (i % 2 === 0) return part
        if (part.startsWith('**')) return <strong key={i}>{part.slice(2, -2)}</strong>
        const n = part.startsWith('$$') ? 2 : 1
        return <MathTex key={i} math={part.slice(n, -n)} display={n === 2} />
      })}
    </>
  )
}

function Drawer({ close, children }: { close: () => void; children: React.ReactNode }) {
  return (
    <dialog className="tutor" {...useDialog(close)} aria-labelledby="tutor-title">
      {children}
    </dialog>
  )
}

export function AITutorDrawer({ open, onClose, incomingPrompt, onConsumePrompt }: Props) {
  const [config, configure] = useState<Config>(initialConfig)
  const [messages, setMessages] = useState<Message[]>([])
  const [input, setInput] = useState('')
  const [settings, showSettings] = useState(false)
  const [busy, setBusy] = useState(false)
  const remoteStart = useRef(0)
  const active = useRef<AbortController | null>(null)
  const scroll = useRef<HTMLDivElement>(null)
  const edit = useRef<HTMLTextAreaElement>(null)
  const handled = useRef(false)
  const online = config.provider !== 'local'
  const save = (next: Config) => {
    remoteStart.current = messages.length
    configure(next)
    showSettings(false)
  }
  const stop = () => active.current?.abort()
  function close() {
    stop()
    showSettings(false)
    onClose()
  }
  useEffect(() => {
    if (!open) {
      stop()
      return
    }
    if (!incomingPrompt) {
      handled.current = false
      return
    }
    if (handled.current) return
    handled.current = true
    showSettings(false)
    const { text, explanation, link } = incomingPrompt
    if (online) setInput(text)
    else {
      const response = localAnswer(text)
      if (explanation) response.text = explanation + '\n\n' + response.text
      if (link) response.link = link
      setMessages((prev) => [...prev, { role: 'user', text, source: 'local' }, response])
    }
    onConsumePrompt()
  }, [incomingPrompt, open, online, onConsumePrompt])
  useEffect(() => {
    if (open && !settings && scroll.current) scroll.current.scrollTop = scroll.current.scrollHeight
  }, [messages, open, settings, busy])
  useEffect(() => {
    if (open && !settings && matchMedia('(pointer:fine)').matches) edit.current?.focus()
  }, [open, settings])
  async function send(raw: string) {
    const text = raw.trim()
    if (!text || busy) return
    const request: Message = { text, role: 'user', source: config.provider }
    const history = [...messages, request]
    setInput('')
    if (!online) {
      setMessages([...history, localAnswer(text)])
      return
    }
    const controller = new AbortController()
    active.current = controller
    setBusy(true)
    setMessages(history)
    const timer = window.setTimeout(() => controller.abort('timeout'), 45000)
    try {
      const response = await remoteAnswer(config, history.slice(remoteStart.current), controller.signal)
      setMessages([...history, response])
    } catch (error) {
      const note = controller.signal.aborted
        ? controller.signal.reason === 'timeout'
          ? '请求超时，请稍后重试。'
          : '已停止生成。'
        : error instanceof Error && error.message.startsWith('请求失败')
          ? error.message
          : '未收到可用的回复，请检查网络、跨域设置和模型名。'
      setMessages([
        ...messages,
        { ...request, failed: true },
        { text: note, role: 'assistant', source: config.provider, failed: true },
      ])
      setInput(text)
    } finally {
      window.clearTimeout(timer)
      active.current = null
      setBusy(false)
    }
  }
  if (!open) return null
  return (
    <Drawer close={close}>
      <div className="tutor-head">
        <span>
          <Sparkles size={21} />
        </span>
        <div>
          <h2 id="tutor-title">AI 几何导师</h2>
          <small>
            {online ? providers[config.provider] + ' · ' + config.model : '本地模式 · 课程讲解与符号计算'}
          </small>
        </div>
        <button
          className="icon"
          aria-label="导师设置"
          title="导师设置"
          aria-pressed={settings}
          disabled={busy}
          onClick={() => showSettings(!settings)}
        >
          <Settings2 />
        </button>
        <button className="icon" aria-label="关闭导师" onClick={close}>
          <X />
        </button>
      </div>
      {settings ? (
        <TutorSettings current={config} save={save} back={() => showSettings(false)} />
      ) : (
        <>
          <div className="conversation" ref={scroll} role="log" aria-label="导师对话">
            {!messages.length && (
              <div className="greeting">
                <h3>想从哪一步开始？</h3>
                <p>
                  {online
                    ? '在线模式已启用，点击发送即可提问。'
                    : '选择一个课程问题，或输入 d(x²y dx + x dy) 查看计算过程。'}
                </p>
                {prompts.map((p) => (
                  <button key={p} onClick={() => (online ? setInput(p) : send(p))}>
                    {p}
                    <ArrowUpRight size={16} />
                  </button>
                ))}
              </div>
            )}
            {messages.map((m, i) => (
              <div className={'message ' + m.role} key={i}>
                {m.role === 'assistant' && <small>{providers[m.source ?? 'local']}</small>}
                <div className={m.failed ? 'failed' : ''}>
                  <Text value={m.text} />
                </div>
                {m.link && (
                  <a className="text-link" href={m.link} onClick={close}>
                    {m.link.startsWith('#lab/')
                      ? '打开对应实验'
                      : m.link === '#quiz'
                        ? '开始自测'
                        : '查看相关内容'}
                    <ArrowUpRight size={15} />
                  </a>
                )}
              </div>
            ))}
            {busy && <p role="status">正在等待在线回复…</p>}
          </div>
          <form
            className="composer"
            onSubmit={(e) => {
              e.preventDefault()
              send(input)
            }}
          >
            <div className="compose-row">
              <textarea
                aria-label="向导师提问"
                rows={2}
                ref={edit}
                value={input}
                disabled={busy}
                maxLength={1800}
                placeholder="输入问题或 d(表达式)…"
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) {
                    e.preventDefault()
                    send(input)
                  }
                }}
              />
              {busy ? (
                <button type="button" className="icon" onClick={stop} aria-label="停止生成">
                  <Square />
                </button>
              ) : (
                <button type="submit" className="icon" disabled={!input.trim()} aria-label="发送">
                  <Send />
                </button>
              )}
            </div>
            <div className="compose-foot">
              <span>{online ? '在线发送可能产生费用' : '本地按主题匹配，设置中可接入在线模型'}</span>
              {!!messages.length && (
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => {
                    setMessages([])
                    remoteStart.current = 0
                    setInput('')
                  }}
                >
                  <Trash2 size={14} />
                  清空对话
                </button>
              )}
            </div>
          </form>
        </>
      )}
    </Drawer>
  )
}

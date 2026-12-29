import { createContext, useContext, useRef, useState, type ReactNode } from 'react'
import { Check, Copy, Download, Pause, Pin, PinOff, Play, RotateCcw, Sparkles } from 'lucide-react'
import { type Lab, labLink } from '../course'
import { type Ask } from '../components/Lesson'
import { MathTex } from '../components/MathTex'
import { saveFile, useCopy } from '../lib/site'
import { paintSnapshot, usePlayback } from '../lib/canvas'

type Setting = number | string | boolean
type Schema = Record<
  string,
  readonly [number, number, number, number?] | readonly string[] | boolean | string
>
type State<S extends Schema> = {
  [K in keyof S]: S[K] extends boolean
    ? boolean
    : S[K] extends string
      ? string
      : S[K] extends readonly string[]
        ? S[K][number]
        : number
}
export function useSettings<const S extends Schema>(spec: S) {
  const [s, replace] = useState<State<S>>(() => {
    const params = new URLSearchParams(location.hash.split('?')[1])
    const pairs = Object.entries(spec).map(([key, config]) => {
      const raw = params.get(key)
      if (typeof config === 'boolean') return [key, raw === '1' ? true : raw === '0' ? false : config]
      if (typeof config === 'string') return [key, raw !== null && raw.length <= 120 ? raw : config]
      const v = config[0]
      if (!raw) return [key, v]
      if (typeof v === 'string') return [key, (config as readonly string[]).includes(raw) ? raw : v]
      const [, min, max, step] = config as readonly [number, number, number, number?]
      const n = Number(raw)
      if (!Number.isFinite(n) || n < min || n > max) return [key, v]
      return [key, step ? Number((min + Math.round((n - min) / step) * step).toFixed(6)) : n]
    })
    return Object.fromEntries(pairs) as State<S>
  })
  const set = (patch: Partial<State<S>>) => replace((prev) => ({ ...prev, ...patch }))
  return [s, set] as const
}
export function format(n: number, d = 3) {
  if (!Number.isFinite(n)) return '超出数值范围'
  if (Math.abs(n) < 1e-12) return (0).toFixed(d)
  if (Math.abs(n) < 0.5 * 10 ** -d || Math.abs(n) >= 1e5) return n.toExponential(2)
  return n.toFixed(d)
}
export const rad = (angle: number) => (angle * Math.PI) / 180
export const clamp = (x: number, min: number, max: number) => Math.max(min, Math.min(x, max))

export type Snapshot = { route: string; details: string }
type LabContext = {
  lab: Lab
  ask: Ask
  reset: () => void
  saved: Snapshot | null
  pin: (next: Snapshot | null) => void
  restore: () => void
  persistent: boolean
}
export const LabInfo = createContext<LabContext | null>(null)

type FrameProps = {
  state: Record<string, Setting>
  details: string
  children: ReactNode
  math?: string
  note?: ReactNode
  symbolic?: boolean
  explain: string
  table?: () => { columns: string[]; rows: number[][] }
}
export function Frame({
  state,
  details,
  children,
  math,
  note,
  explain,
  table,
  symbolic = false,
}: FrameProps) {
  const { lab, ask, reset, saved, pin, restore, persistent } = useContext(LabInfo)!
  const ref = useRef<HTMLDivElement>(null)
  const params = new URLSearchParams(
    Object.entries(state).map(([key, v]) => [key, typeof v === 'boolean' ? (v ? '1' : '0') : String(v)]),
  )
  const base =
    location.protocol === 'file:'
      ? 'https://felixjiashengfu.github.io/exterior-tensor-ai/'
      : location.href.split('#')[0]
  const route = labLink(lab.id) + '?' + params.toString()
  const link = base + route
  const { status, copy } = useCopy(link)
  const [failed, fail] = useState(false)
  const data = () => {
    if (!table) return
    const { columns, rows } = table()
    const csv = [columns.join(','), ...rows.map((row) => row.join(','))].join('\r\n')
    saveFile(
      'atlas-' + lab.id + '.csv',
      new Blob(['\ufeff' + csv + '\r\n'], { type: 'text/csv;charset=utf-8' }),
    )
  }
  const save = () => {
    const figure = ref.current?.querySelector('canvas')
    if (!figure) return
    const out = document.createElement('canvas'),
      w = (out.width = Math.max(1600, figure.width))
    const height = (w * figure.height) / figure.width
    out.height = Math.ceil(height + 218)
    const ctx = out.getContext('2d')
    if (!ctx) return fail(true)
    ctx.fillStyle = '#fafcff'
    ctx.fillRect(0, 0, w, out.height)
    ctx.fillStyle = '#122149'
    ctx.font = 'bold 30px sans-serif'
    ctx.fillText('几何图谱  /  ' + lab.name, 44, 56, w - 88)
    let offset = 44
    ctx.font = '22px sans-serif'
    ref.current?.querySelectorAll<HTMLElement>('.legend span').forEach((item) => {
      const text = item.innerText
      ctx.fillStyle = item.querySelector('i')!.style.background
      ctx.beginPath()
      ctx.arc(offset + 7, 96, 7, 0, Math.PI * 2)
      ctx.fill()
      ctx.fillStyle = '#38465d'
      ctx.fillText(text, offset + 24, 103)
      offset += ctx.measureText(text).width + 68
    })
    ctx.save()
    ctx.translate(0, 123)
    paintSnapshot(figure, ctx, w, height)
    ctx.restore()
    ctx.fillStyle = '#122149'
    ctx.font = '25px sans-serif'
    ctx.fillText(details, 44, height + 176, w - 88)
    out.toBlob((blob) => (blob ? saveFile('atlas-' + lab.id + '.png', blob) : fail(true)))
  }
  return (
    <section className="lab-workbench" ref={ref}>
      <div className="tool-row">
        <button onClick={reset}>
          <RotateCcw />
          重置
        </button>
        <button aria-label="复制实验链接" onClick={copy}>
          {status === 'done' ? (
            <>
              <Check />
              已复制
            </>
          ) : (
            <>
              <Copy />
              <span className="wide-label">复制实验链接</span>
              <span className="compact-label">复制链接</span>
            </>
          )}
        </button>
        {!symbolic && (
          <button
            onClick={() => pin(saved ? null : { route, details })}
            aria-pressed={!!saved}
            title="保留这组参数和读数，再调整实验进行对比"
          >
            {saved ? <PinOff /> : <Pin />}
            {saved ? '取消对照' : '固定对照'}
          </button>
        )}
        {!symbolic && (
          <button onClick={save}>
            <Download />
            保存图像
          </button>
        )}
        <button
          className="tutor-lab"
          onClick={() =>
            ask('我在做「' + lab.name + '」实验。' + details + '。怎样解释这个结果？', {
              explanation: explain,
              link: route,
            })
          }
        >
          <Sparkles />
          问导师
        </button>
      </div>
      {saved && !symbolic && (
        <section className="comparison" aria-label="实验读数对照">
          <p>
            <b>对照</b>
            {saved.details}
          </p>
          <p>
            <b>当前</b>
            {details}
          </p>
          <div>
            <button onClick={restore} disabled={route === saved.route}>
              恢复对照参数
            </button>
            <button onClick={() => pin({ route, details })} disabled={route === saved.route}>
              更新对照
            </button>
          </div>
          <small>
            {persistent
              ? '对照仅保存在本机浏览器，分享链接只包含当前参数。'
              : '浏览器存储不可用，离开此页后对照会丢失。'}
          </small>
        </section>
      )}
      {status === 'failed' && (
        <label className="copy-error">
          无法访问剪贴板，请手动复制
          <input aria-label="实验链接" value={link} readOnly onFocus={(e) => e.target.select()} />
        </label>
      )}
      {failed && <p role="status">图像导出失败，请重试或使用屏幕截图。</p>}
      <div className={symbolic ? 'symbolic' : 'lab-body'}>{children}</div>
      {note && (
        <div className="lab-note">
          {math && <MathTex display math={math} />}
          <div>
            {note}
            {table && (
              <button className="text-link export-data" onClick={data}>
                <Download size={15} />
                导出数据 CSV
              </button>
            )}
          </div>
        </div>
      )}
    </section>
  )
}

export function Range({
  label,
  value,
  min,
  max,
  step = 1,
  change,
  display,
}: {
  label: string
  value: number
  min: number
  max: number
  step?: number
  change: (v: number) => void
  display?: string
}) {
  return (
    <label className="range">
      <span>
        {label}
        <output>{display ?? value}</output>
      </span>
      <input
        aria-label={label}
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        aria-valuetext={display}
        onChange={(e) => change(e.target.valueAsNumber)}
      />
    </label>
  )
}
export function SelectGroup<T extends string>({
  label,
  items,
  value,
  change,
}: {
  label: string
  items: readonly (readonly [T, string])[]
  value: T
  change: (v: T) => void
}) {
  return (
    <div className="control" role="group" aria-label={label}>
      <span>{label}</span>
      <div className="segments">
        {items.map(([key, name]) => (
          <button key={key} aria-pressed={key === value} onClick={() => change(key)}>
            {name}
          </button>
        ))}
      </div>
    </div>
  )
}
export function Toggle({
  label,
  active,
  change,
}: {
  label: string
  active: boolean
  change: (b: boolean) => void
}) {
  return (
    <label className="tick">
      <input type="checkbox" checked={active} onChange={(e) => change(e.target.checked)} />
      {label}
    </label>
  )
}
export function Reading({ items }: { items: [string, string | number][] }) {
  return (
    <dl className="readings">
      {items.map(([label, value]) => (
        <div key={label}>
          <dt>{label}</dt>
          <dd>{value}</dd>
        </div>
      ))}
    </dl>
  )
}
export function Stage({
  children,
  hint,
  legend,
}: {
  children: ReactNode
  hint: string
  legend?: [string, string][]
}) {
  return (
    <div className="stage">
      {legend && (
        <div className="legend">
          {legend.map(([label, color]) => (
            <span key={label}>
              <i style={{ background: color }} />
              {label}
            </span>
          ))}
        </div>
      )}
      <div className="plot">{children}</div>
      <div className="hint">{hint}</div>
    </div>
  )
}
/** Scrubbing pauses immediately. Only explicit play starts movement. */
export function Playback({
  value,
  set,
  duration = 8,
  max = 100,
  label = '进度',
  suffix = '%',
}: {
  value: number
  set: (v: number) => void
  duration?: number
  max?: number
  label?: string
  suffix?: string
}) {
  const [playing, play] = useState(false)
  const elapsed = useRef(0)
  const ref = usePlayback(playing, (dt) => {
    elapsed.current += (dt * max) / duration
    const next = Math.min(Math.round(elapsed.current), max)
    if (next !== value) set(next)
    if (next >= max) play(false)
  })
  return (
    <div className="playback" ref={ref}>
      <button
        className="icon"
        onClick={() => {
          if (value >= max) set(0)
          elapsed.current = value >= max ? 0 : value
          play(!playing)
        }}
        aria-label={playing ? '暂停' : value >= max ? '重新播放' : '播放'}
        title={playing ? '暂停' : '播放'}
      >
        {playing ? <Pause /> : <Play />}
      </button>
      <Range
        label={label}
        min={0}
        max={max}
        value={value}
        display={value + suffix}
        change={(v) => {
          play(false)
          set(v)
        }}
      />
    </div>
  )
}
export const colors = {
  blue: '#2155d7',
  orange: '#d8491d',
  green: '#00806c',
  violet: '#7542c4',
  ink: '#142850',
  muted: '#516889',
  line: '#cad8ed',
}

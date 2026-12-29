import { useState, type PointerEvent } from 'react'
import { useCanvas } from '../lib/canvas'
import { deviation } from '../lib/jacobi'
import { curve, dot, label, line } from '../lib/plot'
import { clamp, colors as C, format, Frame, Playback, Range, Reading, Stage, useSettings } from './tools'

const pi = Math.PI
const margin = 36
function draw(ctx: CanvasRenderingContext2D, w: number, h: number, k: number, s: number) {
  const x = (t: number) => margin + ((w - 2 * margin) * t) / pi
  const top = Math.ceil(Math.max(pi, deviation(k, pi).j))
  const y = (v: number) => h - 38 - ((h - 80) * v) / top
  const point = (t: number, a = 1) => ({ x: x(t), y: y(a * deviation(k, t).j) })
  const color = k > 0 ? C.blue : k < 0 ? C.violet : C.green
  ctx.lineJoin = 'round'
  ctx.lineCap = 'round'
  const text = (px: number, py: number, str: string, ink = C.muted) =>
    label(ctx, { x: px, y: py }, str, ink, w < 420 ? 12 : 14, '#f9fbff', false)
  ctx.textAlign = 'right'
  for (let j = 0; j <= top; j += Math.ceil(top / 4)) {
    line(
      ctx,
      [
        { x: x(0), y: y(j) },
        { x: x(pi), y: y(j) },
      ],
      j === 0 ? C.muted : C.line,
    )
    text(x(0) - 8, y(j) + 4, String(j))
  }
  ctx.textAlign = 'center'
  ;['0', 'π/4', 'π/2', '3π/4', 'π'].forEach((mark, i) => {
    const px = x((i * pi) / 4)
    line(
      ctx,
      [
        { x: px, y: y(0) },
        { x: px, y: y(top) },
      ],
      i ? C.line : C.muted,
    )
    text(px, y(0) + 21, mark)
  })
  text(x(pi) + 21, y(0) + 5, 's', C.ink)
  text(x(0), y(top) - 17, 'j(s)', C.ink)
  const trace = (end: number, a = 1) => curve(128, (t) => point(t * end, a))
  line(ctx, [...trace(s), { x: x(s), y: y(0) }], '', 0, color + '14', true)
  for (let i = 1; i < 8; i++) line(ctx, trace(s, i / 8), color + '55', 1)
  line(ctx, trace(pi), color + '60', 2)
  line(ctx, trace(s), color, 3)
  ctx.setLineDash([6, 5])
  line(ctx, [point(0), { x: x(pi), y: y(pi) }], C.orange, k === 0 ? 1.6 : 2)
  ctx.setLineDash([3, 4])
  line(
    ctx,
    [
      { x: x(s), y: y(0) },
      { x: x(s), y: y(top) },
    ],
    C.ink,
    1.4,
  )
  ctx.setLineDash([])
  const at = point(s)
  dot(ctx, { x: x(s), y: y(s) }, 4, C.orange, 'white')
  dot(ctx, at, 6, color, 'white', 2)
  text(clamp(at.x, 84, w - 75), y(top) - 17, 'j = ' + format(deviation(k, s).j, 3), color)
}

function describe(k: number, percent: number, derivative: number) {
  if (!percent) return '起点重合，初始偏离率为 1。向右拖动游标看后续变化。'
  if (k < 0) return '负曲率下，偏离量比平面增长得更快。比较时请留意纵轴刻度。'
  if (k === 0) return '两条线重合。平面上每走一个单位弧长，单位初始角对应的偏离就增加 1。'
  if (percent === 100 && k === 1)
    return '所有经线在对跖点相遇。这里 j 再次为零，导数为 −1，这是第一个共轭点。'
  if (percent === 100) return '已到图示终点。这个球面的首个共轭点在弧长 π/√K 处，超出显示范围。'
  if (Math.abs(derivative) < 1e-10)
    return '偏离量达到峰值，此时变化率为零。从球面北极沿经线出发，这里正是赤道。'
  if (derivative < 0) return '偏离量正在减小。保持曲率不变，继续前进，看它能否在图内回到零。'
  return '偏离仍在增大，增长速度却在下降。正曲率越小，第一次重聚的位置越远。'
}

export default function Jacobi() {
  const [s, set] = useSettings({ k: [1, -1, 1, 0.05], t: [65, 0, 100, 1] })
  const [seek, pause] = useState(0)
  const arc = pi * (s.t / 100)
  const { j, derivative } = deviation(s.k, arc)
  const canvas = useCanvas((ctx, w, h) => draw(ctx, w, h, s.k, arc))
  const scrub = (e: PointerEvent<HTMLCanvasElement>) => {
    const { left, width } = e.currentTarget.getBoundingClientRect()
    set({ t: Math.round(100 * clamp((e.clientX - left - margin) / (width - 2 * margin), 0, 1)) })
  }
  const details = `K = ${s.k}，弧长 ${format(arc)}，横向偏离 j = ${format(j, 4)}，变化率 ${format(derivative, 4)}`
  const message = describe(s.k, s.t, derivative)
  return (
    <Frame
      state={s}
      details={details}
      explain={details + '。' + message}
      math="j''+Kj=0,\quad j(0)=0,\quad j'(0)=1"
      table={() => ({
        columns: ['K', 'arc_length', 'j', 'j_prime', 'flat_j'],
        rows: Array.from({ length: 101 }, (_, i) => {
          const t = pi * (i / 100),
            d = deviation(s.k, t)
          return [s.k, t, d.j, d.derivative, t]
        }),
      })}
      note={
        <>
          <strong>怎样读这束线</strong>
          　横轴为弧长，纵轴为横向偏离的一阶系数。细线表示把初始方向的变化按八等分缩小，粗线给出每弧度的偏离。两条测地线的初始夹角很小时，间距约为
          j 乘以弧度数。曲线来自常曲率方程的解析解，图示范围为 0 到 π。
        </>
      }
    >
      <Stage
        hint="横向拖动图中游标，或用进度条。虚线给出平面对照，纵轴会随曲率调整。"
        legend={[
          ['偏离量 j', s.k > 0 ? C.blue : s.k < 0 ? C.violet : C.green],
          ['平面 j = s', C.orange],
        ]}
      >
        <canvas
          ref={canvas}
          className="move-plot"
          role="img"
          aria-label={'雅可比场与平面偏离量对照。' + details}
          onPointerDown={(e) => {
            if (!e.isPrimary || e.button !== 0) return
            e.currentTarget.setPointerCapture(e.pointerId)
            pause((n) => n + 1)
            scrub(e)
          }}
          onPointerMove={(e) => {
            if (e.currentTarget.hasPointerCapture(e.pointerId)) scrub(e)
          }}
        />
      </Stage>
      <div className="panel">
        <div className="segments" role="group" aria-label="常曲率模型">
          {['单位球面', '平面', '双曲平面'].map((name, i) => (
            <button key={name} aria-pressed={s.k === 1 - i} onClick={() => set({ k: 1 - i })}>
              {name}
            </button>
          ))}
        </div>
        <Range
          label="高斯曲率 K"
          value={s.k}
          min={-1}
          max={1}
          step={0.05}
          display={s.k.toFixed(2)}
          change={(k) => set({ k })}
        />
        <Playback key={seek} value={s.t} label="弧长 s / π" set={(t) => set({ t })} />
        <div className="quick">
          {[0, 50, 100].map((t, i) => (
            <button
              key={t}
              onClick={() => {
                pause((n) => n + 1)
                set({ t })
              }}
            >
              {['出发', '走到 π/2', '走到 π'][i]}
            </button>
          ))}
        </div>
        <Reading
          items={[
            ['横向偏离 j(s)', format(j, 4)],
            ['变化率 j′(s)', format(derivative, 4)],
            ['平面参照 s', format(arc, 4)],
            ['首个共轭点的弧长', s.k > 0 ? format(pi / Math.sqrt(s.k)) : '无'],
          ]}
        />
        <p className="small-note">{message}</p>
      </div>
    </Frame>
  )
}

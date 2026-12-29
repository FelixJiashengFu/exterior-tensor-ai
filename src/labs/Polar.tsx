import { type KeyboardEvent, type PointerEvent, useRef } from 'react'
import { useCanvas } from '../lib/canvas'
import { arrow, curve, dot, label, line, type Pt } from '../lib/plot'
import { polarPoint, polarStep } from '../lib/polar'
import {
  Frame,
  Range,
  Reading,
  SelectGroup,
  Stage,
  colors as C,
  clamp,
  format,
  rad,
  useSettings,
} from './tools'

// Both plots use one layout for drawing, hit testing and high-resolution export.
function layout(w: number, h: number) {
  const compact = w < 520
  const side = Math.min((w - (compact ? 80 : 120)) / 1.75, h - (compact ? 88 : 116))
  const gap = compact ? 34 : 72
  const left = (w - side * 1.75 - gap) / 2 + 4
  const right = left + side * 0.75 + gap
  const bottom = (h + side) / 2 - 6
  const unit = side / 3
  return { compact, side, left, right, bottom, unit }
}

type Mode = 'both' | 'radius' | 'angle'
function sample(r: number, theta: number, mode: Mode, k: number) {
  const h = 2 ** -k
  const dr = mode === 'angle' ? 0 : h
  const dt = mode === 'radius' ? 0 : rad(30) * h
  return { h, dr, dt, ...polarStep(r, theta, dr, dt) }
}

function draw(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  r: number,
  theta: number,
  p: ReturnType<typeof sample>,
) {
  const { compact, side, left, right, bottom, unit } = layout(w, h)
  const { dr, dt, base, linear, exact, error } = p
  const param = (u: number, v: number) => ({ x: left + 0.75 * unit * u, y: bottom - (side * v) / rad(90) })
  const plane = ({ x, y }: Pt) => ({ x: right + unit * x, y: bottom - unit * y })
  const at = (u: number, v: number) => plane(polarPoint(u, v))
  const arc = (u: number, start: number, angle: number) => curve(64, (t) => at(u, start + t * angle))
  const text = (x: number, y: number, name: string, color = C.ink, size = compact ? 12 : 15) =>
    label(ctx, { x, y }, name, color, size, '#f9fbff', false)
  ctx.textAlign = 'center'
  ctx.lineJoin = 'round'
  const head = bottom - side - (compact ? 18 : 25)
  text(left + 0.375 * side, head, '参数域 (r, θ)')
  text(right + 0.5 * side, head, '平面 (x, y)')
  const mid = (left + 0.75 * side + right) / 2
  if (!compact) {
    arrow(ctx, { x: mid - 17, y: h / 2 }, { x: mid + 17, y: h / 2 }, C.muted, 1.6)
    label(ctx, { x: mid, y: h / 2 - 10 }, 'F', C.ink)
  }
  // Matching radii and rays on the two sides of F.
  for (let i = 0; i <= 6; i++) {
    const u = i / 2,
      v = rad(15 * i)
    const color = i ? C.line : C.muted
    line(ctx, [param(u, 0), param(u, rad(90))], color)
    line(ctx, [param(0, v), param(3, v)], color)
    line(ctx, arc(u, 0, rad(90)), C.line)
    line(ctx, [at(0, 0), at(3, v)], i && i < 6 ? C.line : C.muted)
    if (i && i % 2 === 0) {
      text(param(u, 0).x, bottom + 17, String(u), C.muted, 12)
      text(at(u, 0).x, bottom + 17, String(u), C.muted, 12)
      text(left - 13, param(0, v).y + 4, i * 15 + '°', C.muted, 12)
    }
  }
  const a = param(r, theta),
    b = param(r + dr, theta + dt)
  const start = plane(base),
    end = plane(exact),
    estimate = plane(linear)
  const fill = '#12aa8a30'
  line(ctx, [a, param(r + dr, theta), b, param(r, theta + dt)], C.green, 1.8, fill, true)
  line(ctx, [...arc(r + dr, theta, dt), ...arc(r, theta + dt, -dt)], C.green, 1.8, fill, true)
  arrow(ctx, a, b, C.green, 2.2)
  ctx.setLineDash([5, 4])
  line(ctx, [start, end], C.green, 1.8)
  ctx.setLineDash([2, 4])
  line(ctx, [end, estimate], C.muted, 1.5)
  ctx.setLineDash([])
  arrow(ctx, start, estimate, C.orange, 2.6, 11)
  const size = compact ? 4 : 5.5
  for (const point of [b, end]) dot(ctx, point, size, C.green, 'white')
  dot(ctx, estimate, size + 1, 'transparent', C.orange, 2)
  for (const point of [a, start]) {
    dot(ctx, point, size + 5, '#2155d726')
    dot(ctx, point, size + 1, C.blue, 'white', 2)
  }
  text(left + 0.375 * side, bottom + 39, 'h = ' + p.h, C.blue)
  text(right + 0.5 * side, bottom + 39, '误差 ' + format(error, 5), C.orange)
}

export default function Polar() {
  const [s, set] = useSettings({
    mode: ['both', 'radius', 'angle'],
    r: [1.5, 0, 2, 0.05],
    theta: [30, 0, 60, 1],
    k: [0, 0, 6, 1],
  })
  const theta = rad(s.theta)
  const step = (k: number) => sample(s.r, theta, s.mode, k)
  const p = step(s.k)
  const canvas = useCanvas((ctx, w, h) => draw(ctx, w, h, s.r, theta, p))
  const drag = useRef<'param' | 'plane' | null>(null)
  const update = (r: number, angle: number) =>
    set({
      r: clamp(Math.round(r * 20) / 20, 0, 2),
      theta: clamp(Math.round(angle), 0, 60),
    })
  function move(e: PointerEvent<HTMLCanvasElement>) {
    if (!e.isPrimary || !drag.current) return
    const box = e.currentTarget.getBoundingClientRect()
    const { left, right, bottom, unit, side } = layout(box.width, box.height)
    const x = e.clientX - box.left
    const y = bottom - e.clientY + box.top
    if (drag.current === 'param') return update((x - left) / (0.75 * unit), (90 * y) / side)
    const dx = Math.max(0, x - right),
      dy = Math.max(0, y)
    const d = Math.hypot(dx, dy)
    update(d / unit, d < 3 ? s.theta : Math.atan2(dy, dx) / rad(1))
  }
  function start(e: PointerEvent<HTMLCanvasElement>) {
    if (!e.isPrimary || e.button !== 0) return
    const box = e.currentTarget.getBoundingClientRect()
    const { left, right, bottom, side } = layout(box.width, box.height)
    const x = e.clientX - box.left,
      y = bottom - e.clientY + box.top
    if (y < -12 || y > side + 12) return
    if (x >= left - 12 && x <= left + 0.75 * side + 12) drag.current = 'param'
    else if (x >= right - 12 && Math.hypot(x - right, y) <= side + 12) drag.current = 'plane'
    else return
    e.currentTarget.setPointerCapture(e.pointerId)
    move(e)
  }
  function key(e: KeyboardEvent<HTMLCanvasElement>) {
    const dx = e.key === 'ArrowLeft' ? -1 : e.key === 'ArrowRight' ? 1 : 0
    const dy = e.key === 'ArrowUp' ? 1 : e.key === 'ArrowDown' ? -1 : 0
    if (!dx && !dy && e.key !== 'Home') return
    e.preventDefault()
    if (e.key === 'Home') update(1.5, 30)
    else update(s.r + 0.05 * dx, s.theta + dy)
  }
  const observation =
    s.r === 0
      ? '原点处所有角度都落在同一点。雅可比矩阵的第二列为零，极坐标在这里失效。'
      : s.mode === 'radius'
        ? '角度不变时，沿一条射线匀速前进，线性预测与真实终点完全重合。'
        : s.k === 0
          ? '试着把步长减半。推前长度会减半，位置误差会降到原来的几分之一？'
          : `与两倍步长相比，误差从 ${format(step(s.k - 1).error, 6)} 降到 ${format(p.error, 6)}，约为原来的四分之一。`
  return (
    <Frame
      state={s}
      details={`r = ${s.r}，θ = ${s.theta}°，Δr = ${p.dr}，Δθ = ${format(p.dt, 5)} rad，‖JΔ‖ = ${format(p.length, 5)}，误差 ${format(p.error, 6)}`}
      explain={
        observation +
        ' 雅可比矩阵把参数增量 Δ 推到平面。两列的长度分别是 1 和 r，内积为零。所以面积因子为 ' +
        s.r +
        '，推前向量的长度为 ' +
        format(p.length, 5) +
        '。线性化保留一阶项，剩余误差至多为步长的二阶量。'
      }
      math="\begin{gathered}J=\begin{pmatrix}\cos\theta & -r\sin\theta\\ \sin\theta & r\cos\theta\end{pmatrix}\\[5pt]g=J^\mathsf T J=\mathrm{diag}(1,r^2)\end{gathered}"
      note={
        <>
          <strong>把参数矩形卷成扇环</strong>　映射 F(r, θ) = (r cos θ, r sin θ) 从 x 正轴逆时针量角。
          两项同时变化时，Δr = h，Δθ = hπ/6 弧度。推前长度满足 ‖JΔ‖² = Δr² + r²Δθ²。起点的面积因子是 r，
          整块扇环的精确面积则是 (r + Δr/2)ΔrΔθ。橙圈与绿点之间的距离是位置误差。
        </>
      }
      table={() => ({
        columns: [
          'r',
          'theta_rad',
          'h',
          'dr',
          'dtheta_rad',
          'x',
          'y',
          'Jd_x',
          'Jd_y',
          'linear_x',
          'linear_y',
          'exact_x',
          'exact_y',
          'length',
          'error',
          'area',
          'linear_area',
        ],
        rows: Array.from({ length: 7 }, (_, k) => {
          const t = step(k)
          return [
            s.r,
            theta,
            t.h,
            t.dr,
            t.dt,
            t.base.x,
            t.base.y,
            t.push.x,
            t.push.y,
            t.linear.x,
            t.linear.y,
            t.exact.x,
            t.exact.y,
            t.length,
            t.error,
            t.area,
            t.linearArea,
          ]
        }),
      })}
    >
      <Stage
        legend={[
          ['起点', C.blue],
          ['实际终点', C.green],
          ['线性预测', C.orange],
        ]}
        hint="拖动蓝点，或用左右键调半径、上下键调角度。绿虚线是真实位移，橙箭头是 JΔ。"
      >
        <canvas
          ref={canvas}
          className="move-plot"
          tabIndex={0}
          aria-label="极坐标矩形与平面扇环，左右键调半径，上下键调角度，Home 恢复起点"
          onPointerDown={start}
          onPointerMove={move}
          onLostPointerCapture={() => (drag.current = null)}
          onKeyDown={key}
        />
      </Stage>
      <div className="panel">
        <SelectGroup
          label="前进方向"
          items={[
            ['both', '同时变化'],
            ['radius', '只改半径'],
            ['angle', '只改角度'],
          ]}
          value={s.mode}
          change={(mode) => set({ mode })}
        />
        <div className="paired">
          <Range label="半径 r" min={0} max={2} step={0.05} value={s.r} change={(r) => set({ r })} />
          <Range
            label="角度 θ"
            min={0}
            max={60}
            value={s.theta}
            display={s.theta + '°'}
            change={(theta) => set({ theta })}
          />
        </div>
        <Range
          label="步长减半次数"
          min={0}
          max={6}
          value={s.k}
          display={s.k + ' 次 · h = ' + (s.k ? '1/' + 2 ** s.k : '1')}
          change={(k) => set({ k })}
        />
        <div className="quick">
          <button onClick={() => set({ k: s.k === 6 ? 0 : s.k + 1 })}>
            {s.k === 6 ? '恢复整步' : '步长减半'}
          </button>
          <button onClick={() => set({ r: s.r === 0 ? 2 : 0 })}>
            {s.r === 0 ? '移至 r = 2' : '移到原点'}
          </button>
        </div>
        <Reading
          items={[
            ['位置误差', format(p.error, 6)],
            ['增量 (Δr, Δθ)', `(${format(p.dr)}, ${format(p.dt)} rad)`],
            ['推前长度 ‖JΔ‖', format(p.length, 5)],
            ['面积因子 det J', format(s.r, 2)],
            ['扇环面积', format(p.area, 5)],
            ['线性近似面积', format(p.linearArea, 5)],
          ]}
        />
        <p className="small-note">{observation}</p>
      </div>
    </Frame>
  )
}

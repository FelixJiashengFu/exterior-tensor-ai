import { useMemo, useState, type MouseEvent } from 'react'
import { useCanvas } from '../lib/canvas'
import { curve, dot, label, line, type Pt } from '../lib/plot'
import {
  areaRatio,
  carry,
  det,
  disc,
  energy,
  exact,
  jacobian,
  measuredPeriod,
  methods,
  period,
  trajectory,
  type Cloud,
  type Method,
} from '../lib/symplectic'
import {
  clamp,
  colors as C,
  format,
  Frame,
  Playback,
  rad,
  Range,
  Reading,
  SelectGroup,
  Stage,
  useSettings,
} from './tools'

const pi = Math.PI
const horizon = 60
const radius = 0.2
const count = 400
const ink: Record<Method, string> = { euler: C.orange, symplectic: C.green, leapfrog: C.blue, rk4: C.violet }
const names: Record<Method, string> = {
  euler: '显式欧拉',
  symplectic: '辛欧拉',
  leapfrog: '蛙跳',
  rk4: 'RK4',
}
const wrap = (q: number) => q - 2 * pi * Math.floor((q + pi) / (2 * pi))

/** The phase plane sits above a strip that plots the energy error against time. */
function layout(w: number, h: number) {
  const small = w < 420
  const left = small ? 44 : 58,
    right = w - (small ? 12 : 22),
    top = small ? 10 : 18
  const strip = clamp(h * 0.25, 52, 150)
  const floor = h - (small ? 18 : 26)
  return { small, left, right, top, bottom: floor - strip - (small ? 36 : 50), roof: floor - strip, floor }
}
/** Largest 1, 2 or 5 times a power of ten that does not exceed x. */
function nice(x: number) {
  const unit = 10 ** Math.floor(Math.log10(x))
  return (x >= 5 * unit ? 5 : x >= 2 * unit ? 2 : 1) * unit
}
const short = (x: number) =>
  (Math.abs(x) < 0.01 ? x.toExponential(0) : String(Number(x.toPrecision(1)))).replaceAll('-', '−')

type Scene = {
  method: Method
  runs: Record<Method, ReturnType<typeof trajectory>>
  start: Cloud
  cloud: Cloud
  reliable: boolean
  q0: number
  h: number
  n: number
}
function draw(ctx: CanvasRenderingContext2D, w: number, h: number, scene: Scene) {
  const { method, runs, start, cloud, reliable, q0, n } = scene
  const box = layout(w, h)
  const { small, left, right, top, bottom, roof, floor } = box
  const run = runs[method],
    steps = run.q.length - 1,
    color = ink[method]
  const reach = Math.max(2.35, 1.06 * run.p.reduce((m, p) => Math.max(m, Math.abs(p)), 0))
  const x = (q: number) => left + ((right - left) * (q + pi)) / (2 * pi)
  const y = (p: number) => (top + bottom) / 2 - ((bottom - top) * p) / (2 * reach)
  const at = (q: number, p: number): Pt => ({ x: x(q), y: y(p) })
  const text = (px: number, py: number, value: string, tone = C.muted, align: CanvasTextAlign = 'center') => {
    ctx.textAlign = align
    label(ctx, { x: px, y: py }, value, tone, small ? 11 : 13, '#f9fbff', false)
  }
  const clip = (y0: number, y1: number, paint: () => void) => {
    ctx.save()
    ctx.beginPath()
    ctx.rect(left, y0, right - left, y1 - y0)
    ctx.clip()
    paint()
    ctx.restore()
  }
  ctx.lineJoin = 'round'
  ctx.lineCap = 'round'

  // Swings satisfy q = 2 asin(k sin φ), p = 2k cos φ, which stays smooth at the turning points.
  const swing = (k: number) =>
    curve(120, (t) => at(2 * Math.asin(k * Math.sin(2 * pi * t)), 2 * k * Math.cos(2 * pi * t)))
  const spin = (E: number, sign: number) =>
    curve(80, (t) => at(pi * (2 * t - 1), sign * Math.sqrt(2 * (E + Math.cos(pi * (2 * t - 1))))))
  clip(top, bottom, () => {
    for (const E of [-0.8, -0.4, 0, 0.4, 0.8]) line(ctx, swing(Math.sqrt((1 + E) / 2)), '#c3d1e6', 1)
    const gap = reach > 3.5 ? 3 : 0.8
    for (let E = 1 + gap; E < reach ** 2 / 2 + 1; E += gap)
      for (const sign of [-1, 1]) line(ctx, spin(E, sign), '#c3d1e6', 1)
    for (const sign of [-1, 1]) line(ctx, spin(1 + 1e-12, sign), C.muted, 1.7)
    ctx.setLineDash([5, 4])
    line(ctx, swing(Math.sin(q0 / 2)), C.ink, 1.3)
    ctx.setLineDash([])

    // Break the path wherever the angle passes the seam at ±π.
    let path: Pt[] = []
    let turn = Math.floor((run.q[0] + pi) / (2 * pi))
    const flush = () => line(ctx, path, color + 'b0', small ? 1.3 : 1.6)
    for (let i = 0; i <= n; i++) {
      const next = Math.floor((run.q[i] + pi) / (2 * pi))
      if (next !== turn) {
        path.push(at(run.q[i] - 2 * pi * turn, run.p[i]))
        flush()
        path = [at(run.q[i - 1] - 2 * pi * next, run.p[i - 1])]
        turn = next
      }
      path.push(at(run.q[i] - 2 * pi * turn, run.p[i]))
    }
    flush()
    if (scene.h >= 0.15)
      for (let i = 0; i <= n; i++) dot(ctx, at(wrap(run.q[i]), run.p[i]), small ? 1.2 : 1.7, color)

    const outline = (c: Cloud, turns: number) => Array.from(c.q, (q, i) => at(q - 2 * pi * turns, c.p[i]))
    for (const k of [0, 1]) line(ctx, outline(start, k), C.muted, 1.2, C.muted + '20', true)
    if (reliable) {
      const low = Math.floor((Math.min(...cloud.q) + pi) / (2 * pi)),
        high = Math.floor((Math.max(...cloud.q) + pi) / (2 * pi))
      for (let k = low; k <= high; k++) line(ctx, outline(cloud, k), color, 1.5, color + '48', true)
    } else cloud.q.forEach((q, i) => dot(ctx, at(wrap(q), cloud.p[i]), small ? 1 : 1.3, color))
    const truth = exact(q0, n * scene.h)
    dot(ctx, at(truth.q, truth.p), small ? 4.5 : 6, '#fff', C.ink, 2)
    dot(ctx, at(wrap(run.q[n]), run.p[n]), small ? 3.2 : 4.2, color, '#fff', 1.2)
  })
  line(ctx, [at(-pi, -reach), at(pi, -reach), at(pi, reach), at(-pi, reach)], C.line, 1, undefined, true)
  ;['−π', '−π/2', '0', 'π/2', 'π'].forEach((mark, i) =>
    text(x(((i - 2) * pi) / 2), bottom + (small ? 13 : 18), mark),
  )
  const unit = reach > 3.5 ? 2 : 1
  for (let p = -Math.floor(reach / unit) * unit; p <= reach; p += unit)
    text(left - 7, y(p) + 4, String(p).replace('-', '−'), C.muted, 'right')
  text(right - 6, bottom - 7, 'q', C.ink, 'right')
  text(left + 7, top + 15, 'p', C.ink, 'left')

  const peak = run.error.reduce((m, e) => Math.max(m, e), 0),
    dip = run.error.reduce((m, e) => Math.min(m, e), 0)
  const span = 1.2 * (peak - dip) || 1
  const zero = floor + ((dip - 0.08 * (peak - dip)) / span) * (floor - roof)
  const tx = (i: number) => left + ((right - left) * i * scene.h) / horizon
  const ey = (e: number) => zero - ((floor - roof) * e) / span
  const across = (x0: number, x1: number, y: number): Pt[] => [
    { x: x0, y },
    { x: x1, y },
  ]
  const trace = (m: Method, end: number, tone: string, width: number) => {
    const pts: Pt[] = []
    // Values far outside the strip are clamped, because the canvas clips them anyway.
    for (let i = 0; i <= end; i++)
      pts.push({ x: tx(i), y: clamp(ey(runs[m].error[i]), roof - 99, floor + 99) })
    line(ctx, pts, tone, width)
  }
  clip(roof, floor, () => {
    line(ctx, across(left, right, zero), C.muted, 1)
    for (const m of methods) if (m !== method) trace(m, steps, ink[m] + '4d', 1)
    trace(method, steps, color + '55', 1.4)
    trace(method, n, color, 2.2)
    ctx.setLineDash([3, 4])
    line(
      ctx,
      [
        { x: tx(n), y: roof },
        { x: tx(n), y: floor },
      ],
      C.ink,
      1.2,
    )
    ctx.setLineDash([])
  })
  line(ctx, [...across(left, right, roof), ...across(right, left, floor)], C.line, 1, undefined, true)
  dot(ctx, { x: tx(n), y: ey(run.error[n]) }, 3.6, color, '#fff', 1.2)
  text(left - 7, zero + 4, '0', C.muted, 'right')
  for (const e of [peak, dip])
    if (Math.abs(e) > 0.3 * (peak - dip)) {
      const mark = Math.sign(e) * nice(Math.abs(e))
      line(ctx, across(left - 4, left, ey(mark)), C.muted, 1)
      text(left - 7, ey(mark) + 4, short(mark), C.muted, 'right')
    }
  text(left, roof - 6, '能量误差 ΔH', C.ink, 'left')
  text(right, roof - 6, 't = ' + (n * scene.h).toFixed(2), color, 'right')
  for (let t = 0; t <= horizon; t += small ? 20 : 10)
    text(tx(t / scene.h), floor + (small ? 13 : 18), String(t))
}

/** Show how far a determinant is from 1 even when six decimals would hide it. */
function nearOne(x: number) {
  const d = x - 1
  if (Math.abs(d) < 1e-11) return '1.000000'
  if (Math.abs(d) < 1e-4) return '1 ' + (d < 0 ? '−' : '+') + ' ' + Math.abs(d).toExponential(2)
  return format(x, 6)
}
const time = (steps: number, h: number) => 't = ' + (steps * h).toFixed(2)

function describe(method: Method, h: number, n: number, out: number, over: number) {
  if (!n) return '还没有开始走步。四种方法都从同一个角度静止松手，按播放看实心点会不会离开虚线。'
  if (over >= 0 && n >= over)
    return `能量在 ${time(out, h)} 超过分界值 1，轨迹越过分界线。摆在 ${time(over, h)} 翻过最高点，从此朝一个方向转圈。精确解始终在虚线上来回摆动。`
  if (method === 'euler')
    return out >= 0 && n >= out
      ? `能量在 ${time(out, h)} 超过分界值 1，轨迹已经越过分界线。再走下去，摆会翻过最高点。`
      : '每走一步，附近的面积都乘以 1 + h² cos q。摆动时能量误差的首项总为正，所以轨迹一圈一圈向外走。'
  if (method === 'rk4')
    return h < 0.25
      ? 'RK4 每步的误差很小，这段时间里比蛙跳法准得多。看下方曲线，误差带着小波纹朝一个方向累积。'
      : 'RK4 的一步行列式不恰好是 1，能量带着小波纹单向流失。这段时间里误差仍小于蛙跳法，时间足够长后就会超过它。'
  if (out >= 0 && n >= out)
    return `有些点落到了分界线外侧，第一次在 ${time(out, h)}，摆却没有翻过最高点。数值解近似沿着修正哈密顿量的等高线走，那条线与图中的能量等高线略有偏差。`
  return method === 'symplectic'
    ? '能量误差随摆动来回变化，幅度大致与 h 成正比，没有持续增长。轨迹是一条略微歪斜的闭曲线。'
    : '能量误差来回变化，幅度大致与 h² 成正比。空心点与实心点的间隔是相位误差，它会随时间慢慢增大。'
}

export default function Symplectic() {
  const [s, set] = useSettings({
    m: methods,
    h: [0.1, 0.02, 0.5, 0.01],
    q: [60, 10, 170, 1],
    t: [16, 0, horizon],
  })
  const [seek, pause] = useState(0)
  const { m, h } = s
  const q0 = rad(s.q)
  const total = Math.floor(horizon / h + 1e-9)
  const n = Math.min(total, Math.round(s.t / h))
  const go = (steps: number) => set({ t: Number((steps * h).toFixed(4)) })

  const runs = useMemo(
    () =>
      Object.fromEntries(methods.map((key) => [key, trajectory(key, q0, h, total)])) as Record<
        Method,
        ReturnType<typeof trajectory>
      >,
    [q0, h, total],
  )
  const start = useMemo(() => disc(q0, radius, count), [q0])
  const flow = useMemo(() => carry(m, q0, h, radius, count), [m, q0, h])
  const cloud = useMemo(() => flow(n), [flow, n])
  const polygon = useMemo(() => areaRatio(cloud, start), [cloud, start])
  const run = runs[m]
  const { product, worst, out, over, cycle } = useMemo(() => {
    const product = new Float64Array(total + 1).fill(1),
      worst = new Float64Array(total + 1)
    for (let i = 1; i <= total; i++) {
      product[i] = product[i - 1] * det(jacobian(m, run.q[i - 1], run.p[i - 1], h))
      worst[i] = Math.max(worst[i - 1], Math.abs(run.error[i]))
    }
    const out = run.q.findIndex((q, i) => energy(q, run.p[i]) > 1)
    const over = run.q.findIndex((q) => Math.abs(q) > pi)
    return { product, worst, out, over, cycle: measuredPeriod(run.q, h) }
  }, [m, h, run, total])
  const straddles = useMemo(() => start.q.some((q, i) => energy(q, start.p[i]) > 1), [start])

  const step = det(jacobian(m, run.q[n], run.p[n], h))
  const canvas = useCanvas((ctx, w, height) =>
    draw(ctx, w, height, { method: m, runs, start, cloud, reliable: polygon.reliable, q0, h, n }),
  )
  const areaText = polygon.reliable ? format(polygon.ratio, 4) : '顶点过疏'
  const details = `${names[m]}，h = ${h}，松手角度 ${s.q}°，第 ${n} 步（t = ${(n * h).toFixed(2)}），能量误差 ${format(run.error[n], 5)}，一步行列式 ${nearOne(step)}，点团面积比 ${areaText}`
  const message = describe(m, h, n, out, over)
  const blob = polygon.reliable
    ? `换成一半顶点重算面积，结果相差 ${format(100 * polygon.error, 2)}%。这是用多边形代替光滑边界带来的误差。`
    : straddles
      ? '初始点团跨在分界线两侧，一部分摆动，一部分转圈，很快就会散开。多边形已经连不成边界，图中只画顶点。'
      : '点团被拉成细丝，相邻顶点隔得太远，多边形面积不再可信，图中只画顶点。中心行列式的累乘仍然可用。'
  const pick = (e: MouseEvent<HTMLCanvasElement>) => {
    const { left, top, width, height } = e.currentTarget.getBoundingClientRect()
    const area = layout(width, height)
    const f = clamp((e.clientX - left - area.left) / (area.right - area.left), 0, 1)
    pause((k) => k + 1)
    if (e.clientY - top < area.bottom) set({ q: clamp(Math.round(Math.abs(360 * f - 180)), 10, 170), t: 0 })
    else go(Math.min(total, Math.round((f * horizon) / h)))
  }
  const preset = (method: Method, step: number, q: number, t: number) => () => {
    pause((k) => k + 1)
    set({ m: method, h: step, q, t })
  }
  return (
    <Frame
      state={s}
      details={details}
      explain={details + '。' + message + blob}
      math="\omega=\mathrm dq\wedge\mathrm dp,\qquad H=\tfrac12p^2-\cos q"
      table={() => ({
        columns: [
          'step',
          't',
          'q',
          'p',
          'q_exact',
          'p_exact',
          'area_factor_centre',
          ...methods.map((key) => 'dH_' + key),
        ],
        rows: Array.from({ length: total + 1 }, (_, i) => {
          const truth = exact(q0, i * h)
          return [
            i,
            Number((i * h).toFixed(4)),
            run.q[i],
            run.p[i],
            truth.q,
            truth.p,
            product[i],
            ...methods.map((key) => runs[key].error[i]),
          ]
        }),
      })}
      note={
        <>
          <strong>怎样读这两张图</strong>　上图是无量纲单摆的相平面，横轴为角度 q，纵轴为动量
          p，左右两边是同一个位置。灰线是能量等高线，深色粗线是分界线 H =
          1，里面来回摆动，外面转圈。虚线与空心点是精确解，由椭圆函数算出。小团是半径 0.2 的圆盘，边界上的 {count}{' '}
          个点各走各的，面积用鞋带公式计算。下图比较四种方法的能量误差，纵轴按所选方法缩放，超出范围的曲线会被截断。
        </>
      }
    >
      <Stage
        hint="点击相平面改变松手角度，点击下方误差图跳到那一时刻。"
        legend={methods.map((key) => [names[key], ink[key]] as [string, string])}
      >
        <canvas ref={canvas} role="img" aria-label={'单摆相平面与能量误差曲线。' + details} onClick={pick} />
      </Stage>
      <div className="panel">
        <SelectGroup
          label="数值方法"
          items={methods.map((key) => [key, names[key]] as const)}
          value={m}
          change={(method) => set({ m: method })}
        />
        <Range
          label="步长 h"
          value={h}
          min={0.02}
          max={0.5}
          step={0.01}
          display={h.toFixed(2)}
          change={(v) => set({ h: v })}
        />
        <Range
          label="松手角度"
          value={s.q}
          min={10}
          max={170}
          display={s.q + '°'}
          change={(q) => set({ q })}
        />
        <Playback
          key={seek + ' ' + h}
          value={n}
          max={total}
          duration={15}
          label="走过的步数"
          suffix=" 步"
          set={go}
        />
        <div className="quick">
          <button onClick={preset('euler', 0.1, 60, 40)}>越荡越高</button>
          <button onClick={preset('leapfrog', 0.3, 60, 60)}>大步长也守得住</button>
          <button onClick={preset('rk4', 0.5, 120, 60)}>RK4 单向漂移</button>
        </div>
        <Reading
          items={[
            ['能量误差 ΔH', format(run.error[n], 5)],
            ['至今最大 |ΔH|', format(worst[n], 5)],
            ['这一点的一步行列式', nearOne(step)],
            ['点团面积 ÷ 初始面积', areaText],
            ['中心行列式累乘', nearOne(product[n])],
            ['周期 精确 / 数值', format(period(q0), 4) + ' / ' + (cycle ? format(cycle, 4) : '未摆完')],
          ]}
        />
        <p className="small-note">{message}</p>
        <p className="small-note">{blob}</p>
      </div>
    </Frame>
  )
}

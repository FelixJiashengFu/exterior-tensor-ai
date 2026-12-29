import { useRef, type PointerEvent } from 'react'
import { useCanvas } from '../lib/canvas'
import { arrow, dot, label, line, type Pt } from '../lib/plot'
import { det, pairing, wedge } from '../lib/planar'
import { Frame, Range, Reading, SelectGroup, Stage, colors as C, clamp, format, useSettings } from './tools'

const scale = (w: number, h: number) => Math.min(w, h) / 6.15
type Key = 'a' | 'b' | 'v' | 'u'
const keys: Key[] = ['a', 'b', 'v', 'u']
const meta = { a: ['α', C.orange], b: ['β', C.violet], v: ['v', C.blue], u: ['u', C.green] } as const
const dims = [0, -2.5, 2.5, 0.05] as const
export default function Wedge() {
  const [s, set] = useSettings({
    mode: ['area', 'forms'],
    ax: [1, -2.5, 2.5, 0.05],
    ay: dims,
    bx: dims,
    by: [1, -2.5, 2.5, 0.05],
    vx: [2, -2.5, 2.5, 0.05],
    vy: [1, -2.5, 2.5, 0.05],
    ux: [-1, -2.5, 2.5, 0.05],
    uy: [2, -2.5, 2.5, 0.05],
  })
  const vectors: Record<Key, Pt> = {
    a: { x: s.ax, y: s.ay },
    b: { x: s.bx, y: s.by },
    v: { x: s.vx, y: s.vy },
    u: { x: s.ux, y: s.uy },
  }
  const { a, b, v, u } = vectors
  const forms = s.mode === 'forms'
  const active = keys.filter((k) => (forms ? k === 'a' || k === 'b' : true))
  const result = wedge(a, b, v, u)
  const target = useRef<Key | null>(null)
  const canvas = useCanvas((ctx, w, h) => {
    const unit = scale(w, h)
    const pos = (x: number, y: number) => ({ x: w / 2 + unit * x, y: h / 2 - unit * y })
    const screen = (p: Pt) => pos(p.x, p.y),
      zero = pos(0, 0)
    for (let i = -6; i <= 6; i++) {
      line(ctx, [pos(i, -5), pos(i, 5)], i ? C.line : C.muted, i ? 0.7 : 1)
      line(ctx, [pos(-6, i), pos(6, i)], i ? C.line : C.muted, i ? 0.7 : 1)
      if (i && Math.abs(i) < 3) {
        label(ctx, { x: zero.x + unit * i - 4, y: zero.y + 17 }, String(i), C.muted, 12, '#fff', false)
        label(ctx, { x: zero.x - 17, y: zero.y - unit * i + 4 }, String(i), C.muted, 12, '#fff', false)
      }
    }
    if (!forms) {
      line(
        ctx,
        [zero, screen(v), pos(u.x + v.x, u.y + v.y), screen(u)],
        det(v, u) >= 0 ? C.green : C.orange,
        1.5,
        det(v, u) >= 0 ? '#15b29835' : '#e55c2730',
        true,
      )
    }
    for (const key of ['a', 'b'] as const) {
      const p = vectors[key],
        n = Math.hypot(p.x, p.y)
      if (n < 0.001) continue
      ctx.globalAlpha = forms ? 0.7 : 0.24
      for (let k = -20; k <= 20; k++) {
        const x = (k * p.x) / n ** 2,
          y = (k * p.y) / n ** 2
        line(
          ctx,
          [pos(x - (8 * p.y) / n, y + (8 * p.x) / n), pos(x + (8 * p.y) / n, y - (8 * p.x) / n)],
          meta[key][1],
          k === 0 ? 1.85 : 1,
        )
      }
      ctx.globalAlpha = 1
    }
    for (const k of active) {
      const [name, color] = meta[k],
        p = screen(vectors[k])
      arrow(ctx, zero, p, color, 2.8, 10)
      dot(ctx, p, 5.4, color, 'white', 1.8)
      label(ctx, { x: p.x + (p.x >= zero.x ? 9 : -19), y: p.y + (p.y > zero.y ? 15 : -7) }, name, color, 20)
    }
    dot(ctx, zero, 3, C.ink)
  })
  function mouse(e: PointerEvent<HTMLCanvasElement>) {
    const box = e.currentTarget.getBoundingClientRect()
    return {
      x: e.clientX - box.left - box.width / 2,
      y: box.height / 2 - e.clientY + box.top,
      unit: scale(box.width, box.height),
    }
  }
  function start(e: PointerEvent<HTMLCanvasElement>) {
    if (!e.isPrimary) return
    const { x, y, unit } = mouse(e)
    const best = active
      .map((k) => ({ k, d: Math.hypot(vectors[k].x * unit - x, vectors[k].y * unit - y) }))
      .sort((a, b) => a.d - b.d)[0]
    if (best.d <= 25) {
      target.current = best.k
      e.currentTarget.setPointerCapture(e.pointerId)
    }
  }
  function move(e: PointerEvent<HTMLCanvasElement>) {
    if (!e.isPrimary || !target.current) return
    const { x, y, unit } = mouse(e)
    const val = (n: number) => clamp(Math.round((20 * n) / unit) / 20, -2.5, 2.5)
    set({ [target.current + 'x']: val(x), [target.current + 'y']: val(y) })
  }
  return (
    <Frame
      explain={
        '两组行列式相乘得到 ' +
        format(det(a, b)) +
        ' × ' +
        format(det(v, u)) +
        ' = ' +
        format(result) +
        '。' +
        (Math.abs(det(a, b)) < 1e-10
          ? '两组 1-形式线性相关，所以没有面积读数。'
          : Math.abs(det(v, u)) < 1e-10
            ? '切向量线性相关，所以张成的面积为零。'
            : '只交换其中一组后，结果应为 ' + format(-result) + '。')
      }
      table={() => ({
        columns: [
          'alpha_x',
          'alpha_y',
          'beta_x',
          'beta_y',
          'v_x',
          'v_y',
          'u_x',
          'u_y',
          'det_forms',
          'det_vectors',
          'wedge',
        ],
        rows: [[a.x, a.y, b.x, b.y, v.x, v.y, u.x, u.y, det(a, b), det(v, u), result]],
      })}
      state={s}
      details={
        'det(α,β) = ' +
        format(det(a, b)) +
        '，det(v,u) = ' +
        format(det(v, u)) +
        '，(α∧β)(v,u) = ' +
        format(result)
      }
      math="(\alpha\wedge\beta)(v,u)=\det\begin{pmatrix}\alpha(v)&\alpha(u)\\\beta(v)&\beta(u)\end{pmatrix}"
      note={
        <>
          <strong>{Math.abs(result) < 1e-10 ? '读数归零' : result > 0 ? '正向读数' : '负向读数'}</strong>
          　等值线的间距由余切向量长度决定。平行四边形表示两支切向量张成的区域。将两组行列式相乘，可得到与直接代入左侧公式相同的值。交换一组会翻号，同时交换两组则保持原值。
        </>
      }
    >
      <Stage
        legend={active.map((k) => [meta[k][0], meta[k][1]])}
        hint="拖动圆点改变方向和长度。点重合时，可通过分量滑杆分别移动。"
      >
        <canvas
          ref={canvas}
          onPointerDown={start}
          onPointerMove={move}
          onLostPointerCapture={() => (target.current = null)}
          className="move-plot"
          aria-label="等值线与有向面积平行四边形，所有端点也可用分量滑杆调整"
        />
      </Stage>
      <div className="panel">
        <SelectGroup
          label="调整对象"
          items={[
            ['area', '切向量 v、u'],
            ['forms', '1-形式 α、β'],
          ]}
          value={s.mode}
          change={(mode) => set({ mode })}
        />
        {(forms ? keys.slice(0, 2) : keys.slice(2)).map((k) => (
          <div className="paired" key={k}>
            {(['x', 'y'] as const).map((axis) => (
              <Range
                key={axis}
                label={meta[k][0] + ' · ' + axis}
                min={-2.5}
                max={2.5}
                step={0.05}
                value={vectors[k][axis]}
                change={(value) => set({ [k + axis]: value })}
              />
            ))}
          </div>
        ))}
        <div className="quick">
          <button onClick={() => set({ ax: s.bx, ay: s.by, bx: s.ax, by: s.ay })}>交换 α、β</button>
          <button onClick={() => set({ ux: s.vx, uy: s.vy, vx: s.ux, vy: s.uy })}>交换 v、u</button>
          <button onClick={() => (forms ? set({ bx: s.ax, by: s.ay }) : set({ ux: s.vx, uy: s.vy }))}>
            {forms ? '令 β = α' : '令 u = v'}
          </button>
        </div>
        <Reading
          items={[
            ['(α∧β)(v,u)', format(result)],
            ['det(α,β)', format(det(a, b))],
            ['det(v,u)', format(det(v, u))],
            ['α(v), β(v)', [pairing(a, v), pairing(b, v)].map((n) => format(n, 2)).join(', ')],
          ]}
        />
        {forms && <p className="small-note">画布只显示两组等值线及其法向。读数仍使用刚才的 v、u。</p>}
      </div>
    </Frame>
  )
}

import { useMemo } from 'react'
import { useCanvas } from '../lib/canvas'
import { descent } from '../lib/models'
import { curve, dot, label, line, type Pt } from '../lib/plot'
import { Frame, Playback, Range, Reading, Stage, colors as C, clamp, format, rad, useSettings } from './tools'
export default function Gradient() {
  const [s, set] = useSettings({
    k: [18, 1, 40, 1],
    theta: [25, -90, 90, 1],
    lr: [0.11, 0.01, 0.3, 0.005],
    x: [-1.6, -2, 2, 0.05],
    y: [0.9, -2, 2, 0.05],
    steps: [25, 0, 50, 1],
  })
  const { gd, nat, initial, world, critical, loss } = useMemo(
    () => descent({ x: s.x, y: s.y }, s.k, rad(s.theta), s.lr, s.steps),
    [s],
  )
  const limit = 2.9
  const canvas = useCanvas((ctx, w, h) => {
    const unit = Math.min(w, h) / (2 * limit)
    const pos = (p: Pt) => ({ x: w / 2 + p.x * unit, y: h / 2 - p.y * unit })
    for (const value of [0.14, 0.34, 0.7, 1.3, 2.3, 4, 7, 12, 19, 30, 42, 64, 100, 150]) {
      const radius = Math.sqrt(2 * value)
      line(
        ctx,
        curve(160, (t) =>
          pos(
            world(radius * Math.cos(t * 2 * Math.PI), (radius * Math.sin(t * 2 * Math.PI)) / Math.sqrt(s.k)),
          ),
        ),
        '#95add3',
        1.1,
      )
    }
    for (const [points, color] of [
      [gd.points, C.orange],
      [nat.points, C.blue],
    ] as const) {
      const cut = points.findIndex((p) => Math.hypot(p.x, p.y) > 50)
      const path = points.slice(0, cut === -1 ? points.length : cut + 1).map(pos)
      line(ctx, path, color, 2.3)
      for (const p of path) dot(ctx, p, 2.8, color, 'white', 0.7)
    }
    dot(ctx, pos(s), 6, C.ink, '#fff', 2)
    label(ctx, { x: pos(s).x + 8, y: pos(s).y - 10 }, 'θ₀', C.ink, 18)
    dot(ctx, pos({ x: 0, y: 0 }), 5.2, C.green, 'white', 1.8)
    if (Math.hypot(s.x, s.y) > 0.45) label(ctx, { x: w / 2 + 8, y: h / 2 + 18 }, 'θ*', C.green, 18)
  })
  const status =
    s.lr < critical - 1e-10
      ? '两种更新均处于稳定区间。'
      : Math.abs(s.lr - critical) < 1e-10
        ? '普通梯度在陡峭方向上恰好等幅振荡。'
        : '普通梯度超过稳定阈值，非零的陡峭方向分量会放大。超出画布的轨迹只截断显示。'
  return (
    <Frame
      explain={
        '前 ' +
        s.steps +
        ' 步采用相同学习率 ' +
        s.lr +
        '。普通梯度在最陡方向上每步乘以 ' +
        format(1 - s.k * s.lr, 3) +
        '。' +
        status
      }
      table={() => ({
        columns: [
          'step',
          'eta',
          'kappa',
          'angle_deg',
          'gd_x',
          'gd_y',
          'gd_loss',
          'natural_x',
          'natural_y',
          'natural_loss',
        ],
        rows: gd.points.map((p, i) => [
          i,
          s.lr,
          s.k,
          s.theta,
          p.x,
          p.y,
          loss(p),
          nat.points[i].x,
          nat.points[i].y,
          loss(nat.points[i]),
        ]),
      })}
      state={s}
      details={
        'κ = ' +
        s.k +
        '，η = ' +
        s.lr +
        '，迭代 ' +
        s.steps +
        ' 步，GD 损失 ' +
        format(gd.loss, 5) +
        '，自然梯度损失 ' +
        format(nat.loss, 5)
      }
      math="L=\tfrac12\theta^\mathsf{T}G\theta,\qquad G^{-1}\mathrm dL=\theta"
      note={
        <>
          <strong>固定协方差的高斯均值估计</strong>　Fisher 矩阵 G 的特征值为 1 和
          κ。两条轨迹的起点、步长和迭代次数相同。这里只比较确定性的全梯度。普通梯度每步沿两个主方向分别乘以 1
          − η 和 1 − ηκ，自然梯度在两个方向上都乘以 1 − η。
        </>
      }
    >
      <Stage
        hint="点击图中任意位置调整起点。播放迭代过程，观察两条路径的差别。"
        legend={[
          ['普通梯度', C.orange],
          ['自然梯度', C.blue],
          ['最小值', C.green],
        ]}
      >
        <canvas
          ref={canvas}
          aria-label="二次损失等高线和两条下降轨迹，可点击或用起点滑杆调整"
          onClick={(e) => {
            const box = e.currentTarget.getBoundingClientRect(),
              f = (2 * limit) / Math.min(box.width, box.height)
            const snap = (x: number) => clamp(Math.round(x * f * 20) / 20, -2, 2)
            set({
              x: snap(e.clientX - box.left - box.width / 2),
              y: snap(box.top + box.height / 2 - e.clientY),
            })
          }}
        />
      </Stage>
      <div className="panel">
        <Range label="条件数 κ" value={s.k} min={1} max={40} change={(k) => set({ k })} />
        <Range
          label="主轴方向"
          value={s.theta}
          display={s.theta + '°'}
          min={-90}
          max={90}
          change={(theta) => set({ theta })}
        />
        <Range
          label="共同学习率 η"
          min={0.01}
          max={0.3}
          step={0.005}
          value={s.lr}
          change={(lr) => set({ lr })}
        />
        <div className="paired">
          {(['x', 'y'] as const).map((k) => (
            <Range
              label={'起点 ' + k}
              key={k}
              min={-2}
              max={2}
              step={0.05}
              value={s[k]}
              change={(v) => set({ [k]: v })}
            />
          ))}
        </div>
        <Playback
          label="迭代步数"
          max={50}
          duration={8}
          suffix=""
          value={s.steps}
          set={(steps) => set({ steps })}
        />
        <Reading
          items={[
            ['稳定阈值 2 / κ', format(critical, 4)],
            ['初始损失', format(initial, 5)],
            ['普通梯度损失', format(gd.loss, 5)],
            ['自然梯度损失', format(nat.loss, 5)],
          ]}
        />
        <p className="small-note">{status}</p>
      </div>
    </Frame>
  )
}

import { useMemo, useState, type ReactNode } from 'react'
import { useCanvas, useOrbit } from '../lib/canvas'
import {
  apply,
  axes,
  compare,
  factors,
  identity,
  log,
  norm,
  orders,
  pose,
  scale,
  type Mat,
  type Vec,
} from '../lib/lie'
import { arrow, curve, dot, label, line, projection, type Pt } from '../lib/plot'
import {
  colors as C,
  format,
  Frame,
  Playback,
  rad,
  Range,
  Reading,
  Stage,
  Toggle,
  useSettings,
} from './tools'

type Ctx = CanvasRenderingContext2D
const halo = '#f9fbff'
const degrees = (a: number, d = 2) => format((a * 180) / Math.PI, d) + '°'
const mix = (a: Vec, b: Vec, t: number): Vec => [
  a[0] + (b[0] - a[0]) * t,
  a[1] + (b[1] - a[1]) * t,
  a[2] + (b[2] - a[2]) * t,
]

// A paper plane with nose along x, left wing along y and keel below. The left wing is darker.
const nose: Vec = [1.18, 0, 0]
const [left, right, foldL, foldR, keel]: Vec[] = [
  [-0.82, 0.92, 0.1],
  [-0.82, -0.92, 0.1],
  [-0.82, 0.1, 0.03],
  [-0.82, -0.1, 0.03],
  [-0.82, 0, -0.46],
]
const sheets: [Vec, Vec, number][] = [
  [left, foldL, 62],
  [foldR, right, 84],
  [foldL, keel, 70],
  [keel, foldR, 78],
]
const strips = 9

function drawPlane(ctx: Ctx, at: (v: Vec) => Pt, m: Mat, ghost = false) {
  const place = (v: Vec) => at(apply(m, v))
  const tip = place(nose)
  if (ghost) {
    ctx.setLineDash([4, 4])
    for (const [a, b] of sheets) line(ctx, [tip, place(a), place(b)], '#8fa3c2', 1.1, '#dfe8f566', true)
    ctx.setLineDash([])
    return
  }
  // Cut each sheet into strips so that sorting by depth also resolves overlapping sheets.
  const pieces = sheets.flatMap(([a, b, tone]) =>
    Array.from({ length: strips }, (_, i) => {
      const p = [mix(nose, a, i / strips), mix(nose, a, (i + 1) / strips)]
      const q = [mix(nose, b, (i + 1) / strips), mix(nose, b, i / strips)]
      const pts = [...p, ...q].map(place)
      return { pts, tone, last: i === strips - 1, depth: pts.reduce((sum, { z }) => sum + z!, 0) }
    }),
  )
  for (const { pts, tone, last } of pieces.sort((a, b) => a.depth - b.depth)) {
    const fill = 'hsl(221 78% ' + tone + '%)'
    line(ctx, pts, fill, 0.8, fill, true)
    line(ctx, [pts[0], pts[1]], '#123a9c', 1.3)
    line(ctx, [pts[2], pts[3]], '#123a9c', 1.3)
    if (last) line(ctx, [pts[1], pts[2]], '#123a9c', 1.3)
  }
}

type Scene = { eps: number; phi: number; q: number; body: boolean; w: Vec; angle: number }
function drawScene(ctx: Ctx, w: number, h: number, scene: Scene, view: { yaw: number; pitch: number }) {
  const { eps, phi, q, body, angle } = scene
  const small = w < 260
  const size = small ? 11 : 14
  const top = small ? 26 : 38,
    bottom = small ? 48 : 66
  const unit = Math.min(w / 3.15, (h - top - bottom) / 3.05)
  const project = projection(w / 2, top + (h - top - bottom) * 0.56, unit, view.yaw, view.pitch)
  const at = ([x, y, z]: Vec): Pt => project({ x, y: z, z: -y })
  const ax = axes(phi)
  const m = pose(eps, phi, q, body)
  const step = Math.min(3, Math.floor(q))
  const done = q >= 4
  const { axis, sign } = factors[body ? step : 3 - step]
  const moving = !done && q > 0
  // In body mode the current axis has been carried along by the turns already made.
  const carried = body && !done ? pose(eps, phi, step, true) : identity

  drawPlane(ctx, at, identity, true)
  const parallel = phi === 0
  const spokes = (parallel ? (['a'] as const) : (['a', 'b'] as const)).map((name) => {
    const v = apply(carried, ax[name])
    const active = moving && (parallel || name === axis)
    return { name, active, v, color: active ? C.orange : C.muted }
  })
  const half = (v: Vec, to: number, color: string, wide: number) => {
    const end = at(scale(v, to))
    if (to < 0) line(ctx, [at([0, 0, 0]), end], color + '80', wide * 0.7)
    else arrow(ctx, at([0, 0, 0]), end, color, wide, small ? 7 : 9)
  }
  const inFront = (v: Vec) => at(v).z! > 0
  for (const { v, color, active } of spokes)
    for (const to of [-1.2, 1.38]) if (!inFront(scale(v, to))) half(v, to, color, active ? 2.4 : 1.4)
  drawPlane(ctx, at, m)
  for (const { v, color, active } of spokes)
    for (const to of [-1.2, 1.38]) if (inFront(scale(v, to))) half(v, to, color, active ? 2.4 : 1.4)

  const texts: { p: Pt; text: string; color: string }[] = []
  for (const { name, v, color } of spokes) {
    const { x, y } = at(scale(v, 1.49))
    texts.push({ p: { x, y: parallel ? y - size : y }, text: parallel ? 'a = b' : name, color })
  }
  if (moving) {
    // A turning arrow around the active axis, right-handed for a positive angle.
    const v = spokes.find((s) => s.active)!.v
    const u: Vec = Math.abs(v[2]) < 0.9 ? [-v[1], v[0], 0] : [0, -v[2], v[1]]
    const e = scale(u, 0.2 / norm(u))
    const f: Vec = [v[1] * e[2] - v[2] * e[1], v[2] * e[0] - v[0] * e[2], v[0] * e[1] - v[1] * e[0]]
    const ring = curve(30, (t) => {
      const turn = sign * t * 5.2
      return at([0, 1, 2].map((i) => 1.16 * v[i] + Math.cos(turn) * e[i] + Math.sin(turn) * f[i]) as Vec)
    })
    line(ctx, ring, C.orange, 2)
    arrow(ctx, ring[26], ring[30], C.orange, 2, 7)
  }
  if (!parallel) {
    ctx.setLineDash([6, 4])
    arrow(ctx, at([0, 0, 0]), at([0, 0, 1.42]), C.violet, 2, 9)
    ctx.setLineDash([])
    texts.push({ p: at([0, 0, 1.58]), text: 'a × b', color: C.violet })
    if (done && angle > 0) {
      const v = scale(scene.w, 1 / angle)
      arrow(ctx, at([0, 0, 0]), at(scale(v, 1.42)), C.blue, 2.8, 10)
    }
  }
  const trail = curve(Math.max(8, Math.ceil(16 * q)), (t) => at(apply(pose(eps, phi, t * q, body), nose)))
  if (q > 0) {
    line(ctx, trail, '#fff', 4.4)
    line(ctx, trail, C.blue, 2.2)
  }
  dot(ctx, trail[0], small ? 3.4 : 4.4, '#fff', C.muted, 2)
  dot(ctx, trail[trail.length - 1], small ? 3.4 : 4.4, C.blue, '#fff')

  ctx.textAlign = 'center'
  const placed: Pt[] = []
  for (const { p, text, color } of texts.sort((s, t) => s.p.y - t.p.y)) {
    let y = p.y + 5
    while (placed.some((o) => Math.abs(o.x - p.x) < 24 && Math.abs(o.y - y) < size + 3)) y += size + 4
    placed.push({ x: p.x, y })
    label(ctx, { x: p.x, y }, text, color, small ? 13 : 17, halo)
  }
  const status = done
    ? parallel
      ? '四步完成，回到起点'
      : '四步完成，剩余 ' + degrees(angle)
    : q === 0
      ? '起点姿态'
      : '第 ' + (step + 1) + ' 步，绕 ' + axis + ' 转 ' + (sign > 0 ? '+' : '−') + degrees(eps, 0)
  label(ctx, { x: w / 2, y: small ? 17 : 30 }, status, done ? C.blue : C.ink, size, halo, false)
  drawProduct(ctx, w / 2, h - (small ? 27 : 42), q, body, small)
}

/** The four factors as written, numbered by the order in which they act. */
function drawProduct(ctx: Ctx, x: number, y: number, q: number, body: boolean, small: boolean) {
  const base = small ? 14 : 20
  const gap = small ? 36 : 54
  factors.forEach(({ axis, sign }, i) => {
    const turn = body ? i : 3 - i
    const active = q > turn && q < turn + 1
    const color = active ? C.orange : q >= turn + 1 ? C.ink : '#8c9db8'
    const px = x + (i - 1.5) * gap
    ctx.textAlign = 'right'
    label(ctx, { x: px, y }, 'e', color, base, halo)
    ctx.textAlign = 'left'
    const power = (sign < 0 ? '−' : '') + 'ε' + (axis === 'a' ? 'X' : 'Y')
    label(ctx, { x: px + 1, y: y - base * 0.42 }, power, color, base * 0.68, halo)
    ctx.textAlign = 'center'
    label(ctx, { x: px + base * 0.4, y: y + (small ? 16 : 23) }, '①②③④'[turn], color, small ? 11 : 14, halo, false)
  })
}

type Sample = { eps: number } & ReturnType<typeof compare>
const [low, high] = [-10.4, 1]
const curves = [
  ['vectorError', C.orange, 3, 2],
  ['angleError', C.green, 4, 2],
  ['angle', C.blue, 2, 3],
  ['predicted', C.violet, 2, 1.7],
] as const
function drawPlot(ctx: Ctx, w: number, h: number, samples: Sample[], now: Sample) {
  const small = w < 260
  const size = small ? 10 : 13
  const [l, r, t, b] = small ? [33, 14, 30, 36] : h < 280 ? [54, 22, 36, 44] : [54, 22, 48, 58]
  const px = (deg: number) => l + ((w - l - r) * Math.log(deg)) / Math.log(90)
  const py = (v: number) => t + ((h - t - b) * (high - Math.log10(v))) / (high - low)
  const text = (x: number, y: number, value: string, color = C.muted, s = size) =>
    label(ctx, { x, y }, value, color, s, halo, false)
  ctx.textAlign = 'center'
  for (const deg of small ? [1, 10, 90] : [1, 3, 10, 30, 90]) {
    line(
      ctx,
      [
        { x: px(deg), y: t },
        { x: px(deg), y: h - b },
      ],
      C.line,
    )
    text(px(deg), h - b + size + 5, deg + '°')
  }
  ctx.textAlign = 'right'
  const powers = ['1', '10⁻²', '10⁻⁴', '10⁻⁶', '10⁻⁸', '10⁻¹⁰']
  powers.forEach((name, i) => {
    const y = py(10 ** (-2 * i))
    line(
      ctx,
      [
        { x: l, y },
        { x: w - r, y },
      ],
      C.line,
    )
    text(l - 5, y + 4, name)
  })
  ctx.textAlign = 'center'
  text((l + w - r) / 2, h - (small || h < 280 ? 6 : 13), '每步转角 ε')
  text((l + w - r) / 2, small ? 17 : t - 18, small ? '弧度，双对数' : '残余与误差（弧度，双对数）', C.ink, small ? 11 : 14)
  if (!now.predicted) return text((l + w - r) / 2, (t + h - b) / 2, small ? '各项均为 0' : '两轴平行，各项均为 0', C.ink)
  for (const [key, color, , wide] of curves) {
    const at = (s: Sample) => ({ x: px((s.eps * 180) / Math.PI), y: py(s[key]) })
    if (key === 'predicted') ctx.setLineDash([5, 5])
    line(ctx, samples.map(at), color, wide)
    ctx.setLineDash([])
  }
  const x = px((now.eps * 180) / Math.PI)
  ctx.setLineDash([3, 4])
  line(
    ctx,
    [
      { x, y: t },
      { x, y: h - b },
    ],
    C.ink,
    1.2,
  )
  ctx.setLineDash([])
  for (const [key, color, slope] of curves) {
    if (key === 'predicted') continue
    // The steeper lines are labelled below, where the gap to the next curve is widest.
    const above = slope === 2
    ctx.textAlign = above ? 'right' : 'left'
    text(px(5) + (above ? -3 : 6), py(samples[4][key]) + (above ? -6 : size), '斜率 ' + slope, color)
    dot(ctx, { x, y: py(now[key]) }, small ? 3.6 : 5, color, '#fff')
  }
}

function describe(eps: number, phi: number, q: number, body: boolean, tilt: number): ReactNode {
  if (phi === 0) return '两轴平行时，所有转动绕同一条轴进行，可以交换次序。李括号为零，四步恰好抵消。'
  if (q === 0)
    return '虚线是起点姿态。播放后，纸飞机依次完成公式里的四个因子，圆圈里的数字是执行次序。'
  if (q < 4)
    return body
      ? '轴固定在机身上，跟着前面的转动一起走，因子从左往右执行。终点与另一种读法相同。'
      : '轴固定在空间里，矩阵作用在列向量上，最右边的因子先执行。'
  if (eps === 90 && phi === 90)
    return '四个 90° 恰好剩下 120°。这已远离小角范围，李括号给出 141.37°，方向也偏了 54.74°。'
  if (eps > 45)
    return '每步角度太大，高阶项不能忽略。预测的转角偏大，实际转轴离开 a × b 有 ' + degrees(tilt, 1) + '。'
  if (eps <= 15)
    return '小角下两个转角几乎重合。把 ε 减半，残余约缩到四分之一，向量误差约缩到八分之一。'
  return (
    (phi === 90 ? '先后做侧倾与俯仰，剩下的主要是偏航。' : '') +
    '转角已经接近预测，转轴还差 ' +
    degrees(tilt, 1) +
    '。这部分偏差来自 ε³ 项，与 a × b 垂直。'
  )
}

export default function Lie() {
  const [s, set] = useSettings({
    eps: [30, 1, 90, 1],
    phi: [90, 0, 90, 1],
    t: [100, 0, 100, 1],
    body: false,
  })
  const [seek, pause] = useState(0)
  const eps = rad(s.eps),
    phi = rad(s.phi),
    q = s.t / 25
  const now = useMemo(() => ({ eps, ...compare(eps, phi) }), [eps, phi])
  const order = useMemo(() => orders(eps, phi), [eps, phi])
  const samples = useMemo(
    () => Array.from({ length: 90 }, (_, i) => ({ eps: rad(i + 1), ...compare(rad(i + 1), phi) })),
    [phi],
  )
  const parallel = s.phi === 0
  const away = norm(log(pose(eps, phi, q, s.body)))
  const { view, controls } = useOrbit(0.24, 0.5)
  const canvas = useCanvas((ctx, w, h) => {
    ctx.lineJoin = 'round'
    ctx.lineCap = 'round'
    const beside = w > h * 0.95
    const cut = beside ? w * (w < 420 ? 0.5 : 0.54) : h * 0.59
    const scene = { eps, phi, q, body: s.body, w: now.w, angle: now.angle }
    drawScene(ctx, beside ? cut : w, beside ? h : cut, scene, view)
    ctx.translate(beside ? cut : 0, beside ? 0 : cut)
    const height = beside ? Math.min(h, (w - cut) * 1.55) : h - cut
    if (beside) ctx.translate(0, (h - height) / 2)
    drawPlot(ctx, beside ? w - cut : w, height, samples, now)
  })
  const axisText = parallel
    ? '无'
    : '(' + now.w.map((x) => (x / now.angle).toFixed(3).replace('-', '−')).join(', ') + ')'
  const details =
    'ε = ' +
    s.eps +
    '°，两轴夹角 ' +
    s.phi +
    '°，进度 ' +
    s.t +
    '%。四步残余 ' +
    degrees(now.angle) +
    '，李括号预测 ' +
    degrees(now.predicted) +
    '，向量误差 ' +
    format(now.vectorError, 4) +
    ' rad'
  const message = describe(s.eps, s.phi, q, s.body, now.tilt)
  const presets = [
    ['小角 10°', 10, 90],
    ['四个 90°', 90, 90],
    ['斜交 30°', 30, 30],
    ['两轴平行', 30, 0],
  ] as const
  return (
    <Frame
      state={{ ...s, ...view }}
      details={details}
      explain={details + '。' + message}
      math="e^{\varepsilon X}e^{\varepsilon Y}e^{-\varepsilon X}e^{-\varepsilon Y}=e^{\varepsilon^2[X,Y]+O(\varepsilon^3)}"
      table={() => ({
        columns: [
          'eps_deg',
          'phi_deg',
          'residual_rad',
          'bracket_rad',
          'vector_error_rad',
          'angle_error_rad',
          'log_x',
          'log_y',
          'log_z',
        ],
        rows: samples.map((d, i) => [
          i + 1,
          s.phi,
          d.angle,
          d.predicted,
          d.vectorError,
          d.angleError,
          ...d.w,
        ]),
      })}
      note={
        <>
          <strong>怎样读两张图</strong>
          {'　X、Y 是绕单位轴 a、b 转动的生成元，[X, Y] 对应 a × b，长度为两轴夹角的正弦。' +
            '飞机旁的蓝线是机头的轨迹，缺口就是四步没有抵消的部分。' +
            '双对数图用弧度计量。向量误差比较整个旋转向量，斜率为 3。转角之差只比较大小，斜率为 4。' +
            '残余由四个旋转矩阵相乘后取对数得到，ε 变大后，更高阶的项会让两条误差线偏离直线。'}
        </>
      }
    >
      <Stage
        legend={[
          ['实际残余', C.blue],
          ['李括号预测', C.violet],
          ['向量误差', C.orange],
          ['转角之差', C.green],
        ]}
        hint="拖动或用方向键旋转视角。虚线飞机是起点姿态，橙色轴是正在转的那一条。"
      >
        <canvas {...controls} ref={canvas} role="img" aria-label={'四个旋转的交换子与双对数误差图。' + details} />
      </Stage>
      <div className="panel">
        <div className="quick" role="group" aria-label="典型参数">
          {presets.map(([name, e, p]) => (
            <button
              key={name}
              onClick={() => {
                pause((n) => n + 1)
                set({ eps: e, phi: p, t: 100 })
              }}
            >
              {name}
            </button>
          ))}
        </div>
        <Range
          label="每步转角 ε"
          value={s.eps}
          min={1}
          max={90}
          display={s.eps + '°'}
          change={(eps) => set({ eps })}
        />
        <Range
          label="两轴夹角"
          value={s.phi}
          min={0}
          max={90}
          display={s.phi + '°'}
          change={(phi) => set({ phi })}
        />
        <Playback key={seek} label="四步进度" value={s.t} set={(t) => set({ t })} duration={10} />
        <Toggle label="让两条轴跟着机身转" active={s.body} change={(body) => set({ body })} />
        <Reading
          items={[
            ['四步后的残余转角', degrees(now.angle, 3)],
            ['李括号预测 ε² sin φ', degrees(now.predicted, 3)],
            ['实际转轴', axisText],
            ['向量误差', format(now.vectorError, 5) + ' rad'],
            ['误差阶（向量/转角）', parallel ? '无误差' : order.vector.toFixed(2) + ' / ' + order.angle.toFixed(2)],
            ['当前偏离起点', degrees(away, 3)],
          ]}
        />
        <p className="small-note">{message}</p>
      </div>
    </Frame>
  )
}

import { useMemo, useState } from 'react'
import { useCanvas, useOrbit } from '../lib/canvas'
import { vDot, vNormalize } from '../lib/math3d'
import { dot, label, line, projection, type Pt } from '../lib/plot'
import { clock, decay, degree, embed, shapes, totals, trajectory, type Frame as State } from '../lib/ricci'
import {
  clamp,
  colors as C,
  format,
  Frame,
  Playback,
  Range,
  Reading,
  SelectGroup,
  Stage,
  useSettings,
} from './tools'

type Context = CanvasRenderingContext2D
type View = { yaw: number; pitch: number }
const paper = '#f9fbff'
const names = { dumbbell: '哑铃', disk: '扁球', pear: '梨形', bumps: '多凸起', mobius: '共形伪装' } as const
type Name = keyof typeof names
const presets: Record<Name, number> = { dumbbell: 0.8, disk: -0.15, pear: 0.3, bumps: 0.3, mobius: 0.6 }

/** Meridian (z, r, dr/ds) at every degree. The round model sphere stands in when no surface exists. */
function outline({ profile }: State) {
  const { z } = embed(profile)
  return z
    ? { real: true, z, r: profile.r, slope: profile.slope }
    : {
        real: false,
        z: profile.theta.map((t) => -Math.cos(t)),
        r: profile.theta.map(Math.sin),
        slope: profile.theta.map(Math.cos),
      }
}
type Outline = ReturnType<typeof outline>

const light = vNormalize({ x: -0.4, y: 0.62, z: 0.68 })
const sectors = 48,
  ring = 5
function drawSurface(
  ctx: Context,
  w: number,
  h: number,
  shape: Outline,
  all: Outline[],
  K: number[],
  { yaw, pitch }: View,
) {
  // One scale for the whole flow, so a change of size on screen is a change of the metric.
  const alongX = Math.abs(Math.cos(yaw)),
    alongY = Math.abs(Math.sin(yaw) * Math.sin(pitch))
  let halfW = 0,
    halfH = 0
  for (const { z, r } of all)
    for (let i = 0; i < z.length; i += ring) {
      halfW = Math.max(halfW, Math.abs(z[i]) * alongX + r[i] * Math.sqrt(1 - alongX * alongX))
      halfH = Math.max(halfH, Math.abs(z[i]) * alongY + r[i] * Math.sqrt(1 - alongY * alongY))
    }
  const top = 26
  const scale = Math.min((w - 72) / (2 * halfW), (h - top - 14) / (2 * halfH))
  const project = projection(w / 2, (h + top - 6) / 2, scale, yaw, pitch)
  const turn = projection(0, 0, 1, yaw, pitch)
  const { z, r, slope } = shape
  const at = (i: number, j: number) => {
    const a = (2 * Math.PI * j) / sectors
    return project({ x: z[i], y: r[i] * Math.cos(a), z: r[i] * Math.sin(a) })
  }
  const faces = []
  for (let i = 0; i + ring < z.length; i += ring)
    for (let j = 0; j < sectors; j++) {
      const mid = i + (ring >> 1),
        a = (2 * Math.PI * (j + 0.5)) / sectors,
        out = Math.sqrt(Math.max(0, 1 - slope[mid] ** 2))
      const n = turn({ x: -slope[mid], y: out * Math.cos(a), z: out * Math.sin(a) })
      if (n.z < -0.12) continue
      const p = [at(i, j), at(i + ring, j), at(i + ring, j + 1), at(i, j + 1)]
      faces.push({ p, i, j, k: K[mid], shade: vDot({ x: n.x, y: -n.y, z: n.z }, light), z: p[0].z + p[2].z })
    }
  faces.sort((a, b) => a.z - b.z)
  // Run each grid line slightly past its face, so that the next face painted cannot leave a gap.
  const seam = (a: Pt, b: Pt, color: string, width: number) => {
    const x = (b.x - a.x) * 0.2,
      y = (b.y - a.y) * 0.2
    line(
      ctx,
      [
        { x: a.x - x, y: a.y - y },
        { x: b.x + x, y: b.y + y },
      ],
      color,
      width,
    )
  }
  ctx.lineJoin = 'round'
  for (const { p, i, j, k, shade } of faces) {
    const depth = Math.abs(k) / (Math.abs(k) + 1)
    const tone = clamp(90 - 42 * depth + 9 * shade, 34, 97)
    const ink = (drop: number) => `hsl(${k < 0 ? 19 : 219} 88% ${tone - drop}%)`
    line(ctx, p, ink(0), 0.8, ink(0), true)
    if (j % 4 === 0) seam(p[0], p[1], ink(9), 0.7)
    if (i % 30 === 0) seam(p[0], p[3], ink(30), 1)
    if ((i + ring) % 30 === 0) seam(p[1], p[2], ink(30), 1)
  }
  const size = w < 420 ? 12 : 14
  ctx.textAlign = 'center'
  for (const [i, name, side] of [
    [0, 'N', -1],
    [z.length - 1, 'S', 1],
  ] as const) {
    const pole = project({ x: z[i], y: 0, z: 0 })
    const hidden = turn({ x: side, y: 0, z: 0 }).z < 0
    dot(ctx, pole, 3, hidden ? '#14285055' : C.ink, 'white', 1)
    label(ctx, { x: pole.x + 15 * side, y: pole.y + 5 }, name, C.ink, size, paper, false)
  }
  label(
    ctx,
    { x: w / 2, y: 18 },
    shape.real ? '三维空间里的旋转曲面，长度按实际度量画出' : '这一刻不能嵌成旋转曲面，改在圆球上着色',
    shape.real ? C.muted : C.orange,
    size,
    paper,
    false,
  )
}

function drawChart(ctx: Context, w: number, top: number, h: number, run: State[], now: State) {
  const small = w < 420,
    size = small ? 11 : 13
  const left = small ? 34 : 44,
    right = small ? 16 : 24
  const high = Math.ceil(Math.max(...run.map((f) => f.high), 1.5))
  const low = Math.max(-6, Math.floor(Math.min(0, ...run.map((f) => f.low))))
  const y0 = top + 18,
    y1 = h - 24
  const x = (t: number) => left + ((w - left - right) * t) / Math.PI
  const y = (k: number) => y1 - ((y1 - y0) * (k - low)) / (high - low)
  const text = (px: number, py: number, s: string, ink: string = C.muted) =>
    label(ctx, { x: px, y: py }, s, ink, size, paper, false)
  const level = (k: number): Pt[] => [
    { x: x(0), y: y(k) },
    { x: x(Math.PI), y: y(k) },
  ]
  const step = Math.ceil((high - low) / (small ? 4 : 6))
  ctx.textAlign = 'right'
  for (let k = Math.ceil(low / step) * step; k <= high; k += step) {
    line(ctx, level(k), k ? C.line : C.muted, k ? 0.8 : 1.2)
    text(left - 7, y(k) + 4, String(k).replace('-', '−'))
  }
  ctx.textAlign = 'center'
  for (let d = 0; d <= 180; d += 30) {
    const px = x((d * Math.PI) / 180)
    line(
      ctx,
      [
        { x: px, y: y0 },
        { x: px, y: y1 },
      ],
      C.line,
      0.8,
    )
    if (!small || d % 60 === 0) text(px, h - 7, d + '°')
  }
  const { theta, K } = now.profile
  const path = (values: number[]) => theta.map((t, i) => ({ x: x(t), y: y(values[i]) }))
  const curve = path(K)
  const area = [{ x: x(0), y: y(0) }, ...curve, { x: x(Math.PI), y: y(0) }]
  ctx.save()
  ctx.beginPath()
  ctx.rect(left, y0 - 1, w - left - right, y1 - y0 + 2)
  ctx.clip()
  for (const [color, a, b] of [
    [C.blue, y0 - 4, y(0)],
    [C.orange, y(0), y1 + 4],
  ] as const) {
    ctx.save()
    ctx.beginPath()
    ctx.rect(0, a, w, b - a)
    ctx.clip()
    line(ctx, area, '', 0, color + '20', true)
    line(ctx, curve, color, 2.8)
    ctx.restore()
  }
  ctx.setLineDash([3, 4])
  line(ctx, path(run[0].profile.K), C.muted, 1.4)
  ctx.setLineDash([7, 4])
  line(ctx, level(1), C.green, 1.8)
  ctx.restore()
  ctx.setLineDash([])
  ctx.textAlign = 'left'
  text(left, y0 - 7, 'K(θ)', C.ink)
  if (now.low < low - 0.05) {
    const px = x(theta[K.indexOf(now.low)])
    ctx.textAlign = px > w - 90 ? 'right' : px < 90 ? 'left' : 'center'
    text(clamp(px, left + 4, w - right - 4), y1 - 6, '最低 ' + format(now.low, 1).replace('-', '−'), C.orange)
  }
}

const signed = (n: number, d = 3) => format(n, d).replace('-', '−')

function describe(name: Name, amp: number, run: State[], i: number, real: boolean) {
  const now = run[i],
    spread = now.high - now.low
  if (amp === 0) return '这是标准圆球，K 处处为 1。∂ₜu = 1 − K 等于零，度量一步也不动。把幅度调离零再播放。'
  if (name === 'mobius')
    return '各处的放大倍数不同，粗纬圈挤向一侧，K 却处处为 1。这张曲面就是单位圆球，只是换了一套坐标，所以流不动它。'
  if (!real)
    return '从一个极点数起，有一块圆盘的总曲率为负，纬圈周长随弧长增长得比平面上的圆还快。三维空间里没有这样的旋转曲面。度量本身没有问题，方程照常演化。'
  if (i === 0)
    return now.low < 0
      ? '蓝色处曲率为正，橙色处为负。按 ∂ₜu = 1 − K，K 小于 1 的地方会胀大，K 大于 1 的地方会收缩。'
      : 'K 还没有负值，但起伏明显。K 大于 1 的地方会收缩，小于 1 的地方会胀大。按播放看结果。'
  const rate = decay(run, i)
  if (spread < 0.06)
    return rate !== null && rate > 4.5
      ? 'K 已接近 1，衰减率仍高于 4。细碎的起伏先消失，最后留下二阶起伏，衰减率会降到 4。继续播放核对。'
      : rate !== null && rate < 3.5
        ? 'K 已接近 1。四阶起伏快要消失，二阶起伏接手，极差暂时降得慢一些。再播放一会儿，衰减率会回到 4。'
        : 'K 几乎处处等于 1，曲面已接近圆球。剩下的起伏约按 e 的 −4t 次方变小，每过 0.25 个单位时间约剩 37%。'
  if (now.high > run[0].high + 0.02)
    return 'K 的最大值暂时比起点还高。K 的方程除了扩散，还有反应项 2K(K − 1)，会推高 K 大于 1 的地方。随后扩散占上风。'
  if (now.low < 0) return '负曲率处胀得最快，负曲率的总量在减少。∫K dA 始终是 4π，所以正曲率的总量也减少同样多。'
  return 'K 已经处处为正，起伏正在变小。对照灰色虚线看起点，再对照绿线看终点。'
}

export default function Ricci() {
  const [s, set] = useSettings({ shape: shapes, amp: [0.8, -0.6, 1, 0.05], t: [16, 0, 100, 1] })
  const [seek, pause] = useState(0)
  const { shape, amp } = s
  const name: Name = shape === 'dumbbell' && amp < 0 ? 'disk' : shape
  const run = useMemo(() => trajectory(shape, amp), [shape, amp])
  const outlines = useMemo(() => run.map(outline), [run])
  const now = run[s.t],
    body = outlines[s.t]
  const { area, curvature } = useMemo(() => totals(now.profile), [now])
  const rate = decay(run, s.t)
  const early = degree[shape] * (degree[shape] + 1) - 2
  const { view, controls } = useOrbit(0.42, 0.3)
  const canvas = useCanvas((ctx, w, h) => {
    const top = h - clamp(h * 0.46, 112, 270)
    drawSurface(ctx, w, top, body, outlines, now.profile.K, view)
    drawChart(ctx, w, top, h, run, now)
  })
  const jump = (t: number) => {
    pause((n) => n + 1)
    set({ t })
  }
  const message = describe(name, amp, run, s.t, body.real)
  const range = signed(now.low) + ' ~ ' + signed(now.high)
  const details =
    `${names[name]}，a = ${signed(amp, 2)}，t = ${format(clock(s.t))}，K 的范围 ${range}，` +
    `面积 ${format(area, 4)}，∫K dA = ${format(curvature, 4)}`
  return (
    <Frame
      state={{ ...s, ...view }}
      details={details}
      explain={details + '。4π 约为 12.5664。' + message}
      math="g=e^{2u}g_0,\quad K=e^{-2u}(1-\Delta_0u),\quad\partial_tu=\bar K-K"
      table={() => ({
        columns: ['theta_deg', 'u_initial', 'u', 'K_initial', 'K', 'parallel_radius', 'dr_ds'],
        rows: now.profile.theta.map((_, i) => [
          i,
          run[0].profile.u[i],
          now.profile.u[i],
          run[0].profile.K[i],
          now.profile.K[i],
          now.profile.r[i],
          now.profile.slope[i],
        ]),
      })}
      note={
        <>
          <strong>怎样读这两张图</strong>
          {'　'}
          从北极 N 到南极 S 横着放。曲面上每隔 30° 画一条粗纬圈，与下方刻度对应。颜色越深，|K|
          越大。初始形状取 u = a·Pₗ(cos θ)，再整体缩放到面积 4π，K 的平均值就是 1。共形伪装取莫比乌斯变换的放大倍数。空间用 40
          个勒让德–高斯点的谱方法，时间用四阶龙格–库塔法。面积与 ∫K dA
          的读数由另一套辛普森求积算出。进度条按平方刻度走，开头放慢。这里只有旋转对称的球面，不能代表三维里奇流的奇点。
        </>
      }
    >
      <Stage
        hint="拖动曲面或用方向键旋转。下方低于 −6 的曲率会截去，并标出最低值。"
        legend={[
          ['K 为正', C.blue],
          ['K 为负', C.orange],
          ['目标 K = 1', C.green],
          ['起点', C.muted],
        ]}
      >
        <canvas
          {...controls}
          ref={canvas}
          role="img"
          aria-label={'按高斯曲率着色的球面与曲率曲线。' + details + '。' + message}
        />
      </Stage>
      <div className="panel">
        <SelectGroup
          label="初始形状"
          value={name}
          items={(Object.keys(names) as Name[]).map((key) => [key, names[key]] as const)}
          change={(key) => {
            pause((n) => n + 1)
            set({ shape: key === 'disk' ? 'dumbbell' : key, amp: presets[key], t: 0 })
          }}
        />
        <Range
          label="凹凸幅度 a"
          value={amp}
          min={-0.6}
          max={1}
          step={0.05}
          display={signed(amp, 2)}
          change={(amp) => set({ amp })}
        />
        <Playback key={seek} value={s.t} label={'流动时间 t = ' + format(clock(s.t))} set={(t) => set({ t })} />
        <div className="quick">
          {[0, 25, 50, 100].map((t) => (
            <button key={t} onClick={() => jump(t)}>
              {t ? 't = ' + clock(t).toFixed(1) : '起点'}
            </button>
          ))}
        </div>
        <Reading
          items={[
            ['K 的范围', range],
            ['面积', format(area, 4)],
            ['总曲率 ∫K dA', format(curvature, 4)],
            ['两者的理论值 4π', format(4 * Math.PI, 4)],
            ['K 极差的衰减率', rate === null ? '极差为零' : format(rate, 2)],
            ['小起伏的理论衰减率', early === 4 ? '4' : early ? `先 ${early} 后 4` : '不衰减'],
          ]}
        />
        <p className="small-note">{message}</p>
      </div>
    </Frame>
  )
}

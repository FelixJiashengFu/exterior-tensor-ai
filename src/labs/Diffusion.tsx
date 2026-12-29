import { useMemo, useState } from 'react'
import { useCanvas, useOrbit } from '../lib/canvas'
import {
  angleCdf,
  clock,
  cutoff,
  exp,
  frames,
  heat,
  horizon,
  ksCritical,
  ksDistance,
  meanAngle,
  meanCos,
  nearFirst,
  order,
  scoreField,
  simulate,
  type Drive,
  type Point,
  type Run,
  type Source,
} from '../lib/diffusion'
import { arrow, curve, dot, label, line, projection, surfaceMesh, type Projection } from '../lib/plot'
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
  Toggle,
  useSettings,
} from './tools'

const pi = Math.PI
const deg = 180 / pi
const bins = 36
const reach = 0.16
const second: Point = [
  Math.sin(rad(120)) * Math.cos(rad(-60)),
  Math.sin(rad(120)) * Math.sin(rad(-60)),
  -0.5,
]
const homes: Record<'one' | 'two', Source[]> = {
  one: [{ at: [0, 0, 1], weight: 1 }],
  two: [
    { at: [0, 0, 1], weight: 2 / 3 },
    { at: second, weight: 1 / 3 },
  ],
}

// Every particle has its own random stream, so one full run serves all particle counts.
const crowd = 1000
const cache = new Map<string, Float64Array[]>()
function trajectories(source: 'one' | 'two', run: Omit<Run, 'sources' | 'count'>) {
  const key = [source, run.reverse, run.reverse && run.drive, run.reverse && run.start].join()
  let out = cache.get(key)
  if (!out) {
    out = simulate({ ...run, sources: homes[source], count: crowd })
    if (cache.size > 7) cache.delete(cache.keys().next().value!)
    cache.set(key, out)
  }
  return out
}
const at = (cloud: Float64Array, i: number): Point => [cloud[3 * i], cloud[3 * i + 1], cloud[3 * i + 2]]
const dot3 = (a: Point, b: Point) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2]
/** The site draws +z upwards on screen by storing it in the y slot. */
const place = (project: Projection, [x, y, z]: Point) => project({ x, y: z, z: -y })
const lattice: Point[] = [30, 60, 90, 120, 150].flatMap((a) =>
  Array.from({ length: 12 }, (_, j) => {
    const phi = rad(30 * j + 15)
    return [Math.sin(rad(a)) * Math.cos(phi), Math.sin(rad(a)) * Math.sin(phi), Math.cos(rad(a))] as Point
  }),
)

type Scene = {
  run: Float64Array[]
  cloud: Float64Array
  k: number
  t: number
  sources: Source[]
  share: number[]
  cdf: ((u: number) => number) | null
  field: boolean
  yaw: number
  pitch: number
}
/** A tall stage puts the globe above the histogram. Phones have a flat one, so the two sit side by side. */
function layout(w: number, h: number) {
  const small = w < 420
  if (w > h && h < 460) {
    const r = Math.min(w * 0.22, h * 0.42)
    return {
      small,
      globe: { x: w * 0.24, y: h * 0.51, r },
      box: {
        left: w * (small ? 0.585 : 0.57),
        right: w - (small ? 14 : 24),
        top: h * 0.51 - r * 0.8,
        bottom: Math.min(h - (small ? 36 : 46), h * 0.51 + r * 0.9),
      },
    }
  }
  const r = Math.min(w * 0.42, h * 0.27)
  return {
    small,
    globe: { x: w / 2, y: (small ? 14 : 20) + r, r },
    box: {
      left: small ? 42 : 62,
      right: w - (small ? 16 : 34),
      top: 2 * r + (small ? 52 : 70),
      bottom: h - (small ? 36 : 44),
    },
  }
}
function drawGlobe(ctx: CanvasRenderingContext2D, w: number, h: number, scene: Scene) {
  const { run, cloud, k, t, sources, yaw, pitch } = scene
  const { globe, small } = layout(w, h)
  const project = projection(globe.x, globe.y, globe.r, yaw, pitch)
  const points = Array.from({ length: cloud.length / 3 }, (_, i) => place(project, at(cloud, i)))
  const size = clamp(globe.r / 85, 1.1, 2.3)
  for (const p of points) if (p.z! < 0) dot(ctx, p, size * 0.9, C.blue + '66')
  const trail = run.slice(0, k + 1).map((c) => place(project, at(c, 0)))
  const path = (front: boolean) => {
    for (let i = 1; i < trail.length; i++)
      if (trail[i].z! + trail[i - 1].z! > 0 === front)
        line(ctx, [trail[i - 1], trail[i]], front ? C.orange : C.orange + '70', front ? 2 : 1.3)
  }
  path(false)
  ctx.globalAlpha = 0.5
  surfaceMesh(ctx, projection(globe.x, globe.y, globe.r / 1.45, yaw, pitch), 'sphere')
  ctx.globalAlpha = 1
  for (const p of points) if (p.z! >= 0) dot(ctx, p, size, C.blue + 'd8')
  if (scene.field && t) {
    const score = scoreField(t, sources)
    for (const p of lattice) {
      if (place(project, p).z! < 0.12) continue
      const [a, b, c] = score(p)
      const bend = curve(6, (s) =>
        place(project, exp(p, [a * t * reach * s, b * t * reach * s, c * t * reach * s])),
      )
      line(ctx, bend, '#ffffffc8', 4)
      line(ctx, bend.slice(0, 6), C.violet, 1.7)
      arrow(ctx, bend[5], bend[6], C.violet, 1.7, 1)
      const l = Math.hypot(bend[6].x - bend[4].x, bend[6].y - bend[4].y)
      if (l > 0.4) {
        const x = (bend[6].x - bend[4].x) / l,
          y = (bend[6].y - bend[4].y) / l,
          q = small ? 4.5 : 6.5,
          tip = bend[6]
        line(
          ctx,
          [
            { x: tip.x + x * 2, y: tip.y + y * 2 },
            { x: tip.x - x * q + y * q * 0.5, y: tip.y - y * q - x * q * 0.5 },
            { x: tip.x - x * q - y * q * 0.5, y: tip.y - y * q + x * q * 0.5 },
          ],
          '',
          0,
          C.violet,
          true,
        )
      }
    }
  }
  path(true)
  dot(ctx, trail[k], small ? 3 : 4, trail[k].z! < 0 ? C.orange + '90' : C.orange, '#fff', 1.2)
  sources.forEach(({ at: home }, i) => {
    const p = place(project, home)
    dot(ctx, p, small ? 3.5 : 5, p.z! < 0 ? '#142850a0' : C.ink, '#fff', 1.5)
    label(ctx, { x: p.x + 8, y: p.y - 8 }, i ? 'B' : 'A', C.ink, small ? 14 : 18)
  })
}
function drawHistogram(ctx: CanvasRenderingContext2D, w: number, h: number, scene: Scene) {
  const { share, cdf } = scene
  const { box, small } = layout(w, h)
  const { left, right, top, bottom } = box
  const half = pi / bins / 2
  const expected = cdf
    ? curve(180, (s) => {
        const angle = half + (pi - 2 * half) * s
        return { x: angle, y: cdf(Math.cos(angle + half)) - cdf(Math.cos(angle - half)) }
      })
    : []
  const peak = Math.max(...expected.map((p) => p.y), cdf ? 0 : 1)
  const roof = Math.max(peak * 1.18, Math.min(1, Math.max(...share)) * 1.05)
  const x = (angle: number) => left + ((right - left) * angle) / pi
  const y = (v: number) => bottom - ((bottom - top) * v) / roof
  const text = (px: number, py: number, value: string, tone = C.muted, align: CanvasTextAlign = 'center') => {
    ctx.textAlign = align
    label(ctx, { x: px, y: py }, value, tone, small ? 11 : 13, '#f9fbff', false)
  }
  const unit = 10 ** Math.floor(Math.log10(roof))
  const gap = roof / unit > 5 ? 2 * unit : roof / unit > 2 ? unit : unit / 2
  for (let v = 0; v <= roof; v += gap) {
    const row = [left, right].map((px) => ({ x: px, y: y(v) }))
    line(ctx, row, v ? C.line : C.muted, 1)
    text(left - 6, y(v) + 4, Number((100 * v).toFixed(1)) + '%', C.muted, 'right')
  }
  for (const a of small ? [0, 90, 180] : [0, 45, 90, 135, 180]) {
    const px = x(rad(a))
    line(
      ctx,
      [
        { x: px, y: bottom },
        { x: px, y: bottom + 4 },
      ],
      C.muted,
      1,
    )
    text(px, bottom + (small ? 15 : 19), a + '°')
  }
  share.forEach((v, i) => {
    if (!v) return
    const a = x((i * pi) / bins) + 0.5,
      b = x(((i + 1) * pi) / bins) - 0.5
    ctx.fillStyle = C.blue + '70'
    ctx.fillRect(a, y(v), b - a, bottom - y(v))
  })
  ctx.setLineDash([5, 4])
  line(
    ctx,
    curve(90, (s) => ({ x: x(pi * s), y: y(Math.sin(pi * s) * Math.sin(half)) })),
    C.muted,
    1.4,
  )
  ctx.setLineDash([])
  line(
    ctx,
    expected.map((p) => ({ x: x(p.x), y: y(p.y) })),
    C.green,
    small ? 1.9 : 2.5,
  )
  text(left, top - (small ? 8 : 12), '每 5° 内的粒子占比', C.ink, 'left')
  text(right, bottom + (small ? 29 : 38), '离 A 的角距 θ', C.ink, 'right')
}

type View = {
  two: boolean
  reverse: boolean
  drive: Drive
  uniform: boolean
  k: number
  t: number
  density: number
}
function describe({ two, reverse, drive, uniform, k, t, density }: View) {
  if (!reverse) {
    if (!k)
      return two
        ? '三分之二的粒子从北极 A 出发，其余从 B 出发。按播放，让它们沿球面散开。'
        : '所有粒子都在北极 A。按播放，让它们沿球面散开。'
    if (t < 0.3)
      return `时间还短，走过的一小块球面几乎是平的。离源点的平均角距约为 √(πt/2) 弧度，也就是 ${format(Math.sqrt((pi * t) / 2) * deg, 1)}°。`
    const height = `源点 A 处的密度是均匀分布的 ${format(density, 2)} 倍`
    if (t < 1.5) return `球面的弯曲已经显出影响。平均 cos θ 随时间按 e⁻ᵗ 衰减，${height}。`
    return `${height}，还没有完全抹平。逆向过程若直接从均匀分布出发，就带着这份偏差。`
  }
  if (drive === 'off') {
    if (!k) return '得分已经关掉，只剩噪声。按播放，看粒子会不会自己聚拢。'
    return uniform
      ? '均匀分布在布朗运动下保持不变，走多久都一样。没有得分，粒子聚不起来。'
      : `没有得分，倒着走只是继续散开。粒子此刻服从 t = ${format(2 * horizon - t, 2)} 时的前向分布，离绿色的目标越来越远。`
  }
  if (!k)
    return uniform
      ? '粒子从均匀分布出发，绿线是应有的起点分布 p₂。真实模型通常也从这样的简单分布出发。'
      : '这批粒子从 t = 2 的热核里重新抽取，与前向那一批无关。按播放，让它们倒着走。'
  const done = k === frames
  if (drive === 'ode') {
    if (uniform)
      return `概率流没有噪声，每个粒子的终点完全由起点决定。起点的偏差原样带到这里，${two ? '不会自己消失' : 'KS 距离始终在同一个水平'}。换成逆时 SDE 对比一下。`
    return done
      ? '每个粒子沿光滑曲线走到这里，分布与逆时 SDE 的终点相同。看橙色轨迹，它不再抖动。'
      : '概率流只用得分的一半，也不加噪声。粒子走得平滑，每个时刻的分布仍与 pₜ 一致。'
  }
  if (uniform)
    return done
      ? '起点取错了一点，终点仍然贴着目标。逆时 SDE 每步都加新噪声，起点的影响被逐渐冲淡。'
      : '绿线是目标 pₜ。随着噪声不断更新，起点的偏差正在变小。'
  if (done)
    return two
      ? `停在 t = ${cutoff}。约三分之二的粒子回到 A，其余回到 B，与前向出发时的比例一致。单个粒子去哪一边，由得分和噪声共同决定。`
      : `停在 t = ${cutoff}。典型的得分长度约为 1/√t，再往前走会越来越大，步长也必须跟着缩小。`
  return '每一步先沿得分方向移动，再加一点噪声。分布回到同一时刻的 pₜ，单个粒子并没有沿原路返回。'
}

export default function Diffusion() {
  const [s, set] = useSettings({
    source: ['one', 'two'],
    dir: ['forward', 'reverse'],
    drive: ['sde', 'ode', 'off'],
    start: ['kernel', 'uniform'],
    k: [50, 0, frames, 1],
    n: [600, 200, crowd, 100],
    field: true,
  })
  const [seek, pause] = useState(0)
  const reverse = s.dir === 'reverse',
    two = s.source === 'two'
  const sources = homes[s.source]
  const t = clock(reverse, s.k)
  const run = useMemo(
    () => trajectories(s.source, { reverse, drive: s.drive, start: s.start }),
    [s.source, reverse, s.drive, s.start],
  )
  const cloud = run[s.k].subarray(0, 3 * s.n)
  const data = useMemo(() => {
    const cloud = run[s.k],
      n = s.n
    const share = new Array<number>(bins).fill(0),
      cosines = new Float64Array(n)
    let sum = 0,
      square = 0,
      angle = 0,
      near = 0
    for (let i = 0; i < n; i++) {
      const p = at(cloud, i)
      const u = clamp(p[2], -1, 1)
      cosines[i] = u
      sum += u / n
      square += (u * u) / n
      share[Math.min(bins - 1, Math.floor((Math.acos(u) * bins) / pi))] += 1 / n
      const reachable = sources.map(({ at: home }) => clamp(dot3(home, p), -1, 1))
      angle += Math.acos(Math.max(...reachable)) / n
      if (reachable.length < 2 || reachable[0] > reachable[1]) near += 1 / n
    }
    const cdf = t ? angleCdf(t, sources) : null,
      kernel = t ? heat(t) : null
    return {
      share,
      cdf,
      mean: sum,
      error: Math.sqrt(Math.max(0, square - sum * sum) / (n - 1)),
      angle: angle * deg,
      near,
      angle0: meanAngle(t) * deg,
      share0: sources.length < 2 ? 1 : t ? nearFirst(t, sources) : sources[0].weight,
      gap: cdf ? ksDistance(cosines, cdf) : 0,
      density: kernel ? 4 * pi * sources.reduce((d, a) => d + a.weight * kernel(a.at[2])[0], 0) : 0,
    }
  }, [run, s.k, s.n, t, sources])
  const { view, controls } = useOrbit(0.32, 0.36)
  const canvas = useCanvas((ctx, w, h) => {
    const { share, cdf } = data
    const scene = { run, cloud, k: s.k, t, sources, share, cdf, field: s.field, ...view }
    ctx.lineJoin = 'round'
    ctx.lineCap = 'round'
    drawGlobe(ctx, w, h, scene)
    drawHistogram(ctx, w, h, scene)
  })
  const theory = meanCos(t, sources),
    name = reverse ? '目标' : '理论'
  const mode = !reverse
    ? '前向加噪'
    : { sde: '逆时 SDE', ode: '概率流 ODE', off: '只有噪声' }[s.drive] +
      (s.start === 'kernel' ? '，从 p₂ 出发' : '，从均匀分布出发')
  const details =
    `${two ? '两个源点' : '单个源点'}，${mode}，${s.n} 个粒子，t = ${format(t, 3)}，` +
    `平均 cos θ = ${format(data.mean, 4)}，${name} ${format(theory, 4)}，KS 距离 ${t ? format(data.gap, 3) : '无'}`
  const message = describe({
    two,
    reverse,
    drive: s.drive,
    uniform: s.start === 'uniform',
    k: s.k,
    t,
    density: data.density,
  })
  const unlucky = data.gap > ksCritical(s.n) && (!reverse || (s.drive !== 'off' && s.start === 'kernel'))
  const jump = (patch: Parameters<typeof set>[0]) => () => {
    pause((v) => v + 1)
    set(patch)
  }
  return (
    <Frame
      state={{ ...s, ...view }}
      details={details}
      explain={details + '。' + message}
      math="p_t(\theta)=\sum_{l=0}^{L}\frac{2l+1}{4\pi}\,e^{-l(l+1)t/2}P_l(\cos\theta)"
      table={() => ({
        columns: ['frame', 't', 'particle', 'x', 'y', 'z', 'theta_deg', 'mean_cos', 'target_mean_cos'],
        rows: Array.from({ length: s.n }, (_, i) => {
          const p = at(cloud, i)
          return [s.k, t, i, ...p, Math.acos(clamp(p[2], -1, 1)) * deg, data.mean, theory]
        }),
      })}
      note={
        <>
          <strong>怎样读这两张图</strong>　球面上每个蓝点是一个独立粒子，橙线跟踪其中一个，紫色箭头是乘上 t
          的得分。直方图统计粒子离 A
          的角距，绿线在每根柱子的中点给出理论占比，灰虚线对应均匀分布。前向每步在切平面取高斯位移，再沿大圆走过去，t
          每步增加不超过 0.01。逆向用热核的精确得分，每步最多走掉剩余时间的 5%。曲线用勒让德级数，
          {t ? `当前截断在 L = ${order(t)}，舍去的指数因子小于 10⁻¹⁵` : '起点处没有密度曲线'}。t 小于 0.3
          时，级数在远处会被舍入误差淹没，得分改用等价的积分式计算，它的主项就是短时近似。真实模型用网络拟合得分，还会多出拟合误差。
        </>
      }
    >
      <Stage
        hint="拖动球面或用方向键转动视角。逆向时，绿线是同一时刻的前向分布。"
        legend={[
          ['粒子', C.blue],
          ['跟踪一个粒子', C.orange],
          ['得分方向', C.violet],
          [name + '分布', C.green],
          ['均匀分布', C.muted],
        ]}
      >
        <canvas ref={canvas} {...controls} role="img" aria-label={'球面上的粒子与角距直方图。' + details} />
      </Stage>
      <div className="panel">
        <SelectGroup
          label="方向"
          value={s.dir}
          items={[
            ['forward', '前向加噪'],
            ['reverse', '逆向去噪'],
          ]}
          change={(dir) => jump({ dir, k: 0 })()}
        />
        {reverse && (
          <SelectGroup
            label="怎样往回走"
            value={s.drive}
            items={[
              ['sde', '逆时 SDE'],
              ['ode', '概率流'],
              ['off', '关掉得分'],
            ]}
            change={(drive) => set({ drive })}
          />
        )}
        {reverse && (
          <SelectGroup
            label="逆向的起点分布"
            value={s.start}
            items={[
              ['kernel', '热核 p₂'],
              ['uniform', '均匀分布'],
            ]}
            change={(start) => set({ start })}
          />
        )}
        <Playback
          key={seek}
          value={s.k}
          set={(k) => set({ k })}
          duration={9}
          label={reverse ? '逆向进度' : '前向进度'}
        />
        <Range
          label="粒子数"
          value={s.n}
          min={200}
          max={crowd}
          step={100}
          change={(n) => set({ n })}
        />
        <SelectGroup
          label="源点"
          value={s.source}
          items={[
            ['one', '只有 A'],
            ['two', 'A 占 2/3，B 占 1/3'],
          ]}
          change={(source) => set({ source })}
        />
        <Toggle label="显示得分方向" active={s.field} change={(field) => set({ field })} />
        <div className="quick">
          <button onClick={jump({ source: 'one', dir: 'reverse', drive: 'sde', start: 'kernel', k: frames })}>
            走回北极
          </button>
          <button onClick={jump({ source: 'two', dir: 'reverse', drive: 'sde', start: 'kernel', k: frames })}>
            分回两处
          </button>
          <button onClick={jump({ dir: 'reverse', drive: 'off', start: 'kernel', k: frames })}>
            没有得分
          </button>
        </div>
        <Reading
          items={[
            ['扩散时间 t', format(t, 3)],
            ['平均 cos θ ± 标准误', format(data.mean, 4) + ' ± ' + format(data.error, 4)],
            [name + (two ? '值 e⁻ᵗ / 2' : '值 e⁻ᵗ'), format(theory, 4)],
            two
              ? [
                  '离 A 更近 粒子 / ' + name,
                  format(100 * data.near, 1) + '% / ' + format(100 * data.share0, 1) + '%',
                ]
              : ['平均角距 粒子 / ' + name, format(data.angle, 1) + '° / ' + format(data.angle0, 1) + '°'],
            ['KS 距离 / 5% 临界值', (t ? format(data.gap, 3) : '无') + ' / ' + format(ksCritical(s.n), 3)],
          ]}
        />
        <p className="small-note">{message}</p>
        {unlucky && (
          <p className="small-note">
            KS 距离这次略高于临界值。临界值按 5% 设定，模拟完全正确时，平均每 20 批独立样本也有 1
            批会超过它。改变粒子数再看一次。
          </p>
        )}
      </div>
    </Frame>
  )
}

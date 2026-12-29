import { useMemo, useRef, useState, type PointerEvent } from 'react'
import { useCanvas } from '../lib/canvas'
import {
  density,
  fisherPath,
  fisherRao,
  kl,
  lengthFromKL,
  mixture,
  mixtureModes,
  mixtureMoments,
  semicircle,
  wasserstein,
  wassersteinByPairing,
  wassersteinPath,
  type Gauss,
} from '../lib/information'
import { curve, dot, label, line, type Pt } from '../lib/plot'
import { clamp, colors as C, format, Frame, Playback, Range, Reading, Stage, useSettings } from './tools'

const root2 = Math.SQRT2
const paper = '#f9fbff'

/** Densities sit above the (μ, σ) half-plane and share its horizontal axis. One unit of σ is as long as
 * √2 units of μ, so Fisher–Rao geodesics are drawn as true semicircles. */
function layout(w: number, h: number) {
  const small = w < 420
  const left = small ? 24 : 44,
    right = w - (small ? 10 : 20),
    top = small ? 6 : 14,
    floor = h - (small ? 18 : 26)
  const base = top + 0.35 * (floor - top),
    roof = base + (small ? 20 : 30)
  const unit = Math.min(((right - left) * root2) / 6.8, (floor - roof) / 3.5)
  return { small, left, right, top, base, roof, floor, unit, mid: (left + right) / 2 }
}

function draw(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  a: Gauss,
  b: Gauss,
  t: number,
  modes: number,
) {
  const { small, left, right, top, base, roof, floor, unit, mid } = layout(w, h)
  const x = (mu: number) => mid + (mu * unit) / root2
  const at = ({ mu, sigma }: Gauss): Pt => ({ x: x(mu), y: floor - sigma * unit })
  const text = (px: number, py: number, value: string, tone = C.muted, align: CanvasTextAlign = 'center') => {
    ctx.textAlign = align
    label(ctx, { x: px, y: py }, value, tone, small ? 11 : 13, paper, false)
  }
  const across = (x0: number, x1: number, y: number): Pt[] => [
    { x: x0, y },
    { x: x1, y },
  ]
  const clip = (y0: number, y1: number, paint: () => void) => {
    ctx.save()
    ctx.beginPath()
    ctx.rect(left, y0, right - left, y1 - y0)
    ctx.clip()
    ctx.fillStyle = paper
    ctx.fillRect(left, y0, right - left, y1 - y0)
    paint()
    ctx.restore()
  }
  ctx.lineJoin = 'round'
  ctx.lineCap = 'round'
  const reach = ((right - mid) * root2) / unit
  const [mix, fisher, moved] = [mixtureMoments(a, b, t), fisherPath(a, b, t), wassersteinPath(a, b, t)]

  // No path is ever taller than the taller endpoint, so the vertical scale depends on the endpoints alone.
  const peak = Math.max(density(a, a.mu), density(b, b.mu))
  const y = (p: number) => base - ((base - top - (small ? 29 : 36)) * p) / peak
  const bell = (p: (x: number) => number, tone: string, width: number, fill: string) => {
    const pts = curve(small ? 240 : 420, (s) => {
      const v = reach * (2 * s - 1)
      return { x: x(v), y: y(p(v)) }
    })
    line(ctx, [{ x: x(-reach), y: base }, ...pts, { x: x(reach), y: base }], '', 0, fill, true)
    line(ctx, pts, tone, width)
  }
  clip(top, base, () => {
    for (const g of [a, b]) bell((v) => density(g, v), C.muted + '90', 1.2, '#5168891a')
    const weight = small ? 1.8 : 2.2
    bell((v) => mixture(a, b, t, v), C.orange, weight, C.orange + '16')
    bell((v) => density(fisher, v), C.blue, weight, C.blue + '16')
    bell((v) => density(moved, v), C.green, weight, C.green + '16')
  })
  line(ctx, across(left, right, base), C.muted, 1)

  clip(roof, floor, () => {
    // Doubling σ and μ together is a Fisher isometry, so all of these squares are congruent.
    for (let s = 1 / 16; s < 4; s *= 2) {
      if (s * unit < 7) continue
      for (let k = Math.ceil((left - mid) / (s * unit)); mid + k * s * unit <= right; k++) {
        const px = mid + k * s * unit
        line(
          ctx,
          [
            { x: px, y: floor - s * unit },
            { x: px, y: floor - 2 * s * unit },
          ],
          '#d3dfef',
          1,
        )
      }
      line(ctx, across(left, right, floor - s * unit), '#d3dfef', 1)
    }
    const arc = semicircle(a, b)
    ctx.setLineDash([2, 5])
    if (arc) {
      ctx.beginPath()
      ctx.arc(x(arc.centre), floor, arc.radius * unit, Math.PI, 2 * Math.PI)
      ctx.strokeStyle = C.blue + '80'
      ctx.lineWidth = 1.2
      ctx.stroke()
    } else line(ctx, [{ x: x(a.mu), y: roof }, { x: x(a.mu), y: floor }], C.blue + '80', 1.2)
    ctx.setLineDash([])
    const routes: [(s: number) => Gauss, string][] = [
      [(s) => wassersteinPath(a, b, s), C.green],
      [(s) => fisherPath(a, b, s), C.blue],
    ]
    ctx.setLineDash([6, 5])
    line(ctx, curve(96, (s) => at(mixtureMoments(a, b, s))), C.orange, 1.6)
    ctx.setLineDash([])
    for (const [path, tone] of routes) {
      line(ctx, curve(96, (s) => at(path(s))), tone + '70', 1.8)
      line(ctx, curve(96, (s) => at(path(t * s))), tone, small ? 2.4 : 3)
      for (let i = 1; i < 10; i++) dot(ctx, at(path(i / 10)), small ? 1.5 : 2.2, tone)
    }
  })
  line(ctx, across(left, right, floor), C.muted, 1.4)

  const marks = small ? [-2, 0, 2] : [-4, -2, 0, 2, 4]
  for (const m of marks) {
    if (Math.abs(m) > reach) continue
    const value = String(m).replace('-', '−')
    for (const level of [base, floor]) {
      line(
        ctx,
        [
          { x: x(m), y: level },
          { x: x(m), y: level + 4 },
        ],
        C.muted,
        1,
      )
      text(x(m), level + (small ? 14 : 19), value)
    }
  }
  for (const s of [0, 1, 2, 3]) text(left - 6, floor - s * unit + 4, String(s), C.muted, 'right')
  text(right - 3, base + (small ? 14 : 19), 'x', C.ink, 'right')
  text(right - 3, floor + (small ? 14 : 19), 'μ', C.ink, 'right')
  text(left + 6, roof + (small ? 11 : 15), 'σ', C.ink, 'left')
  text(left + 6, top + (small ? 11 : 15), small ? '密度' : '概率密度', C.ink, 'left')
  text(right - 6, top + (small ? 11 : 15), `混合有 ${modes} 个峰`, C.orange, 'right')
  const widths: [string, Gauss, string][] = [
    ['混合', mix, C.orange],
    ['Fisher–Rao', fisher, C.blue],
    ['W₂', moved, C.green],
  ]
  widths.forEach(([name, g, tone], i) =>
    text(
      right - 6,
      roof + (small ? 11 + 14 * i : 17 + 20 * i),
      w < 560 ? g.sigma.toFixed(2) : `${name} σ = ${g.sigma.toFixed(3)}`,
      tone,
      'right',
    ),
  )

  // Push the two names apart when the means nearly coincide.
  const side = a.mu <= b.mu ? 1 : -1,
    shift = Math.abs(x(a.mu) - x(b.mu)) < 26 ? 13 : 0
  for (const [g, name, dir] of [
    [a, 'p₀', -side],
    [b, 'p₁', side],
  ] as const) {
    const p = at(g)
    text(x(g.mu) + dir * shift, y(density(g, g.mu)) - 6, name, C.ink)
    dot(ctx, p, small ? 6 : 7.5, C.ink, '#fff', 2)
    text(p.x + dir * (small ? 15 : 20), p.y + 4, name, C.ink)
  }
  dot(ctx, at(moved), small ? 4 : 5, C.green, '#fff', 1.6)
  dot(ctx, at(fisher), small ? 4 : 5, C.blue, '#fff', 1.6)
  dot(ctx, at(mix), small ? 3.6 : 4.6, '#fff', C.orange, 2.2)
}

function describe(a: Gauss, b: Gauss, t: number, modes: number) {
  const gap = Math.abs(b.mu - a.mu),
    d = wasserstein(a, b)
  if (d < 1e-9) return '两端是同一个分布，三条路都停在原地，两种距离都是 0。拖开一个端点再看。'
  if (t === 0 || t === 1)
    return `现在位于端点 ${t ? 'p₁' : 'p₀'}，三条曲线重合。${t ? '往回' : '向前'}拖动进度，看它们怎样分开。`
  if (gap < 1e-9)
    return '均值相同，半平面里的三条路都沿竖直线走。中点标准差各不相同，W₂ 取算术平均，Fisher–Rao 取几何平均，混合取平方平均。'
  const fisher = fisherPath(a, b, 0.5).sigma,
    wide = Math.max(a.sigma, b.sigma)
  if (modes > 1)
    return fisher > wide + 1e-9
      ? '混合在原地此消彼长，曲线有两个峰。Fisher–Rao 先变宽再收窄，因为分布越宽，挪动均值越便宜。W₂ 让整团直接移过去，标准差只做线性变化。'
      : '混合有两个峰。两端宽窄差得多，Fisher–Rao 路径中点的标准差还没有超过较宽的一端。W₂ 仍走直线。'
  if (Math.max(a.sigma / b.sigma, b.sigma / a.sigma) > 2)
    return '混合只有一个峰，窄的一端撑起尖顶，宽的一端铺成长尾。两端宽窄相差越大，KL 的两个方向差得越多，从宽分布取期望的那个方向更大。'
  return gap > a.sigma + b.sigma
    ? '混合此刻只有一个峰，较矮的一端只在旁边留下一段缓坡。移动进度，看第二个峰会不会出现。'
    : '两团靠得近，混合连成一个峰。Fisher–Rao 半圆弧的隆起也变浅，三条曲线相差不大。'
}

export default function Information() {
  const [s, set] = useSettings({
    m0: [-2, -3, 3, 0.1],
    s0: [0.5, 0.2, 1.5, 0.05],
    m1: [2, -3, 3, 0.1],
    s1: [0.5, 0.2, 1.5, 0.05],
    t: [50, 0, 100, 1],
  })
  const [seek, pause] = useState(0)
  const grabbed = useRef<{ end: 0 | 1; both: boolean } | null>(null)
  const a = useMemo(() => ({ mu: s.m0, sigma: s.s0 }), [s.m0, s.s0]),
    b = useMemo(() => ({ mu: s.m1, sigma: s.s1 }), [s.m1, s.s1])
  const t = s.t / 100
  const totals = useMemo(
    () => ({
      fisher: fisherRao(a, b),
      summed: lengthFromKL(a, b),
      moved: wasserstein(a, b),
      paired: wassersteinByPairing(a, b),
      forward: kl(a, b),
      backward: kl(b, a),
      half: [mixtureMoments, fisherPath, wassersteinPath].map((path) => path(a, b, 0.5).sigma),
    }),
    [a, b],
  )
  const modes = useMemo(() => mixtureModes(a, b, t), [a, b, t])
  const now = [mixtureMoments, fisherPath, wassersteinPath].map((path) => path(a, b, t).sigma)
  const canvas = useCanvas((ctx, w, h) => draw(ctx, w, h, a, b, t, modes))

  const drag = (e: PointerEvent<HTMLCanvasElement>, start = false) => {
    const { left, top, width, height } = e.currentTarget.getBoundingClientRect()
    const { mid, unit, floor, base, roof } = layout(width, height)
    const px = e.clientX - left - mid,
      py = floor - (e.clientY - top)
    if (start) {
      const both = e.clientY - top > (base + roof) / 2
      const [da, db] = [a, b].map((g) =>
        Math.hypot(px - (g.mu * unit) / root2, both ? py - g.sigma * unit : 0),
      )
      grabbed.current = { end: da <= db ? 0 : 1, both }
    }
    if (!grabbed.current) return
    const { end, both } = grabbed.current
    const mu = Number(clamp(Math.round((px * root2 * 10) / unit) / 10, -3, 3).toFixed(1))
    const sigma = Number(clamp(Math.round((py * 20) / unit) / 20, 0.2, 1.5).toFixed(2))
    set(end ? { m1: mu, ...(both && { s1: sigma }) } : { m0: mu, ...(both && { s0: sigma }) })
  }
  const release = () => (grabbed.current = null)
  const preset = (m0: number, s0: number, m1: number, s1: number) => () => {
    pause((n) => n + 1)
    set({ m0, s0, m1, s1, t: 50 })
  }
  const two = (x: number, y: number) => format(x) + ' / ' + format(y)
  const name = (g: Gauss) => `N(${g.mu}, ${g.sigma}²)`.replace('(-', '(−')
  const details = `p₀ = ${name(a)}，p₁ = ${name(b)}，t = ${t.toFixed(2)}，Fisher–Rao 距离 ${format(totals.fisher, 4)}，W₂ 距离 ${format(totals.moved, 4)}，当前标准差 混合 ${format(now[0])}、Fisher–Rao ${format(now[1])}、W₂ ${format(now[2])}，混合有 ${modes} 个峰`
  const message = describe(a, b, t, modes)
  const units =
    '距离的左边是闭式，右边是数值结果。Fisher–Rao 把路切成 800 段，每段取相邻分布两个方向 KL 之和的平方根，再累加成长度。W₂ 把两团各切成 2000 份，从左到右配对。四个参数同乘一个数，前者不变，后者跟着缩放。'
  return (
    <Frame
      state={s}
      details={details}
      explain={details + '。' + message}
      math="\begin{aligned}d_{\mathrm{FR}}&=\sqrt2\,\operatorname{arcosh}\!\left(1+\frac{\Delta\mu^2+2\Delta\sigma^2}{4\sigma_0\sigma_1}\right)\\W_2&=\sqrt{\Delta\mu^2+\Delta\sigma^2}\end{aligned}"
      table={() => ({
        columns: [
          't',
          'mixture_mean',
          'mixture_sd',
          'mixture_modes',
          'fisher_mu',
          'fisher_sigma',
          'w2_mu',
          'w2_sigma',
          'fisher_distance_from_p0',
          'w2_distance_from_p0',
        ],
        rows: Array.from({ length: 101 }, (_, i) => {
          const [m, f, g] = [mixtureMoments, fisherPath, wassersteinPath].map((path) => path(a, b, i / 100))
          return [
            i / 100,
            m.mu,
            m.sigma,
            mixtureModes(a, b, i / 100),
            f.mu,
            f.sigma,
            g.mu,
            g.sigma,
            fisherRao(a, f),
            wasserstein(a, g),
          ]
        }),
      })}
      note={
        <>
          <strong>怎样读这两张图</strong>　两图共用横轴。下图的每个点是一个高斯分布，σ 的 1 个单位与 μ 的 √2
          个单位画得一样长，这样 Fisher–Rao 测地线就是圆心在横轴上的半圆弧。浅色方格按 Fisher
          度量全等，越靠近横轴画得越小。路上的小点把各自的长度十等分。混合通常不是高斯分布，橙色虚线只记录它的均值和标准差。这里的测地线限制在一维高斯族内。
        </>
      }
    >
      <Stage
        hint="下图可拖动端点，在上图拖动只改变 μ。"
        legend={[
          ['混合', C.orange],
          ['Fisher–Rao', C.blue],
          ['W₂ 位移插值', C.green],
          ['端点', C.ink],
        ]}
      >
        <canvas
          ref={canvas}
          className="move-plot"
          role="img"
          aria-label={'三种插值的密度曲线与均值、标准差半平面。' + details}
          onPointerDown={(e) => {
            if (!e.isPrimary || e.button !== 0) return
            e.currentTarget.setPointerCapture(e.pointerId)
            drag(e, true)
          }}
          onPointerMove={(e) => {
            if (e.currentTarget.hasPointerCapture(e.pointerId)) drag(e)
          }}
          onLostPointerCapture={release}
        />
      </Stage>
      <div className="panel">
        <Playback key={seek} value={s.t} label="进度 t" set={(v) => set({ t: v })} />
        <div className="paired">
          <Range
            label="均值 μ₀"
            value={s.m0}
            min={-3}
            max={3}
            step={0.1}
            display={s.m0.toFixed(1).replace('-', '−')}
            change={(m0) => set({ m0 })}
          />
          <Range
            label="均值 μ₁"
            value={s.m1}
            min={-3}
            max={3}
            step={0.1}
            display={s.m1.toFixed(1).replace('-', '−')}
            change={(m1) => set({ m1 })}
          />
          <Range
            label="标准差 σ₀"
            value={s.s0}
            min={0.2}
            max={1.5}
            step={0.05}
            display={s.s0.toFixed(2)}
            change={(s0) => set({ s0 })}
          />
          <Range
            label="标准差 σ₁"
            value={s.s1}
            min={0.2}
            max={1.5}
            step={0.05}
            display={s.s1.toFixed(2)}
            change={(s1) => set({ s1 })}
          />
        </div>
        <div className="quick">
          <button onClick={preset(-2, 0.5, 2, 0.5)}>相距很远</button>
          <button onClick={preset(-1, 0.25, 1, 0.25)}>单位缩小一半</button>
          <button onClick={preset(-0.6, 0.8, 0.6, 0.8)}>相距很近</button>
          <button onClick={preset(0, 0.3, 0, 1.2)}>只改变宽窄</button>
          <button onClick={preset(-2, 0.3, 2, 1.2)}>一窄一宽</button>
        </div>
        <Reading
          items={[
            ['Fisher–Rao 距离', two(totals.fisher, totals.summed)],
            ['W₂ 距离', two(totals.moved, totals.paired)],
            ['KL p₀‖p₁ / p₁‖p₀', two(totals.forward, totals.backward)],
            ['混合中点的 σ', format(totals.half[0])],
            ['Fisher–Rao 中点的 σ', format(totals.half[1])],
            ['W₂ 中点的 σ', format(totals.half[2])],
          ]}
        />
        <p className="small-note">{message}</p>
        <p className="small-note">{units}</p>
      </div>
    </Frame>
  )
}

import { useMemo, useRef, useState, type PointerEvent } from 'react'
import { Pause, Play } from 'lucide-react'
import { useCanvas, usePlayback } from '../lib/canvas'
import {
  alive,
  barcode,
  bottleneck,
  cloud,
  cover,
  longest,
  polygonBar,
  ranks,
  shapes,
  span,
  type Bar,
  type Barcode,
  type Point,
  type Shape,
} from '../lib/persistence'
import { arrow, dot, label, line } from '../lib/plot'
import { clamp, colors as C, format, Frame, Range, Reading, SelectGroup, Stage, useSettings } from './tools'

const filled = '#c3e4da'
const top = 2 // Largest threshold on the slider. Every loop of the presets is filled before it.
const names: Record<Shape, string> = {
  circle: '圆',
  two: '两个圆',
  eight: '八字形',
  blob: '均匀团',
  outlier: '圆加离群点',
}
type Ctx = CanvasRenderingContext2D

/** The cloud takes the left part of the canvas, the barcode axis the rest. */
function columns(w: number) {
  const split = w * (w < 420 ? 0.46 : 0.51)
  return { split, left: split + (w < 420 ? 10 : 22), right: w - (w < 420 ? 14 : 26) }
}

function drawCloud(
  ctx: Ctx,
  w: number,
  h: number,
  points: Point[],
  code: Barcode,
  faces: Barcode['triangles'],
  eps: number,
) {
  const unit = Math.min(w / 2.9, (h - 34) / 4.1)
  const pos = points.map((p) => ({ x: w / 2 + unit * p.x, y: (h - 26) / 2 - unit * p.y }))
  const small = w < 210
  ctx.save()
  ctx.beginPath()
  ctx.rect(0, 0, w, h)
  ctx.clip()
  if (eps > 0) {
    const r = (unit * eps) / 2
    ctx.globalAlpha = 1 - 0.36 * eps
    ctx.beginPath()
    for (const p of pos) {
      ctx.moveTo(p.x + r, p.y)
      ctx.arc(p.x, p.y, r, 0, 2 * Math.PI)
    }
    ctx.fillStyle = C.blue + '0b'
    ctx.fill()
    ctx.strokeStyle = C.blue + '26'
    ctx.lineWidth = 0.8
    ctx.stroke()
    ctx.globalAlpha = 1
  }
  // Opaque, so overlaps do not darken. The seams lie under the edges drawn next.
  for (const { a, b, c, last } of faces) {
    if (code.edges[last].length > eps) break
    line(ctx, [pos[a], pos[b], pos[c]], '', 0, filled, true)
  }
  ctx.beginPath()
  let drawn = 0
  for (const { a, b, length } of code.edges) {
    if (length > eps) break
    drawn++
    ctx.moveTo(pos[a].x, pos[a].y)
    ctx.lineTo(pos[b].x, pos[b].y)
  }
  ctx.globalAlpha = 0.42 * Math.min(1, Math.sqrt(100 / Math.max(drawn, 1)))
  ctx.strokeStyle = C.blue
  ctx.lineWidth = small ? 0.6 : 0.9
  ctx.stroke()
  ctx.globalAlpha = 1
  const main = longest(code.h1)
  for (const loop of code.h1) {
    if (!alive(loop, eps)) continue
    ctx.beginPath()
    for (const [a, b] of loop.cycle) {
      ctx.moveTo(pos[a].x, pos[a].y)
      ctx.lineTo(pos[b].x, pos[b].y)
    }
    ctx.strokeStyle = C.orange
    ctx.lineWidth = loop === main ? (small ? 2 : 3) : small ? 1.2 : 1.6
    ctx.stroke()
  }
  for (const p of pos) dot(ctx, p, small ? 2.4 : 4, C.blue, 'white', small ? 0.8 : 1.4)
  // Threshold drawn to the scale of the cloud.
  const y = h - (small ? 12 : 18),
    half = (unit * eps) / 2
  line(
    ctx,
    [
      { x: w / 2 - half, y },
      { x: w / 2 + half, y },
    ],
    C.ink,
    1.6,
  )
  for (const x of [w / 2 - half, w / 2 + half])
    line(
      ctx,
      [
        { x, y: y - 4 },
        { x, y: y + 4 },
      ],
      C.ink,
      1.6,
    )
  ctx.textAlign = 'center'
  label(ctx, { x: w / 2, y: y - 8 }, 'ε', C.ink, small ? 13 : 16)
  ctx.restore()
}

function drawBars(ctx: Ctx, w: number, h: number, { h0, h1 }: Barcode, eps: number) {
  const { left, right } = columns(w)
  const small = w < 420
  const x = (v: number) => left + ((right - left) * Math.min(v, top)) / top
  const base = h - (small ? 22 : 34)
  const head = small ? 15 : 22
  const start = small ? 16 : 26
  const size = small ? 11 : 13
  const text = (px: number, py: number, str: string, ink = C.muted, align: CanvasTextAlign = 'left') => {
    ctx.textAlign = align
    label(ctx, { x: px, y: py }, str, ink, size, '#f9fbff', false)
  }
  for (let v = 0; v <= top; v += 0.5) {
    line(
      ctx,
      [
        { x: x(v), y: start },
        { x: x(v), y: base },
      ],
      C.line,
    )
    if (!small || v % 1 === 0) text(x(v), base + (small ? 14 : 20), String(v), C.muted, 'center')
  }
  line(
    ctx,
    [
      { x: left, y: base },
      { x: right, y: base },
    ],
    C.muted,
  )
  const free = base - start - 2 * head - 8
  const row = Math.min(small ? 5 : 12, free / (h0.length + 2 * Math.max(h1.length, 1)))
  const main = longest(h1)
  const paint = (bar: Bar, y: number, color: string, weight: number) => {
    ctx.lineCap = 'butt'
    const endless = bar.death === Infinity
    const ink = alive(bar, eps) ? color : color + '4d'
    if (endless) arrow(ctx, { x: x(0), y }, { x: right + (small ? 7 : 11), y }, ink, weight, small ? 6 : 9)
    else
      line(
        ctx,
        [
          { x: x(bar.birth), y },
          { x: x(bar.death), y },
        ],
        ink,
        weight,
      )
  }
  const thin = Math.max(1, Math.min(4, row * 0.45))
  const upper = start + head
  const lower = upper + h0.length * row + head + 4
  h0.forEach((bar, i) => paint(bar, upper + (i + 0.5) * row, C.blue, thin))
  h1.forEach((bar, i) => paint(bar, lower + (2 * i + 1) * row, C.orange, thin * (bar === main ? 2 : 1.2)))
  line(
    ctx,
    [
      { x: x(eps), y: start - 4 },
      { x: x(eps), y: base },
    ],
    C.ink,
    1.6,
  )
  const count = (bars: Bar[]) => bars.filter((bar) => alive(bar, eps)).length
  const gap = small ? 4 : 7
  text(left, upper - gap, 'H₀   β₀ = ' + count(h0), C.blue)
  text(left, lower - gap, 'H₁   β₁ = ' + count(h1), C.orange)
  const half = small ? 24 : 32
  text(
    clamp(x(eps), left + half - 6, right - half + 10),
    start - (small ? 6 : 9),
    'ε = ' + eps.toFixed(2),
    C.ink,
    'center',
  )
}

type Scene = { points: Point[]; code: Barcode; faces: Barcode['triangles']; shift: number; moved: number }
const scenes = new Map<string, Scene>()
/** A barcode covers every threshold at once, so moving ε only reads it. */
function scene(shape: Shape, n: number, noise: number, seed: number): Scene {
  const key = [shape, n, noise, seed].join()
  const known = scenes.get(key)
  if (known) return known
  const { points, shift } = cloud(shape, n, noise, seed)
  const code = barcode(points)
  const moved = shift ? bottleneck(code.h1, scene(shape, n, 0, seed).code.h1) : 0
  const next = { points, code, faces: cover(points, code), shift, moved }
  if (scenes.size > 60) scenes.clear()
  scenes.set(key, next)
  return next
}

const interval = (bar: Bar, d = 3) => '[' + format(bar.birth, d) + ', ' + format(bar.death, d) + ')'
/** First slider position at or after a critical value, so that the event has already happened. */
const after = (v: number) => Number((Math.ceil(v * 100 - 1e-7) / 100).toFixed(2))

const minus = (n: number) => String(n).replace('-', '−')
function describe(shape: Shape, n: number, noise: number, eps: number, code: Barcode, joined: number) {
  const main = longest(code.h1)
  const b0 = code.h0.filter((bar) => alive(bar, eps)).length
  const b1 = code.h1.filter((bar) => alive(bar, eps)).length
  if (b0 === n) return '还没有任何两点相距不超过 ε。每个点自成一支，所以 β₀ 等于点数。'
  if (main && alive(main, eps)) {
    if (shape === 'circle' && noise === 0) {
      const bar = polygonBar(n)
      return `没有噪声时，点落在正 ${n} 边形的顶点上。理论上出生 2 sin(π/${n}) = ${format(bar.birth)}，死亡 2 sin(π·${Math.ceil(n / 3)}/${n}) = ${format(bar.death)}，可与读数对照。`
    }
    if (shape === 'blob')
      return '均匀团里也会冒出小洞，条都不长。只看 β₁ 是否为 1，会把这种偶然的空隙误认成形状。'
    if (shape === 'outlier')
      return '圆心附近有一个离群点，它的连线让三角形提前盖住圆心。这条 H₁ 因此通常短于没有离群点的圆。'
    if (b1 > 1)
      return `此刻有 ${b1} 个洞同时存在，橙线是 ${b1} 条互相独立的代表回路。洞越宽，填满它需要的 ε 越大。`
    return b0 > 1
      ? '橙线是一条填不掉的回路，其余的点还分成几支。继续放大 ε，看条形码先结束哪一根。'
      : '点已连成一支，橙线绕着一个没有三角形盖住的洞。继续放大 ε，看它撑到什么时候。'
  }
  if (b0 > 1)
    return `点正在合并，现有 ${b0} 支。每有两支相连，就有一条 H₀ 结束，全部连通要等到 ε = ${format(joined)}。`
  if (b1) {
    const rest = longest(code.h1.filter((bar) => alive(bar, eps)))
    if ((shape === 'two' || shape === 'eight') && main && rest && span(rest) > span(main) / 2)
      return '最长的那条此刻不在，留下的很可能是另一个圈。它的条也很长，只是出生或死亡的时刻不同。'
    return '最长的那条此刻不在，只剩短条。它们大多来自取样的疏密不匀。'
  }
  if (main && eps >= main.death)
    return '三角形已经盖住了洞，β₁ 回到 0。条的死亡时刻反映洞的宽窄，出生时刻反映取样的疏密。'
  return '点已连成一支，暂时没有洞。再放大 ε，看新的边能否围出回路。'
}

export default function Persistence() {
  const [s, set] = useSettings({
    shape: shapes,
    eps: [0.6, 0, top, 0.01],
    noise: [0.06, 0, 0.2, 0.01],
    n: [24, 12, 40, 1],
    seed: [1, 1, 20, 1],
  })
  const { shape, eps, noise, n, seed } = s
  const [playing, play] = useState(false)
  const clock = useRef(0)
  const { points, code, faces, shift, moved } = scene(shape, n, noise, seed)
  const check = useMemo(() => ranks(points, eps), [points, eps])
  const canvas = useCanvas((ctx, w, h) => {
    ctx.lineJoin = 'round'
    drawCloud(ctx, columns(w).split, h, points, code, faces, eps)
    drawBars(ctx, w, h, code, eps)
  })
  const seek = (v: number) => {
    play(false)
    set({ eps: v })
  }
  const timer = usePlayback(playing, (dt) => {
    clock.current += dt * 0.2
    const next = Math.min(Math.round(clock.current * 100) / 100, top)
    if (next !== eps) set({ eps: next })
    if (next >= top) play(false)
  })
  const scrub = (e: PointerEvent<HTMLCanvasElement>) => {
    const box = e.currentTarget.getBoundingClientRect()
    const { left, right } = columns(box.width)
    seek(Math.round((100 * top * clamp(e.clientX - box.left - left, 0, right - left)) / (right - left)) / 100)
  }
  const b0 = code.h0.filter((bar) => alive(bar, eps)).length
  const b1 = code.h1.filter((bar) => alive(bar, eps)).length
  const main = longest(code.h1)
  const joined = Math.max(...code.h0.filter((bar) => bar.death < Infinity).map((bar) => bar.death))
  const { V, E, F, rank1, rank2 } = check
  const b2 = F - rank2
  const message = describe(shape, n, noise, eps, code, joined)
  const details = `${names[shape]}，${n} 点，ε = ${eps.toFixed(2)}，β₀ = ${b0}，β₁ = ${b1}，最长的 H₁ 条 ${main ? interval(main) : '不存在'}`
  return (
    <Frame
      state={s}
      details={details}
      explain={details + '。' + message}
      math="\beta_1(\varepsilon)=E-\operatorname{rank}\partial_1-\operatorname{rank}\partial_2"
      table={() => ({
        columns: ['dimension', 'birth', 'death', 'length'],
        rows: [code.h0, code.h1].flatMap((bars, k) =>
          bars.map((bar) => [k, bar.birth, bar.death, span(bar)]),
        ),
      })}
      note={
        <>
          <strong>怎样读这两张图</strong>
          {'　'}
          左图圆盘的半径是 ε/2，两个圆盘相碰就连边，三点两两相连就填上三角形。右图横轴是
          ε，竖线穿过几条，对应的贝蒂数就是几。条形码由系数取 Z/2
          的边界矩阵逐列约化得到，每条在出生时刻算作存在，在死亡时刻算作消失。永不消失的那条 H₀ 在 CSV 中写作 Infinity。β₁
          另用秩公式对当前复形重算一次。平面点云有一条定理：左图被边和三角形围住的空白，个数恰好等于
          β₁。计算只到三角形，所以这里的 β₂ 属于二维骨架，加入四面体后多半会消失。橙色回路只是同调类的一个代表，并不唯一。噪声按二维高斯分布移动每个点，距离截断在 2σ。
        </>
      }
    >
      <Stage
        hint="在右侧条形码上左右拖动竖线，或用滑块与播放键改变 ε。"
        legend={[
          ['连通分支 H₀', C.blue],
          ['回路 H₁', C.orange],
          ['已填的三角形', filled],
        ]}
      >
        <canvas
          ref={canvas}
          className="move-plot"
          role="img"
          aria-label={'点云的 Rips 复形与条形码。' + details}
          onPointerDown={(e) => {
            const box = e.currentTarget.getBoundingClientRect()
            if (!e.isPrimary || e.button !== 0 || e.clientX - box.left < columns(box.width).split) return
            e.currentTarget.setPointerCapture(e.pointerId)
            scrub(e)
          }}
          onPointerMove={(e) => {
            if (e.currentTarget.hasPointerCapture(e.pointerId)) scrub(e)
          }}
        />
      </Stage>
      <div className="panel">
        <SelectGroup
          label="点云"
          value={shape}
          items={shapes.map((key) => [key, names[key]] as const)}
          change={(shape) => set({ shape })}
        />
        <div className="playback" ref={timer}>
          <button
            className="icon"
            aria-label={playing ? '暂停' : '播放'}
            title={playing ? '暂停' : '播放'}
            onClick={() => {
              clock.current = eps >= top ? 0 : eps
              if (eps >= top) set({ eps: 0 })
              play(!playing)
            }}
          >
            {playing ? <Pause /> : <Play />}
          </button>
          <Range
            label="连接阈值 ε"
            value={eps}
            min={0}
            max={top}
            step={0.01}
            display={eps.toFixed(2)}
            change={seek}
          />
        </div>
        <div className="quick">
          <button onClick={() => seek(after(joined))}>连成一支</button>
          <button disabled={!main} onClick={() => main && seek(after(main.birth))}>
            长条出生
          </button>
          <button disabled={!main} onClick={() => main && seek(after(main.death))}>
            长条死亡
          </button>
        </div>
        <div className="paired">
          <Range
            label="噪声 σ"
            value={noise}
            min={0}
            max={0.2}
            step={0.01}
            display={noise.toFixed(2)}
            change={(noise) => set({ noise })}
          />
          <Range label="点数" value={n} min={12} max={40} change={(n) => set({ n })} />
        </div>
        <div className="quick">
          <button onClick={() => set({ seed: (seed % 20) + 1 })}>换一组随机数（第 {seed} 组）</button>
        </div>
        <Reading
          items={[
            ['β₀，β₁（数条）', b0 + '，' + b1],
            ['β₁（秩公式）', `${E} − ${rank1} − ${rank2} = ${E - rank1 - rank2}`],
            ['V − E + F', `${V} − ${E} + ${F} = ${minus(V - E + F)}`],
            ['β₀ − β₁ + β₂', `${b0} − ${b1} + ${b2} = ${minus(b0 - b1 + b2)}`],
            ['最长的 H₁ 条', main ? interval(main) : '无'],
            ['瓶颈距离 ≤ 2δ', format(moved) + ' ≤ ' + format(2 * shift)],
          ]}
        />
        <p className="small-note">
          {message}δ 是噪声造成的最大位移，瓶颈距离比较加噪前后的 H₁。
        </p>
      </div>
    </Frame>
  )
}

import { useMemo, useRef, type KeyboardEvent, type PointerEvent } from 'react'
import { useCanvas } from '../lib/canvas'
import {
  closest,
  critical,
  curvature,
  edges,
  exactChern,
  gap,
  lattice,
  origin,
  qwz,
  spread,
  windings,
  type Lattice,
} from '../lib/chern'
import { arrow, dot, label, line, type Pt } from '../lib/plot'
import {
  clamp,
  colors as C,
  format,
  Frame,
  Range,
  Reading,
  SelectGroup,
  Stage,
  Toggle,
  useSettings,
} from './tools'

const pi = Math.PI
const signed = (n: number, d = 2) => format(n, d).replace('-', '−')
const fixed = (n: number) => n.toFixed(3).replace('-', '−')
const integer = (n: number | null) => (n === null ? '未定义' : String(n).replace('-', '−'))
const positive = [33, 85, 215],
  negative = [216, 73, 29]

// Square-root shading keeps the weak background visible next to a sharp peak.
function shade(value: number, scale: number) {
  const t = Math.sqrt(Math.min(1, Math.abs(value) / scale))
  const ink = value > 0 ? positive : negative
  return 'rgb(' + ink.map((c) => Math.round(253 + (c - 253) * t)).join(',') + ')'
}

const samples = Array.from({ length: 23 }, (_, i) => -2.75 + i / 4).filter((m) => !critical.includes(m))
const sweeps = new Map<number, [number, number][]>()
function sweep(n: number) {
  let found = sweeps.get(n)
  if (!found) sweeps.set(n, (found = samples.map((m) => [m, lattice(m, n).chern!])))
  return found
}

function layout(w: number, h: number) {
  const small = w < 420
  const left = small ? 30 : 48,
    top = small ? 24 : 36,
    bottom = small ? 25 : 46,
    between = small ? 30 : 58,
    right = small ? 9 : 20
  const room = w - left - between - right
  const side = Math.min(h - top - bottom, room * (small ? 0.62 : 0.64))
  const width = Math.min(room - side, 330)
  const x = left + (room - side - width) / 2,
    y = top + (h - top - bottom - side) / 2
  return { small, side, x, y, chart: { x: x + side + between, width } }
}

function draw(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  m: number,
  data: Lattice,
  links: boolean,
  ci: number,
  cj: number,
) {
  const { small, side, x, y, chart } = layout(w, h)
  const { n } = data
  const size = small ? 11 : 13
  const text = (px: number, py: number, str: string, ink: string = C.muted, big = 0) =>
    label(ctx, { x: px, y: py }, str, ink, size + big, '#f9fbff', false)
  const at = (i: number, j: number) => ({ x: x + (side * i) / n, y: y + side - (side * j) / n })
  const field = links ? data.ax : data.flux
  const scale = links ? pi : data.largest || 1

  for (let j = 0; j < n; j++)
    for (let i = 0; i < n; i++) {
      const v = field[i + n * j],
        p = at(i, j + 1),
        q = at(i + 1, j)
      if (Number.isNaN(v)) {
        ctx.fillStyle = '#dfe5f0'
        ctx.fillRect(p.x, p.y, q.x - p.x, q.y - p.y)
        line(ctx, [at(i, j), at(i + 1, j + 1)], C.muted, 1)
      } else {
        // Half a pixel of overlap hides the seams between neighbours.
        ctx.fillStyle = shade(v, scale)
        ctx.fillRect(p.x, p.y, q.x - p.x + 0.5, q.y - p.y + 0.5)
      }
    }
  ctx.strokeStyle = '#8fa3c4'
  ctx.lineWidth = 1
  ctx.strokeRect(x, y, side, side)

  ctx.textAlign = 'center'
  const names = ['−π/2', '0', 'π/2', 'π', '3π/2']
  names.forEach((name, i) => {
    if (small && i % 2 === 0) return
    const s = (side * i) / 4
    line(ctx, [at((n * i) / 4, 0), { x: x + s, y: y + side + 4 }], C.muted)
    line(ctx, [at(0, (n * i) / 4), { x: x - 4, y: y + side - s }], C.muted)
    text(x + s, y + side + (small ? 16 : 19), name)
    ctx.textAlign = 'right'
    text(x - 7, y + side - s + 4, name)
    ctx.textAlign = 'center'
  })
  text(x + side / 2, y + side + (small ? 17 : 38), 'kx', C.ink)
  text(x - (small ? 15 : 26), y + side * 0.375 + 4, 'ky', C.ink)
  text(x + side / 2, y - (small ? 8 : 12), links ? '水平链相位' : '每格通量 F', C.ink)

  for (const [kx, ky] of closest(m)) {
    const p = at(((kx - origin) * n) / (2 * pi), ((ky - origin) * n) / (2 * pi))
    ctx.beginPath()
    ctx.arc(p.x, p.y, small ? 5 : 7, 0, 2 * pi)
    ctx.strokeStyle = '#fff'
    ctx.lineWidth = 5
    ctx.stroke()
    ctx.strokeStyle = C.green
    ctx.lineWidth = 2.2
    ctx.stroke()
  }

  const corners: Pt[] = [at(ci, cj), at(ci + 1, cj), at(ci + 1, cj + 1), at(ci, cj + 1)]
  line(ctx, corners, '#ffffff', 4, undefined, true)
  line(ctx, corners, C.ink, 1.8, undefined, true)
  if (side / n >= 22) corners.forEach((p, i) => arrow(ctx, p, corners[(i + 1) % 4], C.ink, 1.8, 6))

  // Right: the integer above, the gap below, sharing the m axis.
  const { x: cx, width } = chart
  const px = (v: number) => cx + (width * (v + 3)) / 6
  const upper = { top: y + 8, bottom: y + side * 0.46 },
    lower = { top: y + side * 0.63, bottom: y + side }
  const cy = (c: number) => (upper.top + upper.bottom) / 2 - ((upper.bottom - upper.top) * c) / 2.6
  const gy = (e: number) => lower.bottom - ((lower.bottom - lower.top) * e) / 2.2
  const row = (yy: number, name: string, ink: string = C.line) => {
    line(
      ctx,
      [
        { x: cx, y: yy },
        { x: cx + width, y: yy },
      ],
      ink,
    )
    ctx.textAlign = 'right'
    text(cx - 6, yy + 4, name)
    ctx.textAlign = 'center'
  }
  ;[1, 0, -1].forEach((c) => row(cy(c), integer(c)))
  ;[0, 1, 2].forEach((e) => row(gy(e), String(e), e ? C.line : C.muted))
  for (const v of critical) {
    for (const { top, bottom } of [upper, lower])
      line(
        ctx,
        [
          { x: px(v), y: top },
          { x: px(v), y: bottom },
        ],
        C.line,
      )
    text(px(v), lower.bottom + (small ? 16 : 19), integer(v))
  }
  const closed = data.chern === null
  text(cx + width / 2, y - (small ? 8 : 12), closed ? 'C 未定义' : '陈数 C(m)', closed ? C.orange : C.ink)
  text(cx + width / 2, lower.top - (small ? 6 : 9), '能隙', C.ink)
  if (!small) text(cx + width / 2, y + side + 38, 'm', C.ink)

  const steps: [number, number, number][] = [
    [-3, -2, 0],
    [-2, 0, 1],
    [0, 2, -1],
    [2, 3, 0],
  ]
  for (const [a, b, c] of steps)
    line(
      ctx,
      [
        { x: px(a), y: cy(c) },
        { x: px(b), y: cy(c) },
      ],
      C.violet,
      2.6,
    )
  for (const [v, c] of sweep(n)) dot(ctx, { x: px(v), y: cy(c) }, small ? 1.8 : 2.6, C.violet)
  for (const [a, b, c] of steps)
    for (const v of [a, b])
      if (critical.includes(v)) dot(ctx, { x: px(v), y: cy(c) }, small ? 2.6 : 3.6, '#fff', C.violet, 1.5)
  line(
    ctx,
    [-3, -2, -1, 0, 1, 2, 3].map((v) => ({ x: px(v), y: gy(gap(v)) })),
    C.green,
    2.2,
  )
  ctx.setLineDash([3, 4])
  for (const { top, bottom } of [upper, lower])
    line(
      ctx,
      [
        { x: px(m), y: top },
        { x: px(m), y: bottom },
      ],
      C.ink,
      1.4,
    )
  ctx.setLineDash([])
  dot(ctx, { x: px(m), y: gy(gap(m)) }, small ? 3.5 : 5, C.green, 'white', 2)
  if (data.chern !== null) dot(ctx, { x: px(m), y: cy(data.chern) }, small ? 4 : 6, C.violet, 'white', 2)
}

const places = (m: number) =>
  closest(m)
    .map(([a, b]) => `(${a ? 'π' : '0'}, ${b ? 'π' : '0'})`)
    .join('、')

export default function Chern() {
  const [s, set] = useSettings({
    m: [-1.5, -3, 3, 0.05],
    n: ['24', '12', '48'],
    view: ['flux', 'link'],
    phase: false,
    seed: [1, 1, 999, 1],
    u: [25, 0, 99, 1],
    v: [25, 0, 99, 1],
  })
  const { m, phase } = s
  const n = Number(s.n),
    links = s.view === 'link'
  const base = useMemo(() => lattice(m, n), [m, n])
  const data = useMemo(() => (phase ? lattice(m, n, s.seed) : base), [base, m, n, phase, s.seed])
  const ci = Math.floor((s.u / 100) * n),
    cj = Math.floor((s.v / 100) * n)
  const e = gap(m),
    c = data.chern,
    exact = exactChern(m)
  const drift = spread(data.flux, base.flux)
  const moved = spread(data.ax, base.ax, true)
  const turns = useMemo(() => windings(data), [data])
  const sides = edges(data, ci, cj)
  const cell = data.flux[ci + n * cj]
  const raw = sides.reduce((sum, a) => sum + a, 0)

  const canvas = useCanvas((ctx, w, h) => draw(ctx, w, h, m, data, links, ci, cj))
  const drag = useRef<number | null>(null)
  const slide = (event: PointerEvent<HTMLCanvasElement>) => {
    const box = event.currentTarget.getBoundingClientRect()
    const { chart } = layout(box.width, box.height)
    const v = -3 + (6 * (event.clientX - box.left - chart.x)) / chart.width
    set({ m: Number((Math.round(clamp(v, -3, 3) * 20) / 20).toFixed(2)) + 0 })
  }
  const down = (event: PointerEvent<HTMLCanvasElement>) => {
    if (!event.isPrimary || event.button !== 0) return
    const box = event.currentTarget.getBoundingClientRect()
    const { x, y, side, chart } = layout(box.width, box.height)
    const px = event.clientX - box.left,
      py = event.clientY - box.top
    if (px >= chart.x - 12) {
      drag.current = event.pointerId
      event.currentTarget.setPointerCapture(event.pointerId)
      return slide(event)
    }
    const i = Math.floor((n * (px - x)) / side),
      j = Math.floor((n * (y + side - py)) / side)
    if (i < 0 || j < 0 || i >= n || j >= n) return
    set({ u: Math.round((100 * (i + 0.5)) / n), v: Math.round((100 * (j + 0.5)) / n) })
  }

  const step = (event: KeyboardEvent<HTMLCanvasElement>) => {
    const moves: Record<string, [number, number]> = {
      ArrowLeft: [-1, 0],
      ArrowRight: [1, 0],
      ArrowUp: [0, 1],
      ArrowDown: [0, -1],
    }
    const move = moves[event.key]
    if (!move) return
    event.preventDefault()
    const place = (c: number, d: number) => Math.round((100 * (((c + d + n) % n) + 0.5)) / n)
    set({ u: place(ci, move[0]), v: place(cj, move[1]) })
  }

  const mass = 'm = ' + signed(m)
  const details =
    `${mass}，${n} × ${n} 网格，` +
    (c === null ? '能隙关闭，陈数未定义' : `陈数 C = ${integer(c)}，能隙 ${signed(e)}`) +
    (phase ? '，已随机改相位' : '')
  const whole = c === 1 ? '2π' : '−2π'
  let message: string
  if (c === null)
    message = `${mass} 时上下两条能带在 ${places(m)} 相碰。那里选不出唯一的下能带态，斜线格的通量没有定义，陈数也就没有定义。把 m 移开一格，两侧得到 ${integer(exactChern(m - 0.05))} 和 ${integer(exactChern(m + 0.05))}。`
  else if (phase)
    message = `每个格点的态都乘了随机相位，水平链相位最多改了 ${signed(moved)} rad，单格通量最多只差 ${drift.toExponential(1).replace('-', '−')} rad。四边之和需要扣除 2π 的格子有 ${turns.cells} 个，带符号相加仍是 ${integer(turns.net)}。`
  else if (links)
    message =
      c === 0
        ? '这组参考相位在整个环面上光滑，相邻格点的链相位都很小。陈数为零时才有这样的选法。'
        : `参考相位在 ${m < 0 ? '(0, 0)' : '(π, π)'} 处撕开，周围的链相位急剧变化。陈数不为零，换任何相位选法都不能让撕裂处全部消失。`
  else if (e < 0.32)
    message = `能隙只剩 ${signed(e)}，曲率挤在 ${places(m)} 周围。通量之和仍${c ? '是 ' + whole : '为零'}，能隙真正关闭时才会改变。`
  else if (c === 0)
    message = '蓝色与橙色的通量恰好抵消，总和为零。陈数为零并不要求曲率处处为零。'
  else
    message = `曲率的绝对值在 ${places(m)} 最大，全部格子相加恰好是 ${whole}。换一种网格，单格通量会变，总和不变。`

  const angle = (k: number, i: number) => signed((origin + (2 * pi * (i + 0.5)) / k) / pi)
  const loop = Number.isNaN(cell)
    ? '选中的小格含有未定义的态，四边链相位无法求和。'
    : `选中格中心在 (${angle(n, ci)}π, ${angle(n, cj)}π)。逆时针四边依次为 ${sides.map(fixed).join('、')}，相加得 ${fixed(raw)}` +
      (Math.abs(raw - cell) > 1 ? `，扣除 2π 的整数倍后为 ${fixed(cell)}。` : '。')

  return (
    <Frame
      state={s}
      details={details}
      explain={details + '。' + message}
      math="F_{\square}=-\arg\!\big(U_xU_y\bar U_x\bar U_y\big),\quad C=\frac1{2\pi}\sum_{\square}F_{\square}"
      table={() => ({
        columns: ['kx', 'ky', 'dx', 'dy', 'dz', 'gap', 'link_x', 'link_y', 'flux', 'curvature_at_vertex'],
        rows: Array.from(data.flux, (f, k) => {
          const kx = origin + (2 * pi * (k % n)) / n,
            ky = origin + (2 * pi * Math.floor(k / n)) / n
          const d = qwz(m, kx, ky)
          return [kx, ky, ...d, 2 * Math.hypot(...d), data.ax[k], data.ay[k], f, curvature(m, kx, ky)]
        }),
      })}
      note={
        <>
          <strong>从链相位到整数</strong>
          {'　'}
          模型是 H(k) = sin kx σx + sin ky σy + (m + cos kx + cos ky) σz，取下能带。布里渊区的对边相接，窗口从
          −π/2 画起，使四个高对称点都落在图内。相邻格点的态作内积 U = ⟨u(k)|u(k+δ)⟩/|…|，链相位是
          −arg U。沿小格逆时针相加并归到 (−π, π]，得到该格通量。约定 A = i⟨u|du⟩、F = dA，以
          dkx ∧ dky 为正向。Fukui 等人的原文用 ⟨u|du⟩ 除以 2πi，符号相反。热图按绝对值的平方根加深，最深处是当前最大值，链相位图则固定为
          π。右侧横线是理论值，小圆点由当前网格算出。这个方法要求单格通量的绝对值小于
          π，网格太粗时整数可能出错，滑块上的每个参数都已核对。能隙关闭处没有数值，CSV 中写作 NaN。
        </>
      }
    >
      <Stage
        hint="点按热图或用方向键选一个小格，横向拖动右图改变 m。绿圈是能隙最小处。"
        legend={[
          [links ? '正链相位' : '正通量', C.blue],
          [links ? '负链相位' : '负通量', C.orange],
          ['能隙', C.green],
          ['陈数', C.violet],
        ]}
      >
        <canvas
          ref={canvas}
          className="move-plot"
          role="img"
          aria-label={'布里渊区贝里通量热图，以及陈数和能隙随 m 的变化。' + details}
          tabIndex={0}
          onKeyDown={step}
          onPointerDown={down}
          onPointerMove={(event) => {
            if (drag.current === event.pointerId) slide(event)
          }}
          onLostPointerCapture={() => (drag.current = null)}
        />
      </Stage>
      <div className="panel">
        <SelectGroup
          label="质量参数预设"
          value={String(m)}
          items={['-2.5', '-1.5', '0', '1.5', '2'].map((k) => [k, k.replace('-', '−')] as const)}
          change={(k) => set({ m: Number(k) })}
        />
        <Range
          label="质量参数 m"
          value={m}
          min={-3}
          max={3}
          step={0.05}
          display={signed(m)}
          change={(v) => set({ m: v })}
        />
        <div className="paired">
          <SelectGroup
            label="网格边长 N"
            value={s.n}
            items={[
              ['12', '12'],
              ['24', '24'],
              ['48', '48'],
            ]}
            change={(k) => set({ n: k })}
          />
          <SelectGroup
            label="热图内容"
            value={s.view}
            items={[
              ['flux', '通量'],
              ['link', '链相位'],
            ]}
            change={(view) => set({ view })}
          />
        </div>
        <Toggle label="给每个格点的态乘随机相位" active={phase} change={(phase) => set({ phase })} />
        <div className="quick">
          <button onClick={() => set({ phase: true, seed: phase ? (s.seed % 999) + 1 : s.seed })}>
            {phase ? '再换一组相位' : '随机改相位'}
          </button>
          <button
            onClick={() => {
              const [kx, ky] = closest(m)[0]
              const index = (k: number) => Math.round(((k - origin) * 100) / (2 * pi))
              set({ u: index(kx), v: index(ky) })
            }}
          >
            选能隙最小处的格
          </button>
        </div>
        <Reading
          items={[
            ['陈数 C', integer(c)],
            ['通量总和 / 2π', data.total === null ? '未定义' : signed(data.total, 6)],
            ['理论值', integer(exact)],
            ['能隙 2 min|d|', c === null ? '0，已关闭' : signed(e)],
            ['选中格通量', Number.isNaN(cell) ? '未定义' : signed(cell, 4) + ' rad'],
            ['改相位后通量最大差', phase ? drift.toExponential(1).replace('-', '−') : '尚未改动'],
          ]}
        />
        <p className="small-note" role="status">
          {message}
        </p>
        <p className="small-note">{loop}</p>
      </div>
    </Frame>
  )
}

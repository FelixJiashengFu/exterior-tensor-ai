import { useRef, type PointerEvent } from 'react'
import { useCanvas, useOrbit } from '../lib/canvas'
import { curvatures, height, normalCurvature } from '../lib/curvature'
import { v3, type Vec3 } from '../lib/math3d'
import { arrow, curve, dot, label, line, projection } from '../lib/plot'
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

type Context = CanvasRenderingContext2D
type Point = (x: number, y: number, z: number) => Vec3
const presets = [
  ['碗面', 1, 1],
  ['马鞍面', 1, -1],
  ['柱面', 1, 0],
  ['平面', 0, 0],
] as const
const deg = (v: number) => (Number.isInteger(v) ? v : format(v, 2)) + '°'

// A disk gives all normal sections the same projected-domain radius.
function drawMesh(ctx: Context, at: Point, k1: number, k2: number) {
  const rings = 15,
    sectors = 56
  const faces = []
  for (let j = 0; j < sectors; j++) {
    const sample = (i: number, j: number) => {
      const t = (2 * Math.PI * j) / sectors
      const x = (i / rings) * Math.cos(t),
        y = (i / rings) * Math.sin(t)
      return at(x, y, height(k1, k2, x, y))
    }
    for (let i = 0; i < rings; i++) {
      const points = [sample(i, j), sample(i + 1, j), sample(i + 1, j + 1), sample(i, j + 1)]
      const depth = points.reduce((z, p) => z + p.z, 0) / 4
      const t = (2 * Math.PI * (j + 0.5)) / sectors,
        r = (i + 0.5) / rings
      const dx = k1 * r * Math.cos(t),
        dy = k2 * r * Math.sin(t)
      const light = (0.42 * dx + 0.63 * dy + 0.65) / Math.hypot(dx, dy, 1)
      faces.push({ points, depth, light })
    }
  }
  ctx.lineJoin = 'round'
  for (const { points, light } of faces.sort((a, b) => a.depth - b.depth)) {
    const fill = 'hsl(218 86% ' + (76 + 20 * light) + '%)'
    line(ctx, points, fill, 1, fill, true)
    line(ctx, points, '#2456bf66', 0.6, undefined, true)
  }
}

function drawSection(
  ctx: Context,
  w: number,
  h: number,
  yaw: number,
  pitch: number,
  k1: number,
  k2: number,
  angle: number,
  roots: number[] | null,
) {
  // Match the shared camera convention: mathematical +z is up, +y is into the screen.
  const project = projection(0, 0, 1, yaw, pitch)
  const vertical = [0, -0.95 * Math.cos(pitch)]
  for (let i = 0; i < 64; i++) {
    const x = Math.cos((i * Math.PI) / 32),
      y = Math.sin((i * Math.PI) / 32)
    vertical.push(project(v3(x, height(k1, k2, x, y), -y)).y)
  }
  // Fit once per surface and view, keeping the camera fixed as the section turns.
  const limit = 1.13 * Math.abs(Math.sin(pitch))
  const top = Math.min(...vertical, -limit) - 0.12,
    bottom = Math.max(...vertical, limit) + 0.12
  const scale = Math.min((w - 36) / 2.28, (h - 25) / (bottom - top))
  const camera = projection(w / 2, h / 2 - (scale * (top + bottom)) / 2, scale, yaw, pitch)
  const at: Point = (x, y, z) => camera(v3(x, z, -y))
  const onPlane = (t: number, s: number, z: number) => at(s * Math.cos(rad(t)), s * Math.sin(rad(t)), z)

  drawMesh(ctx, at, k1, k2)
  const origin = at(0, 0, 0),
    n = at(0, 0, 0.95)
  const k = normalCurvature(k1, k2, angle)
  const low = Math.min(0, k / 2) - 0.12,
    high = Math.max(0, k / 2) + 0.12
  const plane = [
    onPlane(angle, -1, low),
    onPlane(angle, 1, low),
    onPlane(angle, 1, high),
    onPlane(angle, -1, high),
  ]
  line(ctx, plane, '#cc561f99', 1, '#ffae532e', true)
  ctx.setLineDash([5, 4])
  for (const t of roots ?? []) {
    line(ctx, [onPlane(t, -1, 0), onPlane(t, 1, 0)], C.violet, 2)
  }
  for (const t of [0, 90]) {
    const end = onPlane(t, 1.13, 0)
    arrow(ctx, origin, end, C.ink, 1.3, 8)
    if (Math.hypot(end.x - origin.x, end.y - origin.y) > 22 && Math.hypot(end.x - n.x, end.y - n.y) > 18) {
      label(ctx, { x: end.x - 4, y: end.y + (end.y > origin.y ? 15 : -5) }, t ? 'y' : 'x', C.ink, 16)
    }
  }
  ctx.setLineDash([])
  arrow(ctx, origin, n, C.green, 2.5, 10)
  if (origin.y - n.y > 18) label(ctx, { x: n.x + 6, y: n.y + 5 }, 'n', C.green, 17)
  const section = curve(80, (u) => {
    const s = 2 * u - 1
    return onPlane(angle, s, (k * s * s) / 2)
  })
  line(ctx, section, '#fff', 6)
  line(ctx, section, C.orange, 3.4)
  dot(ctx, origin, 4.5, C.ink, '#fff')
}

const chartTop = (h: number) => h - clamp(h * 0.26, 80, 132)
const left = 35,
  right = 27
function drawChart(
  ctx: Context,
  w: number,
  h: number,
  k1: number,
  k2: number,
  angle: number,
  roots: number[] | null,
) {
  const top = chartTop(h)
  const y0 = (top + h - 2) / 2
  const point = (a: number, k: number) => ({
    x: left + ((w - left - right) * a) / 180,
    y: y0 - ((h - top - 48) * k) / 3,
  })
  const at = (a: number) => point(a, normalCurvature(k1, k2, a))
  ctx.fillStyle = '#f4f8ff'
  ctx.fillRect(0, top, w, h - top)
  line(
    ctx,
    [
      { x: 0, y: top },
      { x: w, y: top },
    ],
    C.line,
  )
  ctx.textAlign = 'center'
  label(
    ctx,
    { x: w / 2, y: top + 16 },
    'θ = ' + deg(angle) + '     kₙ = ' + format(normalCurvature(k1, k2, angle)),
    C.ink,
    13,
    '#f4f8ff',
    false,
  )
  for (const a of [0, 45, 90, 135, 180]) {
    line(ctx, [point(a, -1.5), point(a, 1.5)], C.line)
    label(ctx, { x: point(a, 0).x, y: h - 5 }, deg(a), C.muted, 12, '#f4f8ff', false)
  }
  for (const tick of [-1.5, 0, 1.5]) {
    label(ctx, { x: left - 17, y: point(0, tick).y + 4 }, String(tick), C.muted, 12, '#f4f8ff', false)
  }
  line(ctx, [point(0, 0), point(180, 0)], '#8b9fbe')
  line(
    ctx,
    curve(180, (t) => at(180 * t)),
    C.orange,
    2.4,
  )
  for (const root of roots ?? []) dot(ctx, point(root, 0), 4, C.violet, 'white')
  line(ctx, [point(angle, -1.5), point(angle, 1.5)], C.ink, 1)
  dot(ctx, at(angle), 5, C.orange, 'white', 2)
}

export default function Curvature() {
  const [s, set] = useSettings({ k1: [1, -1.5, 1.5, 0.1], k2: [-1, -1.5, 1.5, 0.1], angle: [30, 0, 180] })
  const { k1, k2, angle } = s
  const { K, H, roots } = curvatures(k1, k2)
  const k = normalCurvature(k1, k2, angle)
  const { view, controls } = useOrbit(0.32, 0.58)
  const canvas = useCanvas((ctx, w, h) => {
    drawSection(ctx, w, chartTop(h), view.yaw, view.pitch, k1, k2, angle, roots)
    drawChart(ctx, w, h, k1, k2, angle, roots)
  })
  const drag = useRef<number | null>(null)
  function pick(e: PointerEvent<HTMLCanvasElement>) {
    const rect = e.currentTarget.getBoundingClientRect()
    const x = clamp((e.clientX - rect.left - left) / (rect.width - left - right), 0, 1)
    const snap = roots?.find((a) => Math.abs(x - a / 180) * (rect.width - left - right) <= 6)
    set({ angle: snap ?? Math.round(x * 180) })
  }
  const insight = !roots
    ? '两个主曲率都为零，所有方向的法曲率都是零。'
    : K > 0
      ? k1 === k2
        ? '两个主曲率相同。转动截面，法曲率也保持不变。'
        : '两个主曲率同号。无论怎样转动，截线都向同一侧弯。'
      : k === 0
        ? '找到了渐近方向！这张二次曲面沿该方向的截线恰好是直线。'
        : K < 0
          ? '两个主曲率异号。试着拖到紫点，观察截线怎样从上弯变为下弯。'
          : '一个主曲率为零。沿柱面的母线切开，会看到一条直线。'
  const details = `θ = ${deg(angle)}，k₁ = ${k1}，k₂ = ${k2}，kₙ = ${format(k)}，K = ${format(K, 2)}，H = ${format(H, 2)}`
  return (
    <Frame
      state={{ ...s, ...view }}
      details={details}
      explain={
        '从 +x 朝 +y 转 ' +
        deg(angle) +
        '，以 cos²θ 和 sin²θ 为权重加权两个主曲率，得到法曲率 ' +
        format(k) +
        '。' +
        insight
      }
      table={() => ({
        columns: ['angle_deg', 'k1', 'k2', 'normal_curvature', 'K', 'H'],
        rows: [...new Set([angle, ...Array.from({ length: 181 }, (_, i) => i), ...(roots ?? [])])]
          .sort((a, b) => a - b)
          .map((t) => [t, k1, k2, normalCurvature(k1, k2, t), K, H]),
      })}
      math="k_n(\theta)=k_1\cos^2\theta+k_2\sin^2\theta"
      note={
        <>
          <strong>在原点切开二次曲面</strong>　取 z = (k₁x² + k₂y²)/2，法向朝上。角度 θ 从 +x 朝 +y 量起。
          法向和切向张成的平面截出橙色曲线。沿切向走水平距离 s，截线高度为 kₙs²/2。
          所有曲率都在原点解析计算，网格仅用于绘图。
        </>
      }
    >
      <Stage
        hint="拖动曲面或用方向键旋转视角。拖动下方曲线选择截面方向。"
        legend={[
          ['法截线', C.orange],
          ['法向 n', C.green],
          ...(roots?.length ? [['渐近方向', C.violet] as [string, string]] : []),
        ]}
      >
        <canvas
          ref={canvas}
          {...controls}
          aria-label={'可旋转的二次曲面及法曲率曲线。' + details}
          onPointerDown={(e) => {
            if (!e.isPrimary || e.button !== 0) return
            const rect = e.currentTarget.getBoundingClientRect()
            if (e.clientY - rect.top < chartTop(rect.height)) return controls.onPointerDown(e)
            drag.current = e.pointerId
            e.currentTarget.setPointerCapture(e.pointerId)
            pick(e)
          }}
          onPointerMove={(e) => (drag.current === e.pointerId ? pick(e) : controls.onPointerMove(e))}
          onLostPointerCapture={() => {
            drag.current = null
            controls.onLostPointerCapture()
          }}
        />
      </Stage>
      <div className="panel">
        <SelectGroup
          label="曲面预设"
          value={presets.find(([, x, y]) => x === k1 && y === k2)?.[0] ?? ''}
          items={presets.map(([key]) => [key, key] as const)}
          change={(key) => {
            const preset = presets.find(([name]) => name === key)
            if (preset) set({ k1: preset[1], k2: preset[2] })
          }}
        />
        <div className="paired">
          <Range label="主曲率 k₁" min={-1.5} max={1.5} step={0.1} value={k1} change={(k1) => set({ k1 })} />
          <Range label="主曲率 k₂" min={-1.5} max={1.5} step={0.1} value={k2} change={(k2) => set({ k2 })} />
        </div>
        <Range
          label="截面方向 θ"
          min={0}
          max={180}
          value={angle}
          display={deg(angle)}
          change={(angle) => set({ angle })}
        />
        <div className="quick">
          <button onClick={() => set({ angle: 0 })}>x 轴</button>
          <button onClick={() => set({ angle: 90 })}>y 轴</button>
          {roots
            ?.filter((a) => a !== 0 && a !== 90)
            .map((a) => (
              <button key={a} onClick={() => set({ angle: a })}>
                渐近{deg(a)}
              </button>
            ))}
        </div>
        <Reading
          items={[
            ['法曲率 kₙ', format(k)],
            ['高斯曲率 K = k₁k₂', format(K, 2)],
            ['平均曲率 H = (k₁+k₂)/2', format(H, 2)],
            ['渐近方向', !roots ? '所有方向' : roots.map(deg).join('、') || '无'],
          ]}
        />
        <p className="small-note" role="status">
          {insight}
        </p>
      </div>
    </Frame>
  )
}

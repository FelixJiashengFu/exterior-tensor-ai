import { useMemo, useRef, type PointerEvent } from 'react'
import { useCanvas, useOrbit } from '../lib/canvas'
import { gaussBonnet, type GaussMesh } from '../lib/gauss'
import { vCross, vNormalize, vSub } from '../lib/math3d'
import { dot, label, line, projection, type Pt } from '../lib/plot'
import { Frame, Range, Reading, SelectGroup, Stage, colors as C, format, useSettings } from './tools'

const tau = 2 * Math.PI
const degrees = (a: number) => format((360 * a) / tau, 2) + '°'
const signColor = (d: number) => (Math.abs(d) < 1e-12 ? C.muted : d > 0 ? C.blue : C.orange)

function drawMesh(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  mesh: GaussMesh,
  selected: number,
  view: { yaw: number; pitch: number },
) {
  const projected = mesh.vertices.map(projection(0, 0, 1, view.yaw, view.pitch))
  const width = Math.max(...projected.map((p) => Math.abs(p.x)))
  const height = Math.max(...projected.map((p) => Math.abs(p.y)))
  const scale = Math.min((w - 28) / (2 * width), (h - 26) / (2 * height))
  const points = projected.map(({ x, y }) => ({ x: w / 2 + scale * x, y: h / 2 + scale * y }))
  const faces = mesh.faces
    .map((indices) => {
      const [a, b, c] = indices.map((i) => projected[i])
      // Screen y points down, so the visible side has negative signed area.
      const normal = vNormalize(vCross(vSub(b, a), vSub(c, a)))
      return { indices, normal, depth: a.z + b.z + c.z }
    })
    .filter(({ normal }) => normal.z < -1e-9)
    .sort((a, b) => a.depth - b.depth)

  ctx.lineJoin = 'round'
  for (const { indices, normal } of faces) {
    const shape = indices.map((i) => points[i])
    const d = indices.reduce((sum, index) => sum + mesh.deficits[index], 0)
    const focus = indices.includes(selected)
    const light = 65 + 23 * (-0.8 * normal.z - 0.45 * normal.y - 0.35 * normal.x)
    const fill = 'hsl(' + (focus ? 165 : d > 0 ? 219 : 19) + ' 90% ' + light + '%)'
    line(ctx, shape, fill, 1.1, fill, true)
    line(ctx, shape, focus ? C.green : signColor(d) + 'a0', focus ? 1.65 : 0.85, undefined, true)
  }
  // Resolve an occluded face the same way as the painter, then snap to a corner.
  function pick(p: Pt) {
    const side = (a: Pt, b: Pt) => (b.x - a.x) * (p.y - a.y) - (b.y - a.y) * (p.x - a.x)
    for (let i = faces.length - 1; i >= 0; i--) {
      const { indices } = faces[i]
      const [a, b, c] = indices.map((j) => points[j])
      const areas = [side(b, c), side(c, a), side(a, b)]
      if (Math.max(...areas) <= 1e-6) return indices[areas.indexOf(Math.min(...areas))]
    }
  }
  const point = points[selected]
  const hidden = pick(point) !== selected
  if (hidden) ctx.setLineDash([3, 3])
  dot(ctx, point, 8, '#ffffffa0', C.green, 2)
  ctx.setLineDash([])
  if (!hidden) dot(ctx, point, 5, C.green, 'white')
  return { pick, hidden }
}

// Keep every face angle, but give the sectors a common radius to make the seam legible.
function drawFan(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  wide: boolean,
  vertex: number,
  angles: number[],
  d: number,
  hidden: boolean,
) {
  const r = Math.min(wide ? Math.min(w * 0.36, h * 0.27) : h * 0.38, 95)
  const x = wide ? w / 2 : (w - 244) / 2 + 44,
    y = wide ? h / 2 - 14 : h / 2
  const color = signColor(d)
  const start = -Math.PI / 2
  let cursor = start
  const sector = (a: number, b: number, fill: string, stroke: string) => {
    ctx.beginPath()
    ctx.moveTo(x, y)
    ctx.arc(x, y, r, a, b)
    ctx.closePath()
    ctx.fillStyle = fill
    ctx.fill()
    ctx.strokeStyle = stroke
    ctx.lineWidth = 1
    ctx.stroke()
  }
  angles.forEach((angle, i) => {
    sector(cursor, cursor + angle, i % 2 ? '#d5ebe9' : '#a1dcd1', C.green)
    cursor += angle
  })
  if (Math.abs(d) > 1e-12) {
    const a = Math.min(cursor, start + tau),
      b = Math.max(cursor, start + tau)
    sector(a, b, color + '80', color)
    ctx.beginPath()
    ctx.arc(x, y, r + 4, a, b)
    ctx.strokeStyle = color
    ctx.lineWidth = 4
    ctx.stroke()
  }
  dot(ctx, { x, y }, 3, C.green)
  ctx.textAlign = wide ? 'center' : 'left'
  const tx = wide ? x : x + r + 18
  const text = (s: string, offset: number, c: string, size: number) =>
    label(ctx, { x: tx, y: y + offset }, s, c, size, '#f9fbff', false)
  text(
    (hidden ? '背面 ' : '顶点 ') + vertex + ' · ' + angles.length + ' 个角',
    wide ? -r - 24 : -16,
    C.muted,
    13,
  )
  text('角和 ' + degrees(tau - d), wide ? r + 32 : 5, C.ink, wide ? 16 : 14)
  text(
    Math.abs(d) < 1e-12 ? '恰好一圈' : (d > 0 ? '缺口 ' : '重叠 ') + degrees(Math.abs(d)),
    wide ? r + 59 : 26,
    color,
    wide ? 18 : 15,
  )
}

export default function Gauss() {
  const [s, set] = useSettings({ surface: ['torus', 'sphere'], n: [8, 4, 20, 4], vertex: [0, 0, 800, 1] })
  const { n, surface } = s
  const torus = surface === 'torus'
  const type = torus ? '环面' : '球面'
  const mesh = useMemo(() => gaussBonnet(surface, n), [surface, n])
  const { vertices, faces, edgeCount, deficits, total, chi, corners } = mesh
  const inner = n * n + n + 1,
    latitude45 = (n / 4 - 1) * 2 * n + 2
  const vertex = s.vertex > 0 && s.vertex <= vertices.length ? s.vertex : torus ? inner : latitude45
  const index = vertex - 1,
    d = deficits[index]
  const counts = vertices.length + ' − ' + edgeCount + ' + ' + faces.length + ' = ' + chi
  const result = format(total, 5) + ' rad'
  const positive = deficits.reduce((sum, a) => sum + Math.max(0, a), 0)
  const negative = deficits.reduce((sum, a) => sum + Math.min(0, a), 0)
  const observation = torus
    ? '试试内圈和外圈。正角亏合计 ' +
      format(positive, 3) +
      ' rad，负角亏合计 ' +
      format(negative, 3) +
      ' rad，恰好抵消。'
    : '球面网格各点的角亏都为正。增加细分后，平均角亏变小，总和仍为 4π。'
  const { controls, view, reset } = useOrbit(1.32, 0.72)
  const hit = useRef<(p: Pt) => number | undefined>(() => undefined)
  const down = useRef<Pt | null>(null)
  const canvas = useCanvas((ctx, w, h) => {
    const wide = w >= 460 && w > h * 1.05
    const mw = wide ? w * 0.68 : w,
      mh = wide ? h : h - Math.min(100, h * 0.34)
    const { pick, hidden } = drawMesh(ctx, mw, mh, mesh, index, view)
    hit.current = pick
    ctx.translate(wide ? mw : 0, wide ? 0 : mh)
    drawFan(ctx, wide ? w - mw : w, wide ? h : h - mh, wide, vertex, corners[index], d, hidden)
  })
  function choose(e: PointerEvent<HTMLCanvasElement>) {
    const p = down.current
    if (!e.isPrimary || !p) return
    down.current = null
    if (Math.hypot(e.clientX - p.x, e.clientY - p.y) > 5) return
    const box = e.currentTarget.getBoundingClientRect()
    const i = hit.current({ x: e.clientX - box.left, y: e.clientY - box.top })
    if (i !== undefined) set({ vertex: i + 1 })
  }
  // Preserve the nearest parameter-grid sample as the resolution changes.
  function refine(next: number) {
    const i = index - (torus ? 0 : 1)
    const j = Math.floor(i / (2 * n)) + (torus ? 0 : 1)
    const row = Math.round((j * next) / n)
    const col = Math.round(((i % (2 * n)) * next) / n) % (2 * next)
    const v = torus
      ? (row % next) * 2 * next + col + 1
      : row === 0
        ? 1
        : row === next
          ? 2 * next * (next - 1) + 2
          : (row - 1) * 2 * next + col + 2
    set({ n: next, vertex: v })
  }
  const presets = torus
    ? ([
        ['内圈', inner],
        ['顶部', (n * n) / 2 + 1],
        ['外圈', 1],
      ] as const)
    : ([
        ['北极', 1],
        ['北纬 45°', latitude45],
        ['赤道', (n / 2 - 1) * 2 * n + 2],
      ] as const)
  return (
    <Frame
      state={{ surface, n, vertex, ...view }}
      details={type + '，顶点 ' + vertex + ' 的角亏 ' + degrees(d) + '，总角亏 ' + result + '，χ = ' + chi}
      explain={
        '把顶点 ' +
        vertex +
        ' 周围的 ' +
        corners[index].length +
        ' 个面角展开，360° 减去 ' +
        degrees(tau - d) +
        '，得到 ' +
        degrees(d) +
        '。' +
        observation +
        ' 由 V − E + F = ' +
        counts +
        '，离散 Gauss–Bonnet 定理给出的总角亏是 ' +
        (chi ? '4π。' : '0。')
      }
      math="\delta_v=2\pi-\sum_{f\ni v}\theta_{fv},\quad\sum_v\delta_v=2\pi\chi"
      note={
        <>
          <strong>从一个顶点到整张网格</strong>
          {'　'}
          把相邻三角形在顶点处的角依次排成扇形。角亏表示集中在该点的曲率积分。所有三角形的内角总和是
          πF，每条边恰好被两个面共用，故 3F = 2E，总角亏就是 2πV − πF =
          2πχ。网格按每个面的三个顶点的平均角亏着色。计算使用平面三角形，浮点舍入会留下极小误差。
        </>
      }
      table={() => ({
        columns: ['vertex', 'x', 'y', 'z', 'face_count', 'angle_sum_rad', 'defect_rad'],
        rows: vertices.map(({ x, y, z }, i) => [
          i + 1,
          x,
          y,
          z,
          corners[i].length,
          tau - deficits[i],
          deficits[i],
        ]),
      })}
    >
      <Stage
        legend={[
          ['正角亏', C.blue],
          ['负角亏', C.orange],
          ['选中邻面', C.green],
        ]}
        hint="点按选顶点，拖动或用方向键旋转。虚线圈表示遮挡。"
      >
        <canvas
          {...controls}
          ref={canvas}
          onPointerDown={(e) => {
            if (e.isPrimary && e.button === 0) down.current = { x: e.clientX, y: e.clientY }
            controls.onPointerDown(e)
          }}
          onPointerUp={choose}
          aria-label={
            type +
            '三角网格。顶点 ' +
            vertex +
            ' 的面角和为 ' +
            degrees(tau - d) +
            '，角亏为 ' +
            degrees(d) +
            '。可用滑杆选择顶点。'
          }
        />
      </Stage>
      <div className="panel">
        <SelectGroup
          label="闭合三角网格"
          value={surface}
          items={[
            ['sphere', '球面'],
            ['torus', '环面'],
          ]}
          change={(surface) => {
            reset()
            set({ surface, vertex: surface === 'torus' ? inner : latitude45 })
          }}
        />
        <Range label="细分数 n" value={n} min={4} max={20} step={4} change={refine} />
        <Range
          label="顶点编号"
          value={vertex}
          min={1}
          max={vertices.length}
          display={vertex + ' / ' + vertices.length}
          change={(vertex) => set({ vertex })}
        />
        <div className="quick">
          {presets.map(([name, v]) => (
            <button
              key={name}
              onClick={() => {
                reset()
                set({ vertex: v })
              }}
            >
              {name}
            </button>
          ))}
        </div>
        <Reading
          items={[
            ['局部角亏 δ', degrees(d)],
            ['V − E + F', counts],
            ['总角亏 Σδ', result],
            ['理论值 2πχ', chi ? '4π rad' : '0 rad'],
          ]}
        />
        <p className="small-note">{observation}</p>
      </div>
    </Frame>
  )
}

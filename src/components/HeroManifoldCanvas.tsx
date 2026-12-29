import { useState } from 'react'
import { ArrowUpRight, Hand, Pause, Play, RotateCcw } from 'lucide-react'
import { useOrbit, usePlayback, useCanvas } from '../lib/canvas'
import { sampleManifold, evalManifoldPoint, vAdd, vScale, type ManifoldId } from '../lib/math3d'
import { axes, arrow, curve, dot, label, line, projection, surfaceMesh } from '../lib/plot'

const options = [
  ['torus', '环面'],
  ['sphere', '球面'],
  ['saddle', '马鞍面'],
] as const
const tau = Math.PI * 2
const orange = '#ec531f'
const blue = '#0b389b'

function coordinates(id: ManifoldId, t: number) {
  return id === 'torus'
    ? [t, 1.2 - 0.82 * Math.sin(2 * t + 0.24)]
    : id === 'sphere'
      ? [t, 1.09 + 0.61 * Math.cos(2 * t)]
      : [1.24 * Math.cos(t), 0.96 * Math.sin(t)]
}
const parameter = (id: ManifoldId, phase: number) =>
  (id === 'torus' ? -0.12 : id === 'sphere' ? 0.98 : 0.82) - phase

function draw(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  id: ManifoldId,
  yaw: number,
  pitch: number,
  phase: number,
) {
  const tube = id === 'torus',
    sphere = id === 'sphere'
  const unit = Math.min(w / 4.35, h / (tube ? 3.12 : 3.72))
  const scale = sphere ? unit : !tube ? unit * 0.89 : unit
  const project = projection(w * 0.495, h * 0.513, scale, yaw, pitch, tube ? -0.285 : -0.15)
  const font = Math.max(13, Math.min(22, unit * 0.155))
  ctx.lineJoin = 'round'
  axes(ctx, project, false, w, h)
  surfaceMesh(ctx, project, id)
  // A curve on M, with its derivative drawn at the marked point.
  const uv = (t: number) => coordinates(id, t)
  const pos = (t: number) => {
    const [u, v] = uv(t)
    return evalManifoldPoint(id, u, v)
  }
  const t = parameter(id, phase)
  const [u, v] = uv(t)
  const s = sampleManifold(id, u, v),
    p = project(s.p)
  const onPlane = (a: number, b: number) => project(vAdd(s.p, vAdd(vScale(s.t1, a), vScale(s.t2, b))))
  // Split the path into front- and back-facing arcs. Dashes carry the obscured path.
  const arcs: { visible: boolean; pts: ReturnType<typeof project>[] }[] = []
  for (let k = 0; k <= 360; k++) {
    const a = (k * tau) / 360
    const [uu, vv] = uv(a)
    const point = pos(a),
      pt = project(point)
    const n = tube
      ? { x: Math.cos(uu) * Math.cos(vv), y: Math.sin(vv), z: Math.sin(uu) * Math.cos(vv) }
      : sphere
        ? point
        : { x: -0.88 * uu, y: 1, z: 0.88 * vv }
    const visible = project(n).z > 0
    const last = arcs.at(-1)
    if (last?.visible !== visible) {
      last?.pts.push(pt)
      arcs.push({ visible, pts: [pt] })
    } else last.pts.push(pt)
  }
  for (const arc of arcs) {
    ctx.setLineDash(arc.visible ? [] : [4, 5])
    if (arc.visible) line(ctx, arc.pts, '#fff9e7', w > 450 ? 4 : 3)
    line(
      ctx,
      arc.pts,
      arc.visible ? orange : 'rgba(190,64,23,.58)',
      arc.visible ? (w > 450 ? 2.6 : 1.85) : 1.3,
    )
  }
  ctx.setLineDash([])
  const a = 0.67,
    b = 0.55
  const patch = [onPlane(-a, -b), onPlane(a, -b), onPlane(a, b), onPlane(-a, b)]
  line(ctx, patch, '#df5a24', 1.35, 'rgba(255,200,147,.61)', true)
  for (let i = -3; i <= 3; i++) {
    line(ctx, [onPlane((i * a) / 4, -b), onPlane((i * a) / 4, b)], 'rgba(202,84,26,.56)', 0.8)
    line(ctx, [onPlane(-a, (i * b) / 4), onPlane(a, (i * b) / 4)], 'rgba(202,84,26,.39)', 0.8)
  }
  const start = pos(t - 0.001),
    end = pos(t + 0.001)
  const dx = end.x - start.x,
    dy = end.y - start.y,
    dz = end.z - start.z
  const tip = project(vAdd(s.p, vScale({ x: dx, y: dy, z: dz }, -0.96 / Math.hypot(dx, dy, dz))))
  arrow(ctx, p, tip, '#ffffff', 5, 14)
  arrow(ctx, p, tip, orange, w > 450 ? 3.3 : 2.5, w > 450 ? 13 : 10)
  const other = onPlane(0.72, -0.5)
  arrow(ctx, p, other, blue, w > 450 ? 2.8 : 2, w > 450 ? 12 : 9)
  dot(ctx, p, w > 450 ? 5.6 : 4.2, orange, '#fff', 2)
  const safe = (x: number, y: number, max = 18) => ({
    x: Math.max(8, Math.min(w - max, x)),
    y: Math.max(20, Math.min(h - 7, y)),
  })
  label(ctx, safe(p.x - 12, p.y + font + 5), 'p', '#16294b', font)
  label(ctx, safe(tip.x + (tip.x > p.x ? 6 : -14), tip.y - 5), 'v', orange, font * 1.12)
  label(ctx, safe(other.x + (other.x > p.x ? 4 : -16), other.y + 9), 'w', blue, font)
  const corner = patch.reduce((prev, pt) => (pt.x - pt.y > prev.x - prev.y ? pt : prev))
  const tag = safe(corner.x - font * 0.39, corner.y - font * 1.58, font * 2.2)
  if (
    [p, tip, other].every((point) => Math.hypot(tag.x + font * 0.75 - point.x, tag.y - point.y) > font * 1.94)
  ) {
    line(ctx, [corner, { x: tag.x + font * 0.72, y: tag.y + 4 }], '#b34622', 0.9)
    label(ctx, tag, 'T', '#ae431b', font)
    label(ctx, { x: tag.x + font * 0.56, y: tag.y + font * 0.25 }, 'p', '#ae431b', font * 0.65)
    label(ctx, { x: tag.x + font * 0.95, y: tag.y }, 'M', '#ae431b', font)
  }
  const x = w * 0.115,
    y = h * 0.24
  const l = curve(70, (t) => project(pos(t * tau))).reduce((prev, pt) => (pt.x < prev.x ? pt : prev))
  if (l.x < w * 0.38 && l.y > y + 35 && w > 390) {
    ctx.setLineDash([3, 3])
    line(ctx, [{ x, y: y + 6 }, { x, y: l.y - 14 }, l], '#556e9e', 0.9)
    ctx.setLineDash([])
    label(ctx, { x: x - font * 0.46, y }, 'M', blue, font * 1.15)
  }
}

export function HeroManifoldCanvas() {
  const [id, setId] = useState<ManifoldId>('torus')
  const [play, setPlay] = useState(false)
  const [phase, setPhase] = useState(0)
  const { view, reset, controls } = useOrbit(0.48, 0.61, () => setPlay(false))
  const holder = usePlayback(play, (dt) => setPhase((t) => (t + dt * 0.45) % tau), 24)
  const ref = useCanvas((ctx, w, h) => draw(ctx, w, h, id, view.yaw, view.pitch, phase))
  const [u, v] = coordinates(id, parameter(id, phase))
  const k = sampleManifold(id, u, v).curvature
  const related =
    id === 'torus'
      ? ['gauss', '比较内外圈']
      : id === 'sphere'
        ? ['jacobi', '追踪经线']
        : ['curvature', '寻找渐近方向']
  function restart() {
    reset()
    setPlay(false)
    setPhase(0)
  }
  return (
    <div className="hero-plot" ref={holder}>
      <canvas
        ref={ref}
        {...controls}
        aria-label="可旋转的曲面 M。橙色曲线上标出底点 p、切平面与两支切向量。拖动或用方向键旋转，Home 键复位。"
      />
      <div className="probe">
        <label>
          移动 p
          <input
            type="range"
            aria-label="沿曲线移动底点 p"
            min={0}
            max={360}
            value={Math.round((phase * 360) / tau)}
            onChange={(e) => {
              setPlay(false)
              setPhase((tau * e.target.valueAsNumber) / 360)
            }}
          />
        </label>
        <span role="img" aria-label={'当前位置的高斯曲率为 ' + k.toFixed(3)} title="p 点的高斯曲率">
          K = {k.toFixed(3)}
        </span>
        <a href={'#lab/' + related[0]}>
          {related[1]}
          <ArrowUpRight size={15} />
        </a>
      </div>
      <div className="plot-strip">
        <span className="drag-note">
          <Hand size={15} />
          拖动旋转
        </span>
        <div className="plot-picks" role="group" aria-label="选择曲面">
          {options.map(([key, name]) => (
            <button
              key={key}
              aria-pressed={id === key}
              onClick={() => {
                restart()
                setId(key)
              }}
            >
              {name}
            </button>
          ))}
        </div>
        <div className="plot-actions">
          <button
            className="icon"
            title={play ? '暂停移动' : '沿曲线移动'}
            aria-label={play ? '暂停移动' : '沿曲线移动'}
            onClick={() => setPlay((v) => !v)}
          >
            {play ? <Pause size={16} /> : <Play size={16} />}
          </button>
          <button className="icon" aria-label="重置视角" title="重置视角" onClick={restart}>
            <RotateCcw size={17} />
          </button>
        </div>
      </div>
    </div>
  )
}

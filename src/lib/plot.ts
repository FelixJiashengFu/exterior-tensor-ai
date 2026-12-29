import {
  evalManifoldPoint,
  MANIFOLDS,
  vCross,
  vDot,
  vNormalize,
  vSub,
  type ManifoldId,
  type Vec3,
} from './math3d'

export type Pt = { x: number; y: number; z?: number }
type Context = CanvasRenderingContext2D
export type Projection = (p: Vec3) => Vec3

export function projection(
  x: number,
  y: number,
  scale: number,
  yaw: number,
  pitch: number,
  roll = 0,
): Projection {
  const cy = Math.cos(yaw),
    sy = Math.sin(yaw),
    cp = Math.cos(pitch),
    sp = Math.sin(pitch)
  const cr = Math.cos(roll),
    sr = Math.sin(roll)
  return (p) => {
    const a = p.x * cy - p.z * sy,
      b = p.x * sy + p.z * cy,
      c = p.y * cp - b * sp
    return { x: x + scale * (a * cr + c * sr), y: y + scale * (a * sr - c * cr), z: p.y * sp + b * cp }
  }
}

export function line(ctx: Context, pts: Pt[], stroke: string, width = 1, fill?: string, close = false) {
  ctx.beginPath()
  pts.forEach(({ x, y }, i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)))
  if (close) ctx.closePath()
  if (fill) {
    ctx.fillStyle = fill
    ctx.fill()
  }
  if (width && stroke) {
    ctx.lineWidth = width
    ctx.strokeStyle = stroke
    ctx.stroke()
  }
}
export function dot(ctx: Context, p: Pt, r: number, color: string, edge?: string, weight = 1.5) {
  ctx.beginPath()
  ctx.arc(p.x, p.y, r, 0, 2 * Math.PI)
  ctx.fillStyle = color
  ctx.fill()
  if (edge) {
    ctx.strokeStyle = edge
    ctx.lineWidth = weight
    ctx.stroke()
  }
}
export function arrow(ctx: Context, a: Pt, b: Pt, color: string, w = 2, head = 8) {
  const l = Math.hypot(b.x - a.x, b.y - a.y)
  if (l < 1) return
  const x = (b.x - a.x) / l,
    y = (b.y - a.y) / l,
    h = Math.min(l * 0.6, head)
  const c = { x: b.x - x * h, y: b.y - y * h }
  line(ctx, [a, { x: c.x + x * w * 0.5, y: c.y + y * w * 0.5 }], color, w)
  line(
    ctx,
    [b, { x: c.x + y * h * 0.42, y: c.y - x * h * 0.42 }, { x: c.x - y * h * 0.42, y: c.y + x * h * 0.42 }],
    '',
    0,
    color,
    true,
  )
}
export function label(
  ctx: Context,
  p: Pt,
  value: string,
  color: string,
  size = 18,
  halo = '#f9fbfd',
  italic = true,
) {
  ctx.save()
  ctx.lineJoin = 'round'
  ctx.font =
    (italic ? 'italic ' : '500 ') +
    size +
    'px ' +
    (italic ? 'Georgia, "Times New Roman", serif' : 'Arial, "Microsoft YaHei", sans-serif')
  ctx.strokeStyle = halo
  ctx.lineWidth = 3.5
  ctx.strokeText(value, p.x, p.y)
  ctx.fillStyle = color
  ctx.fillText(value, p.x, p.y)
  ctx.restore()
}
export function curve(n: number, fn: (t: number) => Pt) {
  return Array.from({ length: n + 1 }, (_, i) => fn(i / n))
}

const cache = new Map<string, { points: Vec3[]; faces: { a: number; b: number; c: number; d: number }[] }>()
function grid(surface: ManifoldId, m: number, n: number) {
  const key = surface + m + 'x' + n
  const existing = cache.get(key)
  if (existing) return existing
  const {
    uRange: [a, b],
    vRange: vs,
  } = MANIFOLDS[surface]
  const [c, d] = surface === 'sphere' ? [0, Math.PI] : vs
  const points: Vec3[] = [],
    faces: { a: number; b: number; c: number; d: number }[] = []
  for (let i = 0; i <= m; i++)
    for (let j = 0; j <= n; j++) {
      const k = points.length
      points.push(evalManifoldPoint(surface, a + (i / m) * (b - a), c + (j / n) * (d - c)))
      if (i < m && j < n) faces.push({ a: k, b: k + n + 1, c: k + n + 2, d: k + 1 })
    }
  const data = { points, faces }
  cache.set(key, data)
  return data
}

export type SurfaceStyle = 'blue' | 'cyan' | 'violet' | 'night'
const inks = {
  blue: ['#1046d4', [55, 109, 230], [242, 249, 255]],
  cyan: ['#007b7f', [55, 171, 168], [239, 255, 251]],
  violet: ['#6542c6', [121, 94, 217], [247, 242, 255]],
  night: ['#72beff', [11, 35, 81], [57, 109, 186]],
} as const
const light = vNormalize({ x: -0.35, y: -0.68, z: 0.66 })
// Keep one background per visible canvas. During playback the surface and
// camera stay fixed, so only arrows, paths and points need to be projected again.
const layers = new WeakMap<Context, { image: HTMLCanvasElement; key: string }>()
export function surfaceMesh(
  ctx: Context,
  project: Projection,
  surface: ManifoldId,
  style: SurfaceStyle = 'blue',
  mini = false,
) {
  if (mini) return paintSurface(ctx, project, surface, style, true)
  const { width, height } = ctx.canvas
  const matrix = ctx.getTransform()
  const key = JSON.stringify([
    width,
    height,
    matrix.a,
    matrix.d,
    surface,
    style,
    project({ x: 0, y: 0, z: 0 }),
    project({ x: 1, y: 0, z: 0 }),
    project({ x: 0, y: 1, z: 0 }),
    project({ x: 0, y: 0, z: 1 }),
  ])
  let layer = layers.get(ctx)
  if (!layer) {
    layer = { image: document.createElement('canvas'), key: '' }
    layers.set(ctx, layer)
  }
  const { image } = layer
  if (layer.key !== key) {
    if (image.width !== width) image.width = width
    if (image.height !== height) image.height = height
    const buffer = image.getContext('2d')
    if (!buffer) return paintSurface(ctx, project, surface, style, false)
    buffer.resetTransform()
    buffer.clearRect(0, 0, width, height)
    buffer.setTransform(matrix)
    paintSurface(buffer, project, surface, style, false)
    layer.key = key
  }
  ctx.save()
  ctx.resetTransform()
  ctx.drawImage(image, 0, 0)
  ctx.restore()
}

/** Project the same parametric mesh used by the numerical labs. Hidden faces are painted first. */
function paintSurface(
  ctx: Context,
  project: Projection,
  surface: ManifoldId,
  style: SurfaceStyle,
  mini: boolean,
) {
  const tube = surface === 'torus',
    ball = surface === 'sphere'
  const m = mini ? (tube ? 40 : ball ? 26 : 16) : tube ? 88 : ball ? 56 : 42
  const n = mini ? (tube ? 16 : ball ? 14 : 16) : tube ? 38 : ball ? 32 : 42
  const mesh = grid(surface, m, n)
  const pts = mesh.points.map(project)
  const faces = mesh.faces
    .map(({ a, b, c, d }) => {
      const p = [pts[a], pts[b], pts[c], pts[d]]
      return { p, z: (p[0].z + p[1].z + p[2].z + p[3].z) / 4 }
    })
    .sort((a, b) => a.z - b.z)
  const [ink, dark, bright] = inks[style]
  const scale = Math.max(
    1,
    Math.hypot(
      project({ x: 1, y: 0, z: 0 }).x - project({ x: 0, y: 0, z: 0 }).x,
      project({ x: 0, y: 1, z: 0 }).x - project({ x: 0, y: 0, z: 0 }).x,
      project({ x: 0, y: 0, z: 1 }).x - project({ x: 0, y: 0, z: 0 }).x,
    ),
  )
  ctx.save()
  ctx.lineJoin = 'round'
  for (const { p } of faces) {
    const u = vSub(p[2], p[0]),
      v = vSub(p[3], p[1])
    u.z *= scale
    v.z *= scale
    const normal = vNormalize(vCross(u, v))
    const l = vDot(normal, light) * (normal.z < 0 ? -1 : 1)
    const value = Math.min(1, Math.max(0, 0.5 + 0.53 * l))
    const rgb = bright.map((c, i) => Math.round(dark[i] + (c - dark[i]) * value))
    const fill = 'rgb(' + rgb.join(',') + ')'
    line(ctx, p, fill, 0.95, fill, true)
    ctx.globalAlpha = (style === 'night' ? 0.48 : 0.86) - value * (style === 'night' ? 0.21 : 0.24)
    line(ctx, p, ink, mini ? 0.62 : style === 'night' ? 0.72 : 0.84, undefined, true)
    ctx.globalAlpha = 1
  }
  ctx.restore()
}

export function axes(ctx: Context, project: Projection, mini = false, w = Infinity, h = Infinity) {
  const size = mini ? 1.87 : 2.16
  const endpoints: [Vec3, string][] = [
    [{ x: size, y: 0, z: 0 }, 'x'],
    [{ x: 0, y: mini ? 1.48 : 1.77, z: 0 }, 'z'],
    [{ x: 0, y: 0, z: -size }, 'y'],
  ]
  ctx.save()
  const color = mini ? '#a5b5cd' : '#899cb9'
  const labels: Pt[] = []
  for (const [p, name] of endpoints) {
    const end = project(p),
      start = project({ x: -p.x, y: -p.y, z: -p.z })
    ctx.setLineDash([3, 4])
    line(ctx, [start, end], color, mini ? 0.65 : 0.9)
    ctx.setLineDash([])
    arrow(
      ctx,
      { x: start.x * 0.05 + end.x * 0.95, y: start.y * 0.05 + end.y * 0.95 },
      end,
      color,
      mini ? 0.75 : 1,
      mini ? 4 : 6,
    )
    if (
      !mini &&
      w > 390 &&
      end.x > 12 &&
      end.x < w - 20 &&
      end.y > 20 &&
      end.y < h - 8 &&
      labels.every((pt) => Math.hypot(pt.x - end.x, pt.y - end.y) > 26)
    ) {
      label(ctx, { x: end.x + 5, y: end.y - 4 }, name, '#51668b', 16)
      labels.push(end)
    }
  }
  ctx.restore()
}

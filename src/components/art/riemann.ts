import { embed, flow, gauss, initial, order, profile } from '../../lib/ricci'
import { arrow, curve, dot, line, projection } from '../../lib/plot'

/** A dumbbell sphere from the Ricci flow lab, before it relaxes to the dashed round sphere. */
let body: { z: number[]; r: number[]; slope: number[] } | undefined
function dumbbell() {
  const start = gauss(order).x.map((x) => initial('dumbbell', 1, x))
  const p = profile(flow(start, [0])[0])
  return { z: embed(p).z!, r: p.r, slope: p.slope }
}

/** Drawn in a 220 × 120 box that ChapterArt scales to fit. */
export default function art(ctx: CanvasRenderingContext2D) {
  const { z, r, slope } = (body ??= dumbbell())
  const ink = '#9c3576',
    scale = 47
  const project = projection(110, 60, scale, 0.36, 0.3)
  const turn = projection(0, 0, 1, 0.36, 0.3)
  const sectors = 32,
    ring = 9
  const at = (i: number, j: number) => {
    const a = (2 * Math.PI * j) / sectors
    return project({ x: z[i], y: r[i] * Math.cos(a), z: r[i] * Math.sin(a) })
  }
  const faces = []
  for (let i = 0; i < 180; i += ring)
    for (let j = 0; j < sectors; j++) {
      const s = (slope[i] + slope[i + ring]) / 2,
        out = Math.sqrt(Math.max(0, 1 - s * s)),
        a = (2 * Math.PI * (j + 0.5)) / sectors
      const n = turn({ x: -s, y: out * Math.cos(a), z: out * Math.sin(a) })
      if (n.z < 0) continue
      const p = [at(i, j), at(i + ring, j), at(i + ring, j + 1), at(i, j + 1)]
      faces.push({ p, light: 93 - 9 * n.z - 5 * n.y, z: p[0].z + p[2].z })
    }
  faces.sort((a, b) => a.z - b.z)
  for (const { p, light } of faces) line(ctx, p, '#c77aa9', 0.7, `hsl(322 62% ${light}%)`, true)
  ctx.setLineDash([4, 4])
  line(
    ctx,
    curve(90, (t) => ({
      x: 110 + scale * Math.cos(2 * Math.PI * t),
      y: 60 + scale * Math.sin(2 * Math.PI * t),
    })),
    ink,
    1.5,
  )
  ctx.setLineDash([])
  const waist = curve(40, (t) => {
    const a = Math.PI * (0.02 + t)
    return project({ x: 0, y: r[90] * Math.cos(a), z: r[90] * Math.sin(a) })
  })
  line(ctx, waist, ink, 2.1)
  for (const side of [-1, 1]) {
    const foot = { x: 110, y: 60 + side * scale * r[90] * 0.95 }
    arrow(ctx, foot, { x: 110, y: 60 + side * (scale + 3) }, '#e06622', 2.3, 8)
    dot(ctx, foot, 2.6, '#e06622', '#fff', 1)
  }
}

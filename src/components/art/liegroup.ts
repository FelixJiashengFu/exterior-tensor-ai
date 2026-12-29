import { arrow, curve, dot, line, projection, type Pt } from '../../lib/plot'

const ink = '#7d4a10'
const orange = '#e0601f'
const tau = 2 * Math.PI

/** A gyroscope: three nested rings, one for each degree of freedom of a rotation. */
export default function art(ctx: CanvasRenderingContext2D) {
  const project = projection(110, 60, 1, 0.46, 0.36)
  type V = [number, number, number]
  const at = ([x, y, z]: V): Pt => project({ x, y, z })
  const lift = (u: V, v: V, r: number, t: number): V =>
    [0, 1, 2].map((i) => r * (Math.cos(t) * u[i] + Math.sin(t) * v[i])) as V

  // Each ring turns about an axis lying in the plane of the ring outside it.
  const [c1, s1, c2, s2] = [Math.cos(-1.2), Math.sin(-1.2), Math.cos(-0.9), Math.sin(-0.9)]
  const e: V = [c1, 0, s1]
  const f: V = [-s1 * s2, c2, c1 * s2]
  const rings: [V, V, number, string][] = [
    [[1, 0, 0], [0, 1, 0], 55, '#fdf1da'],
    [[0, 1, 0], e, 45, '#fbe3bb'],
    [e, f, 35, '#f7d295'],
  ]
  const n = 56
  const tiles = rings.flatMap(([u, v, r, fill]) =>
    Array.from({ length: n }, (_, i) => {
      const [a, b] = [(tau * i) / n, (tau * (i + 1)) / n]
      const pts = [
        at(lift(u, v, r, a)),
        at(lift(u, v, r, b)),
        at(lift(u, v, r - 7, b)),
        at(lift(u, v, r - 7, a)),
      ]
      return { pts, fill, z: pts[0].z! + pts[2].z! }
    }),
  )
  const axis: V = [e[1] * f[2] - e[2] * f[1], e[2] * f[0] - e[0] * f[2], e[0] * f[1] - e[1] * f[0]]
  const along = (s: number): V => [axis[0] * s, axis[1] * s, axis[2] * s]
  const flip = at(axis).z! > 0 ? 1 : -1
  const paint = (front: boolean) => {
    for (const { pts, fill } of tiles.filter((t) => t.z > 0 === front).sort((a, b) => a.z - b.z)) {
      line(ctx, pts, fill, 0.8, fill, true)
      line(ctx, [pts[0], pts[1]], front ? ink : '#c89a5c', front ? 1.2 : 0.85)
      line(ctx, [pts[2], pts[3]], front ? ink : '#c89a5c', front ? 1.2 : 0.85)
    }
  }
  paint(false)
  line(ctx, [at(along(-46 * flip)), at([0, 0, 0])], '#e9a071', 1.6)
  const disc = curve(48, (t) => at(lift(e, f, 17, tau * t)))
  line(ctx, disc, ink, 1, '#fffaf0', true)
  for (let i = 0; i < 6; i++) {
    const t = (Math.PI * i) / 6
    line(ctx, [at(lift(e, f, 17, t)), at(lift(e, f, -17, t))], '#d9b27c', 0.8)
  }
  paint(true)
  arrow(ctx, at([0, 0, 0]), at(along(50 * flip)), orange, 2.4, 9)
  dot(ctx, at([0, 0, 0]), 3, ink, '#fff')
}

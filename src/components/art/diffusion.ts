import { around, type Point } from '../../lib/diffusion'
import { arrow, curve, dot, line, projection, type Pt } from '../../lib/plot'

const tau = 2 * Math.PI
const ink = '#8b2f5f'
const warm = '#e0601f'
const north: Point = [0, 0, 1]

/** Ink spreading from the pole of a sphere, with three score arrows that lead it back. */
export default function art(ctx: CanvasRenderingContext2D) {
  const project = projection(110, 60, 53, 0.35, 0.62)
  const at = ([x, y, z]: Point) => project({ x, y: z, z: -y })
  const globe = (angle: number, phi: number) => at(around(north, Math.cos(angle), phi))
  const rim = curve(90, (t) => ({ x: 110 + 53 * Math.cos(tau * t), y: 60 + 53 * Math.sin(tau * t) }))
  line(ctx, rim, ink, 1.5, '#fdeef5', true)

  const front = (pts: Pt[], color: string, width: number) => {
    for (let i = 1; i < pts.length; i++)
      if (pts[i].z! + pts[i - 1].z! > 0) line(ctx, [pts[i - 1], pts[i]], color, width)
  }
  for (let i = 1; i < 9; i++)
    front(
      curve(80, (t) => globe((i * Math.PI) / 9, tau * t)),
      '#dba5c2',
      0.8,
    )
  for (let i = 0; i < 18; i++)
    front(
      curve(40, (t) => globe(Math.PI * (0.03 + 0.94 * t), (i * tau) / 18)),
      '#dba5c2',
      0.8,
    )

  // Quantiles of a short-time heat kernel, spun by the golden angle so the cloud looks even.
  const n = 110
  for (let i = 0; i < n; i++) {
    const angle = Math.sqrt(-0.62 * Math.log(1 - (i + 0.5) / n))
    const p = globe(angle, 2.39996 * i)
    if (p.z! > 0) dot(ctx, p, 1.75, ink)
  }
  for (const phi of [-2.3, -1.25, -0.2]) {
    const path = curve(24, (t) => globe(1.72 - 0.86 * t, phi))
    line(ctx, path, '#fdeef5', 5)
    line(ctx, path.slice(0, 20), warm, 2.3)
    arrow(ctx, path[19], path[24], warm, 2.3, 9)
  }
  dot(ctx, at(north), 3.6, warm, '#fff')
}

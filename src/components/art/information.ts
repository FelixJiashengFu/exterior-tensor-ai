import { arrow, curve, dot, line, type Pt } from '../../lib/plot'

const ink = '#1c6a58'
const accent = '#df5f22'
const floor = 112
const centre = 110
const radius = 74

const segment = (ctx: CanvasRenderingContext2D, a: Pt, b: Pt, color: string, width: number) =>
  line(ctx, [a, b], color, width)

/** Gaussian bells carried along a geodesic of the (μ/√2, σ) half-plane, over its self-similar tiling.
 * Drawn in a 220 × 120 box that ChapterArt scales to fit. */
export default function art(ctx: CanvasRenderingContext2D) {
  // Every square has the same Fisher size.
  const left = centre - 96,
    right = centre + 96
  for (const s of [6, 12, 24]) {
    const low = floor - s,
      high = floor - 2 * s
    line(
      ctx,
      [
        { x: left, y: low },
        { x: right, y: low },
        { x: right, y: high },
        { x: left, y: high },
      ],
      '#a9d5c7',
      0.8,
      '#eff8f5',
      true,
    )
    for (let x = left + s; x < right; x += s) segment(ctx, { x, y: low }, { x, y: high }, '#a9d5c7', 0.8)
  }
  segment(ctx, { x: 12, y: floor }, { x: 208, y: floor }, ink, 1.7)

  // Equal steps of hyperbolic length: x = centre + radius tanh s, height = radius sech s.
  const at = (s: number): Pt => ({ x: centre + radius * Math.tanh(s), y: floor - radius / Math.cosh(s) })
  const end = 1.5
  for (const s of [0, -end / 2, end / 2, -end, end]) {
    const p = at(s),
      width = 0.2 * (floor - p.y),
      edge = Math.abs(s) === end
    const bell = curve(40, (t) => {
      const z = 5.6 * t - 2.8
      return { x: p.x + width * z, y: p.y - (230 / width) * Math.exp((-z * z) / 2) }
    })
    line(ctx, bell, ink, edge ? 1.5 : 1.1, edge ? '#7cc4ade0' : '#d3ece4c8', true)
  }
  ctx.setLineDash([4, 4])
  segment(ctx, at(-end), at(end), ink, 1.3)
  ctx.setLineDash([])
  const route = curve(64, (t) => at(-end + t * (2 * end - 0.12)))
  line(ctx, route.slice(0, 62), accent, 2.4)
  arrow(ctx, route[58], route[64], accent, 2.4, 9)
  for (const s of [-end / 2, 0, end / 2]) dot(ctx, at(s), 2.5, accent, '#fff', 1)
  for (const s of [-end, end]) dot(ctx, at(s), 3.4, ink, '#fff', 1)
}

import { dot, line, type Pt } from '../../lib/plot'

const ink = '#3f6a1e'
const accent = '#dc5a22'
// A noisy ring, drawn as a Rips complex beside its barcode.
const ring = [1.02, 0.9, 1.08, 0.94, 1.05, 0.88, 1.03, 1.1, 0.92, 1.04, 0.9, 1.06, 0.95]
const nodes: Pt[] = ring.map((r, i) => {
  const t = (2 * Math.PI * (i + 0.3 * Math.sin(5 * i))) / ring.length
  return { x: 70 + 40 * r * Math.cos(t), y: 60 - 40 * r * Math.sin(t) }
})
const reach = 34

/** Drawn in a 220 × 120 box that ChapterArt scales to fit. */
export default function art(ctx: CanvasRenderingContext2D) {
  const near = (a: Pt, b: Pt) => Math.hypot(a.x - b.x, a.y - b.y) <= reach
  for (const p of nodes) dot(ctx, p, reach / 2, '#8dba6420', '#8dba6466', 0.7)
  nodes.forEach((a, i) =>
    nodes.slice(i + 1).forEach((b, j) => {
      if (!near(a, b)) return
      for (const c of nodes.slice(i + j + 2))
        if (near(a, c) && near(b, c)) line(ctx, [a, b, c], '', 0, '#d3e8bd', true)
    }),
  )
  nodes.forEach((a, i) =>
    nodes.slice(i + 1).forEach((b) => {
      if (near(a, b)) line(ctx, [a, b], '#7fa95a', 0.9)
    }),
  )
  line(ctx, nodes, accent, 2, undefined, true)
  for (const p of nodes) dot(ctx, p, 2.7, ink, '#fff', 1)

  const left = 135
  const bar = (from: number, to: number, y: number, color: string, w: number) =>
    line(
      ctx,
      [
        { x: left + from, y },
        { x: left + to, y },
      ],
      color,
      w,
    )
  line(
    ctx,
    [
      { x: left, y: 18 },
      { x: left, y: 104 },
      { x: 211, y: 104 },
    ],
    '#a9c48d',
    0.9,
  )
  ;[11, 13, 15, 16, 18, 20, 23].forEach((to, i) => bar(0, to, 25 + 6 * i, '#8fb56c', 1.9))
  bar(0, 73, 67, ink, 1.9)
  bar(24, 62, 79, accent, 3.4)
  bar(19, 25, 87, '#eda27f', 1.9)
  bar(31, 35, 94, '#eda27f', 1.9)
  ctx.setLineDash([3, 3])
  line(
    ctx,
    [
      { x: left + 42, y: 14 },
      { x: left + 42, y: 104 },
    ],
    ink,
    1.1,
  )
  ctx.setLineDash([])
}

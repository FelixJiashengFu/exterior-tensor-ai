import { arrow, curve, dot, line } from '../../lib/plot.ts'

const ink = '#5a3fb5',
  soft = '#a694e0',
  accent = '#e06a28'

/** Circle fibres over a loop: the phase carried around no longer matches the phase it started with.
 * Drawn in a 220 × 120 box that ChapterArt scales to fit. */
export default function art(ctx: CanvasRenderingContext2D) {
  const base = (u: number, v: number) => ({ x: 22 + 128 * u + 48 * v, y: 112 - 9 * u - 50 * v })
  line(ctx, [base(0, 0), base(1, 0), base(1, 1), base(0, 1)], ink, 1.1, '#f1edfe', true)
  for (let i = 1; i < 8; i++) {
    line(ctx, [base(i / 8, 0), base(i / 8, 1)], '#cbbff0', 0.8)
    if (i % 2 === 0) line(ctx, [base(0, i / 8), base(1, i / 8)], '#cbbff0', 0.8)
  }
  const count = 4,
    start = -1.35
  const loop = (t: number) => base(0.5 + 0.4 * Math.cos(t), 0.5 + 0.37 * Math.sin(t))
  const route = curve(96, (t) => loop(start + 2 * Math.PI * t))
  line(ctx, route, ink, 1.8)
  for (const k of [15, 39, 63, 87]) arrow(ctx, route[k - 5], route[k], ink, 1.8, 7)

  const angle = (k: number) => 2 - 0.42 * k
  const fibres = Array.from({ length: count }, (_, k) => ({ k, foot: route[(k * 96) / count] }))
  // Paint from back to front.
  for (const { k, foot } of fibres.sort((a, b) => a.foot.y - b.foot.y)) {
    const first = k === 0
    const r = first ? 16 : 11.5
    const centre = { x: foot.x, y: foot.y - (first ? 35 : 30) }
    const tip = (a: number, s: number) => ({
      x: centre.x + s * r * Math.cos(a),
      y: centre.y - s * r * Math.sin(a),
    })
    line(ctx, [foot, { x: foot.x, y: centre.y + r }], soft, 1.1)
    dot(ctx, centre, r, '#fbfaff', first ? ink : soft, first ? 1.7 : 1.4)
    if (first) {
      const wedge = curve(20, (t) => tip(angle(0) + t * (angle(count) - angle(0)), 0.62))
      line(ctx, [centre, ...wedge], '', 0, '#f8d3ba', true)
      arrow(ctx, centre, tip(angle(count), 0.98), accent, 2.3, 7)
    }
    arrow(ctx, centre, tip(angle(k), 0.94), ink, first ? 2.3 : 1.7, first ? 7 : 5.5)
    dot(ctx, foot, first ? 3.2 : 2.3, first ? accent : ink, '#fff', 1)
  }
}

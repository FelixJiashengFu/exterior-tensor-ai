import { arrow, curve, line, type Pt } from '../../lib/plot'
import { contour, nodal, outlines, spectrum, type Point } from '../../lib/spectrum'

const ink = '#a03d1d',
  accent = '#1d63b8',
  unit = 16.4,
  mode = 3 // The fourth mode has four nodal domains on one drum and three on the other.
const warm = [247, 196, 172],
  cool = [190, 215, 242]
type Panel = { rim: Pt[]; cells: { p: Pt[]; fill: string }[]; levels: Pt[][]; zero: Pt[][] }
let panels: Panel[] | undefined

function build(shape: 'a' | 'b', x: number): Panel {
  const { mesh, modes } = spectrum(shape, 12)
  const u = modes[mode]
  const at = ([a, b]: Point) => ({ x: x + unit * a, y: 60 - unit * b })
  const peak = u.reduce((m, v) => Math.max(m, Math.abs(v)), 0)
  const cells = mesh.triangles.map((t) => {
    const s = t.reduce((sum, i) => sum + u[i], 0) / (3 * peak)
    const rgb = (s > 0 ? warm : cool).map((c) => Math.round(255 + (c - 255) * Math.abs(s) ** 0.6))
    return { p: t.map((i) => at(mesh.points[i])), fill: `rgb(${rgb})` }
  })
  const levels = [-0.75, -0.5, -0.25, 0.25, 0.5, 0.75].flatMap((c) => contour(mesh, u, c * peak))
  return {
    rim: outlines[shape].map(at),
    cells,
    levels: levels.map((pair) => pair.map(at)),
    zero: nodal(mesh, u, modes[0]).map((pair) => pair.map(at)),
  }
}

/** Two drums of different shape with one common pitch, drawn with the contours of their fourth mode.
 * Drawn in a 220 × 120 box that ChapterArt scales to fit. */
export default function art(ctx: CanvasRenderingContext2D) {
  panels ??= [build('a', 56), build('b', 164)]
  for (const { rim, cells, levels, zero } of panels) {
    for (const { p, fill } of cells) line(ctx, p, fill, 0.7, fill, true)
    for (const pair of levels) line(ctx, pair, '#cf8468', 0.8)
    for (const pair of zero) line(ctx, pair, ink, 1.5)
    line(ctx, rim, ink, 1.7, undefined, true)
  }
  const swing = curve(24, (t) => ({ x: 48 + 71 * t, y: 30 - 5 * t - 18 * Math.sin(Math.PI * t) }))
  line(ctx, swing.slice(0, 22), accent, 2.2)
  arrow(ctx, swing[20], swing[24], accent, 2.2, 8)
}

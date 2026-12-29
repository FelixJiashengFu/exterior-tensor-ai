import { arrow, curve, dot, line } from '../../lib/plot'
import { advance, disc, type Cloud } from '../../lib/symplectic'

const pi = Math.PI
const at = (q: number, p: number) => ({ x: 110 + (92 * q) / pi, y: 60 - 21.5 * p })
let blobs: Cloud[] | undefined

/** Phase portrait of the pendulum with one patch of states carried along the flow. */
export default function art(ctx: CanvasRenderingContext2D) {
  const ink = '#0b678c',
    pale = '#7fbad3',
    warm = '#e0571f'
  const edge = (sign: number) => curve(60, (t) => at(pi * (2 * t - 1), 2 * sign * Math.cos(pi * (t - 0.5))))
  line(ctx, [...edge(1), ...edge(-1).reverse()], ink, 1.5, '#e3f2f9', true)
  for (const E of [1.5, 2.2])
    for (const sign of [-1, 1])
      line(
        ctx,
        curve(60, (t) => at(pi * (2 * t - 1), sign * Math.sqrt(2 * (E - Math.cos(2 * pi * t))))),
        pale,
        0.9,
      )
  for (const k of [0.2, 0.4, 0.6, 0.8])
    line(
      ctx,
      curve(90, (t) => at(2 * Math.asin(k * Math.sin(2 * pi * t)), 2 * k * Math.cos(2 * pi * t))),
      pale,
      0.9,
    )
  blobs ??= [0, 97, 194, 296].map((steps) => {
    const patch = disc(1.75, 0.3, 90)
    for (let i = 0; i < steps; i++) advance('leapfrog', patch, 0.02)
    return patch
  })
  blobs.forEach(({ q, p }, i) =>
    line(ctx, Array.from(q, (v, j) => at(v, p[j])), ink, 1.2, i ? '#3f9fc4a0' : '#3f9fc4d8', true),
  )
  const lane = (t: number) => at(2 * Math.asin(0.768 * Math.cos(t)), -1.536 * Math.sin(t))
  for (const [a, b] of [
    [0.5, 1.12],
    [3.5, 4.04],
  ]) {
    const path = curve(20, (t) => lane(a + (b - a) * t))
    line(ctx, path.slice(0, 9), warm, 2.1)
    arrow(ctx, path[8], path[20], warm, 2.1, 8)
  }
  dot(ctx, at(0, 0), 2.8, ink, '#fff')
  dot(ctx, at(-pi, 0), 2.6, warm, '#fff')
  dot(ctx, at(pi, 0), 2.6, warm, '#fff')
}

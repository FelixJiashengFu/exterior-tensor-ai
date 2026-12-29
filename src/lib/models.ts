import { v3, vAdd, vNorm, vScale } from './math3d.ts'
import type { Pair } from './planar.ts'

/** Mean of a 2-D Gaussian of fixed precision G = R diag(1,kappa) Rᵀ, target mean zero. */
export function descent(start: Pair, kappa: number, angle: number, lr: number, steps: number) {
  const c = Math.cos(angle),
    s = Math.sin(angle)
  const world = (a: number, b: number) => ({ x: a * c - b * s, y: a * s + b * c })
  const local = (p: Pair) => [p.x * c + p.y * s, p.y * c - p.x * s]
  const loss = (p: Pair) => {
    const [a, b] = local(p)
    return (a * a + kappa * b * b) / 2
  }
  const path = (natural: boolean) => {
    const points = [start]
    for (let i = 0; i < steps; i++) {
      const [a, b] = local(points[i])
      const direction = world(a, natural ? b : b * kappa)
      points.push({ x: points[i].x - lr * direction.x, y: points[i].y - lr * direction.y })
    }
    return { points, loss: loss(points[steps]) }
  }
  return { gd: path(false), nat: path(true), initial: loss(start), loss, world, critical: 2 / kappa }
}

/** Spherical linear interpolation in an orthonormal basis of the great circle. */
export function spherePath(theta: number, t: number) {
  const a = v3(0, 0.78, Math.sqrt(1 - 0.78 ** 2)),
    b = v3(1, 0, 0)
  const travel = (angle: number) => vAdd(vScale(a, Math.cos(angle)), vScale(b, Math.sin(angle)))
  const start = travel(-theta / 2),
    end = travel(theta / 2)
  const p = travel(theta * (t - 0.5))
  const v = vScale(travel(theta * (t - 0.5) + Math.PI / 2), theta)
  const chord = vAdd(vScale(start, 1 - t), vScale(end, t))
  return { start, end, p, v, chord, norm: vNorm(p), chordNorm: vNorm(chord) }
}

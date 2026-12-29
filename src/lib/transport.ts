import {
  sampleManifold,
  v3,
  vAdd,
  vCross,
  vDot,
  vNormalize,
  vScale,
  type ManifoldId,
  type Vec3,
} from './math3d.ts'

/** Minimal rotation taking unit normal a to b. This converges to the induced Levi-Civita transport. */
function align(v: Vec3, a: Vec3, b: Vec3) {
  const k = vCross(a, b)
  const w = vCross(k, v)
  return vAdd(vAdd(v, w), vScale(vCross(k, w), 1 / (1 + vDot(a, b))))
}
const tau = 2 * Math.PI

// A positively oriented triangle with two meridians separated by theta and one equatorial arc.
function onSphere(s: number, theta: number) {
  const polar = (Math.min(1, 3 * s, 3 * (1 - s)) * Math.PI) / 2
  const azimuth = theta * Math.min(1, Math.max(0, 2 - 3 * s))
  const normal = v3(Math.sin(polar) * Math.cos(azimuth), Math.cos(polar), Math.sin(polar) * Math.sin(azimuth))
  return { normal, p: vScale(normal, 1.45), t1: v3(1, 0, 0) }
}
export function transportLoop(id: ManifoldId, size: number, inside: boolean, steps = 720) {
  const theta = (size * Math.PI) / 180
  const r = size / 100
  const u0 = id === 'torus' ? 1.1 : 0,
    v0 = id === 'torus' && inside ? Math.PI : 0
  const path = (s: number) =>
    id === 'sphere'
      ? onSphere(s, theta)
      : sampleManifold(id, u0 + r * Math.cos(tau * s), v0 - r * Math.sin(tau * s))
  const first = path(0)
  const points = [{ p: first.p, n: first.normal, vec: first.t1 }]
  for (let i = 1; i <= steps; i++) {
    const { p, normal } = path(i / steps)
    const prev = points[i - 1]
    points.push({ p, n: normal, vec: vNormalize(align(prev.vec, prev.n, normal)) })
  }
  const end = points[steps].vec
  const angle = Math.atan2(vDot(first.normal, vCross(first.t1, end)), vDot(first.t1, end))
  // An independent integral over the enclosed disk in the surface parameters.
  let integral = 0
  if (id === 'sphere') integral = theta
  else {
    const m = 48,
      n = 80
    for (let i = 0; i < m; i++) {
      const rho = ((i + 0.5) * r) / m
      for (let j = 0; j < n; j++) {
        const t = (j * tau) / n
        const { curvature, g11, g22, g12 } = sampleManifold(
          id,
          u0 + rho * Math.cos(t),
          v0 + rho * Math.sin(t),
        )
        integral += (((curvature * Math.sqrt(g11 * g22 - g12 * g12) * rho * r) / m) * tau) / n
      }
    }
  }
  const toDeg = 180 / Math.PI
  const residual = Math.atan2(Math.sin(angle - integral), Math.cos(angle - integral))
  return { points, angle: angle * toDeg, integral: integral * toDeg, error: Math.abs(residual * toDeg) }
}

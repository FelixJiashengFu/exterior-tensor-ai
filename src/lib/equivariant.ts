import { v3, vScale, vAdd, vDot, vNorm, vSub, type Vec3 } from './math3d.ts'

export type RotationAxis = 'x' | 'y' | 'z'
export function rotate(v: Vec3, axis: RotationAxis, rad: number) {
  const { x, y, z } = v,
    c = Math.cos(rad),
    s = Math.sin(rad)
  if (axis === 'x') return v3(x, c * y - s * z, s * y + c * z)
  if (axis === 'y') return v3(c * x + s * z, y, -s * x + c * z)
  return v3(c * x - s * y, s * x + c * y, z)
}

const directions = [v3(1.2, -0.32, 0.4), v3(-0.24, 0.8, -1.25), v3(0.4, 0.75, 0.08), v3(-0.9, -1, 0.6)]
const weights = [0.52, -0.39, -0.53, 0.43]
const bias = [-0.25, 0.12, -0.54, 0.45]
const pairs = [
  [0, 1],
  [0, 2],
  [1, 2],
]

/** Two small, untrained scalar networks, with analytic forces −∂E/∂x. */
export function predict(points: Vec3[], radial: boolean) {
  let energy = 0
  const forces = points.map(() => v3(0, 0, 0))
  if (radial) {
    for (const [i, j] of pairs) {
      const dx = vSub(points[i], points[j]),
        r = vNorm(dx)
      const factor = i === 0 ? 1 : 0.38
      for (let k = 0; k < weights.length; k++) {
        const slope = directions[k].x
        const y = Math.tanh(r * slope + bias[k])
        energy += factor * weights[k] * y
        const gradient = vScale(dx, (factor * weights[k] * (1 - y * y) * slope) / r)
        forces[i] = vSub(forces[i], gradient)
        forces[j] = vAdd(forces[j], gradient)
      }
    }
  } else {
    points.forEach((p, i) => {
      const factor = i === 0 ? 1 : 0.65
      for (let k = 0; k < weights.length; k++) {
        const w = directions[k],
          y = Math.tanh(vDot(p, w) + bias[k])
        energy += factor * weights[k] * y
        forces[i] = vSub(forces[i], vScale(w, factor * weights[k] * (1 - y * y)))
      }
    })
  }
  return { energy, forces }
}

// ℓ = 2 channel built from the symmetric traceless part of the force second moment.
const tensor = (forces: Vec3[]) => {
  const axes: RotationAxis[] = ['x', 'y', 'z']
  return axes.flatMap((i) =>
    axes.map((j) => forces.reduce((acc, f) => acc + f[i] * f[j] - (i === j ? vDot(f, f) / 3 : 0), 0)),
  )
}
export function compareRotation(axis: RotationAxis, rad: number, shift: number, bondAngle: number) {
  const a = bondAngle / 2,
    x = 0.96 * Math.sin(a),
    y = 0.96 * Math.cos(a)
  const base = [v3(0, -y / 2, 0), v3(-x, y / 2, 0), v3(x, y / 2, 0)]
  const rot = (v: Vec3) => rotate(v, axis, rad)
  const points = base.map((p) => vAdd(rot(p), v3(shift, 0, 0)))
  const evaluate = (radial: boolean) => {
    const ref = predict(base, radial),
      out = predict(points, radial)
    const target = ref.forces.map(rot)
    const matrix = tensor(out.forces),
      expected = tensor(target)
    return {
      ...out,
      target,
      scalarError: Math.abs(out.energy - ref.energy),
      vectorError:
        Math.hypot(...out.forces.map((v, i) => vNorm(vSub(v, target[i])))) / Math.sqrt(points.length),
      tensorError: Math.hypot(...matrix.map((x, i) => x - expected[i])),
    }
  }
  return { points, radial: evaluate(true), cartesian: evaluate(false) }
}

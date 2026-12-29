/** Pendulum H = p²/2 − cos q in dimensionless units, with ω = dq ∧ dp. */
export type Method = 'euler' | 'symplectic' | 'leapfrog' | 'rk4'
export const methods: readonly Method[] = ['euler', 'symplectic', 'leapfrog', 'rk4']
/** Many phase points side by side. The angle q is kept unwrapped. */
export type Cloud = { q: Float64Array; p: Float64Array }

export const energy = (q: number, p: number) => (p * p) / 2 - Math.cos(q)

/** One step of size h, applied in place to every point. */
export function advance(method: Method, { q, p }: Cloud, h: number) {
  const n = q.length
  if (method === 'euler')
    for (let i = 0; i < n; i++) {
      const force = -Math.sin(q[i])
      q[i] += h * p[i]
      p[i] += h * force
    }
  else if (method === 'symplectic')
    for (let i = 0; i < n; i++) {
      p[i] -= h * Math.sin(q[i])
      q[i] += h * p[i]
    }
  else if (method === 'leapfrog')
    for (let i = 0; i < n; i++) {
      const half = p[i] - (h / 2) * Math.sin(q[i])
      q[i] += h * half
      p[i] = half - (h / 2) * Math.sin(q[i])
    }
  else
    for (let i = 0; i < n; i++) {
      const a = q[i],
        b = p[i]
      const f1 = -Math.sin(a)
      const v2 = b + (h / 2) * f1,
        f2 = -Math.sin(a + (h / 2) * b)
      const v3 = b + (h / 2) * f2,
        f3 = -Math.sin(a + (h / 2) * v2)
      const v4 = b + h * f3,
        f4 = -Math.sin(a + h * v3)
      q[i] = a + (h / 6) * (b + 2 * v2 + 2 * v3 + v4)
      p[i] = b + (h / 6) * (f1 + 2 * f2 + 2 * f3 + f4)
    }
}

/** Derivative of one step as [∂q′/∂q, ∂q′/∂p, ∂p′/∂q, ∂p′/∂p], differentiated through the algorithm. */
export type Matrix = [number, number, number, number]
export function jacobian(method: Method, q: number, p: number, h: number): Matrix {
  const c = Math.cos(q)
  if (method === 'euler') return [1, h, -h * c, 1]
  if (method === 'symplectic') return [1 - h * h * c, h, -h * c, 1]
  if (method === 'leapfrog') {
    const next = Math.cos(q + h * (p - (h / 2) * Math.sin(q)))
    const a = 1 - (h * h * c) / 2
    return [a, h, -(h / 2) * (c + next * a), 1 - (h * h * next) / 2]
  }
  // Each stage slope k = f(x) has derivative f′(x)·∂x, where x is the point the stage is evaluated at.
  let k = [0, 0],
    dk: Matrix = [0, 0, 0, 0]
  const sum: Matrix = [0, 0, 0, 0]
  for (const [reach, weight] of [
    [0, 1],
    [h / 2, 2],
    [h / 2, 2],
    [h, 1],
  ]) {
    const x = q + reach * k[0],
      y = p + reach * k[1]
    const [a, b, e, f] = [1 + reach * dk[0], reach * dk[1], reach * dk[2], 1 + reach * dk[3]]
    k = [y, -Math.sin(x)]
    dk = [e, f, -Math.cos(x) * a, -Math.cos(x) * b]
    dk.forEach((v, i) => (sum[i] += (h / 6) * weight * v))
  }
  return [1 + sum[0], sum[1], sum[2], 1 + sum[3]]
}
export const det = ([a, b, c, d]: Matrix) => a * d - b * c

/** Release from rest at angle q0 and record every step. */
export function trajectory(method: Method, q0: number, h: number, steps: number) {
  const q = new Float64Array(steps + 1),
    p = new Float64Array(steps + 1),
    error = new Float64Array(steps + 1)
  const at = { q: Float64Array.of(q0), p: Float64Array.of(0) }
  const start = energy(q0, 0)
  q[0] = q0
  for (let i = 1; i <= steps; i++) {
    advance(method, at, h)
    q[i] = at.q[0]
    p[i] = at.p[0]
    error[i] = energy(q[i], p[i]) - start
  }
  return { q, p, error }
}

/** Points on a circle in the (q, p) plane, counterclockwise. */
export function disc(q0: number, radius: number, count: number): Cloud {
  const angle = (2 * Math.PI) / count
  return {
    q: Float64Array.from({ length: count }, (_, i) => q0 + radius * Math.cos(angle * i)),
    p: Float64Array.from({ length: count }, (_, i) => radius * Math.sin(angle * i)),
  }
}
/** Shoelace area of the polygon through every `skip`-th point. */
export function area({ q, p }: Cloud, skip = 1) {
  let sum = 0
  // Shifting the origin to the first vertex avoids cancellation once q has grown by many turns.
  for (let i = 0; i < q.length; i += skip) {
    const j = i + skip < q.length ? i + skip : 0
    sum += (q[i] - q[0]) * (p[j] - p[0]) - (q[j] - q[0]) * (p[i] - p[0])
  }
  return sum / 2
}
/** Area relative to the starting disc. Recomputing with every other vertex estimates the polygon error.
 * Once neighbouring vertices drift far apart the polygon no longer traces the image of the circle. */
export function areaRatio(cloud: Cloud, start: Cloud) {
  const { q, p } = cloud
  const ratio = area(cloud) / area(start)
  const error = Math.abs(ratio - area(cloud, 2) / area(start, 2))
  let gap = 0
  for (let i = 0; i < q.length; i++) {
    const j = (i + 1) % q.length
    gap = Math.max(gap, Math.hypot(q[j] - q[i], p[j] - p[i]))
  }
  return { ratio, error, reliable: gap < 0.5 && error < 0.03 }
}

const copy = ({ q, p }: Cloud): Cloud => ({ q: q.slice(), p: p.slice() })
/** Carry a disc along with the method. Checkpoints keep seeking to any step cheap. */
export function carry(method: Method, q0: number, h: number, radius: number, count: number) {
  const stride = 32
  const saved = [disc(q0, radius, count)]
  return (n: number) => {
    const k = Math.floor(n / stride)
    while (saved.length <= k) {
      const next = copy(saved[saved.length - 1])
      for (let i = 0; i < stride; i++) advance(method, next, h)
      saved.push(next)
    }
    const cloud = copy(saved[k])
    for (let i = k * stride; i < n; i++) advance(method, cloud, h)
    return cloud
  }
}

/** Arithmetic–geometric mean, which converges quadratically. */
export function agm(a: number, b: number) {
  for (let i = 0; i < 40 && Math.abs(a - b) > 1e-15 * a; i++) [a, b] = [(a + b) / 2, Math.sqrt(a * b)]
  return a
}
/** Exact period 4K(k) of a swing with amplitude 0 < q0 < π, where k = sin(q0/2). */
export const period = (q0: number) => (2 * Math.PI) / agm(1, Math.cos(q0 / 2))

/** Exact solution released from rest: sin(q/2) = k cd(t, k), evaluated by descending Landen steps. */
export function exact(q0: number, t: number) {
  const k = Math.sin(q0 / 2),
    k1 = Math.cos(q0 / 2)
  const a = [1],
    c = [k]
  let b = k1
  while (Math.abs(c[c.length - 1]) > 1e-15 && a.length < 20) {
    const last = a[a.length - 1]
    a.push((last + b) / 2)
    c.push((last - b) / 2)
    b = Math.sqrt(last * b)
  }
  const top = a.length - 1
  // Reduce t first so the angle doubling below stays accurate at late times.
  let phi = 2 ** top * a[top] * (t % period(q0))
  for (let i = top; i > 0; i--) phi = (phi + Math.asin((c[i] / a[i]) * Math.sin(phi))) / 2
  const sn = Math.sin(phi),
    dn = Math.sqrt(1 - k * k * sn * sn)
  return { q: 2 * Math.asin((k * Math.cos(phi)) / dn), p: (-2 * k * k1 * sn) / dn }
}

/** First full oscillation of a computed swing, from linearly interpolated zeros of q. */
export function measuredPeriod(q: Float64Array, h: number) {
  const zeros: number[] = []
  for (let i = 1; i < q.length && zeros.length < 3; i++) {
    if (Math.abs(q[i]) > Math.PI) return null
    if (q[i - 1] > 0 !== q[i] > 0) zeros.push(h * (i - 1 + q[i - 1] / (q[i - 1] - q[i])))
  }
  return zeros.length === 3 ? zeros[2] - zeros[0] : null
}

/** Normalized Ricci flow on the sphere for rotationally symmetric metrics g = e^{2u} g0.
 * Here g0 is the unit round metric, x = cos θ and u = u(x), so
 *   K = e^{-2u}(1 − Δ0 u),   u_t = K̄ − K,   K̄ = 4π / area.
 * The unknown is F = e^{2u}, which obeys F_t = Δ0 ln F + 2 K̄ F − 2. Collocation at
 * Gauss–Legendre nodes integrates Δ0 of any polynomial to zero, so both the area and
 * ∫K dA are kept to rounding error by every Runge–Kutta step. */
export const order = 40
export const frames = 100
export const horizon = 1.6
export const shapes = ['dumbbell', 'pear', 'bumps', 'mobius'] as const
export type Shape = (typeof shapes)[number]
/** Legendre degree of the initial bump. */
export const degree: Record<Shape, number> = { mobius: 1, dumbbell: 2, pear: 3, bumps: 4 }
/** A quadratic clock: most of the reshaping happens before t = 0.2. */
export const clock = (progress: number) => horizon * (progress / frames) ** 2

export function legendre(x: number, n: number) {
  const p = [1, x]
  for (let l = 1; l < n; l++) p.push(((2 * l + 1) * x * p[l] - l * p[l - 1]) / (l + 1))
  return p.slice(0, n + 1)
}

export type Grid = { x: number[]; w: number[]; p: number[][]; lap: Float64Array }
const grids = new Map<number, Grid>()
/** Gauss–Legendre nodes, weights and the round Laplacian on polynomials of degree < n. */
export function gauss(n: number): Grid {
  const known = grids.get(n)
  if (known) return known
  const x: number[] = [],
    w: number[] = []
  for (let i = 0; i < n; i++) {
    let z = Math.cos((Math.PI * (i + 0.75)) / (n + 0.5)),
      slope = 1
    for (let k = 0; k < 8; k++) {
      const p = legendre(z, n)
      slope = (n * (z * p[n] - p[n - 1])) / (z * z - 1)
      z -= p[n] / slope
    }
    x.push(z)
    w.push(2 / ((1 - z * z) * slope * slope))
  }
  const p = x.map((z) => legendre(z, n - 1))
  const lap = new Float64Array(n * n)
  for (let i = 0; i < n; i++)
    for (let j = 0; j < n; j++) {
      let sum = 0
      for (let l = 1; l < n; l++) sum -= l * (l + 1) * (l + 0.5) * p[i][l] * p[j][l]
      lap[i * n + j] = sum * w[j]
    }
  const grid = { x, w, p, lap }
  grids.set(n, grid)
  return grid
}

/** Unscaled initial exponent. The l = 1 member is an exact conformal map of the round sphere. */
export function initial(shape: Shape, amp: number, x: number) {
  if (shape === 'mobius') return -Math.log(Math.cosh(amp) - x * Math.sinh(amp))
  const l = degree[shape]
  return amp * legendre(x, l)[l]
}

const dot = (a: ArrayLike<number>, b: ArrayLike<number>) => {
  let sum = 0
  for (let i = 0; i < a.length; i++) sum += a[i] * b[i]
  return sum
}

/** Integrate from nodal values of u and return u at the requested times, scaled to area 4π. */
export function flow(u0: number[], times: number[]) {
  const n = u0.length
  const { w, lap } = gauss(n)
  let F = Float64Array.from(u0, (u) => Math.exp(2 * u))
  const area = dot(w, F)
  F = F.map((f) => (2 * f) / area)
  const log = new Float64Array(n)
  const rate = (f: Float64Array, out: Float64Array) => {
    for (let i = 0; i < n; i++) log[i] = Math.log(f[i])
    const mean = 2 / dot(w, f)
    for (let i = 0; i < n; i++) {
      let sum = 0
      for (let j = 0; j < n; j++) sum += lap[i * n + j] * log[j]
      out[i] = sum - 2 + 2 * mean * f[i]
    }
    return out
  }
  const k = Array.from({ length: 4 }, () => new Float64Array(n))
  const stage = new Float64Array(n)
  const move = (d: Float64Array, h: number) => {
    for (let i = 0; i < n; i++) stage[i] = F[i] + h * d[i]
    return stage
  }
  let t = 0,
    still = false
  return times.map((goal) => {
    while (!still && goal - t > 1e-13) {
      rate(F, k[0])
      // A constant-curvature metric does not move. Stop before rounding noise is all that is left.
      still = k[0].every((v) => Math.abs(v) < 1e-10)
      if (still) break
      // Largest eigenvalue of the linearized operator is n(n−1)/min F. RK4 is stable up to 2.78.
      const h = Math.min(goal - t, (2.4 * Math.min(...F)) / (n * (n - 1)))
      rate(move(k[0], h / 2), k[1])
      rate(move(k[1], h / 2), k[2])
      rate(move(k[2], h), k[3])
      for (let i = 0; i < n; i++) F[i] += (h / 6) * (k[0][i] + 2 * k[1][i] + 2 * k[2][i] + k[3][i])
      t += h
    }
    return Array.from(F, (f) => Math.log(f) / 2)
  })
}

const samples = 180
/** P_l, Δ0 P_l and sin²θ P_l′ at every degree of colatitude, for evaluating the interpolant. */
const tables = new Map<number, { p: number[]; lap: number[]; rise: number[] }[]>()
function table(n: number) {
  const known = tables.get(n)
  if (known) return known
  const rows = Array.from({ length: samples + 1 }, (_, i) => {
    const p = legendre(Math.cos((Math.PI * i) / samples), n)
    return {
      p: p.slice(0, n),
      lap: Array.from({ length: n }, (_, l) => -l * (l + 1) * p[l]),
      rise: Array.from({ length: n }, (_, l) =>
        l ? ((l * (l + 1)) / (2 * l + 1)) * (p[l - 1] - p[l + 1]) : 0,
      ),
    }
  })
  tables.set(n, rows)
  return rows
}

export type Profile = {
  theta: number[]
  u: number[]
  K: number[]
  /** Radius e^u sin θ of each parallel, and its derivative dr/ds along a meridian. */
  r: number[]
  slope: number[]
}
/** Evaluate the metric at colatitudes 0°, 1°, …, 180° from its nodal values. */
export function profile(u: number[]): Profile {
  const n = u.length
  const { w, p } = gauss(n)
  const c = Array.from({ length: n }, (_, l) => {
    let sum = 0
    for (let i = 0; i < n; i++) sum += w[i] * p[i][l] * u[i]
    return (l + 0.5) * sum
  })
  const out: Profile = { theta: [], u: [], K: [], r: [], slope: [] }
  table(n).forEach((row, i) => {
    const theta = (Math.PI * i) / samples
    const v = dot(c, row.p)
    out.theta.push(theta)
    out.u.push(v)
    out.K.push(Math.exp(-2 * v) * (1 - dot(c, row.lap)))
    out.r.push(Math.exp(v) * Math.sin(theta))
    out.slope.push(Math.cos(theta) - dot(c, row.rise))
  })
  return out
}

/** Area and ∫K dA by Simpson's rule in θ, independent of the quadrature used by the solver. */
export function totals({ theta, u, K }: Profile) {
  let area = 0,
    curvature = 0
  for (let i = 0; i <= samples; i++) {
    const weight = i === 0 || i === samples ? 1 : i % 2 ? 4 : 2
    const dA = ((2 * Math.PI * Math.PI) / samples / 3) * weight * Math.exp(2 * u[i]) * Math.sin(theta[i])
    area += dA
    curvature += K[i] * dA
  }
  return { area, curvature }
}

/** Surface of revolution with meridian (z, r). It exists in Euclidean space only if |dr/ds| ≤ 1. */
export function embed({ u, r, slope }: Profile) {
  const steepest = Math.max(...slope.map(Math.abs))
  if (steepest > 1 + 1e-7) return { steepest, z: null }
  const speed = slope.map((s, i) => Math.exp(u[i]) * Math.sqrt(Math.max(0, 1 - s * s)))
  const z = [0]
  for (let i = 1; i < r.length; i++) z.push(z[i - 1] + ((speed[i - 1] + speed[i]) * Math.PI) / samples / 2)
  const middle = z[z.length - 1] / 2
  return { steepest, z: z.map((v) => v - middle) }
}

export type Frame = { t: number; profile: Profile; low: number; high: number }
const cache = new Map<string, Frame[]>()
/** The whole trajectory, computed once per initial shape. */
export function trajectory(shape: Shape, amp: number, n = order) {
  const key = shape + amp + '/' + n
  const known = cache.get(key)
  if (known) return known
  const times = Array.from({ length: frames + 1 }, (_, i) => clock(i))
  const states = flow(
    gauss(n).x.map((x) => initial(shape, amp, x)),
    times,
  )
  const run = states.map((u, i) => {
    const p = profile(u)
    return { t: times[i], profile: p, low: Math.min(...p.K), high: Math.max(...p.K) }
  })
  if (cache.size >= 16) cache.delete(cache.keys().next().value!)
  cache.set(key, run)
  return run
}

/** −d/dt ln(max K − min K) from neighbouring frames, or null once K is constant. */
export function decay(run: Frame[], i: number) {
  const a = run[Math.max(0, i - 1)],
    b = run[Math.min(run.length - 1, i + 1)]
  const before = a.high - a.low,
    after = b.high - b.low
  return after < 1e-7 ? null : Math.log(before / after) / (b.t - a.t)
}

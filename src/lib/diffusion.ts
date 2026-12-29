// Brownian motion on the unit sphere with generator ½Δ, so a short step has variance t per tangent direction.
// Points are [x, y, z] in a right-handed frame with the north pole at +z.
export type Point = readonly [number, number, number]
export type Source = { at: Point; weight: number }
export type Drive = 'sde' | 'ode' | 'off'
export type Start = 'kernel' | 'uniform'
export type Run = { sources: Source[]; reverse: boolean; drive: Drive; start: Start; count: number }

export const horizon = 2
/** The score grows like 1/√t near the data, so the reverse process stops here. */
export const cutoff = 0.02
export const frames = 100
/** √t moves linearly with the frame number in both directions. */
export const clock = (reverse: boolean, k: number) =>
  horizon * (reverse ? 1 - (1 - Math.sqrt(cutoff / horizon)) * (k / frames) : k / frames) ** 2

/** Smallest L with exp(−L(L+1)t/2) ≤ e⁻³⁶, which is below double precision. */
export const order = (t: number) => Math.ceil((Math.sqrt(1 + 288 / t) - 1) / 2)

/**
 * Heat kernel p and dp/du at u = cos θ. The Legendre series loses its relative accuracy where p is tiny,
 * so short times use the same sum rewritten with the Mehler–Dirichlet integral and Poisson summation.
 * Every dominant term of that integral is positive.
 */
export function heat(t: number): (u: number) => readonly [number, number] {
  if (t >= 0.3) {
    const c = Array.from(
      { length: order(t) + 1 },
      (_, l) => ((2 * l + 1) / (4 * Math.PI)) * Math.exp((-l * (l + 1) * t) / 2),
    )
    return (u) => {
      let p = c[0],
        slope = 0,
        a = 1,
        b = u,
        da = 0,
        db = 1
      for (let l = 1; l < c.length; l++) {
        p += c[l] * b
        slope += c[l] * db
        const next = ((2 * l + 1) * u * b - l * a) / (l + 1),
          dnext = da + (2 * l + 1) * b
        a = b
        b = next
        da = db
        db = dnext
      }
      return [p, slope]
    }
  }
  const n = Math.max(24, Math.ceil(4.4 / Math.sqrt(t)))
  const nodes = Array.from({ length: n }, (_, j) => Math.cos(((j + 0.5) * Math.PI) / (2 * n)))
  const scale = ((2 * Math.exp(t / 8)) / (2 * Math.PI * t) ** 1.5) * (Math.PI / (2 * n))
  return (u) => {
    const c = Math.max(1e-8, Math.sqrt((1 + u) / 2))
    let p = 0,
      slope = 0
    for (const node of nodes) {
      const x = c * node,
        s = Math.sqrt(1 - x * x),
        a = 2 * Math.acos(x),
        b = 2 * Math.PI - a
      const ea = Math.exp((-a * a) / (2 * t)),
        eb = Math.exp((-b * b) / (2 * t))
      const wave = a * ea + b * eb
      p += wave / s
      slope -= (((1 - (a * a) / t) * ea - (1 - (b * b) / t) * eb) / s - (wave * x) / (2 * s * s)) * (node / s)
    }
    return [scale * p, (scale * slope) / (2 * c)]
  }
}
/** Leading short-time term, away from the antipode. Its θ-derivative is −θ/t + (1/θ − cot θ)/2. */
export const shortTime = (theta: number, t: number) =>
  (Math.sqrt(theta / Math.sin(theta)) * Math.exp((-theta * theta) / (2 * t))) / (2 * Math.PI * t)

/** Tangent vector ∇ log p of a mixture of heat kernels at the point x. */
export function scoreField(t: number, sources: readonly Source[]) {
  const kernel = heat(t)
  return (x: Point): [number, number, number] => {
    let total = 0
    const g: [number, number, number] = [0, 0, 0]
    for (const { at, weight } of sources) {
      const u = Math.max(-1, Math.min(1, at[0] * x[0] + at[1] * x[1] + at[2] * x[2]))
      const [p, slope] = kernel(u)
      total += weight * p
      for (let i = 0; i < 3; i++) g[i] += weight * slope * (at[i] - u * x[i])
    }
    for (let i = 0; i < 3; i++) g[i] /= total
    return g
  }
}
/** Follow the great circle that leaves x with velocity v for one unit of time. */
export function exp(x: Point, v: Point): [number, number, number] {
  const r = Math.hypot(v[0], v[1], v[2])
  const c = Math.cos(r),
    s = r < 1e-9 ? 1 : Math.sin(r) / r
  return [c * x[0] + s * v[0], c * x[1] + s * v[1], c * x[2] + s * v[2]]
}

/** P(angle to `axis` ≤ θ) as a function of cos θ, for the mixture at time t. */
export function angleCdf(t: number, sources: readonly Source[], axis: Point = [0, 0, 1]) {
  const L = order(t)
  const c = new Float64Array(L + 1)
  for (const { at, weight } of sources) {
    const w = at[0] * axis[0] + at[1] * axis[1] + at[2] * axis[2]
    let a = 1,
      b = w
    for (let l = 1; l <= L; l++) {
      c[l] += (weight / 2) * b * Math.exp((-l * (l + 1) * t) / 2)
      const next = ((2 * l + 1) * w * b - l * a) / (l + 1)
      a = b
      b = next
    }
  }
  return (u: number) => {
    let sum = (1 - u) / 2,
      a = 1,
      b = u
    for (let l = 1; l <= L; l++) {
      const next = ((2 * l + 1) * u * b - l * a) / (l + 1)
      sum += c[l] * (a - next)
      a = b
      b = next
    }
    return sum
  }
}
export const meanCos = (t: number, sources: readonly Source[]) =>
  Math.exp(-t) * sources.reduce((sum, { at, weight }) => sum + weight * at[2], 0)
/** Mean distance to a single source, from E[θ] = ∫ P(angle > θ) dθ with Simpson's rule. */
export function meanAngle(t: number, n = 400) {
  if (!t) return 0
  const cdf = angleCdf(t, [{ at: [0, 0, 1], weight: 1 }])
  let sum = 0
  for (let i = 0; i <= n; i++)
    sum += (i % n ? (i % 2 ? 4 : 2) : 1) * (1 - cdf(Math.cos((Math.PI * i) / n)))
  return (sum * Math.PI) / (3 * n)
}
/** Probability of ending nearer to the first of two sources than to the second. */
export function nearFirst(t: number, [a, b]: readonly Source[]) {
  const d = a.at.map((v, i) => v - b.at[i])
  const l = Math.hypot(...d)
  return angleCdf(t, [a, b], [d[0] / l, d[1] / l, d[2] / l])(0)
}

export function random(seed: number) {
  let s = seed | 0
  return () => {
    s = (s + 0x6d2b79f5) | 0
    let r = Math.imul(s ^ (s >>> 15), 1 | s)
    r = (r + Math.imul(r ^ (r >>> 7), 61 | r)) ^ r
    return ((r ^ (r >>> 14)) >>> 0) / 4294967296
  }
}
/** A point at polar angle acos u and azimuth φ around the given axis. */
export function around([x, y, z]: Point, u: number, phi: number): [number, number, number] {
  const side = z < 0 ? -1 : 1,
    a = -1 / (side + z),
    b = x * y * a
  const r = Math.sqrt(Math.max(0, 1 - u * u)),
    p = r * Math.cos(phi),
    q = r * Math.sin(phi)
  return [
    u * x + p * (1 + side * x * x * a) + q * b,
    u * y + p * side * b + q * (side + y * y * a),
    u * z - p * side * x - q * y,
  ]
}

type Step = { frame: number; from: number; to: number; score: ReturnType<typeof scoreField> | null }
/** Substeps stay below 0.01 in t. Going backwards they also remove at most 5% of the remaining time. */
function schedule({ sources, reverse, drive }: Run) {
  const steps: Step[] = []
  for (let k = 1; k <= frames; k++) {
    const a = clock(reverse, k - 1),
      b = clock(reverse, k)
    const m = Math.ceil(Math.abs(b - a) / Math.min(0.01, reverse ? 0.05 * b : 1) - 1e-9)
    for (let j = 0; j < m; j++) {
      const from = a + ((b - a) * j) / m,
        to = a + ((b - a) * (j + 1)) / m
      const score = reverse && drive !== 'off' ? scoreField(from, sources) : null
      steps.push({ frame: j === m - 1 ? k : 0, from, to, score })
    }
  }
  return steps
}
/** Positions of every particle at each frame, stored as x, y, z triples. */
export function simulate(run: Run): Float64Array[] {
  const { sources, reverse, drive, start, count } = run
  const steps = schedule(run)
  const out = Array.from({ length: frames + 1 }, () => new Float64Array(3 * count))
  const cdf = angleCdf(horizon, [{ at: [0, 0, 1], weight: 1 }])
  for (let i = 0; i < count; i++) {
    // One stream per particle keeps existing paths unchanged when more particles are added.
    const uniform = random(Math.imul(i + 1, 0x9e3779b1) ^ 0x51ab)
    let spare: number | null = null
    const normal = () => {
      if (spare !== null) {
        const value = spare
        spare = null
        return value
      }
      const r = Math.sqrt(-2 * Math.log(1 - uniform())),
        angle = 2 * Math.PI * uniform()
      spare = r * Math.sin(angle)
      return r * Math.cos(angle)
    }
    const pick = uniform(),
      level = uniform(),
      phi = 2 * Math.PI * uniform()
    let home = sources[0].at
    if (sources.length > 1 && pick >= sources[0].weight) home = sources[1].at
    let x: Point = home
    if (reverse) {
      let low = -1,
        high = 1
      if (start === 'uniform') low = high = 1 - 2 * level
      for (let j = 0; j < 50 && high > low; j++) {
        const mid = (low + high) / 2
        if (cdf(mid) > level) low = mid
        else high = mid
      }
      x = around(start === 'uniform' ? [0, 0, 1] : home, (low + high) / 2, phi)
    }
    out[0].set(x, 3 * i)
    for (const { frame, from, to, score } of steps) {
      const dt = Math.abs(from - to)
      const g = score?.(x) ?? [0, 0, 0]
      // DDIM and DDPM coefficients: both updates are exact for a point source in flat space.
      const pull = drive === 'ode' ? from - Math.sqrt(from * to) : dt
      const noise = !score ? Math.sqrt(dt) : drive === 'ode' ? 0 : Math.sqrt((dt * to) / from)
      let a = pull * g[0],
        b = pull * g[1],
        c = pull * g[2]
      if (noise) {
        const e = normal(),
          f = normal(),
          h = normal()
        const along = e * x[0] + f * x[1] + h * x[2]
        a += noise * (e - along * x[0])
        b += noise * (f - along * x[1])
        c += noise * (h - along * x[2])
      }
      x = exp(x, [a, b, c])
      if (frame) out[frame].set(x, 3 * i)
    }
  }
  return out
}

/** Largest gap between the sorted sample of cos θ and a continuous distribution of θ. */
export function ksDistance(cosines: ArrayLike<number>, cdf: (u: number) => number) {
  const sorted = Float64Array.from(cosines).sort().reverse()
  let gap = 0
  sorted.forEach((u, i) => {
    const f = cdf(u)
    gap = Math.max(gap, f - i / sorted.length, (i + 1) / sorted.length - f)
  })
  return gap
}
/** Asymptotic 5% critical value of the one-sample Kolmogorov–Smirnov test. */
export const ksCritical = (n: number) => 1.358 / Math.sqrt(n)

/** One-dimensional Gaussians as points (μ, σ) of the upper half-plane.
 * Fisher metric ds² = (dμ² + 2dσ²)/σ². With u = μ/√2 it is twice the hyperbolic metric, so K = −1/2. */
export type Gauss = { mu: number; sigma: number }
export type Tangent = { mu: number; sigma: number }

const root2 = Math.SQRT2
const norm = 1 / Math.sqrt(2 * Math.PI)
export const density = ({ mu, sigma }: Gauss, x: number) =>
  (norm / sigma) * Math.exp(-0.5 * ((x - mu) / sigma) ** 2)

export const fisherNorm = ({ sigma }: Gauss, v: Tangent) =>
  Math.sqrt(v.mu * v.mu + 2 * v.sigma * v.sigma) / sigma

/** Hyperbolic distance in the (μ/√2, σ) half-plane. The asinh form stays accurate for close points. */
const hyperbolic = (a: Gauss, b: Gauss) =>
  2 * Math.asinh(Math.hypot((b.mu - a.mu) / root2, b.sigma - a.sigma) / (2 * Math.sqrt(a.sigma * b.sigma)))
export const fisherRao = (a: Gauss, b: Gauss) => root2 * hyperbolic(a, b)

/** Point at fraction t of the Fisher length. 1/σ and μ/σ are linear functions on the hyperboloid model, where
 * a geodesic is a sinh-weighted sum of its endpoints. Vertical geodesics therefore need no special case. */
export function fisherPath(a: Gauss, b: Gauss, t: number): Gauss {
  const d = hyperbolic(a, b)
  const weight = (s: number) => (d < 1e-9 ? s : Math.sinh(s * d) / Math.sinh(d))
  const i = weight(1 - t) / a.sigma,
    j = weight(t) / b.sigma
  return { mu: (i * a.mu + j * b.mu) / (i + j), sigma: 1 / (i + j) }
}
/** Geodesic semicircle in the (μ/√2, σ) plane. The centre lies on σ = 0 and is given in units of μ. */
export function semicircle(a: Gauss, b: Gauss) {
  const gap = b.mu - a.mu
  if (Math.abs(gap) < 1e-9) return null
  const centre = (a.mu + b.mu) / 2 + (b.sigma ** 2 - a.sigma ** 2) / gap
  return { centre, radius: Math.hypot((a.mu - centre) / root2, a.sigma) }
}

export const wasserstein = (a: Gauss, b: Gauss) => Math.hypot(b.mu - a.mu, b.sigma - a.sigma)
export const wassersteinPath = (a: Gauss, b: Gauss, t: number): Gauss => ({
  mu: (1 - t) * a.mu + t * b.mu,
  sigma: (1 - t) * a.sigma + t * b.sigma,
})

export const mixture = (a: Gauss, b: Gauss, t: number, x: number) =>
  (1 - t) * density(a, x) + t * density(b, x)
/** Mean and standard deviation of the mixture. The mixture itself is usually not Gaussian. */
export const mixtureMoments = (a: Gauss, b: Gauss, t: number): Gauss => ({
  mu: (1 - t) * a.mu + t * b.mu,
  sigma: Math.sqrt((1 - t) * a.sigma ** 2 + t * b.sigma ** 2 + t * (1 - t) * (b.mu - a.mu) ** 2),
})
/** Count maxima of the mixture. Every critical point lies between the two means. */
export function mixtureModes(a: Gauss, b: Gauss, t: number, steps = 2000) {
  if (t <= 0 || t >= 1 || a.mu === b.mu) return 1
  const slope = (x: number) =>
    ((1 - t) * (a.mu - x) * density(a, x)) / a.sigma ** 2 + (t * (b.mu - x) * density(b, x)) / b.sigma ** 2
  const [lo, hi] = a.mu < b.mu ? [a.mu, b.mu] : [b.mu, a.mu]
  let modes = 0,
    rising = true
  for (let i = 1; i <= steps; i++) {
    const up = i < steps && slope(lo + ((hi - lo) * i) / steps) > 0
    if (rising && !up) modes++
    rising = up
  }
  return modes
}

/** KL(p‖q) = ∫ p ln(p/q) in nats. */
export function kl(p: Gauss, q: Gauss) {
  const s = (p.sigma - q.sigma) / q.sigma
  // (r² − 1)/2 − ln r with r = 1 + s, arranged to avoid cancellation when p is close to q.
  return s + (s * s) / 2 - Math.log1p(s) + (p.mu - q.mu) ** 2 / (2 * q.sigma ** 2)
}
/** Add up √(KL(p‖q) + KL(q‖p)) over short steps of the geodesic. The sum tends to its Fisher length. */
export function lengthFromKL(a: Gauss, b: Gauss, steps = 800) {
  let sum = 0,
    p = a
  for (let i = 1; i <= steps; i++) {
    const q = fisherPath(a, b, i / steps)
    sum += Math.sqrt(kl(p, q) + kl(q, p))
    p = q
  }
  return sum
}

/** Positions of `count` equal parcels of mass, read from a tabulated distribution function. */
export function quantiles(p: (x: number) => number, lo: number, hi: number, count: number, cells = 4000) {
  const h = (hi - lo) / cells
  const cdf = new Float64Array(cells + 1)
  let left = p(lo)
  for (let i = 1; i <= cells; i++) {
    const right = p(lo + i * h)
    cdf[i] = cdf[i - 1] + (h * (left + right)) / 2
    left = right
  }
  const out = new Float64Array(count)
  for (let k = 0, i = 1; k < count; k++) {
    const level = ((k + 0.5) / count) * cdf[cells]
    while (cdf[i] < level) i++
    out[k] = lo + h * (i - 1 + (level - cdf[i - 1]) / (cdf[i] - cdf[i - 1]))
  }
  return out
}
/** W₂ by pairing equal parcels from left to right, without using the Gaussian formula. */
export function wassersteinByPairing(a: Gauss, b: Gauss, count = 2000) {
  const parcels = (g: Gauss) =>
    quantiles((x) => density(g, x), g.mu - 9 * g.sigma, g.mu + 9 * g.sigma, count)
  const x = parcels(a),
    y = parcels(b)
  return Math.sqrt(x.reduce((sum, v, i) => sum + (v - y[i]) ** 2, 0) / count)
}

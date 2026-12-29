import test from 'node:test'
import assert from 'node:assert/strict'
import {
  density,
  fisherNorm,
  fisherPath,
  fisherRao,
  kl,
  lengthFromKL,
  mixture,
  mixtureModes,
  mixtureMoments,
  quantiles,
  semicircle,
  wasserstein,
  wassersteinByPairing,
  wassersteinPath,
} from '../src/lib/information.ts'

const near = (a, b, tol, note = '') => assert.ok(Math.abs(a - b) <= tol, `${note} ${a} vs ${b}`)
const g = (mu, sigma) => ({ mu, sigma })
let seed = 7
const random = () => {
  seed = (seed * 1103515245 + 12345) % 2147483648
  return seed / 2147483648
}
const draw = () => g(6 * random() - 3, 0.2 + 1.3 * random())
const pairs = [
  [g(-2, 0.5), g(2, 0.5)],
  [g(-3, 0.2), g(3, 1.5)],
  [g(0, 0.3), g(0, 1.2)],
  [g(1, 1), g(1 + 1e-7, 0.4)],
  ...Array.from({ length: 12 }, () => [draw(), draw()]),
]
const simpson = (f, a, b, n = 2000) => {
  const h = (b - a) / n
  let sum = f(a) + f(b)
  for (let i = 1; i < n; i++) sum += (i % 2 ? 4 : 2) * f(a + i * h)
  return (sum * h) / 3
}
const lengthOf = (path, n = 1000) => {
  const h = 1e-5
  return simpson(
    (t) => {
      const [p, q, r] = [path(t - h), path(t), path(t + h)]
      return fisherNorm(q, g((r.mu - p.mu) / (2 * h), (r.sigma - p.sigma) / (2 * h)))
    },
    0,
    1,
    n,
  )
}

test('The Fisher metric is the variance of the score and has curvature −1/2', () => {
  const p = g(0.3, 0.7)
  const score = [(x) => (x - p.mu) / p.sigma ** 2, (x) => (x - p.mu) ** 2 / p.sigma ** 3 - 1 / p.sigma]
  const metric = score.map((a) =>
    score.map((b) => simpson((x) => a(x) * b(x) * density(p, x), p.mu - 8, p.mu + 8)),
  )
  near(metric[0][0], 1 / p.sigma ** 2, 1e-10)
  near(metric[1][1], 2 / p.sigma ** 2, 1e-10)
  near(metric[0][1], 0, 1e-10)
  near(fisherNorm(p, g(1, 0)) ** 2, metric[0][0], 1e-10)
  near(fisherNorm(p, g(0, 1)) ** 2, metric[1][1], 1e-10)
  // For E dμ² + G dσ² that depends on σ alone, K = −(E_σ/√(EG))_σ / (2√(EG)).
  const E = (s) => fisherNorm(g(0, s), g(1, 0)) ** 2,
    area = (s) => Math.sqrt(E(s) * fisherNorm(g(0, s), g(0, 1)) ** 2)
  const h = 1e-3
  const flux = (s) => (E(s + h) - E(s - h)) / (2 * h) / area(s)
  for (const s of [0.5, 1, 2]) near(-(flux(s + h) - flux(s - h)) / (2 * h) / (2 * area(s)), -0.5, 1e-4)
})

test('Fisher–Rao geodesics solve the geodesic equation at constant speed on a semicircle', () => {
  const h = 1e-4
  for (const [a, b] of pairs) {
    const d = fisherRao(a, b)
    const circle = semicircle(a, b)
    for (const t of [0, 0.13, 0.5, 0.8, 1]) {
      const [p, q, r] = [t - h, t, t + h].map((s) => fisherPath(a, b, s))
      const v = g((r.mu - p.mu) / (2 * h), (r.sigma - p.sigma) / (2 * h))
      const acc = g((r.mu - 2 * q.mu + p.mu) / h ** 2, (r.sigma - 2 * q.sigma + p.sigma) / h ** 2)
      const scale = 1e-5 * d * d * q.sigma
      near(acc.mu - (2 * v.mu * v.sigma) / q.sigma, 0, scale, 'μ equation')
      near(acc.sigma - v.sigma ** 2 / q.sigma + v.mu ** 2 / (2 * q.sigma), 0, scale, 'σ equation')
      near(fisherNorm(q, v), d, 1e-6 * d, 'speed')
      if (circle && circle.radius < 1e3)
        near(Math.hypot((q.mu - circle.centre) / Math.SQRT2, q.sigma), circle.radius, 1e-9 * circle.radius)
    }
    near(wasserstein(fisherPath(a, b, 0), a), 0, 1e-12)
    near(wasserstein(fisherPath(a, b, 1), b), 0, 1e-12)
  }
})

test('The closed distance equals the integrated length, and other routes are longer', () => {
  for (const [a, b] of pairs) {
    const d = fisherRao(a, b)
    const quotient = ((b.mu - a.mu) ** 2 + 2 * (b.sigma - a.sigma) ** 2) / (4 * a.sigma * b.sigma)
    near(d, Math.SQRT2 * Math.acosh(1 + quotient), 1e-10)
    near(lengthOf((t) => fisherPath(a, b, t)), d, 1e-7 * d)
    assert.ok(lengthOf((t) => wassersteinPath(a, b, t)) >= d - 1e-8)
    assert.ok(lengthOf((t) => mixtureMoments(a, b, t)) >= d - 1e-8)
  }
  near(fisherRao(g(-2, 0.5), g(2, 0.5)), Math.SQRT2 * Math.log(17 + Math.sqrt(288)), 1e-12)
  near(fisherPath(g(-2, 0.5), g(2, 0.5), 0.5).sigma, 1.5, 1e-12)
  near(fisherRao(g(1, 0.5), g(1, 2)), Math.SQRT2 * Math.log(4), 1e-12)
  near(fisherPath(g(1, 0.5), g(1, 2), 0.5).sigma, 1, 1e-12)
})

test('KL has the Fisher metric as its second-order term', () => {
  for (const [a, b] of pairs.slice(0, 2)) {
    const width = 12 * a.sigma
    const surprise = (g, x) => (x - g.mu) ** 2 / (2 * g.sigma ** 2) + Math.log(g.sigma)
    const integral = simpson(
      (x) => density(a, x) * (surprise(b, x) - surprise(a, x)),
      a.mu - width,
      a.mu + width,
    )
    near(integral, kl(a, b), 1e-9 * (1 + kl(a, b)))
  }
  const p = g(0.4, 0.8),
    v = g(0.6, 0.5)
  const defect = (h) => {
    const q = g(p.mu + h * v.mu, p.sigma + h * v.sigma)
    const square = (h * fisherNorm(p, v)) ** 2
    return [kl(p, q), (kl(p, q) + kl(q, p)) / 2].map((x) => Math.abs((2 * x) / square - 1))
  }
  const [one, sym] = defect(1e-2),
    [oneHalf, symHalf] = defect(5e-3)
  assert.ok(one < 0.05 && sym < 0.05)
  near(one / oneHalf, 2, 0.05)
  near(sym / symHalf, 2, 0.05)
  // Along the geodesic the symmetrised sum converges at second order.
  const [a, b] = pairs[1],
    d = fisherRao(a, b)
  near((lengthFromKL(a, b, 50) - d) / (lengthFromKL(a, b, 100) - d), 4, 0.02)
  near(lengthFromKL(a, b), d, 1e-4)
})

test('KL satisfies the generalised Pythagorean relation only at a right angle', () => {
  const p = g(1, 2),
    q = g(1, 1),
    r = g(0, 1)
  near(kl(p, r), kl(p, q) + kl(q, r), 1e-14)
  near(kl(p, r), (1 + 4 - 1 - Math.log(4)) / 2, 1e-14)
  assert.ok(Math.abs(kl(r, p) - kl(r, q) - kl(q, p)) > 0.3)
  const theta = (x) => [x.mu / x.sigma ** 2, -1 / (2 * x.sigma ** 2)],
    eta = (x) => [x.mu, x.mu ** 2 + x.sigma ** 2]
  for (let i = 0; i < 50; i++) {
    const [a, b, c] = [draw(), draw(), draw()]
    const cross = [0, 1].reduce((s, k) => s + (eta(a)[k] - eta(b)[k]) * (theta(b)[k] - theta(c)[k]), 0)
    near(kl(a, c) - kl(a, b) - kl(b, c), cross, 1e-9 * (1 + Math.abs(cross) + kl(a, c)))
  }
})

test('W₂ matches the pairing of equal parcels of mass', () => {
  for (const [a, b] of pairs) {
    const exact = wasserstein(a, b)
    const coarse = Math.abs(wassersteinByPairing(a, b, 500) - exact),
      fine = Math.abs(wassersteinByPairing(a, b, 4000) - exact)
    assert.ok(fine < 1e-3 * exact + 1e-9 && fine <= coarse + 1e-6, `${coarse} ${fine}`)
  }
  // Swapping two partners never lowers the cost.
  const [a, b] = pairs[1]
  const x = quantiles((z) => density(a, z), -5, 1, 200),
    y = quantiles((z) => density(b, z), -10, 16, 200)
  for (let i = 0; i < 199; i++)
    assert.ok(
      (x[i] - y[i + 1]) ** 2 + (x[i + 1] - y[i]) ** 2 >= (x[i] - y[i]) ** 2 + (x[i + 1] - y[i + 1]) ** 2,
    )
})

test('Both distances are metrics and their paths move at constant speed', () => {
  for (const d of [fisherRao, wasserstein])
    for (let i = 0; i < 300; i++) {
      const [a, b, c] = [draw(), draw(), draw()]
      near(d(a, b), d(b, a), 1e-14)
      assert.equal(d(a, a), 0)
      assert.ok(d(a, c) <= d(a, b) + d(b, c) + 1e-12)
    }
  for (const [a, b] of pairs) {
    near(fisherRao(fisherPath(a, b, 0.2), fisherPath(a, b, 0.9)), 0.7 * fisherRao(a, b), 1e-9)
    near(
      wasserstein(wassersteinPath(a, b, 0.2), wassersteinPath(a, b, 0.9)),
      0.7 * wasserstein(a, b),
      1e-9,
    )
  }
})

test('Changing units x → αx + β preserves Fisher–Rao and scales W₂ by |α|', () => {
  for (const [alpha, beta] of [
    [0.5, 0],
    [-3, 1.7],
    [100, -40],
  ]) {
    const move = (p) => g(alpha * p.mu + beta, Math.abs(alpha) * p.sigma)
    for (const [a, b] of pairs) {
      near(fisherRao(move(a), move(b)), fisherRao(a, b), 1e-10)
      near(kl(move(a), move(b)), kl(a, b), 1e-9 * (1 + kl(a, b)))
      near(wasserstein(move(a), move(b)), Math.abs(alpha) * wasserstein(a, b), 1e-10)
    }
  }
})

test('Mixtures have the stated moments, mode counts and m-geodesic track', () => {
  for (const [a, b] of pairs)
    for (const t of [0.1, 0.5, 0.8]) {
      const m = mixtureMoments(a, b, t)
      const moment = (k) => simpson((x) => x ** k * mixture(a, b, t, x), -16, 16, 6000)
      near(moment(0), 1, 1e-9)
      near(moment(1), m.mu, 1e-9)
      near(moment(2) - moment(1) ** 2, m.sigma ** 2, 1e-8)
      // The first two moments are linear in t, so (mean, sd) runs along a circle centred on σ = 0.
      const second = (g) => g.mu ** 2 + g.sigma ** 2
      near(second(m), (1 - t) * second(a) + t * second(b), 1e-12)
    }
  // Equal weights and equal widths split into two modes exactly when the gap exceeds 2σ.
  for (const s of [0.3, 0.8]) {
    assert.equal(mixtureModes(g(-0.995 * s, s), g(0.995 * s, s), 0.5), 1)
    assert.equal(mixtureModes(g(-1.02 * s, s), g(1.02 * s, s), 0.5), 2)
  }
  assert.equal(mixtureModes(g(0, 0.2), g(0, 1.5), 0.5), 1)
  // Midpoint variances for equal widths: σ² + Δ²/4, σ² + Δ²/8 and σ².
  const [a, b] = pairs[0]
  near(mixtureMoments(a, b, 0.5).sigma ** 2, 0.25 + 4, 1e-12)
  near(fisherPath(a, b, 0.5).sigma ** 2, 0.25 + 2, 1e-12)
  near(wassersteinPath(a, b, 0.5).sigma ** 2, 0.25, 1e-12)
})

test('Peaks at either end are counted at every slider position', () => {
  // The last sample can land one rounding step short of the right mean, where the slope looks positive.
  for (let i = -30; i <= 30; i++)
    for (let j = -30; j <= 30; j++) {
      if (Math.abs(i - j) < 12) continue
      assert.equal(mixtureModes(g(i / 10, 0.5), g(j / 10, 0.5), 0.5), 2, i + ' ' + j)
      assert.equal(mixtureModes(g(i / 10, 0.2), g(j / 10, 0.25), 0.5), 2, i + ' ' + j)
    }
})

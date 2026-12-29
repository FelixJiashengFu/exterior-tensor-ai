import test from 'node:test'
import assert from 'node:assert/strict'
import {
  clock,
  decay,
  embed,
  flow,
  gauss,
  initial,
  legendre,
  order,
  profile,
  shapes,
  totals,
  trajectory,
} from '../src/lib/ricci.ts'

const near = (a, b, tol, note) => assert.ok(Math.abs(a - b) <= tol, `${note ?? ''} ${a} vs ${b}`)
const nodal = (f, n = order) => gauss(n).x.map(f)
const spread = (u) => {
  const { K } = profile(u)
  return Math.max(...K) - Math.min(...K)
}

test('Legendre polynomials are eigenfunctions of the discrete Laplacian with eigenvalue −l(l+1)', () => {
  const { w, lap } = gauss(order)
  near(
    w.reduce((a, b) => a + b),
    2,
    1e-13,
  )
  for (const l of [0, 1, 2, 7, 20, order - 1]) {
    const v = nodal((x) => legendre(x, l + 1)[l])
    for (let i = 0; i < order; i++) {
      let sum = 0
      for (let j = 0; j < order; j++) sum += lap[i * order + j] * v[j]
      near(sum, -l * (l + 1) * v[i], 1e-9)
    }
  }
})

test('Area and total curvature stay at 4π along every flow, measured by a separate quadrature', () => {
  for (const shape of shapes)
    for (const amp of [-0.6, 0.3, 1]) {
      const run = trajectory(shape, amp)
      for (const { profile: p } of run) {
        const { area, curvature } = totals(p)
        near(area / (4 * Math.PI), 1, 3e-7, shape)
        near(curvature / (4 * Math.PI), 1, 2e-6, shape)
      }
      // The solver's own quadrature conserves both to rounding error.
      const { x, w, lap } = gauss(order)
      const u = flow(
        x.map((z) => initial(shape, amp, z)),
        [0, 0.05, 1.6],
      )
      for (const state of u) {
        near(
          state.reduce((sum, v, i) => sum + w[i] * Math.exp(2 * v), 0),
          2,
          1e-12,
          shape,
        )
        const flux = w.reduce((sum, wi, i) => {
          let d = 0
          for (let j = 0; j < order; j++) d += lap[i * order + j] * state[j]
          return sum + wi * d
        }, 0)
        near(flux, 0, 1e-10, shape)
      }
    }
})

test('The computed path solves u_t = 1 − K and K_t = ΔK + 2K(K − 1)', () => {
  const t = 0.12,
    h = 1e-4
  const start = nodal((x) => initial('pear', 0.4, x) + initial('dumbbell', 0.3, x))
  const [a, b, c] = flow(start, [t - h, t, t + h])
  const { lap } = gauss(order)
  const curvature = (u) =>
    u.map((v, i) => {
      let d = 0
      for (let j = 0; j < order; j++) d += lap[i * order + j] * u[j]
      return Math.exp(-2 * v) * (1 - d)
    })
  const [ka, kb, kc] = [a, b, c].map(curvature)
  for (let i = 0; i < order; i++) {
    near((c[i] - a[i]) / (2 * h), 1 - kb[i], 1e-5)
    let d = 0
    for (let j = 0; j < order; j++) d += lap[i * order + j] * kb[j]
    near((kc[i] - ka[i]) / (2 * h), Math.exp(-2 * b[i]) * d + 2 * kb[i] * (kb[i] - 1), 1e-3)
  }
})

test('Round spheres are fixed points, including the ones disguised by a conformal map', () => {
  for (const amp of [-0.6, 0, 0.5, 1]) {
    const run = trajectory('mobius', amp)
    for (const f of [run[0], run[50], run[100]]) {
      near(f.low, 1, 1e-9)
      near(f.high, 1, 1e-9)
      f.profile.u.forEach((v, i) => near(v, initial('mobius', amp, Math.cos(f.profile.theta[i])), 1e-9))
    }
    assert.equal(decay(run, 50), null)
    // Its surface of revolution is the unit sphere, with unevenly spaced parallels.
    const { z } = embed(run[0].profile)
    const centre = (z[0] + z[180]) / 2
    run[0].profile.r.forEach((r, i) => near(Math.hypot(r, z[i] - centre), 1, 2e-4))
  }
})

test('Small bumps of degree l decay at the linear rate l(l+1) − 2', () => {
  for (const l of [2, 3, 4, 5]) {
    const [a, b] = flow(
      nodal((x) => 1e-5 * legendre(x, l)[l]),
      [0.05, 0.1],
    )
    near(Math.log(spread(a) / spread(b)) / 0.05, l * (l + 1) - 2, 2e-3, 'l = ' + l)
  }
  // Degree one is a conformal motion to first order: K = e^{−2εx}(1 + 2εx) = 1 − 2ε²x² + O(ε³).
  const first = (e) => spread(nodal((x) => e * x)) / (2 * e * e)
  near(first(1e-3), 1, 2e-3)
  near(first(1e-4), 1, 2e-4)
})

test('Every shape ends at the slowest rate, 4, and approaches K = 1', () => {
  for (const [shape, amp] of [
    ['dumbbell', 0.8],
    ['dumbbell', -0.15],
    ['pear', 0.3],
    ['bumps', 0.3],
  ]) {
    const run = trajectory(shape, amp)
    near(decay(run, 99), 4, 0.05, shape)
    assert.ok(run[100].high - run[100].low < 0.02)
  }
  // The faster linear rate of the pear is visible first.
  const pear = trajectory('pear', 0.05)
  near(decay(pear, 25), 10, 0.05)
})

test('Refining the grid leaves the answer unchanged', () => {
  const at = (n) => profile(flow(nodal((x) => initial('dumbbell', 0.8, x), n), [clock(16)])[0]).K
  const reference = at(56)
  const error = (n) => Math.max(...at(n).map((k, i) => Math.abs(k - reference[i])))
  const [coarse, middle, fine] = [12, 24, 40].map(error)
  // Spectral accuracy: a fixed number of extra modes gains several digits, not a fixed power.
  assert.ok(coarse > 100 * middle && middle > 1000 * fine && fine < 1e-7, [coarse, middle, fine].join())
})

test('Embedding follows |dr/ds| ≤ 1 and reproduces lengths and cap curvature', () => {
  // Negative curvature starts at the equator for a > 1/3, at the poles for a < −1/6.
  for (const [amp, i] of [
    [1 / 3, 90],
    [-1 / 6, 0],
  ]) {
    near(profile(nodal((x) => initial('dumbbell', amp, x))).K[i], 0, 1e-9)
    assert.ok(profile(nodal((x) => initial('dumbbell', amp * 1.01, x))).K[i] < 0)
  }
  assert.equal(embed(trajectory('pear', 0.3)[0].profile).z, null)
  assert.ok(embed(trajectory('pear', 0.3)[50].profile).z)
  assert.ok(embed(trajectory('pear', 0.08)[0].profile).z)
  assert.equal(embed(trajectory('pear', 0.09)[0].profile).z, null)
  const p = trajectory('dumbbell', 0.8)[16].profile
  const { z } = embed(p)
  let cap = 0
  for (let i = 1; i <= 180; i++) {
    const mid = (Math.exp(p.u[i]) + Math.exp(p.u[i - 1])) / 2
    near(Math.hypot(p.r[i] - p.r[i - 1], z[i] - z[i - 1]), (mid * Math.PI) / 180, 2e-5)
    if (i % 2) continue
    // Gauss–Bonnet for the polar cap: ∫K dA = 2π(1 − dr/ds).
    const f = (j) => p.K[j] * Math.exp(2 * p.u[j]) * Math.sin(p.theta[j])
    cap += ((f(i - 2) + 4 * f(i - 1) + f(i)) * Math.PI) / 540
    near(cap, 1 - p.slope[i], 1e-6)
  }
})

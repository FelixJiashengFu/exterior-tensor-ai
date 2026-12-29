import test from 'node:test'
import assert from 'node:assert/strict'
import {
  advance,
  agm,
  area,
  areaRatio,
  carry,
  det,
  disc,
  energy,
  exact,
  jacobian,
  measuredPeriod,
  methods,
  period,
  trajectory,
} from '../src/lib/symplectic.ts'

const step = (method, q, p, h) => {
  const x = { q: Float64Array.of(q), p: Float64Array.of(p) }
  advance(method, x, h)
  return [x.q[0], x.p[0]]
}
// Small deterministic generator, so a failure can be reproduced.
let seed = 20261229
const random = () => {
  seed = (seed * 1664525 + 1013904223) % 4294967296
  return seed / 4294967296
}
const largest = (list) => list.reduce((m, x) => Math.max(m, Math.abs(x)), 0)

test('One-step Jacobians match finite differences, and symplectic methods have determinant 1', () => {
  const d = 1e-5
  for (let i = 0; i < 300; i++) {
    const q = 7 * random() - 3.5,
      p = 5 * random() - 2.5,
      h = 0.02 + 0.48 * random()
    for (const m of methods) {
      const J = jacobian(m, q, p, h)
      const right = step(m, q + d, p, h),
        left = step(m, q - d, p, h),
        up = step(m, q, p + d, h),
        down = step(m, q, p - d, h)
      const numeric = [right[0] - left[0], up[0] - down[0], right[1] - left[1], up[1] - down[1]]
      numeric.forEach((v, k) => assert.ok(Math.abs(v / (2 * d) - J[k]) < 1e-8, m))
      if (m === 'symplectic' || m === 'leapfrog') assert.ok(Math.abs(det(J) - 1) < 1e-14, m)
      if (m === 'euler') assert.ok(Math.abs(det(J) - 1 - h * h * Math.cos(q)) < 1e-14)
    }
  }
  // At the bottom the linearization is a unit oscillator, for which RK4 contracts area.
  const h = 0.5
  assert.ok(Math.abs(det(jacobian('rk4', 0, 0, h)) - (1 - h ** 6 / 72 + h ** 8 / 576)) < 1e-14)
})

test('Exact solution satisfies the equations of motion and agrees with the AGM period', () => {
  assert.ok(Math.abs(agm(1, Math.SQRT1_2) - 0.8472130847939792) < 1e-15)
  assert.ok(Math.abs(period(1e-4) - 2 * Math.PI) < 1e-8)
  const d = 1e-5
  for (const deg of [10, 60, 90, 135, 170]) {
    const q0 = (deg * Math.PI) / 180,
      T = period(q0)
    // Midpoint rule for 4K(k): a periodic smooth integrand converges geometrically.
    const n = 4000,
      k = Math.sin(q0 / 2)
    let sum = 0
    for (let i = 0; i < n; i++) sum += 1 / Math.sqrt(1 - (k * Math.sin(((i + 0.5) * Math.PI) / (2 * n))) ** 2)
    assert.ok(Math.abs((2 * Math.PI * sum) / n - T) < 1e-11)
    for (const f of [0, 0.11, 0.37, 0.5, 0.83, 1, 7.6]) {
      const at = exact(q0, f * T),
        a = exact(q0, f * T - d),
        b = exact(q0, f * T + d)
      assert.ok(Math.abs(energy(at.q, at.p) + Math.cos(q0)) < 1e-13)
      assert.ok(Math.abs((b.q - a.q) / (2 * d) - at.p) < 1e-8)
      assert.ok(Math.abs((b.p - a.p) / (2 * d) + Math.sin(at.q)) < 1e-8)
    }
    assert.ok(Math.abs(exact(q0, T / 2).q + q0) < 1e-7 && Math.abs(exact(q0, T / 4).q) < 1e-12)
    const { q } = trajectory('rk4', q0, 0.01, Math.ceil((1.3 * T) / 0.01))
    assert.ok(Math.abs(measuredPeriod(q, 0.01) - T) < 2e-6 * T)
  }
})

test('Global errors converge at orders 1, 1, 2 and 4', () => {
  const q0 = 1.2,
    t = 6
  const truth = exact(q0, t)
  const error = (m, n) => {
    const { q, p } = trajectory(m, q0, t / n, n)
    return Math.hypot(q[n] - truth.q, p[n] - truth.p)
  }
  methods.forEach((m, i) => {
    const order = Math.log2(error(m, 400) / error(m, 800))
    assert.ok(Math.abs(order - [1, 1, 2, 4][i]) < 0.1, m + ' ' + order)
  })
})

test('Leapfrog retraces its path after flipping the momentum. Euler does not', () => {
  const back = (m) => {
    let [q, p] = [2.4, 0.3]
    for (let i = 0; i < 400; i++) [q, p] = step(m, q, p, 0.2)
    p = -p
    for (let i = 0; i < 400; i++) [q, p] = step(m, q, p, 0.2)
    return Math.hypot(q - 2.4, p + 0.3)
  }
  assert.ok(back('leapfrog') < 1e-10)
  assert.ok(back('euler') > 1)
  assert.ok(back('symplectic') > 1e-4)
})

test('Energy error stays bounded for symplectic methods, while Euler gains energy at every swing step', () => {
  const h = 0.1
  for (const deg of [30, 60, 120]) {
    const q0 = (deg * Math.PI) / 180
    for (const m of ['symplectic', 'leapfrog']) {
      const { error } = trajectory(m, q0, h, 100000)
      const early = largest(error.subarray(0, 1000)),
        late = largest(error.subarray(99000))
      assert.ok(late < 1.02 * early, m)
      const half = largest(trajectory(m, q0, h / 2, 2000).error)
      assert.ok(Math.abs(early / half - (m === 'leapfrog' ? 4 : 2)) < 0.1, m)
    }
    const { q, error } = trajectory('euler', q0, h, 600)
    const over = q.findIndex((x) => Math.abs(x) > Math.PI)
    assert.ok(over > 0)
    // Leading term h²((E + cos q)² + 1 − E²)/2 is positive while |E| < 1.
    for (let i = 1; error[i] - Math.cos(q0) < 1; i++) assert.ok(error[i] > error[i - 1])
    const slow = trajectory('rk4', q0, 0.4, 20000).error
    assert.ok(slow[5000] < 0 && slow[10000] < 1.5 * slow[5000] && slow[20000] < 1.5 * slow[10000])
  }
})

test('A carried disc keeps its area under symplectic maps, up to the reported polygon error', () => {
  const h = 0.1,
    q0 = Math.PI / 3
  const start = disc(q0, 0.2, 480)
  const polygon = 0.5 * 480 * 0.04 * Math.sin((2 * Math.PI) / 480)
  assert.ok(Math.abs(area(start) - polygon) < 1e-14)
  for (const m of ['symplectic', 'leapfrog']) {
    const { ratio, error, reliable } = areaRatio(carry(m, q0, h, 0.2, 480)(600), start)
    assert.ok(reliable && error < 1e-3 && Math.abs(ratio - 1) < error, m)
    // Refining the boundary shrinks the discrepancy at second order.
    const fine = areaRatio(carry(m, q0, h, 0.2, 1920)(600), disc(q0, 0.2, 1920))
    assert.ok(Math.abs(fine.ratio - 1) < Math.abs(ratio - 1) / 10, m)
  }
  // Explicit Euler: integrate the exact determinant over a small disc along one orbit.
  const { q, p } = trajectory('euler', q0, h, 100)
  let product = 1
  for (let i = 0; i < 100; i++) product *= det(jacobian('euler', q[i], p[i], h))
  const tiny = areaRatio(carry('euler', q0, h, 1e-3, 480)(100), disc(q0, 1e-3, 480))
  assert.ok(product > 1.5 && Math.abs(tiny.ratio / product - 1) < 1e-4)
  const torn = areaRatio(carry('leapfrog', 2.96, h, 0.2, 480)(600), disc(2.96, 0.2, 480))
  assert.equal(torn.reliable, false)
})

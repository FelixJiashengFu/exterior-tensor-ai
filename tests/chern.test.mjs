import test from 'node:test'
import assert from 'node:assert/strict'
import {
  berryPhase,
  closest,
  critical,
  curvature,
  edges,
  eigenstate,
  exactChern,
  gap,
  lattice,
  qwz,
  spread,
  windings,
} from '../src/lib/chern.ts'

const tau = 2 * Math.PI
const near = (a, b, eps, note) => assert.ok(Math.abs(a - b) < eps, `${note ?? ''} ${a} vs ${b}`)
const slider = Array.from({ length: 121 }, (_, i) => Number((-3 + i / 20).toFixed(6)))
// The unit field d/|d| fixes the lower projector and never sees the phase of a state.
const unitField = (m, kx, ky) => {
  const d = qwz(m, kx, ky),
    r = Math.hypot(...d)
  return d.map((v) => v / r)
}

test('Eigenstates solve both levels in both patches', () => {
  for (let i = 0; i < 60; i++) {
    const d = [Math.sin(i * 1.7), Math.cos(i * 2.3), Math.sin(i * 0.9 + 1)]
    const r = Math.hypot(...d)
    for (const [band, energy] of [
      ['lower', -r],
      ['upper', r],
    ])
      for (const north of [true, false]) {
        const [a, b, c, e] = eigenstate(d, band, north)
        near(Math.hypot(a, b, c, e), 1, 1e-12)
        const [x, y, z] = d
        const image = [
          z * a + x * c + y * e,
          z * b + x * e - y * c,
          x * a - y * b - z * c,
          x * b + y * a - z * e,
        ]
        ;[a, b, c, e].forEach((v, k) => near(image[k], energy * v, 1e-12, band))
      }
  }
  assert.equal(eigenstate([0, 0, 0]), null)
})

test('The gap formula matches a dense search, and closes exactly at 0 and ±2', () => {
  for (const m of [-3, -2.2, -2, -1.3, -1, -0.4, 0, 0.7, 1, 1.9, 2, 2.6]) {
    let least = Infinity
    for (let i = 0; i < 96; i++)
      for (let j = 0; j < 96; j++)
        least = Math.min(least, 2 * Math.hypot(...qwz(m, (tau * i) / 96, (tau * j) / 96)))
    near(least, gap(m), 1e-12, 'gap')
    for (const [x, y] of closest(m)) near(2 * Math.hypot(...qwz(m, x, y)), gap(m), 1e-12)
  }
  for (const m of critical) assert.equal(gap(m), 0)
})

test('The curvature formula agrees with n · (∂n × ∂n) / 2 and with −2 Im⟨∂u|∂u⟩', () => {
  const h = 1e-4
  for (const m of [-2.6, -1.5, -0.4, 0.8, 1.7, 2.4])
    for (const [x, y] of [
      [0.4, 0.9],
      [2.8, -1.1],
      [3.3, 2.7],
      [-0.6, 3.0],
    ]) {
      const n = unitField(m, x, y)
      const diff = (f) => f(h).map((v, i) => (v - f(-h)[i]) / (2 * h))
      const a = diff((t) => unitField(m, x + t, y)),
        b = diff((t) => unitField(m, x, y + t))
      const triple =
        n[0] * (a[1] * b[2] - a[2] * b[1]) +
        n[1] * (a[2] * b[0] - a[0] * b[2]) +
        n[2] * (a[0] * b[1] - a[1] * b[0])
      near(triple / 2, curvature(m, x, y), 1e-5, 'triple product')
      const u = diff((t) => eigenstate(qwz(m, x + t, y))),
        v = diff((t) => eigenstate(qwz(m, x, y + t)))
      near(-2 * (u[0] * v[1] - u[1] * v[0] + u[2] * v[3] - u[3] * v[2]), curvature(m, x, y), 1e-5, 'Im')
    }
})

test('Integrated curvature fixes the sign: +1 for −2 < m < 0 and −1 for 0 < m < 2', () => {
  for (const [m, expected] of [
    [-2.5, 0],
    [-1.5, 1],
    [-0.5, 1],
    [0.5, -1],
    [1.5, -1],
    [2.5, 0],
  ]) {
    // The periodic trapezoid rule converges exponentially.
    const M = 120
    let sum = 0
    for (let i = 0; i < M; i++)
      for (let j = 0; j < M; j++) sum += curvature(m, (tau * i) / M, (tau * j) / M)
    near((sum * tau) / M / M, expected, 1e-9, 'integral at m = ' + m)
    assert.equal(exactChern(m), expected)
  }
})

test('Link variables return the exact integer on every slider position and grid', () => {
  for (const n of [12, 24, 48])
    for (const m of slider) {
      const l = lattice(m, n)
      if (critical.includes(m)) {
        assert.equal(l.chern, null)
        assert.equal(l.total, null)
        assert.equal(exactChern(m), null)
        assert.equal(l.flux.filter(Number.isNaN).length, m ? 4 : 8)
        continue
      }
      near(l.total, exactChern(m), 1e-9, `m = ${m}, n = ${n}`)
      assert.equal(l.chern, exactChern(m))
      assert.ok(l.largest < Math.PI / 2)
    }
})

test('Random phases scramble the links but leave every flux and the integer alone', () => {
  for (const m of [-2.5, -1.5, 0.05, 1.5]) {
    const plain = lattice(m, 24)
    for (const seed of [1, 7, 999]) {
      const mixed = lattice(m, 24, seed)
      assert.ok(spread(mixed.ax, plain.ax, true) > 3)
      assert.ok(spread(mixed.flux, plain.flux) < 1e-13)
      assert.equal(mixed.chern, plain.chern)
      assert.equal(windings(mixed).net, plain.chern)
      assert.ok(windings(mixed).cells > 100)
    }
    // The reference gauge needs a single torn cell when C ≠ 0, and none when C = 0.
    assert.equal(windings(plain).cells, Math.abs(plain.chern))
    let raw = 0
    for (let j = 0; j < 24; j++)
      for (let i = 0; i < 24; i++) raw += edges(plain, i, j).reduce((a, b) => a + b, 0)
    near(raw, 0, 1e-11, 'shared links cancel')
  }
})

test('Cell flux converges to the curvature with second order', () => {
  const error = (n) => {
    const l = lattice(-1.5, n),
      h = tau / n
    let worst = 0
    l.flux.forEach((f, k) => {
      const x = -Math.PI / 2 + h * ((k % n) + 0.5),
        y = -Math.PI / 2 + h * (Math.floor(k / n) + 0.5)
      worst = Math.max(worst, Math.abs(f / h ** 2 - curvature(-1.5, x, y)))
    })
    return worst
  }
  const order = Math.log2(error(48) / error(96))
  assert.ok(order > 1.8 && order < 2.2, 'order ' + order)
})

test('A two-level Berry phase is half the solid angle, with opposite signs for the two levels', () => {
  const N = 4000
  for (const degrees of [30, 60, 80]) {
    const t = (degrees * Math.PI) / 180
    const cone = Array.from({ length: N }, (_, i) => [
      Math.sin(t) * Math.cos((tau * i) / N),
      Math.sin(t) * Math.sin((tau * i) / N),
      Math.cos(t),
    ])
    const half = Math.PI * (1 - Math.cos(t))
    near(berryPhase(cone, 'lower'), half, 1e-5)
    near(berryPhase(cone, 'upper'), -half, 1e-5)
    const phases = cone.map((_, i) => 40 * Math.sin(i * i))
    near(berryPhase(cone, 'lower', phases), berryPhase(cone, 'lower'), 1e-9, 'gauge')
  }
  // Three states already give the exact answer for a geodesic triangle: one octant, solid angle π/2.
  const octant = [
    [1, 0, 0],
    [0, 1, 0],
    [0, 0, 1],
  ]
  near(berryPhase(octant, 'lower'), Math.PI / 4, 1e-14)
  near(berryPhase(octant, 'upper'), -Math.PI / 4, 1e-14)
  // A loop around a conical intersection stays on a great circle, so real states change sign.
  const circle = Array.from({ length: 64 }, (_, i) => [Math.sin((tau * i) / 64), 0, Math.cos((tau * i) / 64)])
  near(Math.abs(berryPhase(circle, 'lower')), Math.PI, 1e-12)
})

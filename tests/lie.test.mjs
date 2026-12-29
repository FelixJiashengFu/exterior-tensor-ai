import test from 'node:test'
import assert from 'node:assert/strict'
import {
  apply,
  axes,
  compare,
  cross,
  dot,
  exp,
  hat,
  identity,
  log,
  mul,
  norm,
  orders,
  pose,
  scale,
  sub,
  transpose,
} from '../src/lib/lie.ts'

const rad = Math.PI / 180
const near = (a, b, tol, message) => assert.ok(Math.abs(a - b) <= tol, `${message ?? ''} ${a} vs ${b}`)
const gap = (a, b) => Math.max(...a.map((x, i) => Math.abs(x - b[i])))
const add = (...vs) => vs.reduce((s, v) => s.map((x, i) => x + v[i]))
const det = (m) => dot([m[0], m[1], m[2]], cross([m[3], m[4], m[5]], [m[6], m[7], m[8]]))
/** Small deterministic generator, so every run checks the same rotations. */
function random(seed) {
  let s = seed
  return () => {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0
    return s / 2 ** 32
  }
}
const next = random(7)
const vector = (r = 1) => [0, 0, 0].map(() => r * (2 * next() - 1))

test('Rodrigues agrees with the matrix exponential series and stays in SO(3)', () => {
  for (let n = 0; n < 200; n++) {
    const w = vector(n < 20 ? 1e-5 : 3)
    const x = hat(w)
    let term = identity,
      sum = identity
    for (let k = 1; k <= 60; k++) {
      term = mul(term, x).map((e) => e / k)
      sum = add(sum, term)
    }
    const r = exp(w)
    near(gap(r, sum), 0, 1e-12)
    near(gap(mul(transpose(r), r), identity), 0, 1e-14)
    near(det(r), 1, 1e-14)
    near(norm(sub(apply(r, w), w)), 0, 1e-14, 'the axis is fixed')
  }
})

test('The logarithm inverts the exponential, up to the choice of axis at a half turn', () => {
  for (let n = 0; n < 200; n++) {
    const v = vector()
    const angle = [1e-9, 1e-3, 1, 3, Math.PI - 1e-3, Math.PI - 1e-9][n % 6]
    const w = scale(v, angle / norm(v))
    near(norm(sub(log(exp(w)), w)), 0, 1e-8)
    // Opposite axes give one and the same matrix at angle π, so only exp(log R) = R can hold.
    const half = scale(v, Math.PI / norm(v))
    near(gap(exp(half), exp(scale(half, -1))), 0, 1e-14)
    near(gap(exp(log(exp(half))), exp(half)), 0, 1e-12)
    // Adding a full turn about the same axis does not change the matrix either.
    near(gap(exp(scale(v, (angle + 2 * Math.PI) / norm(v))), exp(w)), 0, 1e-13)
  }
  assert.deepEqual(log(identity), [0, 0, 0])
})

test('Brackets are cross products, satisfy Jacobi, and rotate with the group', () => {
  for (let n = 0; n < 100; n++) {
    const [u, v, w] = [vector(), vector(), vector()]
    const commutator = sub9(mul(hat(u), hat(v)), mul(hat(v), hat(u)))
    near(gap(commutator, hat(cross(u, v))), 0, 1e-15)
    const jacobi = add(cross(u, cross(v, w)), cross(v, cross(w, u)), cross(w, cross(u, v)))
    near(norm(jacobi), 0, 1e-15)
    // Ad_R hat(v) = R hat(v) Rᵀ = hat(Rv), and Ad_exp(u) = exp(ad_u).
    const r = exp(u)
    near(gap(mul(mul(r, hat(v)), transpose(r)), hat(apply(r, v))), 0, 1e-15)
    let term = v,
      sum = v
    for (let k = 1; k <= 30; k++) {
      term = scale(cross(u, term), 1 / k)
      sum = add(sum, term)
    }
    near(norm(sub(sum, apply(r, v))), 0, 1e-14)
  }
})
const sub9 = (a, b) => a.map((x, i) => x - b[i])

test('The commutator of four turns has the exact angle 4 asin(sin²(ε/2) sin φ)', () => {
  for (let e = 1; e <= 90; e++)
    for (let p = 0; p <= 90; p += 5) {
      const { angle, angleError } = compare(e * rad, p * rad)
      if (p) assert.ok(angleError > 0, 'the bracket overestimates the angle')
      near(angle, 4 * Math.asin(Math.sin((e * rad) / 2) ** 2 * Math.sin(p * rad)), 1e-13)
    }
  near(compare(90 * rad, 90 * rad).angle / rad, 120, 1e-10)
  for (let e = 1; e <= 90; e++) near(compare(e * rad, 0).angle, 0, 1e-15, 'parallel axes')
})

test('The bracket captures the rotation vector to order 3 and its length to order 4', () => {
  for (const p of [5, 30, 60, 90]) {
    const phi = p * rad
    for (const e of [1, 2, 4]) {
      const { vector: v, angle } = orders(e * rad, phi)
      near(v, 3, 0.01)
      near(angle, 4, 0.01)
    }
    const eps = 0.01
    const { vectorError, angleError, tilt, w, predicted } = compare(eps, phi)
    near(vectorError / (eps ** 3 * Math.cos(phi / 2) * Math.sin(phi)), 1, 1e-3)
    near(angleError / ((eps ** 4 * Math.sin(phi)) / 12), 1, 1e-3)
    near(tilt / (eps * Math.cos(phi / 2)), 1, 1e-3)
    // The third-order term is ε³/2 [X + Y, [X, Y]], which is perpendicular to the bracket.
    const { a, b } = axes(phi)
    const third = scale(cross(add(a, b), cross(a, b)), eps ** 3 / 2)
    near(norm(sub(w, add([0, 0, predicted], third))) / eps ** 4, 0, 1)
    near(dot(third, cross(a, b)), 0, 1e-18)
  }
})

test('Each further BCH term raises the order of the truncation error by one', () => {
  const u = [0.8, -0.3, 0.5],
    v = [-0.2, 0.9, 0.4]
  const errors = (h) => {
    const x = scale(u, h),
      y = scale(v, h)
    const exact = log(mul(exp(x), exp(y)))
    const c = cross(x, y)
    const terms = [
      add(x, y),
      scale(c, 1 / 2),
      add(scale(cross(x, c), 1 / 12), scale(cross(y, c), -1 / 12)),
      scale(cross(y, cross(x, c)), -1 / 24),
    ]
    let sum = [0, 0, 0]
    return terms.map((t) => norm(sub((sum = add(sum, t)), exact)))
  }
  const coarse = errors(0.08),
    fine = errors(0.04)
  coarse.forEach((e, i) => near(Math.log2(e / fine[i]), i + 2, 0.03, 'order ' + (i + 1)))
})

test('Space-fixed turns from the right and body-fixed turns from the left end in the same pose', () => {
  for (const [e, p] of [
    [10, 90],
    [47, 35],
    [90, 60],
  ]) {
    const [eps, phi] = [e * rad, p * rad]
    near(gap(pose(eps, phi, 4), pose(eps, phi, 4, true)), 0, 1e-15)
    const { a, b } = axes(phi)
    const [x, y] = [exp(scale(a, eps)), exp(scale(b, eps))]
    near(gap(pose(eps, phi, 4), mul(mul(x, y), mul(transpose(x), transpose(y)))), 0, 1e-15)
    // After one step the rightmost factor e^{−εY} has acted in space, the leftmost e^{εX} in the body.
    near(gap(pose(eps, phi, 1), transpose(y)), 0, 1e-15)
    near(gap(pose(eps, phi, 1, true), x), 0, 1e-15)
    assert.deepEqual(pose(eps, phi, 0), identity)
  }
})

test('The Maurer–Cartan form satisfies dθ + θ∧θ = 0 on SO(3)', () => {
  // Pull θ = R⁻¹dR back along R(s, t) and compare ∂s θ(∂t) − ∂t θ(∂s) with −[θ(∂s), θ(∂t)].
  const r = (s, t) => mul(exp([s, 0.3 * t, s * t]), exp([0.4, t, -s * s]))
  const h = 1e-3
  const body = (s, t, ds, dt) => {
    const d = sub9(r(s + h * ds, t + h * dt), r(s - h * ds, t - h * dt)).map((e) => e / (2 * h))
    const m = mul(transpose(r(s, t)), d)
    near(gap(m, transpose(m).map((e) => -e)), 0, 2e-5, 'antisymmetric')
    return [m[7], m[2], m[3]]
  }
  for (const [s, t] of [
    [0.2, 0.5],
    [-0.7, 0.9],
    [1.1, -0.4],
  ]) {
    const ds = scale(sub(body(s + h, t, 0, 1), body(s - h, t, 0, 1)), 1 / (2 * h))
    const dt = scale(sub(body(s, t + h, 1, 0), body(s, t - h, 1, 0)), 1 / (2 * h))
    const bracket = cross(body(s, t, 1, 0), body(s, t, 0, 1))
    assert.ok(norm(bracket) > 0.1)
    near(norm(add(sub(ds, dt), bracket)), 0, 5e-5)
  }
})

test('Outer products split into irreducible blocks of dimension 1, 3 and 5', () => {
  for (let n = 0; n < 50; n++) {
    const [u, v, w] = [vector(), vector(), vector(3)]
    const r = exp(w)
    const split = (a, b) => {
      const m = a.flatMap((x) => b.map((y) => x * y))
      const trace = dot(a, b)
      const symmetric = m.map((e, k) => (e + m[3 * (k % 3) + Math.floor(k / 3)]) / 2 - (k % 4 ? 0 : trace / 3))
      return { trace, axial: cross(a, b), symmetric }
    }
    const before = split(u, v),
      after = split(apply(r, u), apply(r, v))
    near(after.trace, before.trace, 1e-14)
    near(norm(sub(after.axial, apply(r, before.axial))), 0, 1e-14)
    near(gap(after.symmetric, mul(mul(r, before.symmetric), transpose(r))), 0, 1e-14)
    near(before.symmetric[0] + before.symmetric[4] + before.symmetric[8], 0, 1e-15)
  }
})

import test from 'node:test'
import assert from 'node:assert/strict'
import { sampleManifold, vDot, vNorm } from '../src/lib/math3d.ts'
import { transportLoop } from '../src/lib/transport.ts'
import { det, wedge, slater } from '../src/lib/planar.ts'
import { stokes } from '../src/lib/stokes.ts'
import { buildSimplicialMesh, decompose } from '../src/lib/hodge.ts'
import { compareRotation, predict } from '../src/lib/equivariant.ts'
import { descent, spherePath } from '../src/lib/models.ts'

const near = (a, b, tol = 1e-9) => assert.ok(Math.abs(a - b) < tol, `${a} != ${b} within ${tol}`)

test('Fundamental form, normal and curvature of the display meshes', () => {
  for (const id of ['sphere', 'torus', 'saddle', 'landscape']) {
    for (const [u, v] of [
      [0.7, 0.6],
      [1.3, 1.3],
      [0.01, 0.94],
    ]) {
      const p = sampleManifold(id, u, v)
      assert.ok(p.g11 * p.g22 > p.g12 * p.g12)
      for (const a of [p.t1, p.t2, p.normal]) near(vNorm(a), 1)
      near(vDot(p.t1, p.t2), 0)
      near(vDot(p.normal, p.eu), 0)
      near(vDot(p.normal, p.ev), 0)
      if (id === 'sphere') near(p.curvature, 1 / 1.45 ** 2, 2e-6)
      if (id === 'torus') near(p.curvature, Math.cos(v) / (0.52 * (1.28 + 0.52 * Math.cos(v))), 2e-6)
    }
  }
  near(sampleManifold('saddle', 0, 0).curvature, -(0.88 ** 2), 1e-6)
  assert.ok(sampleManifold('torus', 0, Math.PI).curvature < 0)
})

test('Parallel transport preserves the tangent norm and agrees with independent curvature quadrature modulo 360°', () => {
  for (const [surface, inside] of [
    ['sphere', false],
    ['saddle', false],
    ['landscape', false],
    ['torus', false],
    ['torus', true],
  ]) {
    for (const size of [20, 60, 90, 130]) {
      const { points, angle, error } = transportLoop(surface, size, inside)
      if (surface === 'sphere') near(angle, size)
      assert.ok(error < 0.04, surface + ' ' + size + '° error ' + error)
      for (const { n, vec } of points) {
        near(vDot(n, vec), 0)
        near(vNorm(vec), 1)
      }
      for (const axis of ['x', 'y', 'z']) near(points[0].p[axis], points.at(-1).p[axis])
    }
  }
})

test('Wedge is alternating in both pairs and agrees with the determinant product', () => {
  for (let i = 1; i < 26; i++) {
    const a = { x: i / 10, y: 1.2 },
      b = { x: -1, y: i / 7 },
      v = { x: 1, y: -i / 11 },
      u = { x: 2, y: i * 0.3 }
    const value = wedge(a, b, v, u)
    near(value, det(a, b) * det(v, u))
    near(wedge(b, a, v, u), -value)
    near(wedge(a, b, u, v), -value)
    near(wedge(a, a, v, u), 0)
    near(wedge(a, b, v, v), 0)
  }
})

test('Two fermions: antisymmetric amplitude, exchange-invariant probability and unit total probability', () => {
  let mass = 0
  for (let i = -60; i <= 60; i++)
    for (let j = -60; j <= 60; j++) {
      const x = i / 10,
        y = j / 10,
        psi = slater(x, y)
      near(psi, -slater(y, x))
      near(psi ** 2, slater(y, x) ** 2)
      if (i === j) near(psi, 0)
      mass += psi ** 2 * 0.01
    }
  near(mass, 1, 1e-8)
})

test('Stokes: independently integrated area and oriented boundary agree, including small holes', () => {
  for (const field of ['vortex', 'wave', 'exact', 'hole'])
    for (const reverse of [true, false])
      for (const n of [1, 2, 3, 5, 7, 9])
        for (const half of [0.5, 1.25, 2]) {
          if (field === 'hole' && n < 3) continue
          const r = stokes(field, n, half, reverse)
          const sign = reverse ? -1 : 1
          near(r.flux, r.total, 1e-7)
          if (field === 'vortex') near(r.total, sign * 8 * half * half)
          if (field === 'exact') near(r.total, 0)
          if (field === 'wave') near(r.total, -sign * 4 * half * Math.sin(1.3 * half), 1e-7)
          if (field === 'hole') {
            near(r.outer, sign * 2 * Math.PI)
            near(r.inner, -sign * 2 * Math.PI)
            assert.equal(r.cells.length, n * n - 1)
          }
        }
  assert.throws(() => stokes('hole', 4, 1))
})

test('Mesh boundary is a cycle, hole contains no isolated vertices, Hodge projection conserves energy', () => {
  for (const n of [4, 8, 12])
    for (const hole of [true, false]) {
      const m = buildSimplicialMesh(hole, n)
      assert.equal(new Set(m.edges.flat()).size, m.verts.length)
      for (const face of m.b2Cols) {
        const net = new Int16Array(m.verts.length)
        for (const [e, sign] of face) for (const [v, t] of m.b1Cols[e]) net[v] += sign * t
        assert.ok(net.every((n) => n === 0))
      }
      for (const signal of ['gradient', 'curl', 'mixed', 'harmonic']) {
        const d = decompose(m, signal)
        assert.equal(d.betti, Number(hole))
        near(d.divResidual, 0)
        near(d.harmonicResidual, 0)
        near(d.energyResidual, 0)
        near(d.pctExact + d.pctCoexact + d.pctHarm, 100)
        if (!hole) near(d.pctHarm, 0)
        if (signal === 'gradient') near(d.pctExact, 100)
        if (hole && signal === 'harmonic') assert.ok(d.pctHarm > 1)
      }
    }
})

test('Equal-step, equal-count gradient comparison has the expected eigenmode decay', () => {
  for (const k of [1, 8, 25])
    for (const eta of [0.05, 0.1]) {
      const d = descent({ x: 1, y: 2 }, k, 0, eta, 8)
      assert.equal(d.gd.points.length, d.nat.points.length)
      near(d.nat.loss, d.initial * (1 - eta) ** 16)
      near(d.gd.points.at(-1).y, 2 * (1 - k * eta) ** 8)
      near(d.critical, 2 / k)
    }
  const isotropic = descent({ x: -1, y: 2 }, 1, Math.PI / 6, 0.14, 10)
  near(isotropic.gd.loss, isotropic.nat.loss)
})

test('The force in each toy model equals the negative central difference of its own scalar energy', () => {
  const { points } = compareRotation('x', 0.89, 0.35, 1.831)
  const eps = 1e-5
  for (const radial of [true, false]) {
    const { forces } = predict(points, radial)
    for (let i = 0; i < points.length; i++)
      for (const axis of ['x', 'y', 'z']) {
        const energy = (delta) =>
          predict(
            points.map((p, j) => (i === j ? { ...p, [axis]: p[axis] + delta } : p)),
            radial,
          ).energy
        near(forces[i][axis], (energy(-eps) - energy(eps)) / (2 * eps), 1e-7)
      }
  }
})

test('Radial ℓ=0, 1, 2 outputs obey rigid motions; coordinate network is an actual non-equivariant control', () => {
  for (const axis of ['x', 'y', 'z'])
    for (const angle of [0, 0.25, 1, 2.4, Math.PI, 2 * Math.PI])
      for (const shift of [-0.4, 0, 0.5]) {
        const { radial, cartesian } = compareRotation(axis, angle, shift, 1.82)
        for (const metric of ['scalarError', 'vectorError', 'tensorError']) {
          near(radial[metric], 0)
          if (!shift && (angle === 0 || angle === 2 * Math.PI)) near(cartesian[metric], 0)
        }
      }
  assert.ok(compareRotation('z', 1, 0.3, 1.82).cartesian.vectorError > 0.1)
})

test('Geodesic interpolation is on the unit sphere with tangent velocity; chord has the exact midpoint norm', () => {
  for (const theta of [0.2, 0.8, (Math.PI * 2) / 3, 3.05])
    for (const t of [0, 0.1, 0.5, 0.9, 1]) {
      const f = spherePath(theta, t)
      near(f.norm, 1)
      near(vDot(f.p, f.v), 0)
      near(vNorm(f.v), theta)
      if (t === 0.5) near(f.chordNorm, Math.cos(theta / 2))
      if (t === 0 || t === 1) near(f.chordNorm, 1)
    }
})

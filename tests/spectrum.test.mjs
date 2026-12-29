import test from 'node:test'
import assert from 'node:assert/strict'
import {
  apply,
  AREA,
  assemble,
  carry,
  domains,
  nodal,
  outlines,
  perimeter,
  published,
  solve,
  spectrum,
  squareModes,
  tiles,
  transplant,
  weyl,
  weylEdge,
} from '../src/lib/spectrum.ts'

const near = (a, b, eps, note) => assert.ok(Math.abs(a - b) <= eps, `${note ?? ''} ${a} vs ${b}`)
const dot = (a, b) => a.reduce((s, x, i) => s + x * b[i], 0)
const inner = ({ mesh }, u) => {
  const x = new Float64Array(mesh.unknowns)
  mesh.free.forEach((k, i) => k >= 0 && (x[k] = u[i]))
  return x
}
const shoelace = (p) =>
  p.reduce((s, [x, y], i) => s + (x * p[(i + 1) % p.length][1] - p[(i + 1) % p.length][0] * y) / 2, 0)

test('The two drums share area and perimeter but are not congruent', () => {
  /** Edge lengths and turning angles, read once around the polygon. */
  const signature = (p) =>
    p.flatMap(([x, y], i) => {
      const [a, b] = p[(i + 1) % p.length],
        [c, d] = p[(i + 2) % p.length]
      const turn = Math.atan2((a - x) * (d - b) - (b - y) * (c - a), (a - x) * (c - a) + (b - y) * (d - b))
      return [Math.hypot(a - x, b - y).toFixed(9) + ' ' + turn.toFixed(9)]
    })
  const mirror = (p) => p.map(([x, y]) => [-x, y]).reverse()
  const same = (p, q) =>
    [q, mirror(q)].some((r) => {
      const [s, t] = [signature(p), signature(r)]
      return t.some((_, k) => s.every((v, i) => v === t[(i + k) % t.length]))
    })
  for (const drum of ['a', 'b']) {
    assert.equal(shoelace(outlines[drum]), 14)
    near(perimeter(drum), 12 + 6 * Math.SQRT2, 1e-12)
    assert.equal(tiles[drum].length, 7)
    for (const [r, p, q] of tiles[drum]) {
      const [u, v] = [p, q].map((e) => [e[0] - r[0], e[1] - r[1]])
      assert.deepEqual([dot(u, u), dot(v, v), dot(u, v)], [4, 4, 0])
    }
    const turned = outlines[drum].map(([x, y]) => [5 - y, x + 1])
    assert.ok(same(outlines[drum], turned) && same(outlines[drum], mirror(turned)))
  }
  assert.ok(!same(outlines.a, outlines.b))
  near(shoelace(outlines.square), AREA, 1e-12)
})

test('The mesh fills each outline, and its rim is the outline', () => {
  for (const shape of ['a', 'b', 'square']) {
    const { points, triangles, free, unknowns, h } = solve(shape, 8, 1).mesh
    near(
      triangles.reduce((s, t) => s + Math.abs(shoelace(t.map((i) => points[i]))), 0),
      14,
      1e-10,
    )
    const edges = new Map()
    for (const t of triangles)
      for (let i = 0; i < 3; i++) {
        const key = [t[i], t[(i + 1) % 3]].sort((a, b) => a - b).join()
        edges.set(key, (edges.get(key) ?? 0) + 1)
      }
    let rim = 0
    for (const [key, uses] of edges) {
      const [a, b] = key.split(',').map(Number)
      assert.ok(uses <= 2)
      if (uses === 1) {
        assert.ok(free[a] < 0 && free[b] < 0)
        rim += Math.hypot(points[a][0] - points[b][0], points[a][1] - points[b][1])
      }
    }
    near(rim, perimeter(shape), 1e-10)
    // Pick's theorem on the refined lattice.
    if (shape !== 'square') assert.equal(unknowns, 14 / h ** 2 - (9 * 8) / 2 + 1)
  }
})

test('The transplantation matrix intertwines the gluing rules exactly and is invertible', () => {
  /** +1 for the tile across the named side, -1 when that side lies on the rim. */
  const rules = (list) =>
    [
      [0, 1],
      [0, 2],
      [1, 2],
    ].map((side) => {
      const name = (t) =>
        side
          .map((i) => t[i].join())
          .sort()
          .join(' ')
      return list.map((t, i) => {
        const j = list.findIndex((other, k) => k !== i && name(other) === name(t))
        return list.map((_, k) => (j < 0 ? (k === i ? -1 : 0) : k === j ? 1 : 0))
      })
    })
  const column = (M, j) => M.map((row) => row[j])
  const times = (A, B) => A.map((row) => B[0].map((_, j) => dot(row, column(B, j))))
  const [a, b] = [rules(tiles.a), rules(tiles.b)]
  for (let s = 0; s < 3; s++) {
    assert.equal(a[s].filter((row, i) => row[i] === 0).length, 4)
    assert.deepEqual(times(transplant, a[s]), times(b[s], transplant))
  }
  for (const row of transplant) assert.equal(row.filter(Boolean).length, 3)
  // TᵀT = 2I + vvᵀ with v = (±1, …), so det T = ±√(2⁶ · 9) = ±24.
  const flipped = transplant.map((_, j) => column(transplant, j))
  const gram = times(flipped, transplant)
  const v = gram[0].map((x, j) => (j ? Math.sign(x) : 1))
  gram.forEach((row, i) => row.forEach((x, j) => assert.equal(x, v[i] * v[j] + (i === j ? 2 : 0))))
})

test('Both discrete spectra agree to rounding error, and transplanted modes are modes', () => {
  for (const n of [8, 12, 16]) {
    const [a, b] = [spectrum('a', n), spectrum('b', n)]
    a.values.forEach((value, k) => {
      near(value, b.values[k], 1e-10, 'k = ' + (k + 1))
      const v = inner(b, carry(a.modes[k], a.mesh, b.mesh, 'a'))
      const rows = assemble(b.mesh),
        Mv = apply(rows, v, 2)
      const norm = dot(v, Mv)
      near(norm, k === 8 ? 9 : 2, 1e-8, 'mass of mode ' + (k + 1))
      apply(rows, v, 1).forEach((x, i) => near(x, value * Mv[i], 1e-8))
      // The shown sign of drum B follows drum A, and the transpose leads back.
      const u = b.modes[k]
      inner(b, u).forEach((x, i) => near(x, v[i] / Math.sqrt(norm), 1e-7))
      carry(u, b.mesh, a.mesh, 'b').forEach((x, i) => near(x, a.modes[k][i] * Math.sqrt(norm), 1e-7))
    })
  }
})

test('Modes are mass-orthonormal and solve the matrix equation', () => {
  for (const shape of ['a', 'b', 'square']) {
    const s = spectrum(shape, 16),
      rows = assemble(s.mesh)
    const modes = s.modes.map((u) => inner(s, u))
    modes.forEach((u, i) => {
      const Ku = apply(rows, u, 1),
        Mu = apply(rows, u, 2)
      Ku.forEach((x, r) => near(x, s.values[i] * Mu[r], 1e-9))
      near(dot(u, Ku), s.values[i], 1e-9)
      modes.forEach((v, j) => near(dot(v, Mu), i === j ? 1 : 0, 1e-9))
      if (i) assert.ok(s.values[i] > s.values[i - 1])
    })
  }
})

test('Square eigenvalues converge from above at second order', () => {
  // These densities give 30 and 60 cells per side.
  const [coarse, fine] = [solve('square', 16), solve('square', 32)]
  near(coarse.mesh.h, 2 * fine.mesh.h, 1e-12)
  squareModes.slice(0, 12).forEach(({ value }, k) => {
    const [e, f] = [coarse.values[k] - value, fine.values[k] - value]
    assert.ok(f > 0)
    near(Math.log2(e / f), 2, 0.04)
    near((4 * fine.values[k] - coarse.values[k]) / 3, value, 1e-3 * value)
  })
  near(squareModes[0].value, (2 * Math.PI ** 2) / 14, 1e-12)
})

test('Drum eigenvalues approach the published table from above', () => {
  const [coarse, fine] = [solve('a', 8).values, solve('a', 16).values]
  published.forEach((value, k) => {
    const [e, f] = [coarse[k] - value, fine[k] - value]
    assert.ok(f > 0 && f < 0.031 * value)
    // The reflex corners lower the order from 2 towards 4/3.
    const order = Math.log2(e / f)
    assert.ok(order > 4 / 3 && order < 2.01, 'k = ' + (k + 1) + ', order ' + order)
  })
  near(published[8], (5 * Math.PI ** 2) / 4, 1e-9)
  near(Math.log2((coarse[8] - published[8]) / (fine[8] - published[8])), 2, 0.01)
  const p = 2 ** (4 / 3)
  near((p * fine[0] - coarse[0]) / (p - 1), 2.53794, 0.01)
})

test('Nodal lines and domains', () => {
  for (const shape of ['a', 'b', 'square']) {
    const { mesh, modes } = spectrum(shape, 16)
    assert.equal(nodal(mesh, modes[0], modes[0]).length, 0)
    modes.forEach((u, k) => assert.ok(domains(mesh, u) <= k + 1, 'Courant bound'))
  }
  // Equal pitch, different patterns.
  const count = (shape) => {
    const { mesh, modes } = spectrum(shape, 16)
    return modes.map((u) => domains(mesh, u))
  }
  assert.deepEqual(count('a'), [1, 2, 3, 4, 4, 5, 4, 5, 7, 4, 5, 5])
  assert.deepEqual(count('b'), [1, 2, 3, 3, 4, 4, 4, 4, 7, 4, 6, 4])
  // Mode 9 vanishes exactly on the six seams: two hypotenuses, four legs.
  const { mesh, modes } = spectrum('a', 16)
  const length = nodal(mesh, modes[8], modes[0]).reduce(
    (s, [p, q]) => s + Math.hypot(p[0] - q[0], p[1] - q[1]),
    0,
  )
  near(length, 8 + 4 * Math.SQRT2, 1e-9)
  // sin(2X) sin(3Y) on the square has three straight nodal lines.
  const square = spectrum('square', 16).mesh
  const side = Math.sqrt(14)
  const wave = (m, n) =>
    Float64Array.from(square.points, ([x, y], i) =>
      square.free[i] < 0
        ? 0
        : Math.sin((m * Math.PI * (x + side / 2)) / side) * Math.sin((n * Math.PI * (y + side / 2)) / side),
    )
  const lines = nodal(square, wave(2, 3), wave(1, 1))
  assert.equal(domains(square, wave(2, 3)), 6)
  for (const [p, q] of lines)
    assert.ok([p, q].every(([x, y]) => Math.abs(x) < 1e-6 || Math.abs(Math.abs(y) - side / 6) < 1e-6))
})

test('Weyl counting and the heat trace recover area and perimeter', () => {
  // On the 14-square, m² + n² ≤ R² with m, n ≥ 1.
  const count = (R) => {
    let n = 0
    for (let m = 1; m < R; m++) n += Math.floor(Math.sqrt(Math.max(0, R * R - m * m)) + 1e-12)
    return n
  }
  for (const R of [50, 200]) {
    const value = (Math.PI * R) ** 2 / AREA
    near(weyl(value), (Math.PI * R * R) / 4, 1e-6)
    near(weylEdge(value, perimeter('square')) / count(R), 1, 0.02)
    assert.ok(weyl(value) > count(R))
  }
  assert.equal(count(10), 69)
  const t = 0.01
  const axis = Array.from({ length: 400 }, (_, i) => Math.exp((-t * (Math.PI * (i + 1)) ** 2) / AREA))
  const trace = axis.reduce((s, x) => s + x, 0) ** 2
  near(trace, AREA / (4 * Math.PI * t) - perimeter('square') / (8 * Math.sqrt(Math.PI * t)) + 0.25, 1e-9)
})

import test from 'node:test'
import assert from 'node:assert/strict'
import {
  alive,
  barcode,
  bottleneck,
  cloud,
  cover,
  longest,
  polygonBar,
  ranks,
  shapes,
  span,
} from '../src/lib/persistence.ts'

const near = (a, b, tol = 1e-9) => assert.ok(Math.abs(a - b) <= tol, a + ' ≠ ' + b)
const gap = (p, q) => Math.hypot(p.x - q.x, p.y - q.y)
const polygon = (n) =>
  Array.from({ length: n }, (_, i) => ({
    x: Math.cos((2 * Math.PI * i) / n),
    y: Math.sin((2 * Math.PI * i) / n),
  }))

/** Rank over Z/2 with rows stored as BigInt bit masks. Shares no code with the library. */
function rank(rows) {
  const basis = []
  for (let row of rows) {
    for (const b of basis) if ((row ^ b) < row) row ^= b
    if (row) basis.push(row)
  }
  return basis.length
}
function complex(points, eps) {
  const n = points.length
  const edges = [],
    id = new Map()
  for (let a = 0; a < n; a++)
    for (let b = a + 1; b < n; b++)
      if (gap(points[a], points[b]) <= eps) {
        id.set(a * n + b, edges.length)
        edges.push([a, b])
      }
  const faces = []
  for (const [a, b] of edges)
    for (let c = b + 1; c < n; c++) {
      const p = id.get(a * n + c),
        q = id.get(b * n + c)
      if (p !== undefined && q !== undefined) faces.push([id.get(a * n + b), p, q])
    }
  const mask = (list) => list.reduce((m, i) => m | (1n << BigInt(i)), 0n)
  return { V: n, edges, id, faces, d1: edges.map(mask), d2: faces.map(mask), mask }
}
const count = (bars, eps) => bars.filter((bar) => alive(bar, eps)).length

test('Barcodes reproduce Betti numbers from an independent rank computation', () => {
  for (const shape of shapes)
    for (const [n, noise, seed] of [
      [12, 0.2, 1],
      [18, 0.06, 2],
      [22, 0.12, 3],
    ]) {
      const { points } = cloud(shape, n, noise, seed)
      const { h0, h1 } = barcode(points)
      for (const eps of [0, 0.21, 0.37, 0.52, 0.66, 0.81, 1.07, 1.43, 1.9]) {
        const k = complex(points, eps)
        const r1 = rank(k.d1),
          r2 = rank(k.d2)
        assert.equal(count(h0, eps), n - r1)
        assert.equal(count(h1, eps), k.edges.length - r1 - r2)
        assert.deepEqual(ranks(points, eps), {
          V: n,
          E: k.edges.length,
          F: k.faces.length,
          rank1: r1,
          rank2: r2,
        })
      }
    }
})

test('A regular polygon has one loop with exact birth and death', () => {
  assert.equal(barcode(polygon(3)).h1.length, 0)
  for (let n = 4; n <= 24; n++) {
    const { h0, h1 } = barcode(polygon(n))
    assert.equal(h1.length, 1)
    near(h1[0].birth, 2 * Math.sin(Math.PI / n))
    near(h1[0].death, 2 * Math.sin((Math.PI * Math.ceil(n / 3)) / n))
    near(h1[0].birth, polygonBar(n).birth)
    near(h1[0].death, polygonBar(n).death)
    assert.equal(h0.length, n)
    for (const bar of h0.slice(0, -1)) near(bar.death, h1[0].birth)
  }
  const [loop] = barcode(polygon(6)).h1
  near(loop.birth, 1)
  near(loop.death, Math.sqrt(3))
  // At √3 the hexagon spans the surface of an octahedron. A centre point removes the bar altogether.
  const { V, E, F, rank2 } = ranks(polygon(6), 1.74)
  assert.deepEqual([V, E, F, F - rank2], [6, 12, 8, 1])
  assert.equal(barcode([...polygon(6), { x: 0, y: 0 }]).h1.length, 0)
})

test('Finite H₀ bars are the edges of a minimum spanning tree', () => {
  for (const shape of shapes) {
    const { points } = cloud(shape, 30, 0.1, 7)
    const best = points.map((p) => gap(p, points[0]))
    const left = new Set(points.keys())
    left.delete(0)
    const tree = []
    while (left.size) {
      const next = [...left].reduce((a, b) => (best[a] <= best[b] ? a : b))
      tree.push(best[next])
      left.delete(next)
      for (const i of left) best[i] = Math.min(best[i], gap(points[i], points[next]))
    }
    tree.sort((a, b) => a - b)
    const { h0 } = barcode(points)
    assert.equal(h0.at(-1).death, Infinity)
    tree.forEach((length, i) => near(h0[i].death, length))
  }
})

test('Representative cycles are closed, exist at birth and bound exactly from death on', () => {
  for (const shape of shapes) {
    const { points } = cloud(shape, 20, 0.08, 5)
    for (const { birth, death, cycle } of barcode(points).h1) {
      const degree = points.map(() => 0)
      for (const [a, b] of cycle) {
        degree[a]++
        degree[b]++
        assert.ok(gap(points[a], points[b]) <= birth + 1e-9)
      }
      assert.ok(degree.every((d) => d % 2 === 0))
      const extra = (eps) => {
        const { id, d2, mask } = complex(points, eps)
        return rank([...d2, mask(cycle.map(([a, b]) => id.get(a * points.length + b)))]) - rank(d2)
      }
      assert.equal(extra(birth + 1e-7 * span({ birth, death })), 1)
      assert.equal(extra(death - 1e-7), 1)
      assert.equal(extra(death + 1e-7), 0)
    }
  }
})

test('Rigid motions preserve the barcode and dilations rescale it', () => {
  const { points } = cloud('eight', 28, 0.07, 4)
  const { h0, h1 } = barcode(points)
  const c = Math.cos(1.1),
    s = Math.sin(1.1)
  for (const k of [1, 2.5]) {
    const moved = barcode(
      points.map(({ x, y }) => ({ x: k * (c * x - s * y) + 3, y: k * (s * x + c * y) - 2 })),
    )
    assert.equal(moved.h1.length, h1.length)
    moved.h1.forEach((bar, i) => {
      near(bar.birth, k * h1[i].birth)
      near(bar.death, k * h1[i].death)
    })
    moved.h0.slice(0, -1).forEach((bar, i) => near(bar.death, k * h0[i].death))
  }
})

test('Bottleneck distance agrees with exhaustive matching and obeys the stability bound', () => {
  const bar = (birth, death) => ({ birth, death })
  assert.equal(bottleneck([], []), 0)
  assert.equal(bottleneck([bar(0, 1)], []), 0.5)
  near(bottleneck([bar(0, 1)], [bar(0.1, 1.3)]), 0.3)
  near(bottleneck([bar(0, 0.2)], [bar(1, 1.2)]), 0.1)
  const brute = (a, b) => {
    if (!a.length) return Math.max(0, ...b.map((q) => span(q) / 2))
    const [p, ...rest] = a
    let best = Math.max(span(p) / 2, brute(rest, b))
    b.forEach((q, i) => {
      const d = Math.max(Math.abs(p.birth - q.birth), Math.abs(p.death - q.death))
      best = Math.min(best, Math.max(d, brute(rest, b.toSpliced(i, 1))))
    })
    return best
  }
  let tight = 0
  for (const shape of shapes)
    for (let seed = 1; seed <= 12; seed++) {
      const { points, clean, shift } = cloud(shape, 16, 0.02 * (1 + (seed % 9)), seed)
      const a = barcode(points).h1,
        b = barcode(clean).h1
      const d = bottleneck(a, b)
      if (a.length <= 5 && b.length <= 5) near(d, brute(a, b))
      let change = 0
      points.forEach((p, i) =>
        points.forEach((q, j) => {
          change = Math.max(change, Math.abs(gap(p, q) - gap(clean[i], clean[j])))
        }),
      )
      assert.ok(d <= change + 1e-9 && change <= 2 * shift + 1e-9)
      tight = Math.max(tight, d / (2 * shift))
    }
  assert.ok(tight > 0.3, 'the bound is tested by genuinely moved bars')
})

test('The painted triangles cover the same region from the same threshold on', () => {
  const inside = (q, [a, b, c]) => {
    const side = (u, v) => Math.sign((v.x - u.x) * (q.y - u.y) - (v.y - u.y) * (q.x - u.x))
    return side(a, b) === side(b, c) && side(b, c) === side(c, a)
  }
  for (const [shape, noise] of [
    ['circle', 0],
    ['outlier', 0.1],
    ['two', 0.2],
  ]) {
    const { points } = cloud(shape, 40, noise, 2)
    const code = barcode(points)
    const faces = cover(points, code)
    assert.ok(faces.length < code.triangles.length / 10)
    for (let i = 0; i < 400; i++) {
      const q = { x: 2.6 * ((i * 0.7548776662) % 1) - 1.3, y: 3.6 * ((i * 0.5698402910) % 1) - 1.8 }
      const first = (list) => list.find(({ a, b, c }) => inside(q, [points[a], points[b], points[c]]))?.last
      assert.equal(first(faces), first(code.triangles))
    }
  }
})

test('Links reproduce their cloud and every preset loop ends on the slider', () => {
  for (const shape of shapes)
    for (const n of [12, 25, 40])
      for (const seed of [1, 9, 20]) {
        const { points } = cloud(shape, n, 0.2, seed)
        assert.equal(points.length, n)
        assert.deepEqual(points, cloud(shape, n, 0.2, seed).points)
        const main = longest(barcode(points).h1)
        assert.ok(!main || main.death < 2)
      }
})

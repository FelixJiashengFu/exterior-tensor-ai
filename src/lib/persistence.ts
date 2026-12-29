export type Point = { x: number; y: number }
export type Bar = { birth: number; death: number }
/** A loop class with one representative cycle, all of whose edges already exist at birth. */
export type Loop = Bar & { cycle: [number, number][] }
export type Barcode = {
  /** Sorted by length, which is also the filtration value. */
  edges: { a: number; b: number; length: number }[]
  /** Vertex triples in filtration order, with the index of the longest edge. */
  triangles: { a: number; b: number; c: number; last: number }[]
  h0: Bar[]
  h1: Loop[]
}

export const shapes = ['circle', 'two', 'eight', 'blob', 'outlier'] as const
export type Shape = (typeof shapes)[number]

function random(seed: number) {
  let s = seed >>> 0
  return () => {
    s = (s + 0x6d2b79f5) >>> 0
    let t = Math.imul(s ^ (s >>> 15), s | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}
/** Point at the fraction t of a circle centred on the vertical axis, counted from its lowest point. */
const on = (r: number, y: number, t: number): Point => ({
  x: r * Math.sin(2 * Math.PI * t),
  y: y - r * Math.cos(2 * Math.PI * t),
})
const ring = (m: number, r: number, y: number) => Array.from({ length: m }, (_, i) => on(r, y, i / m))

function layout(shape: Shape, n: number, next: () => number): Point[] {
  if (shape === 'circle') return ring(n, 1, 0)
  if (shape === 'two') {
    const m = Math.round((n * 0.85) / 1.4)
    return [...ring(m, 0.85, 0.86), ...ring(n - m, 0.55, -1.1)]
  }
  if (shape === 'eight') {
    // The two circles touch at the origin, which is sampled once.
    const m = Math.round(n / 2)
    const rest = n - m
    return [
      ...ring(m, 0.78, 0.78),
      ...Array.from({ length: rest }, (_, i) => on(0.86, -0.86, 0.5 + (i + 1) / (rest + 1))),
    ]
  }
  if (shape === 'blob')
    return Array.from({ length: n }, () => {
      const r = Math.sqrt(next()),
        t = 2 * Math.PI * next()
      return { x: r * Math.cos(t), y: r * Math.sin(t) }
    })
  const k = Math.max(2, Math.round(n / 8))
  return [
    ...ring(n - k, 1, 0),
    { x: 0.1, y: -0.06 },
    ...Array.from({ length: k - 1 }, () => ({ x: 2.4 * next() - 1.2, y: 3.4 * next() - 1.7 })),
  ]
}

/** `shift` is the largest distance any point has moved from its noiseless position. */
export function cloud(shape: Shape, n: number, noise: number, seed: number) {
  const clean = layout(shape, n, random(seed))
  const next = random(seed + 1000)
  let shift = 0
  const points = clean.map((p) => {
    const r = noise * Math.min(2, Math.sqrt(-2 * Math.log(1 - next())))
    const t = 2 * Math.PI * next()
    shift = Math.max(shift, r)
    return { x: p.x + r * Math.cos(t), y: p.y + r * Math.sin(t) }
  })
  return { clean, points, shift }
}

function lowest(col: Uint32Array, from: number) {
  for (let w = from; w >= 0; w--) if (col[w]) return w * 32 + 31 - Math.clz32(col[w])
  return -1
}
/** Left-to-right column reduction over Z/2 with bit-packed columns. Feeding a column returns its
 * lowest nonzero row after adding earlier columns, or −1 if it reduces to zero. */
function reducer(rows: number) {
  const words = (rows + 31) >>> 5
  const kept: (Uint32Array | undefined)[] = new Array(rows)
  const add = (entries: number[]) => {
    const col = new Uint32Array(words)
    for (const i of entries) col[i >>> 5] ^= 1 << (i & 31)
    let low = lowest(col, words - 1)
    while (low >= 0) {
      const other = kept[low]
      if (!other) {
        kept[low] = col
        break
      }
      for (let w = low >>> 5; w >= 0; w--) col[w] ^= other[w]
      low = lowest(col, low >>> 5)
    }
    return low
  }
  const entries = (row: number) => {
    const col = kept[row]!
    return Array.from({ length: row + 1 }, (_, i) => i).filter((i) => (col[i >>> 5] >>> (i & 31)) & 1)
  }
  return { add, entries }
}

// Snapped so that equal chords of a regular polygon stay equal and enter together.
const distance = (p: Point, q: Point) => Math.round(Math.hypot(p.x - q.x, p.y - q.y) * 1e12) / 1e12

/** Degree 0 and 1 barcodes of the Vietoris–Rips filtration. An edge enters when its length reaches
 * the threshold, a triangle together with its longest edge. Bars are half-open [birth, death). */
export function barcode(points: Point[]): Barcode {
  const n = points.length
  const edges: Barcode['edges'] = []
  for (let a = 0; a < n; a++)
    for (let b = a + 1; b < n; b++) edges.push({ a, b, length: distance(points[a], points[b]) })
  edges.sort((p, q) => p.length - q.length || p.a - q.a || p.b - q.b)
  const order = Array.from({ length: n }, () => new Int32Array(n))
  edges.forEach(({ a, b }, i) => (order[a][b] = order[b][a] = i))

  const h0: Bar[] = []
  const first = reducer(n)
  // An edge either joins two components or closes a loop.
  const closes = edges.map(({ a, b, length }) => {
    if (first.add([a, b]) < 0) return true
    h0.push({ birth: 0, death: length })
    return false
  })
  if (n) h0.push({ birth: 0, death: Infinity })

  const triangles: Barcode['triangles'] = []
  const h1: Loop[] = []
  const second = reducer(edges.length)
  let open = 0
  edges.forEach(({ a, b, length }, last) => {
    if (closes[last]) open++
    for (let c = 0; c < n; c++) {
      if (c === a || c === b || order[a][c] > last || order[b][c] > last) continue
      triangles.push({ a, b, c, last })
      // With no loop left to fill, the column can only reduce to zero.
      if (!open) continue
      const low = second.add([last, order[a][c], order[b][c]])
      if (low < 0) continue
      open--
      const birth = edges[low].length
      if (length - birth < 1e-9) continue
      const cycle = second.entries(low).map((i): [number, number] => [edges[i].a, edges[i].b])
      h1.push({ birth, death: length, cycle })
    }
  })
  h1.sort((p, q) => p.birth - q.birth)
  return { edges, triangles, h0, h1 }
}

/** A subset of the triangles with the same planar union at every threshold, in filtration order.
 * Lift each point to a generic height. If a fourth vertex d joined to a, b and c lies below the plane of
 * abc, the lower faces of the lifted tetrahedron cover abc. The lowest triangle above any point survives. */
export function cover(points: Point[], { edges, triangles }: Barcode) {
  const n = points.length
  const order = Array.from({ length: n }, () => new Int32Array(n))
  edges.forEach(({ a, b }, i) => (order[a][b] = order[b][a] = i))
  const height = points.map((p, i) => p.x * p.x + p.y * p.y + 1e-5 * ((i * 0.6180339887) % 1))
  return triangles.filter(({ a, b, c, last }) => {
    const p = points[a]
    const ux = points[b].x - p.x,
      uy = points[b].y - p.y,
      uz = height[b] - height[a]
    const vx = points[c].x - p.x,
      vy = points[c].y - p.y,
      vz = height[c] - height[a]
    const det = ux * vy - uy * vx
    if (Math.abs(det) < 1e-12) return false
    const gx = (uz * vy - vz * uy) / det,
      gy = (ux * vz - vx * uz) / det
    for (let d = 0; d < n; d++) {
      if (d === a || d === b || d === c) continue
      if (order[a][d] > last || order[b][d] > last || order[c][d] > last) continue
      const plane = height[a] + gx * (points[d].x - p.x) + gy * (points[d].y - p.y)
      if (height[d] < plane - 1e-12) return false
    }
    return true
  })
}

export const alive = (bar: Bar, eps: number) => bar.birth <= eps && eps < bar.death
export const span = (bar: Bar) => bar.death - bar.birth
export const longest = (bars: Loop[]) =>
  bars.reduce<Loop | undefined>((best, bar) => (best && span(best) >= span(bar) ? best : bar), undefined)

/** Simplex counts and boundary ranks of one complex, eliminated afresh in lexicographic order. */
export function ranks(points: Point[], eps: number) {
  const n = points.length
  const index = Array.from({ length: n }, () => new Int32Array(n).fill(-1))
  const first = reducer(n)
  let E = 0,
    rank1 = 0
  for (let a = 0; a < n; a++)
    for (let b = a + 1; b < n; b++)
      if (distance(points[a], points[b]) <= eps) {
        index[a][b] = E++
        if (first.add([a, b]) >= 0) rank1++
      }
  const second = reducer(E)
  let F = 0,
    rank2 = 0
  for (let a = 0; a < n; a++)
    for (let b = a + 1; b < n; b++) {
      if (index[a][b] < 0) continue
      for (let c = b + 1; c < n; c++) {
        if (index[a][c] < 0 || index[b][c] < 0) continue
        F++
        // The image of ∂₂ lies in the kernel of ∂₁, which bounds its rank.
        if (rank2 < E - rank1 && second.add([index[a][b], index[a][c], index[b][c]]) >= 0) rank2++
      }
    }
  return { V: n, E, F, rank1, rank2 }
}

/** Bottleneck distance between finite barcodes. Unmatched bars shrink to their midpoints. */
export function bottleneck(a: Bar[], b: Bar[]) {
  const size = a.length + b.length
  const cost = (i: number, j: number) => {
    const p = a[i],
      q = b[j]
    if (p && q) return Math.max(Math.abs(p.birth - q.birth), Math.abs(p.death - q.death))
    return p || q ? span(p ?? q) / 2 : 0
  }
  const table = Array.from({ length: size }, (_, i) => Array.from({ length: size }, (_, j) => cost(i, j)))
  const matches = (limit: number) => {
    const owner = new Int32Array(size).fill(-1)
    const place = (i: number, seen: Uint8Array): boolean => {
      for (let j = 0; j < size; j++) {
        if (seen[j] || table[i][j] > limit) continue
        seen[j] = 1
        if (owner[j] < 0 || place(owner[j], seen)) {
          owner[j] = i
          return true
        }
      }
      return false
    }
    return table.every((_, i) => place(i, new Uint8Array(size)))
  }
  const steps = [...new Set([0, ...table.flat()])].sort((p, q) => p - q)
  let lo = 0,
    hi = steps.length - 1
  while (lo < hi) {
    const mid = (lo + hi) >> 1
    if (matches(steps[mid])) hi = mid
    else lo = mid + 1
  }
  return steps[lo]
}

/** The single loop of a regular n-gon inscribed in the unit circle, for n ≥ 4. */
export const polygonBar = (n: number): Bar => ({
  birth: 2 * Math.sin(Math.PI / n),
  death: 2 * Math.sin((Math.PI * Math.ceil(n / 3)) / n),
})

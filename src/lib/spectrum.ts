/** Dirichlet eigenvalues of the Gordon–Webb–Wolpert drums by linear finite elements.
 * Both drums are seven mirror images of one right isosceles triangle with legs of length 2.
 * Every tile carries the same uniform mesh, so the transplantation proof also holds for the matrices. */
export type Point = readonly [number, number]
/** Right-angle corner, end of side p, end of side q. Tiles that share a side agree on its name. */
export type Tile = readonly [Point, Point, Point]
export type Drum = 'a' | 'b'
export type Shape = Drum | 'square'

export const AREA = 14
const side = Math.sqrt(AREA)
const half = side / 2

export const outlines: Record<Shape, readonly Point[]> = {
  a: [[-1, -1], [1, -1], [1, -3], [3, -1], [3, 1], [-1, 1], [-1, 3], [-3, 1]],
  b: [[-3, 1], [1, -3], [1, -1], [3, -1], [1, 1], [-1, 1], [-1, 3], [-3, 3]],
  square: [[-half, -half], [half, -half], [half, half], [-half, half]],
}
export const tiles: Record<Shape, readonly Tile[]> = {
  a: [
    [[3, 1], [1, 1], [3, -1]],
    [[1, -1], [1, 1], [3, -1]],
    [[1, -1], [1, 1], [-1, -1]],
    [[1, -1], [1, -3], [3, -1]],
    [[-1, 1], [1, 1], [-1, -1]],
    [[-1, 1], [-3, 1], [-1, -1]],
    [[-1, 1], [-3, 1], [-1, 3]],
  ],
  b: [
    [[1, -1], [-1, -1], [1, -3]],
    [[1, -1], [-1, -1], [1, 1]],
    [[1, -1], [3, -1], [1, 1]],
    [[-1, 1], [-1, -1], [1, 1]],
    [[-1, 1], [-1, -1], [-3, 1]],
    [[-1, 1], [-1, 3], [-3, 1]],
    [[-3, 3], [-1, 3], [-3, 1]],
  ],
  square: [
    [[-half, -half], [half, -half], [-half, half]],
    [[half, half], [-half, half], [half, -half]],
  ],
}
/** Row i lists the signed tiles of drum A that add up to tile i of drum B. The transpose leads back. */
export const transplant: readonly (readonly number[])[] = [
  [0, 0, 1, 0, -1, 1, 0],
  [0, 1, 0, 0, 1, 0, 1],
  [0, 0, 0, 1, 0, 1, -1],
  [1, 0, 1, 0, 0, 0, -1],
  [-1, 1, 0, 0, 0, -1, 0],
  [1, 0, 0, 1, -1, 0, 0],
  [0, 1, -1, -1, 0, 0, 0],
]
/** Driscoll, SIAM Review 39 (1997), Table 3.1, for the same drums with legs of length 2. */
export const published = [
  2.5379439998, 3.65550971352, 5.17555935622, 6.53755744376, 7.24807786256, 9.2092949984, 10.5969856913,
  11.5413953956, 12.3370055014, 13.0536540557, 14.3138624643, 15.87130262,
]
/** Pairs (m, n) sorted by m² + n², so degenerate partners sit next to each other. */
export const squareModes = Array.from({ length: 36 }, (_, i) => [1 + (i % 6), 1 + Math.floor(i / 6)])
  .map(([m, n]) => ({ m, n, value: (Math.PI ** 2 * (m * m + n * n)) / AREA }))
  .sort((a, b) => a.value - b.value || a.m - b.m)
  .slice(0, 13)

export function perimeter(shape: Shape) {
  const p = outlines[shape]
  return p.reduce((sum, [x, y], i) => {
    const [a, b] = p[(i + 1) % p.length]
    return sum + Math.hypot(a - x, b - y)
  }, 0)
}
/** Weyl's leading term, and the same count with the boundary correction for a fixed edge. */
export const weyl = (value: number) => (AREA * value) / (4 * Math.PI)
export const weylEdge = (value: number, length: number) =>
  weyl(value) - (length * Math.sqrt(value)) / (4 * Math.PI)

export type Mesh = {
  h: number
  points: Point[]
  triangles: [number, number, number][]
  /** Position among the unknowns, or -1 on the fixed edge. */
  free: Int32Array
  unknowns: number
  /** Node (i, j) of each tile, with i + j ≤ n, in one fixed order shared by all tiles. */
  patches: number[][]
  /** Index of the node at a lattice position, or -1. */
  at: (x: number, y: number) => number
}
export function mesh(shape: Shape, density: number): Mesh {
  const n = shape === 'square' ? Math.round(half * density) : density
  const h = (shape === 'square' ? side : 2) / n
  const [x0, y0] = shape === 'square' ? [-half, -half] : [-3, -3]
  const points: Point[] = [],
    triangles: Mesh['triangles'] = [],
    seen = new Map<number, number>()
  const place = (x: number, y: number) => Math.round((x - x0) / h) + 4096 * Math.round((y - y0) / h)
  const at = (x: number, y: number) => seen.get(place(x, y)) ?? -1
  const node = (x: number, y: number) => {
    const known = at(x, y)
    if (known >= 0) return known
    seen.set(place(x, y), points.length)
    return points.push([x, y]) - 1
  }
  const patches = tiles[shape].map(([r, p, q]) => {
    const grid: number[][] = []
    for (let i = 0; i <= n; i++)
      grid.push(
        Array.from({ length: n - i + 1 }, (_, j) =>
          node(
            r[0] + ((p[0] - r[0]) * i + (q[0] - r[0]) * j) / n,
            r[1] + ((p[1] - r[1]) * i + (q[1] - r[1]) * j) / n,
          ),
        ),
      )
    for (let i = 0; i < n; i++)
      for (let j = 0; i + j < n; j++) {
        triangles.push([grid[i][j], grid[i + 1][j], grid[i][j + 1]])
        if (i + j < n - 1) triangles.push([grid[i + 1][j + 1], grid[i][j + 1], grid[i + 1][j]])
      }
    return grid.flat()
  })
  // An edge used by one triangle only lies on the rim.
  const uses = new Map<number, number>()
  const edge = (a: number, b: number) => Math.min(a, b) * 65536 + Math.max(a, b)
  for (const t of triangles)
    for (let i = 0; i < 3; i++) {
      const key = edge(t[i], t[(i + 1) % 3])
      uses.set(key, (uses.get(key) ?? 0) + 1)
    }
  const free = new Int32Array(points.length)
  for (const [key, count] of uses)
    if (count === 1) free[key % 65536] = free[Math.floor(key / 65536)] = -1
  // Number the unknowns row by row, which keeps the matrices banded.
  const order = points.map((_, i) => i).filter((i) => free[i] === 0)
  order.sort((a, b) => points[a][1] - points[b][1] || points[a][0] - points[b][0])
  order.forEach((i, k) => (free[i] = k))
  return { h, points, triangles, free, unknowns: order.length, patches, at }
}

type Entry = [column: number, stiffness: number, mass: number]
/** Cotangent stiffness and consistent mass, one list of entries per unknown. */
export function assemble({ points, triangles, free, unknowns }: Mesh): Entry[][] {
  const rows = Array.from({ length: unknowns }, () => new Map<number, Entry>())
  for (const t of triangles) {
    const e = t.map((_, i) => {
      const a = points[t[(i + 1) % 3]],
        b = points[t[(i + 2) % 3]]
      return [b[0] - a[0], b[1] - a[1]]
    })
    const area = Math.abs(e[0][0] * e[1][1] - e[0][1] * e[1][0]) / 2
    for (let i = 0; i < 3; i++)
      for (let j = 0; j < 3; j++) {
        const r = free[t[i]],
          c = free[t[j]]
        if (r < 0 || c < 0) continue
        let entry = rows[r].get(c)
        if (!entry) rows[r].set(c, (entry = [c, 0, 0]))
        entry[1] += (e[i][0] * e[j][0] + e[i][1] * e[j][1]) / (4 * area)
        entry[2] += (area / 12) * (i === j ? 2 : 1)
      }
  }
  return rows.map((row) => [...row.values()])
}
export function apply(rows: Entry[][], x: ArrayLike<number>, part: 1 | 2) {
  const y = new Float64Array(rows.length)
  for (let r = 0; r < rows.length; r++) for (const e of rows[r]) y[r] += e[part] * x[e[0]]
  return y
}
const dot = (a: Float64Array, b: Float64Array) => {
  let s = 0
  for (let i = 0; i < a.length; i++) s += a[i] * b[i]
  return s
}

/** Banded Cholesky factor of the stiffness matrix. Returns a solver that works in place. */
function factor(rows: Entry[][]) {
  const n = rows.length
  let band = 0
  rows.forEach((row, r) => row.forEach(([c]) => (band = Math.max(band, r - c))))
  const w = band + 1,
    L = new Float64Array(n * w) // L[r, c] is stored at r * w + c - r + band.
  rows.forEach((row, r) => row.forEach(([c, k]) => c <= r && (L[r * w + c - r + band] = k)))
  for (let r = 0; r < n; r++)
    for (let c = Math.max(0, r - band); c <= r; c++) {
      const a = r * w - r + band,
        b = c * w - c + band
      let s = L[a + c]
      for (let k = Math.max(0, r - band, c - band); k < c; k++) s -= L[a + k] * L[b + k]
      L[a + c] = c === r ? Math.sqrt(s) : s / L[b + c]
    }
  return (x: Float64Array) => {
    for (let r = 0; r < n; r++) {
      const a = r * w - r + band
      for (let k = Math.max(0, r - band); k < r; k++) x[r] -= L[a + k] * x[k]
      x[r] /= L[a + r]
    }
    for (let r = n - 1; r >= 0; r--) {
      const a = r * w - r + band
      x[r] /= L[a + r]
      for (let k = Math.max(0, r - band); k < r; k++) x[k] -= L[a + k] * x[r]
    }
    return x
  }
}

/** Cyclic Jacobi rotations for a small symmetric matrix. Column k of V belongs to values[k]. */
function jacobi(A: Float64Array[]) {
  const n = A.length
  const V = A.map((_, i) => Float64Array.from({ length: n }, (_, j) => (i === j ? 1 : 0)))
  for (let sweep = 0; sweep < 30; sweep++) {
    let off = 0
    for (let p = 0; p < n; p++) for (let q = 0; q < p; q++) off = Math.max(off, Math.abs(A[p][q]))
    if (off < 1e-17) break
    for (let p = 0; p < n; p++)
      for (let q = p + 1; q < n; q++) {
        if (Math.abs(A[p][q]) < 1e-18) continue
        const theta = (A[q][q] - A[p][p]) / (2 * A[p][q])
        const t = (theta < 0 ? -1 : 1) / (Math.abs(theta) + Math.hypot(theta, 1))
        const c = 1 / Math.hypot(t, 1),
          s = t * c
        for (const M of [A, V])
          for (let k = 0; k < n; k++) {
            const a = M[k][p],
              b = M[k][q]
            M[k][p] = c * a - s * b
            M[k][q] = s * a + c * b
          }
        for (let k = 0; k < n; k++) {
          const a = A[p][k],
            b = A[q][k]
          A[p][k] = c * a - s * b
          A[q][k] = s * a + c * b
        }
      }
  }
  return { values: A.map((row, i) => row[i]), V }
}

export type Spectrum = {
  mesh: Mesh
  /** Ascending. */
  values: number[]
  /** One value per mesh node, zero on the rim, with unit mass norm. */
  modes: Float64Array[]
}
/** Lanczos on K⁻¹M with full reorthogonalisation. The smallest λ converge first. */
export function solve(shape: Shape, density: number, count = 12): Spectrum {
  const grid = mesh(shape, density),
    rows = assemble(grid),
    invert = factor(rows),
    N = grid.unknowns
  const steps = Math.min(N, 5 * count)
  const basis: Float64Array[] = [],
    images: Float64Array[] = [],
    T = Array.from({ length: steps }, () => new Float64Array(steps))
  let x: Float64Array = Float64Array.from({ length: N }, (_, i) => 1 + 0.5 * Math.sin(12.9898 * (i + 1)))
  let size = 0
  for (let j = 0; j < steps; j++) {
    // Twice is enough to keep the basis orthogonal to rounding error.
    for (let pass = 0; pass < 2; pass++)
      basis.forEach((v, i) => {
        const s = dot(images[i], x)
        for (let k = 0; k < N; k++) x[k] -= s * v[k]
      })
    let y = apply(rows, x, 2)
    const norm = Math.sqrt(dot(x, y))
    if (norm < 1e-13) break
    x = x.map((v) => v / norm)
    y = y.map((v) => v / norm)
    basis.push(x)
    images.push(y)
    size++
    x = invert(y.slice())
    for (let i = Math.max(0, j - 1); i <= j; i++) T[i][j] = T[j][i] = dot(images[i], x)
  }
  const { values, V } = jacobi(T.slice(0, size).map((row) => row.slice(0, size)))
  const order = values
    .map((_, i) => i)
    .sort((a, b) => values[b] - values[a])
    .slice(0, count)
  const modes = order.map((k) => {
    const u = new Float64Array(N)
    basis.forEach((v, i) => {
      for (let r = 0; r < N; r++) u[r] += V[i][k] * v[r]
    })
    // Fix the arbitrary sign: the largest swing is upwards.
    const peak = u.reduce((m, v) => (Math.abs(v) > Math.abs(m) * (1 + 1e-6) ? v : m), 0)
    return new Float64Array([...grid.free].map((i) => (i < 0 ? 0 : u[i] * Math.sign(peak))))
  })
  return { mesh: grid, values: order.map((k) => 1 / values[k]), modes }
}

const cache = new Map<string, Spectrum>()
/** Solved once per page visit. Drum B is signed to match the transplanted mode of drum A. */
export function spectrum(shape: Shape, density: number): Spectrum {
  const key = shape + density
  const known = cache.get(key)
  if (known) return known
  const result = solve(shape, density)
  if (shape === 'b') {
    const a = spectrum('a', density)
    result.modes = result.modes.map((u, k) => {
      const v = carry(a.modes[k], a.mesh, result.mesh, 'a')
      const same = u.reduce((s, x, i) => s + x * v[i], 0) >= 0
      return same ? u : u.map((x) => -x)
    })
  }
  cache.set(key, result)
  return result
}

/** Signed sum of three tiles for every tile of the other drum. */
export function carry(u: Float64Array, from: Mesh, to: Mesh, drum: Drum) {
  const v = new Float64Array(to.points.length)
  to.patches.forEach((patch, i) =>
    patch.forEach((target, k) => {
      let s = 0
      for (let j = 0; j < 7; j++) {
        const sign = drum === 'a' ? transplant[i][j] : transplant[j][i]
        if (sign) s += sign * u[from.patches[j][k]]
      }
      v[target] = s
    }),
  )
  return v
}

const noise = (u: Float64Array) => 1e-7 * u.reduce((m, v) => Math.max(m, Math.abs(v)), 0)
/** Level set of a piecewise linear function, as separate segments. */
export function contour({ points, triangles, free }: Mesh, f: Float64Array, level: number) {
  const floor = noise(f)
  const sign = f.map((v) => (Math.abs(v - level) < floor ? 0 : Math.sign(v - level)))
  const lines: [Point, Point][] = [],
    flat = new Map<number, number>()
  for (const t of triangles) {
    const ends: Point[] = []
    for (let i = 0; i < 3; i++) {
      const a = t[i],
        b = t[(i + 1) % 3]
      if (sign[a] === 0) ends.push(points[a])
      if (sign[a] * sign[b] < 0) {
        const s = (f[a] - level) / (f[a] - f[b])
        ends.push([
          points[a][0] + s * (points[b][0] - points[a][0]),
          points[a][1] + s * (points[b][1] - points[a][1]),
        ])
      }
      if (sign[a] === 0 && sign[b] === 0) {
        // The level set runs along this mesh edge if the two sides disagree, or if it reaches the rim here.
        const key = Math.min(a, b) * 65536 + Math.max(a, b),
          here = sign[t[(i + 2) % 3]],
          there = flat.get(key)
        if (there === undefined) flat.set(key, here)
        else if (here * there < 0 || free[a] < 0 !== free[b] < 0) lines.push([points[a], points[b]])
      }
    }
    if (ends.length === 2 && t.filter((i) => sign[i] === 0).length < 2) lines.push([ends[0], ends[1]])
  }
  return lines
}
/** Zero set of u, read off from u / u₁. The ratio has the same zeros and stays smooth up to the rim.
 * It is even across a straight edge, so two inner nodes on a ray give the rim value to fourth order. */
export function nodal(mesh: Mesh, u: Float64Array, first: Float64Array) {
  const { points, triangles, free, at } = mesh
  const f = u.map((v, i) => (free[i] < 0 ? NaN : v / first[i]))
  const near = points.map(() => new Set<number>())
  for (const t of triangles) for (const a of t) for (const b of t) if (a !== b) near[a].add(b)
  const settle = (i: number) => {
    const [x, y] = points[i]
    const rays = [...near[i]]
      .filter((j) => !Number.isNaN(f[j]))
      .map((j) => {
        const [a, b] = points[j],
          next = f[at(2 * a - x, 2 * b - y)] ?? NaN
        return { far: Math.hypot(a - x, b - y), value: Number.isNaN(next) ? f[j] : (4 * f[j] - next) / 3 }
      })
    const best = rays.filter(({ far }) => far < Math.min(...rays.map((r) => r.far)) + 1e-9)
    return best.reduce((s, { value }) => s + value, 0) / best.length
  }
  // Points of a sharp corner have no inner neighbour. They copy the rim in a second pass.
  for (let pass = 0; pass < 2; pass++) {
    const open = points.map((_, i) => i).filter((i) => Number.isNaN(f[i]))
    const values = open.map(settle)
    open.forEach((i, k) => (f[i] = values[k]))
  }
  return contour(mesh, f, 0)
}
/** Number of regions of constant sign, joined along mesh edges. */
export function domains({ triangles }: Mesh, u: Float64Array) {
  const floor = noise(u)
  const root = Array.from(u, (v, i) => (Math.abs(v) < floor ? -1 : i))
  const find = (i: number): number => (root[i] === i ? i : (root[i] = find(root[i])))
  for (const t of triangles)
    for (let i = 0; i < 3; i++) {
      const a = t[i],
        b = t[(i + 1) % 3]
      if (root[a] >= 0 && root[b] >= 0 && u[a] * u[b] > 0) root[find(a)] = find(b)
    }
  return root.filter((r, i) => r === i).length
}

/** Qi–Wu–Zhang model H(k) = d(k)·σ and the link-variable method of Fukui, Hatsugai and Suzuki.
 * Conventions: A = i⟨u|du⟩, F = dA, C = ∫F / 2π, torus oriented by dkx ∧ dky.
 * The cited paper uses ⟨u|du⟩ and 1/(2πi), which flips the sign of C. */
export type Triple = readonly [number, number, number]
/** A normalised two-component state as (Re u₁, Im u₁, Re u₂, Im u₂). */
export type Spinor = readonly [number, number, number, number]
export type Band = 'lower' | 'upper'

const tau = 2 * Math.PI
const closedAt = 1e-9
/** The window starts at −π/2 so that all four high-symmetry points lie inside the picture. */
export const origin = -Math.PI / 2
export const critical = [-2, 0, 2]

export function qwz(m: number, kx: number, ky: number): Triple {
  return [Math.sin(kx), Math.sin(ky), m + Math.cos(kx) + Math.cos(ky)]
}

/** |d|² is affine in cos kx and in cos ky separately, so its minimum sits at a high-symmetry point. */
export const gap = (m: number) => 2 * Math.min(Math.abs(m + 2), Math.abs(m), Math.abs(m - 2))

/** High-symmetry points (kx, ky) where the two bands come closest. */
export function closest(m: number): [number, number][] {
  const points: [number, number, number][] = [
    [0, 0, m + 2],
    [Math.PI, 0, m],
    [0, Math.PI, m],
    [Math.PI, Math.PI, m - 2],
  ]
  return points
    .filter(([, , mass]) => Math.abs(2 * Math.abs(mass) - gap(m)) < closedAt)
    .map(([x, y]) => [x, y])
}

/** Each Dirac point contributes half a unit, with the sign of its mass times its chirality. */
export function exactChern(m: number) {
  if (gap(m) < closedAt) return null
  return (Math.sign(m + 2) - 2 * Math.sign(m) + Math.sign(m - 2)) / 2
}

/** Lower-band curvature F_xy = d·(∂x d × ∂y d) / 2|d|³, simplified for this model. */
export function curvature(m: number, kx: number, ky: number) {
  const a = Math.cos(kx),
    b = Math.cos(ky)
  return (a + b + m * a * b) / (2 * Math.hypot(...qwz(m, kx, ky)) ** 3)
}

/** Eigenvector of d·σ. The `north` patch is smooth unless d points along −z, the south patch along +z. */
export function eigenstate(d: Triple, band: Band = 'lower', north = false): Spinor | null {
  const r = Math.hypot(...d)
  if (r < closedAt) return null
  // The upper state for d is the lower state for −d.
  const s = band === 'lower' ? 1 : -1
  const [x, y, z] = d.map((v) => (s * v) / r)
  const u = north ? [-x, y, 1 + z, 0] : [z - 1, 0, x, y]
  const size = Math.hypot(...u)
  if (size < 1e-9) return north ? [1, 0, 0, 0] : [0, 0, 1, 0]
  return [u[0] / size, u[1] / size, u[2] / size, u[3] / size]
}

/** ⟨u|v⟩ as a complex number. */
function overlap(u: Spinor, v: Spinor) {
  return {
    re: u[0] * v[0] + u[1] * v[1] + u[2] * v[2] + u[3] * v[3],
    im: u[0] * v[1] - u[1] * v[0] + u[2] * v[3] - u[3] * v[2],
  }
}
function rephase([a, b, c, d]: Spinor, angle: number): Spinor {
  const x = Math.cos(angle),
    y = Math.sin(angle)
  return [a * x - b * y, a * y + b * x, c * x - d * y, c * y + d * x]
}

/** −arg Π⟨uⱼ|uⱼ₊₁⟩ around a closed list of field directions, in (−π, π]. */
export function berryPhase(loop: Triple[], band: Band, phases?: number[]) {
  const states = loop.map((d, i) => {
    const u = eigenstate(d, band)
    if (!u) throw new Error('degenerate level on the loop')
    return phases ? rephase(u, phases[i]) : u
  })
  let re = 1,
    im = 0
  states.forEach((u, i) => {
    const o = overlap(u, states[(i + 1) % states.length])
    const size = Math.hypot(o.re, o.im)
    ;[re, im] = [(re * o.re - im * o.im) / size, (re * o.im + im * o.re) / size]
  })
  return -Math.atan2(im, re)
}

/** mulberry32, so that a shared link always shows the same random phases. */
function random(seed: number) {
  let a = seed >>> 0
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

export type Lattice = {
  n: number
  /** Link phases −arg⟨u(k)|u(k+δ)⟩ from vertex (i, j), stored at i + n·j. NaN where undefined. */
  ax: Float64Array
  ay: Float64Array
  /** Flux through the plaquette whose lower left vertex is (i, j), in (−π, π]. */
  flux: Float64Array
  /** Total flux over 2π, or null when a state is missing because the gap has closed. */
  total: number | null
  chern: number | null
  largest: number
}

/** `seed` multiplies every vertex state by its own random phase. Zero keeps the reference gauge. */
export function lattice(m: number, n: number, seed = 0): Lattice {
  const size = n * n
  const next = random(seed)
  const states: (Spinor | null)[] = []
  for (let j = 0; j < n; j++)
    for (let i = 0; i < n; i++) {
      // This patch choice is smooth everywhere for |m| > 2 and singular at one vertex for 0 < |m| < 2.
      const u = eigenstate(qwz(m, origin + (tau * i) / n, origin + (tau * j) / n), 'lower', m > 0)
      const angle = seed ? tau * next() : 0
      states.push(u && seed ? rephase(u, angle) : u)
    }
  const right = (i: number, j: number) => ((i + 1) % n) + n * j
  const above = (i: number, j: number) => i + n * ((j + 1) % n)
  const link = (a: number, b: number) => {
    const u = states[a],
      v = states[b]
    if (!u || !v) return NaN
    const o = overlap(u, v)
    return Math.hypot(o.re, o.im) < 1e-12 ? NaN : -Math.atan2(o.im, o.re)
  }
  const ax = new Float64Array(size),
    ay = new Float64Array(size),
    flux = new Float64Array(size)
  for (let j = 0; j < n; j++)
    for (let i = 0; i < n; i++) {
      ax[i + n * j] = link(i + n * j, right(i, j))
      ay[i + n * j] = link(i + n * j, above(i, j))
    }
  let sum = 0,
    largest = 0
  for (let j = 0; j < n; j++)
    for (let i = 0; i < n; i++) {
      const f = wrap(ax[i + n * j] + ay[right(i, j)] - ax[above(i, j)] - ay[i + n * j])
      flux[i + n * j] = f
      sum += f
      if (Math.abs(f) > largest) largest = Math.abs(f)
    }
  const total = Number.isFinite(sum) ? sum / tau : null
  return { n, ax, ay, flux, total, chern: total === null ? null : Math.round(total) + 0, largest }
}

/** The four link phases around plaquette (i, j), counterclockwise, with their signs. */
export function edges({ n, ax, ay }: Lattice, i: number, j: number) {
  return [ax[i + n * j], ay[((i + 1) % n) + n * j], -ax[i + n * ((j + 1) % n)], -ay[i + n * j]]
}

/** Every link is shared by two plaquettes with opposite signs, so the raw sums add up to zero.
 * The Chern number counts the multiples of 2π removed when each sum is brought back to (−π, π]. */
export function windings(l: Lattice) {
  let cells = 0,
    net = 0
  l.flux.forEach((f, k) => {
    const raw = edges(l, k % l.n, Math.floor(k / l.n)).reduce((sum, a) => sum + a, 0)
    const turns = Math.round((f - raw) / tau)
    if (turns) cells++
    net += turns
  })
  return { cells, net }
}

/** Principal value in (−π, π]. */
export function wrap(x: number) {
  const y = x - tau * Math.round(x / tau)
  return y <= -Math.PI ? y + tau : y
}

/** Largest absolute difference between two fields, ignoring entries undefined in both. */
export function spread(a: Float64Array, b: Float64Array, angular = false) {
  let worst = 0
  a.forEach((v, i) => {
    const d = Math.abs(angular ? wrap(v - b[i]) : v - b[i])
    if (d > worst) worst = d
  })
  return worst
}

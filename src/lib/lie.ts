// SO(3) as row-major 3×3 matrices acting on column vectors. The rightmost factor of a product acts first.
export type Vec = [number, number, number]
export type Mat = number[]

export const identity: Mat = [1, 0, 0, 0, 1, 0, 0, 0, 1]
export const norm = (v: Vec) => Math.hypot(...v)
export const scale = (v: Vec, s: number): Vec => [v[0] * s, v[1] * s, v[2] * s]
export const sub = (a: Vec, b: Vec): Vec => [a[0] - b[0], a[1] - b[1], a[2] - b[2]]
export const dot = (a: Vec, b: Vec) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2]
export const cross = (a: Vec, b: Vec): Vec => [
  a[1] * b[2] - a[2] * b[1],
  a[2] * b[0] - a[0] * b[2],
  a[0] * b[1] - a[1] * b[0],
]
export const apply = (m: Mat, v: Vec): Vec => [
  m[0] * v[0] + m[1] * v[1] + m[2] * v[2],
  m[3] * v[0] + m[4] * v[1] + m[5] * v[2],
  m[6] * v[0] + m[7] * v[1] + m[8] * v[2],
]
export const mul = (a: Mat, b: Mat): Mat =>
  a.map((_, k) => {
    const i = 3 * Math.floor(k / 3),
      j = k % 3
    return a[i] * b[j] + a[i + 1] * b[j + 3] + a[i + 2] * b[j + 6]
  })
export const transpose = (m: Mat): Mat => m.map((_, k) => m[3 * (k % 3) + Math.floor(k / 3)])
/** The antisymmetric matrix with hat(w) v = w × v. */
export const hat = ([x, y, z]: Vec): Mat => [0, -z, y, z, 0, -x, -y, x, 0]

/** Rodrigues: exp(hat(w)) = I + sinθ/θ hat(w) + (1 − cosθ)/θ² hat(w)², with θ = |w|. */
export function exp(w: Vec): Mat {
  const angle = norm(w)
  const sinc = (x: number) => (x < 1e-4 ? 1 - (x * x) / 6 : Math.sin(x) / x)
  const a = sinc(angle),
    b = sinc(angle / 2) ** 2 / 2
  const x = hat(w),
    square = mul(x, x)
  return identity.map((e, i) => e + a * x[i] + b * square[i])
}

/** Rotation vector with angle in [0, π]. At exactly π both signs are valid and one of them is returned. */
export function log(m: Mat): Vec {
  const w: Vec = [(m[7] - m[5]) / 2, (m[2] - m[6]) / 2, (m[3] - m[1]) / 2]
  const s = norm(w),
    c = (m[0] + m[4] + m[8] - 1) / 2
  const angle = Math.atan2(s, c)
  if (c > -0.99) return s === 0 ? [0, 0, 0] : scale(w, angle / s)
  // Near a half turn sinθ carries no direction. Read the axis from the symmetric part (1 − cosθ) n nᵀ.
  const nn = m.map((e, k) => (e + m[3 * (k % 3) + Math.floor(k / 3)]) / 2 - (k % 4 ? 0 : c))
  const i = [0, 1, 2].reduce((best, k) => (nn[4 * k] > nn[4 * best] ? k : best), 0)
  const n: Vec = [nn[3 * i], nn[3 * i + 1], nn[3 * i + 2]]
  return scale(n, ((dot(n, w) < 0 ? -1 : 1) * angle) / norm(n))
}

/** Unit axes a = e_x and b at angle phi from a inside the xy-plane, so a × b = sin(phi) e_z. */
export const axes = (phi: number): { a: Vec; b: Vec } => ({
  a: [1, 0, 0],
  b: [Math.cos(phi), Math.sin(phi), 0],
})

/** Factors of e^{εX} e^{εY} e^{−εX} e^{−εY} as written, left to right. */
export const factors = [
  { axis: 'a', sign: 1 },
  { axis: 'b', sign: 1 },
  { axis: 'a', sign: -1 },
  { axis: 'b', sign: -1 },
] as const

/** Pose after `q` of the four turns, 0 ≤ q ≤ 4.
 * With axes fixed in space the factors act from right to left, each multiplying on the left.
 * With axes carried by the body they act from left to right, each multiplying on the right. */
export function pose(eps: number, phi: number, q: number, body = false) {
  const ax = axes(phi)
  let m = identity
  for (let k = 0; k < 4 && k < q; k++) {
    const { axis, sign } = factors[body ? k : 3 - k]
    const turn = exp(scale(ax[axis], sign * eps * Math.min(1, q - k)))
    m = body ? mul(m, turn) : mul(turn, m)
  }
  return m
}

/** Compare the leftover rotation with the Lie bracket ε² a × b. All angles are in radians. */
export function compare(eps: number, phi: number) {
  const { a, b } = axes(phi)
  const w = log(pose(eps, phi, 4))
  const bracket = scale(cross(a, b), eps * eps)
  const angle = norm(w),
    predicted = norm(bracket)
  return {
    w,
    angle,
    predicted,
    /** Length of log C − ε² a × b. Leading term ε³ cos(phi/2) sin(phi). */
    vectorError: norm(sub(w, bracket)),
    /** Difference of the two angles. Leading term ε⁴ sin(phi) / 12. */
    angleError: predicted - angle,
    /** Tilt of the actual axis away from a × b. */
    tilt: angle && predicted ? Math.atan2(norm(cross(w, bracket)), dot(w, bracket)) : 0,
  }
}
/** Observed convergence order when ε is halved. */
export function orders(eps: number, phi: number) {
  const full = compare(eps, phi),
    half = compare(eps / 2, phi)
  return {
    vector: Math.log2(full.vectorError / half.vectorError),
    angle: Math.log2(full.angleError / half.angleError),
  }
}

// The tangent basis at the origin is orthonormal. Use the upward unit normal.
export const height = (k1: number, k2: number, x: number, y: number) => (k1 * x * x + k2 * y * y) / 2

export function normalCurvature(k1: number, k2: number, degrees: number) {
  const t = (degrees * Math.PI) / 180
  const k = k1 * Math.cos(t) ** 2 + k2 * Math.sin(t) ** 2
  // Avoid a residual of a few ulps when the two terms cancel at an asymptote.
  return Math.abs(k) <= 16 * Number.EPSILON * Math.max(Math.abs(k1), Math.abs(k2)) ? 0 : k
}

export function curvatures(k1: number, k2: number) {
  const K = k1 * k2
  const H = (k1 + k2) / 2
  // Unoriented lines are represented by angles in [0, 180). null means every direction.
  let roots: number[] | null = []
  if (K < 0) {
    const angle = (180 * Math.atan2(Math.sqrt(Math.abs(k1)), Math.sqrt(Math.abs(k2)))) / Math.PI
    roots = [angle, 180 - angle]
  } else if (K === 0) {
    roots = k1 === k2 ? null : [k1 === 0 ? 0 : 90]
  }
  return { K: K || 0, H, roots }
}

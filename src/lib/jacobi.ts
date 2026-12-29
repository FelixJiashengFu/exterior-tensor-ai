/** Normal Jacobi field per radian of initial direction, at unit speed.
 * Along the reference geodesic we use a parallel unit normal in the tangent plane. */
export function deviation(k: number, s: number) {
  if (k === 0) return { j: s, derivative: 1 }
  const a = Math.sqrt(Math.abs(k))
  return k > 0
    ? { j: Math.sin(a * s) / a, derivative: Math.cos(a * s) }
    : { j: Math.sinh(a * s) / a, derivative: Math.cosh(a * s) }
}

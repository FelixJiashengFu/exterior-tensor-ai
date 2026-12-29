export type Pair = { x: number; y: number }
export const det = (a: Pair, b: Pair) => a.x * b.y - a.y * b.x
export const pairing = (a: Pair, v: Pair) => a.x * v.x + a.y * v.y
export const wedge = (a: Pair, b: Pair, v: Pair, u: Pair) =>
  pairing(a, v) * pairing(b, u) - pairing(a, u) * pairing(b, v)

// First two normalized oscillator orbitals in oscillator-length units.
export function orbital(x: number) {
  const phi0 = Math.exp((-x * x) / 2) * Math.PI ** -0.25
  return [phi0, Math.SQRT2 * x * phi0]
}
export function slater(x1: number, x2: number) {
  const a = orbital(x1),
    b = orbital(x2)
  return (a[0] * b[1] - a[1] * b[0]) / Math.SQRT2
}

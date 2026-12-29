// Angles are radians. The map extends smoothly through r=0, but loses rank there.
export const polarPoint = (r: number, theta: number) => ({
  x: r * Math.cos(theta),
  y: r * Math.sin(theta),
})

export function polarStep(r: number, theta: number, dr: number, dTheta: number) {
  const base = polarPoint(r, theta)
  const exact = polarPoint(r + dr, theta + dTheta)
  const radial = polarPoint(1, theta)
  const angular = { x: -base.y, y: base.x }
  const push = {
    x: radial.x * dr + angular.x * dTheta,
    y: radial.y * dr + angular.y * dTheta,
  }
  const linear = { x: base.x + push.x, y: base.y + push.y }
  return {
    base,
    exact,
    push,
    linear,
    length: Math.hypot(push.x, push.y),
    error: Math.hypot(exact.x - linear.x, exact.y - linear.y),
    // Integrating the Jacobian over the finite cell uses its mean radius.
    area: (r + dr / 2) * dr * dTheta,
    linearArea: r * dr * dTheta,
  }
}

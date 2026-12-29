import test from 'node:test'
import assert from 'node:assert/strict'
import { polarPoint, polarStep } from '../src/lib/polar.ts'

function close(actual, expected, tolerance = 1e-10) {
  assert.ok(Math.abs(actual - expected) < tolerance, `${actual} ≠ ${expected}`)
}

test('Polar Jacobian: pushforward agrees with finite differences and the pullback metric', () => {
  for (const r of [0, 0.05, 1.5, 2]) {
    for (const theta of [0, Math.PI / 6, Math.PI / 3]) {
      const dr = 0.8,
        dt = Math.PI / 6,
        eps = 1e-5
      const { push, length, area, linearArea } = polarStep(r, theta, dr, dt)
      const a = polarPoint(r + eps * dr, theta + eps * dt)
      const b = polarPoint(r - eps * dr, theta - eps * dt)
      for (const axis of ['x', 'y']) close(push[axis], (a[axis] - b[axis]) / (2 * eps))
      close(length, Math.hypot(dr, r * dt))
      const u = polarStep(r, theta, dr, 0).push
      const v = polarStep(r, theta, 0, dt).push
      close(u.x * v.y - u.y * v.x, linearArea)
      close(area, (((r + dr) ** 2 - r ** 2) * dt) / 2)
    }
  }
})

test('Polar chart: radial steps are exact, at the origin the angular direction collapses', () => {
  close(polarStep(1, 0.7, 1, 0).error, 0)
  const turn = polarStep(0, 0.4, 0, 0.5)
  close(turn.length, 0)
  close(turn.error, 0)
  close(polarStep(0, 0.4, 1, 0.5).linearArea, 0)
  close(polarStep(0, 0.4, 1, 0.5).area, 0.25)
})

test('Halving the step reveals second-order position error', () => {
  const result = (h) => polarStep(1.5, Math.PI / 6, h, (h * Math.PI) / 6)
  close(result(1).error, 0.5727454, 1e-7)
  close(result(1).area, Math.PI / 3)
  const h = 1 / 32
  close(result(h).error / result(h / 2).error, 4, 0.002)
})

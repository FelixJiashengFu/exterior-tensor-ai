import test from 'node:test'
import assert from 'node:assert/strict'
import { curvatures, height, normalCurvature } from '../src/lib/curvature.ts'

test('Euler normal curvature agrees with the second difference of the section height', () => {
  for (const a of [-1.5, -0.1, 0, 1, 1.5]) {
    for (const b of [-1, 0, 0.3, 1]) {
      const { K, H } = curvatures(a, b)
      assert.equal(K, a * b || 0)
      assert.equal(H, (a + b) / 2)
      for (let angle = 0; angle <= 180; angle++) {
        const t = (angle * Math.PI) / 180
        const z = (r) => height(a, b, r * Math.cos(t), r * Math.sin(t))
        const h = 1e-4
        const k = normalCurvature(a, b, angle)
        assert.ok(Math.abs((z(h) + z(-h) - 2 * z(0)) / h ** 2 - k) < 1e-12)
        assert.ok(Math.abs(k + normalCurvature(a, b, angle + 90) - 2 * H) < 1e-12)
      }
    }
  }
})

test('Zero normal curvature occurs in all, one, two or no line directions', () => {
  assert.equal(curvatures(0, 0).roots, null)
  assert.deepEqual(curvatures(0, 1).roots, [0])
  assert.deepEqual(curvatures(-1, 0).roots, [90])
  assert.deepEqual(curvatures(-1, -0.2).roots, [])
  assert.deepEqual(curvatures(1, -1).roots, [45, 135])
  for (let i = 1; i <= 15; i++) {
    for (let j = 1; j <= 15; j++) {
      const { roots } = curvatures(-i / 10, j / 10)
      assert.equal(roots.length, 2)
      for (const angle of roots) assert.equal(normalCurvature(-i / 10, j / 10, angle), 0)
    }
  }
})

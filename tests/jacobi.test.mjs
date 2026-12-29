import test from 'node:test'
import assert from 'node:assert/strict'
import { deviation } from '../src/lib/jacobi.ts'

test('Normal Jacobi fields have the right initial data, ODE and conserved quantity', () => {
  for (let n = -20; n <= 20; n++) {
    const k = n / 20
    assert.deepEqual(deviation(k, 0), { j: 0, derivative: 1 })
    const h = 1e-5
    for (let i = 0; i <= 100; i++) {
      const s = (Math.PI * i) / 100
      const { j, derivative } = deviation(k, s)
      const left = deviation(k, s - h),
        right = deviation(k, s + h)
      assert.ok(Math.abs((right.j - left.j) / (2 * h) - derivative) < 1e-8)
      assert.ok(Math.abs((right.derivative - left.derivative) / (2 * h) + k * j) < 1e-8)
      assert.ok(Math.abs(derivative ** 2 + k * j * j - 1) < 1e-12)
      assert.ok(k > 0 ? j <= s : j >= s)
    }
  }
  assert.ok(Math.abs(deviation(1, Math.PI).j) < 1e-14)
  assert.equal(deviation(0, Math.PI).j, Math.PI)
  assert.ok(Math.abs(deviation(-1, Math.PI).j - 11.54873935726) < 1e-10)
})

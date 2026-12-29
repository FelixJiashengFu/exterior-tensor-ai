import test from 'node:test'
import assert from 'node:assert/strict'
import { gaussBonnet } from '../src/lib/gauss.ts'
import { vNorm, vSub } from '../src/lib/math3d.ts'

const near = (x, y) => assert.ok(Math.abs(x - y) < 1e-11, x + ' != ' + y)

test('Gauss–Bonnet: both meshes are closed, oriented and have the expected Euler characteristic', () => {
  for (const surface of ['torus', 'sphere']) {
    for (const n of [4, 8, 12, 16, 20]) {
      const { vertices, faces, edgeCount, total, chi, corners, deficits } = gaussBonnet(surface, n)
      const sides = new Set()
      const sums = vertices.map(() => 0)
      for (const face of faces) {
        for (let i = 0; i < 3; i++) {
          const [a, b, c] = [face[i], face[(i + 1) % 3], face[(i + 2) % 3]]
          assert.ok(!sides.has(a + ',' + b))
          sides.add(a + ',' + b)
          // Independently recover every incident angle with the cosine rule.
          const x = vNorm(vSub(vertices[b], vertices[c]))
          const y = vNorm(vSub(vertices[a], vertices[c]))
          const z = vNorm(vSub(vertices[a], vertices[b]))
          sums[a] += Math.acos((y * y + z * z - x * x) / (2 * y * z))
        }
      }
      for (const side of sides) assert.ok(sides.has(side.split(',').reverse().join(',')))
      assert.equal(2 * edgeCount, sides.size)
      assert.equal(chi, surface === 'sphere' ? 2 : 0)
      near(total, 2 * Math.PI * chi)
      for (let i = 0; i < vertices.length; i++) {
        assert.ok(corners[i].length >= 3)
        near(deficits[i], 2 * Math.PI - sums[i])
      }
      if (surface === 'sphere') assert.ok(deficits.every((angle) => angle > 0))
      else {
        assert.ok(deficits[0] > 0)
        near(deficits[n * n], -deficits[0])
        near(deficits[(n * n) / 2], 0)
      }
    }
  }
  assert.throws(() => gaussBonnet('sphere', 0))
})

test('Interior and exterior vertices have opposite angular defects in the torus preset', () => {
  const { deficits, vertices, faces, edgeCount } = gaussBonnet('torus', 8)
  assert.deepEqual([vertices.length, edgeCount, faces.length], [128, 384, 256])
  near((180 * deficits[0]) / Math.PI, 17.12625008531773)
  near((180 * deficits[72]) / Math.PI, -17.12625008531773)
})

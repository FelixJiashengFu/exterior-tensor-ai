import { evalManifoldPoint, vCross, vDot, vNorm, vSub, type Vec3 } from './math3d.ts'

const tau = 2 * Math.PI
type Surface = 'sphere' | 'torus'
type Triangle = [number, number, number]

// Merge periodic seams and both poles before counting edges or accumulating angles.
export function gaussBonnet(surface: Surface, n: number) {
  if (![4, 8, 12, 16, 20].includes(n)) throw new RangeError('无效网格密度')
  const sphere = surface === 'sphere'
  const m = 2 * n
  const vertices: Vec3[] = []
  const faces: Triangle[] = []
  const rings: number[][] = []
  for (let j = 0; j <= n; j++) {
    if (!sphere && j === n) {
      rings.push(rings[0])
      break
    }
    const pole = sphere && (j === 0 || j === n)
    const ring: number[] = []
    for (let i = 0; i < (pole ? 1 : m); i++) {
      ring.push(vertices.length)
      vertices.push(evalManifoldPoint(surface, (i * tau) / m, (j * (sphere ? Math.PI : tau)) / n))
    }
    rings.push(ring)
  }
  for (let j = 0; j < n; j++) {
    for (let i = 0; i < m; i++) {
      const [a, b, c, d] = [rings[j], rings[j + 1]].flatMap((row) => [
        row[i % row.length],
        row[(i + 1) % row.length],
      ])
      if (a !== b) faces.push(sphere ? [a, b, d] : [a, d, b])
      if (c !== d) faces.push(sphere ? [a, d, c] : [a, c, d])
    }
  }

  const edges = new Set<number>()
  const fans = vertices.map(() => new Map<number, { next: number; angle: number }>())
  for (const face of faces) {
    for (let k = 0; k < 3; k++) {
      const i = face[k],
        j = face[(k + 1) % 3],
        l = face[(k + 2) % 3]
      edges.add(Math.min(i, j) * vertices.length + Math.max(i, j))
      const a = vSub(vertices[j], vertices[i]),
        b = vSub(vertices[l], vertices[i])
      fans[i].set(j, { next: l, angle: Math.atan2(vNorm(vCross(a, b)), vDot(a, b)) })
    }
  }
  // Follow oriented edges so the unfolded sectors are in actual cyclic order.
  const corners = fans.map((fan) => {
    let current = fan.keys().next().value!
    return Array.from({ length: fan.size }, () => {
      const { next, angle } = fan.get(current)!
      current = next
      return angle
    })
  })
  const deficits = corners.map((angles) => tau - angles.reduce((sum, angle) => sum + angle, 0))
  const total = deficits.reduce((sum, d) => sum + d, 0)
  const chi = vertices.length - edges.size + faces.length
  return { surface, vertices, faces, corners, deficits, total, chi, edgeCount: edges.size }
}

export type GaussMesh = ReturnType<typeof gaussBonnet>

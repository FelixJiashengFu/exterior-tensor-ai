export interface SimplicialMesh {
  verts: Array<{ x: number; y: number }>
  edges: Array<[number, number]>
  faces: Array<[number, number, number]>
  // Boundary matrices stored sparsely
  b1Cols: Array<Array<[number, number]>> // edge e -> [(v0,-1),(v1,+1)]
  b2Cols: Array<Array<[number, number]>> // face f -> [(e_id, sign)]
  hasHole: boolean
}

export function buildSimplicialMesh(hasHole: boolean, N = 4): SimplicialMesh {
  if (![4, 8, 12].includes(N)) throw new Error('无效网格大小')
  const verts: Array<{ x: number; y: number }> = []
  for (let iy = 0; iy <= N; iy++) {
    for (let ix = 0; ix <= N; ix++) {
      const jitterX = ix > 0 && ix < N && iy > 0 && iy < N ? (0.24 / N) * Math.sin(ix * 2.1 + iy) : 0
      const jitterY = ix > 0 && ix < N && iy > 0 && iy < N ? (0.24 / N) * Math.cos(iy * 2.3 - ix) : 0
      verts.push({
        x: -1.1 + (ix / N) * 2.2 + jitterX,
        y: -1.1 + (iy / N) * 2.2 + jitterY,
      })
    }
  }
  const vid = (ix: number, iy: number) => iy * (N + 1) + ix

  const faces: Array<[number, number, number]> = []
  for (let iy = 0; iy < N; iy++) {
    for (let ix = 0; ix < N; ix++) {
      if (hasHole && ix >= N / 4 && ix < (N * 3) / 4 && iy >= N / 4 && iy < (N * 3) / 4) continue
      const a = vid(ix, iy)
      const b = vid(ix + 1, iy)
      const c = vid(ix + 1, iy + 1)
      const d = vid(ix, iy + 1)
      // Split each square into two CCW triangles
      faces.push([a, b, c])
      faces.push([a, c, d])
    }
  }

  // Remove every isolated vertex inside the opening before computing incidence.
  const used = Array.from(new Set(faces.flat())).sort((a, b) => a - b)
  const remap = new Map(used.map((v, i) => [v, i]))
  for (const face of faces) for (let j = 0; j < 3; j++) face[j] = remap.get(face[j])!
  const edgeMap = new Map<string, number>()
  const edges: Array<[number, number]> = []
  const getEdge = (u: number, v: number): [number, number] => {
    if (u < v) {
      const key = `${u}_${v}`
      let idx = edgeMap.get(key)
      if (idx === undefined) {
        idx = edges.length
        edgeMap.set(key, idx)
        edges.push([u, v])
      }
      return [idx, 1]
    } else {
      const key = `${v}_${u}`
      let idx = edgeMap.get(key)
      if (idx === undefined) {
        idx = edges.length
        edgeMap.set(key, idx)
        edges.push([v, u])
      }
      return [idx, -1]
    }
  }

  const b2Cols: Array<Array<[number, number]>> = faces.map(([a, b, c]) => [
    getEdge(a, b),
    getEdge(b, c),
    getEdge(c, a),
  ])

  const b1Cols: Array<Array<[number, number]>> = edges.map(([u, v]) => [
    [u, -1],
    [v, 1],
  ])

  return { verts: used.map((i) => verts[i]), edges, faces, b1Cols, b2Cols, hasHole }
}

// Solve (A x = b) for symmetric positive semi-definite matrix via Conjugate Gradient
function solveCG(
  n: number,
  matVec: (x: Float64Array) => Float64Array,
  b: Float64Array,
  maxIter = 200,
): Float64Array {
  const x = new Float64Array(n)
  const r = Float64Array.from(b)
  const p = Float64Array.from(r)
  let rsOld = 0
  for (let i = 0; i < n; i++) rsOld += r[i] * r[i]
  if (rsOld < 1e-24) return x

  for (let iter = 0; iter < maxIter; iter++) {
    const Ap = matVec(p)
    let pAp = 0
    for (let i = 0; i < n; i++) pAp += p[i] * Ap[i]
    if (Math.abs(pAp) < 1e-24) break
    const alpha = rsOld / pAp
    let rsNew = 0
    for (let i = 0; i < n; i++) {
      x[i] += alpha * p[i]
      r[i] -= alpha * Ap[i]
      rsNew += r[i] * r[i]
    }
    if (rsNew < 1e-24) break
    const beta = rsNew / rsOld
    for (let i = 0; i < n; i++) p[i] = r[i] + beta * p[i]
    rsOld = rsNew
  }
  return x
}

export type HodgeSignalId = 'mixed' | 'harmonic' | 'curl' | 'gradient'
export type HodgeViewId = 'total' | 'exact' | 'coexact' | 'harmonic'

export function decompose(mesh: SimplicialMesh, signalId: HodgeSignalId) {
  const nV = mesh.verts.length
  const nE = mesh.edges.length
  const nF = mesh.faces.length

  // Operators:
  // d0: C^0 -> C^1, (d0 f)[e] = f[v1] - f[v0]
  const applyD0 = (f: Float64Array) => {
    const out = new Float64Array(nE)
    for (let e = 0; e < nE; e++) {
      const [u, v] = mesh.edges[e]
      out[e] = f[v] - f[u]
    }
    return out
  }
  // d0*: C^1 -> C^0 (discrete divergence = B1 w)
  const applyD0T = (w: Float64Array) => {
    const out = new Float64Array(nV)
    for (let e = 0; e < nE; e++) {
      const [u, v] = mesh.edges[e]
      out[u] -= w[e]
      out[v] += w[e]
    }
    return out
  }
  // d1: C^1 -> C^2 (discrete curl = B2^T w)
  const applyD1 = (w: Float64Array) => {
    const out = new Float64Array(nF)
    for (let f = 0; f < nF; f++) {
      let sum = 0
      for (const [e, sgn] of mesh.b2Cols[f]) sum += sgn * w[e]
      out[f] = sum
    }
    return out
  }
  // d1*: C^2 -> C^1 (= B2 psi)
  const applyD1T = (psi: Float64Array) => {
    const out = new Float64Array(nE)
    for (let f = 0; f < nF; f++) {
      const val = psi[f]
      for (const [e, sgn] of mesh.b2Cols[f]) out[e] += sgn * val
    }
    return out
  }

  // Midpoint samples of oriented edge integrals, with a bounded vortex core.
  const omega = new Float64Array(nE)
  for (let e = 0; e < nE; e++) {
    const [u, v] = mesh.edges[e]
    const p0 = mesh.verts[u]
    const p1 = mesh.verts[v]
    const mx = (p0.x + p1.x) * 0.5
    const my = (p0.y + p1.y) * 0.5
    const dx = p1.x - p0.x
    const dy = p1.y - p0.y
    const r2 = Math.max(0.08, mx * mx + my * my)

    let P = 0
    let Q = 0
    if (signalId === 'gradient') {
      // Pure gradient of potential φ = x + 0.4 y^2
      P = 1.0
      Q = 0.8 * my
    } else if (signalId === 'curl') {
      // Localized vortex swirl
      const env = Math.exp(-r2 * 0.8)
      P = -my * 1.4 * env
      Q = mx * 1.4 * env
    } else if (signalId === 'harmonic') {
      // Winding 1-form around center hole
      P = -my / r2
      Q = mx / r2
    } else {
      // Mixed: gradient + curl + winding around hole
      P = 0.55 - my * 0.55 - (0.65 * my) / r2
      Q = 0.35 * my + mx * 0.55 + (0.65 * mx) / r2
    }
    omega[e] = P * dx + Q * dy
  }

  // The gradient RHS lies in the range of B1 B1ᵀ. Its constant nullspace
  // only changes the arbitrary offset of phi and leaves B1ᵀ phi unchanged.
  const phi = solveCG(nV, (x) => applyD0T(applyD0(x)), applyD0T(omega), 400)
  const exact = applyD0(phi)
  const psi = solveCG(nF, (x) => applyD1(applyD1T(x)), applyD1(omega), 400)
  const coexact = applyD1T(psi)

  // 3. Harmonic residual h = ω - exact - coexact (lives in ker L_1 = ker d1 ∩ ker d0*!)
  const harmonic = new Float64Array(nE)
  for (let e = 0; e < nE; e++) {
    harmonic[e] = omega[e] - exact[e] - coexact[e]
  }

  const norm2 = (arr: Float64Array) => {
    let s = 0
    for (let i = 0; i < arr.length; i++) s += arr[i] * arr[i]
    return s
  }
  const eTot = Math.max(1e-9, norm2(omega))
  const eExact = norm2(exact)
  const eCoexact = norm2(coexact)
  const eHarm = norm2(harmonic)

  // Verify exact conservation law: d0* (d1* psi) == 0 (since d1 d0 = 0!)
  const divOfCoexact = applyD0T(coexact)
  const divResidual = Math.sqrt(norm2(divOfCoexact))

  return {
    omega,
    exact,
    coexact,
    harmonic,
    phi,
    psi,
    pctExact: (eExact / eTot) * 100,
    pctCoexact: (eCoexact / eTot) * 100,
    pctHarm: (eHarm / eTot) * 100,
    divResidual,
    betti: 1 - nV + nE - nF,
    harmonicResidual: Math.sqrt(norm2(applyD1(harmonic)) + norm2(applyD0T(harmonic))),
    energyResidual: Math.abs(eTot - eExact - eCoexact - eHarm) / eTot,
  }
}

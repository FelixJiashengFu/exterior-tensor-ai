export interface Vec3 {
  x: number
  y: number
  z: number
}

export const v3 = (x: number, y: number, z: number): Vec3 => ({ x, y, z })
export const vAdd = (a: Vec3, b: Vec3): Vec3 => ({ x: a.x + b.x, y: a.y + b.y, z: a.z + b.z })
export const vSub = (a: Vec3, b: Vec3): Vec3 => ({ x: a.x - b.x, y: a.y - b.y, z: a.z - b.z })
export const vScale = (a: Vec3, s: number): Vec3 => ({ x: a.x * s, y: a.y * s, z: a.z * s })
export const vDot = (a: Vec3, b: Vec3): number => a.x * b.x + a.y * b.y + a.z * b.z
export const vCross = (a: Vec3, b: Vec3): Vec3 => ({
  x: a.y * b.z - a.z * b.y,
  y: a.z * b.x - a.x * b.z,
  z: a.x * b.y - a.y * b.x,
})
export const vNorm = (a: Vec3): number => Math.hypot(a.x, a.y, a.z)
export const vNormalize = (a: Vec3): Vec3 => {
  const n = vNorm(a)
  return n > 1e-9 ? vScale(a, 1 / n) : { x: 0, y: 0, z: 1 }
}

export type ManifoldId = 'sphere' | 'torus' | 'saddle' | 'landscape'

export interface ManifoldSample {
  p: Vec3
  eu: Vec3
  ev: Vec3
  normal: Vec3
  /** First fundamental form components g_11, g_12, g_22 */
  g11: number
  g12: number
  g22: number
  /** Orthonormal tangent frame e1, e2 */
  t1: Vec3
  t2: Vec3
  /** Approximate Gaussian curvature K */
  curvature: number
}

export interface ManifoldMeta {
  id: ManifoldId
  name: string
  symbol: string
  uRange: [number, number]
  vRange: [number, number]
  uSteps: number
  vSteps: number
  closedU?: boolean
  closedV?: boolean
  description: string
  aiNote: string
}

export const MANIFOLDS: Record<ManifoldId, ManifoldMeta> = {
  sphere: {
    id: 'sphere',
    name: '球面',
    symbol: 'S^2',
    uRange: [0, Math.PI * 2],
    vRange: [0.22, Math.PI - 0.22],
    uSteps: 34,
    vSteps: 22,
    closedU: true,
    description: '球面半径为 1.45，曲率 K = 1/R² 处处相同。',
    aiNote: '天气模型在球面上聚合风速时需要处理局部方向。',
  },
  torus: {
    id: 'torus',
    name: '环面',
    symbol: 'T^2',
    uRange: [0, Math.PI * 2],
    vRange: [0, Math.PI * 2],
    uSteps: 36,
    vSteps: 22,
    closedU: true,
    closedV: true,
    description: '外圈曲率为正，内圈为负，顶底环处为零。两类独立的不可缩闭路对应第一贝蒂数 b₁ = 2。',
    aiNote: '两个独立的周期性二面角可以用环面作参数空间。',
  },
  saddle: {
    id: 'saddle',
    name: '马鞍面',
    symbol: 'z=a(x^2-y^2)',
    uRange: [-1.45, 1.45],
    vRange: [-1.45, 1.45],
    uSteps: 24,
    vSteps: 24,
    description: '两个主方向的弯曲方向相反，曲率处处为负，大小随位置改变。',
    aiNote: '损失面上也可能出现这种鞍点结构。',
  },
  landscape: {
    id: 'landscape',
    name: '起伏面',
    symbol: '\\mathcal{M}_\\theta',
    uRange: [-1.6, 1.6],
    vRange: [-1.6, 1.6],
    uSteps: 26,
    vSteps: 26,
    description: '曲率和坐标基的夹角都随位置改变。',
    aiNote: '这里计算的是嵌入曲面的诱导度量。统计模型的 Fisher 度量可在自然梯度实验中查看。',
  },
}

export function evalManifoldPoint(id: ManifoldId, u: number, v: number): Vec3 {
  switch (id) {
    case 'sphere': {
      const R = 1.45
      return {
        x: R * Math.sin(v) * Math.cos(u),
        y: R * Math.cos(v),
        z: R * Math.sin(v) * Math.sin(u),
      }
    }
    case 'torus': {
      const R = 1.28
      const r = 0.52
      const ring = R + r * Math.cos(v)
      return {
        x: ring * Math.cos(u),
        y: r * Math.sin(v),
        z: ring * Math.sin(u),
      }
    }
    case 'saddle': {
      return {
        x: u,
        y: 0.44 * (u * u - v * v),
        z: v,
      }
    }
    case 'landscape': {
      const r2 = u * u + v * v
      const h =
        0.92 * Math.exp(-r2 * 0.65) -
        0.38 * Math.exp(-((u - 0.85) ** 2 + (v + 0.55) ** 2) * 1.4) +
        0.16 * Math.sin(1.7 * u) * Math.cos(1.4 * v)
      return { x: u, y: h - 0.15, z: v }
    }
  }
}

export function sampleManifold(id: ManifoldId, u: number, v: number): ManifoldSample {
  const eps = 1e-4
  const p = evalManifoldPoint(id, u, v)
  const pu1 = evalManifoldPoint(id, u + eps, v)
  const pu0 = evalManifoldPoint(id, u - eps, v)
  const pv1 = evalManifoldPoint(id, u, v + eps)
  const pv0 = evalManifoldPoint(id, u, v - eps)

  const eu = vScale(vSub(pu1, pu0), 0.5 / eps)
  const ev = vScale(vSub(pv1, pv0), 0.5 / eps)
  const rawN = id === 'sphere' ? vCross(eu, ev) : vCross(ev, eu)
  const normal = vNormalize(rawN)

  const g11 = vDot(eu, eu)
  const g12 = vDot(eu, ev)
  const g22 = vDot(ev, ev)

  const t1 = vNormalize(eu)
  const t2 = vNormalize(vCross(normal, t1))

  // Second fundamental form via finite differences for accurate Gaussian curvature K
  const puu = vScale(vSub(vAdd(pu1, pu0), vScale(p, 2)), 1 / (eps * eps))
  const pvv = vScale(vSub(vAdd(pv1, pv0), vScale(p, 2)), 1 / (eps * eps))
  const puv = vScale(
    vSub(
      vSub(evalManifoldPoint(id, u + eps, v + eps), evalManifoldPoint(id, u + eps, v - eps)),
      vSub(evalManifoldPoint(id, u - eps, v + eps), evalManifoldPoint(id, u - eps, v - eps)),
    ),
    0.25 / (eps * eps),
  )

  const L = vDot(puu, normal)
  const M = vDot(puv, normal)
  const N = vDot(pvv, normal)
  const detG = Math.max(1e-8, g11 * g22 - g12 * g12)
  const curvature = (L * N - M * M) / detG

  return { p, eu, ev, normal, g11, g12, g22, t1, t2, curvature }
}
